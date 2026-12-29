"""Régénérer version.json avant publication des ressources de la PWA."""
from hashlib import sha256
from pathlib import Path
import json
import re
import base64

root = Path(__file__).resolve().parent
# Recalculer les empreintes des scripts intégrés à chaque publication.
for page in ('index.html', 'profil.html'):
    path = root / page
    source = path.read_text(encoding='utf-8')
    inline = re.findall(r'<script>(.*?)</script>', source, re.S)
    allowed = ' '.join("'sha256-" + base64.b64encode(sha256(code.encode()).digest()).decode() + "'" for code in inline)
    policy = "default-src 'none'; base-uri 'none'; object-src 'none'; form-action 'none'; img-src https://raw.githubusercontent.com; style-src 'unsafe-inline'; script-src " + allowed
    if page == 'index.html':
        policy = policy.replace("style-src 'unsafe-inline'", "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/").replace('img-src ', "img-src 'self' blob: data: ")
        policy += " 'self' https://accounts.google.com/gsi/client https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js; frame-src https://accounts.google.com/gsi/; worker-src 'self'; manifest-src 'self'; connect-src 'self' https://accounts.google.com/gsi/ https://www.googleapis.com https://rkxjovarsezfugsoonkg.supabase.co"
    meta = '<meta http-equiv="Content-Security-Policy" content="' + policy + '">'
    source = re.sub(r'<meta http-equiv="Content-Security-Policy" content="[^"]*">', '', source)
    path.write_text(source.replace('<meta charset="utf-8">', '<meta charset="utf-8">' + meta, 1), encoding='utf-8')
html = (root / "index.html").read_text(encoding="utf-8")
assets = re.findall(r'(?:src|href)="(\./[^"$]+\.(?:js|css)(?:\?[^"$]*)?)"', html)
paths = ["./index.html", "./profil.html", "./wrapped.html", *assets, "./save-worker.js", "./psd-worker.js",
         "./manifest.webmanifest", "./icon.svg", "./icon-180.png", "./icon-192.png", "./icon-512.png"]
paths += ["./" + path.relative_to(root).as_posix() for path in sorted((root / "assets/game-sigles").glob("*.png"))]
hashes = {path: sha256((root / path.split("?")[0]).read_bytes()).hexdigest() for path in paths}
(root / "version.json").write_text(json.dumps(hashes, indent=2) + "\n", encoding="utf-8")
