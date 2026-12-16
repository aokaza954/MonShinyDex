"""Verify the local-only build and real UI routing, with synthetic Google/Supabase responses."""
import functools
import importlib.util
import json
from pathlib import Path
import tempfile
import threading
import os
from playwright.sync_api import sync_playwright, expect

spec = importlib.util.spec_from_file_location("preprod", Path(__file__).parents[1] / "tools/preprod.py")
preprod = importlib.util.module_from_spec(spec)
assert spec.loader
spec.loader.exec_module(preprod)
client = "900000000000-monshinydex-qualif.apps.googleusercontent.com"
key = "sb_publishable_fictif"

for bad in [
    {"API_URL": preprod.PROD_API, "PUBLISHABLE_KEY": key},
    {"API_URL": preprod.API, "PUBLISHABLE_KEY": "sb_secret_fictif"},
    {"API_URL": preprod.API, "SERVICE_ROLE_KEY": "secret"},
]:
    try:
        preprod.local_public_key(bad)
    except ValueError:
        pass
    else:
        raise AssertionError("Une configuration non isolée a été acceptée")
assert preprod.local_public_key({"API_URL": preprod.API, "PUBLISHABLE_KEY": key}) == key
try:
    preprod.validate_client_id(preprod.source_google_id())
except ValueError:
    pass
else:
    raise AssertionError("Le client Google de production a été accepté")

with tempfile.TemporaryDirectory() as output, tempfile.TemporaryDirectory() as backend:
    preprod.prepare_backend(Path(backend))
    preprod.build_site(Path(output), client, key)
    handler = functools.partial(preprod.LocalHandler, directory=output)
    with preprod.ThreadingHTTPServer(("127.0.0.1", 8766), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"), args=["--no-sandbox"])
        context = browser.new_context(accept_downloads=True)
        requested = []
        context.on("request", lambda r: requested.append(r.url))
        context.route("https://raw.githubusercontent.com/**", lambda r: r.abort())
        context.route("https://accounts.google.com/**", lambda r: r.abort())
        auth_calls = []
        def auth_route(route):
            auth_calls.append(route.request.url)
            assert route.request.headers.get("apikey") == key
            if "/settings" in route.request.url:
                return route.fulfill(json={"external": {"google": True}}, headers={"Access-Control-Allow-Origin": "*"})
            if "/token?" in route.request.url:
                assert route.request.post_data_json.get("nonce")
                assert route.request.post_data_json["provider"] == "google"
            return route.fulfill(status=400, json={"message": "Test d’isolation"}, headers={"Access-Control-Allow-Origin": "*"})
        context.route(preprod.API + "/**", auth_route)
        context.add_init_script("""
        localStorage.setItem('monshinydex.v1.patchnotes','9999');
        window.google = {accounts:{
          id:{initialize(opts){window.googleMockOpts=opts},renderButton(el){
            const b=document.createElement('button');b.textContent='Compte fictif';
            b.onclick=()=>window.googleMockOpts.callback({credential:'fixture'});el.append(b)
          }},
          oauth2:{initTokenClient(opts){window.driveOpts=opts;return {requestAccessToken(){}}}}
        }};
        """)
        page = context.new_page()
        page.on("dialog", lambda d: d.accept())
        page.goto(preprod.ORIGIN)
        expect(page.get_by_text("MONSHINYDEX TEST", exact=False)).to_be_visible()
        with page.expect_download() as downloaded:
            page.get_by_role("link", name="Collection de test").click()
        fixture = json.loads(downloaded.value.path().read_text(encoding="utf-8"))
        page.locator("#nav [data-tool=backup]").click()
        with page.expect_file_chooser() as upload:
            page.get_by_role("button", name="Restaurer un JSON").click()
        upload.value.set_files({"name":"collection-test.json", "mimeType":"application/json",
                                "buffer":json.dumps(fixture).encode()})
        page.wait_for_function("() => S.catches.some(c=>c.id==='testlegacy')")
        assert page.evaluate("S.catches.find(c=>c.id==='testlegacy').game") == "Diamant / Perle / Platine"
        page.locator("#nav [data-rivals]").click()
        expect(page.get_by_role("button", name="Compte fictif")).to_be_visible()
        assert page.evaluate("window.googleMockOpts.client_id") == client
        page.get_by_role("button", name="Compte fictif").click()
        page.wait_for_function("() => !document.querySelector('#rivals button[disabled]')")
        assert any("/settings" in u for u in auth_calls)
        assert any("grant_type=id_token" in u for u in auth_calls)
        page.locator("#nav [data-tool=backup]").click()
        page.get_by_role("button", name="Connecter Google Drive").click()
        assert page.evaluate("driveOpts.client_id") == client
        assert page.evaluate("driveOpts.scope") == "https://www.googleapis.com/auth/drive.appdata"
        assert not any(u.startswith(preprod.PROD_API) or u.startswith(preprod.PROD_ORIGIN) for u in requested)
        browser.close()
        server.shutdown()
print("Préproduction : garde-fous, collection fictive, routes Rivalités locales et client Google séparé vérifiés.")
