"""Start an isolated MonShinyDex test copy. Never links or modifies a hosted DB."""
from getpass import getpass
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import argparse
import base64
import functools
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
from urllib.request import build_opener, ProxyHandler, Request

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost:8766"
API = "http://127.0.0.1:55821"
PROJECT = "monshinydex-qualif-local"
PROD_ORIGIN = "https://aokaza954.github.io/MonShinyDex/"
PROD_API = "https://rkxjovarsezfugsoonkg.supabase.co"
CLIENT_RE = re.compile(r"[a-z0-9-]+\.apps\.googleusercontent\.com\Z", re.I)
CONFIG = """project_id = "monshinydex-qualif-local"

[api]
port = 55821
schemas = ["public"]

[db]
port = 55822
shadow_port = 55820
major_version = 17

[db.seed]
enabled = false

[studio]
enabled = false

[local_smtp]
enabled = false

[storage]
enabled = false

[realtime]
enabled = false

[analytics]
enabled = false

[edge_runtime]
enabled = false

[auth]
site_url = "http://localhost:8766"
additional_redirect_urls = ["http://localhost:8766/"]
enable_signup = true
enable_anonymous_sign_ins = false

[auth.email]
enabled = false

[auth.external.google]
enabled = true
client_id = "env(DEX_TEST_GOOGLE_CLIENT_ID)"
secret = "env(DEX_TEST_GOOGLE_CLIENT_SECRET)"
skip_nonce_check = false
"""
FIXTURE = {
    "catches": [
        {"id": "testlegacy", "sp": 25, "game": "Diamant / Perle / Platine",
         "method": "Rencontres", "n": 123, "date": "2026-12-10", "notes": "Fiche fictive"},
        {"id": "testexact", "sp": 152, "game": "SoulSilver",
         "method": "Reset", "n": 83, "date": "2026-12-11"},
    ],
    "hunts": [{"id": "testhunt", "sp": 25, "game": "HeartGold / SoulSilver",
               "method": "Rencontres", "n": 58, "time": 0}],
    "journal": [], "albums": [], "wish": [],
}


def replace_one(source, pattern, replacement):
    new, count = re.subn(pattern, lambda _: replacement, source, flags=re.M)
    if count != 1:
        raise ValueError(f"Structure de la branche inattendue : {pattern}")
    return new


def source_google_id():
    return re.search(r"^const clientId='([^']+)'$", (ROOT / "dex.js").read_text(
        encoding="utf-8"), re.M)[1]


def validate_client_id(client_id):
    if not CLIENT_RE.fullmatch(client_id) or client_id == source_google_id():
        raise ValueError("Il faut un ID de client Web Google dédié aux tests, pas celui de production.")


def local_public_key(status):
    url = status.get("API_URL", "").rstrip("/")
    if url not in (API, API.replace("127.0.0.1", "localhost")):
        raise ValueError("Adresse Supabase inattendue : seule l’API locale sur le port 55821 est autorisée.")
    key = status.get("PUBLISHABLE_KEY") or status.get("ANON_KEY", "")
    if re.fullmatch(r"sb_publishable_[a-zA-Z0-9_-]+", key):
        return key
    try:
        _, body, _ = key.split(".")
        claims = json.loads(base64.urlsafe_b64decode(body + "=" * (-len(body) % 4)))
        if claims.get("role") == "anon" and re.fullmatch(r"[a-zA-Z0-9_.-]+", key):
            return key
    except (ValueError, TypeError):
        pass
    raise ValueError("Clé locale publique/anon introuvable. Aucune clé privilégiée n’est acceptée.")


def prepare_backend(path):
    migrations = path / "supabase" / "migrations"
    migrations.mkdir(parents=True, exist_ok=True)
    (path / "supabase" / "config.toml").write_text(CONFIG, encoding="utf-8")
    for number, name in enumerate(("rivals", "race-battle"), 1):
        content = (ROOT / "supabase" / f"{name}.sql").read_text(encoding="utf-8").strip()
        begin, end = "begin;\n", "\ncommit;"
        if not (content.startswith(begin) and content.endswith(end)):
            raise ValueError(f"Limites de la migration inattendues : {name}")
        migration = migrations / ("2026121600000" + str(number) + "_" + name.replace("-", "_") + ".sql")
        migration.write_text(content[len(begin):-len(end)] + "\n", encoding="utf-8")


def backend_health(public_key):
    # No proxy for localhost: never send even a local key to another host.
    opener = build_opener(ProxyHandler({}))
    for endpoint in ("/auth/v1/settings", "/rest/v1/"):
        request = Request(API + endpoint, headers={"apikey": public_key})
        with opener.open(request, timeout=5) as response:
            if endpoint.endswith("settings") and not json.load(response).get("external", {}).get("google"):
                raise ValueError("Le fournisseur Google n’est pas actif dans le Supabase de test.")


def build_site(target, client_id, public_key):
    validate_client_id(client_id)
    files = json.loads((ROOT / "version.json").read_text(encoding="utf-8"))
    for rel in {str(Path(x.split("?")[0])) for x in files} | {"build-version.py", "sw.js"}:
        src = ROOT / rel
        dst = target / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dst)

    rivals = target / "rivals.js"
    content = rivals.read_text(encoding="utf-8")
    content = replace_one(content, r"^const server='[^']+'$", f"const server={json.dumps(API)}")
    content = replace_one(content, r"^const key='[^']+'$", f"const key={json.dumps(public_key)}")
    if content.count(PROD_ORIGIN) != 2:
        raise ValueError("Liens de connexion ou d’invitation à vérifier.")
    rivals.write_text(content.replace(PROD_ORIGIN, ORIGIN + "/"), encoding="utf-8")
    dex = target / "dex.js"
    dex.write_text(replace_one(dex.read_text(encoding="utf-8"), r"^const clientId='[^']+'$",
                               f"const clientId={json.dumps(client_id)}"), encoding="utf-8")
    versioner = target / "build-version.py"
    source = versioner.read_text(encoding="utf-8")
    if source.count(PROD_API) != 1:
        raise ValueError("Politique réseau de la branche à vérifier.")
    versioner.write_text(source.replace(PROD_API, API), encoding="utf-8")
    index = target / "index.html"
    source = index.read_text(encoding="utf-8")
    notice = ('<div role="status" style="padding:8px 16px;background:#573516;color:white">'
              'MONSHINYDEX TEST · Comptes et données fictifs uniquement. '
              '<a href="./collection-test.json" download style="color:white">Collection de test</a></div>')
    index.write_text(replace_one(source, r"<body>", "<body>\n" + notice), encoding="utf-8")
    (target / "collection-test.json").write_text(json.dumps(FIXTURE, ensure_ascii=False, indent=2),
                                                  encoding="utf-8")
    subprocess.run([sys.executable, str(versioner)], check=True)
    versioner.unlink()
    for path in target.rglob("*"):
        if path.suffix in (".html", ".js", ".json"):
            content = path.read_text(encoding="utf-8")
            if any(value in content for value in (PROD_API, PROD_ORIGIN, source_google_id())):
                raise ValueError(f"Une référence de production subsiste dans {path.name}. Arrêt.")


class LocalHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("Cross-Origin-Opener-Policy", "same-origin-allow-popups")
        self.send_header("X-Robots-Tag", "noindex")
        super().end_headers()

    def do_GET(self):
        if self.headers.get("Host", "").lower() != "localhost:8766":
            self.send_error(421, "Utiliser http://localhost:8766/")
            return
        super().do_GET()

    def do_HEAD(self):
        if self.headers.get("Host", "").lower() != "localhost:8766":
            self.send_error(421, "Utiliser http://localhost:8766/")
            return
        super().do_HEAD()

    def list_directory(self, path):
        return self.send_error(404)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--stop", action="store_true", help="Arrête seulement le Supabase local de test.")
    args = parser.parse_args()
    base = Path.home() / ".monshinydex-qualif-local"
    cli = shutil.which("supabase")
    if not cli:
        raise ValueError("Installe la CLI Supabase et démarre Docker Desktop (voir le guide).")
    if args.stop:
        if (base / "supabase" / "config.toml").is_file():
            subprocess.run([cli, "stop", "--project-id", PROJECT], cwd=base, check=True)
        else:
            print("Aucun environnement de test local configuré.")
        return
    client_id = os.environ.get("DEX_TEST_GOOGLE_CLIENT_ID") or input("ID public du client Google de test : ").strip()
    validate_client_id(client_id)
    secret = os.environ.get("DEX_TEST_GOOGLE_CLIENT_SECRET") or getpass("Secret du client Google de test (saisie masquée) : ")
    if not secret.strip():
        raise ValueError("Secret du client Google requis mais absent.")
    env = {**os.environ, "DEX_TEST_GOOGLE_CLIENT_ID": client_id, "DEX_TEST_GOOGLE_CLIENT_SECRET": secret}
    prepare_backend(base)
    print("Démarrage du Supabase local de test ; le premier démarrage télécharge les images Docker.", flush=True)
    status = json.loads(subprocess.run([cli, "start", "-o", "json"], check=True, text=True,
                                       stdout=subprocess.PIPE, cwd=base, env=env).stdout)
    key = local_public_key(status)
    backend_health(key)
    with tempfile.TemporaryDirectory(prefix="monshinydex-qualif-") as directory:
        build_site(Path(directory), client_id, key)
        handler = functools.partial(LocalHandler, directory=directory)
        with ThreadingHTTPServer(("127.0.0.1", 8766), handler) as server:
            print(f"MonShinyDex TEST : {ORIGIN}/ · Ctrl+C ferme la page de test.", flush=True)
            server.serve_forever()


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("Site de test arrêté. Lance --stop pour arrêter aussi la base locale.")
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        sys.exit(f"Préproduction : {error}")
