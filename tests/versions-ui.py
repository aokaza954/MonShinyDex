"""Smoke tests on a real HTTP origin, using only synthetic capture/backup data.

Run: python build-version.py && python tests/versions-ui.py
Requires Playwright for Python. Set CHROMIUM_EXECUTABLE for a system binary.
"""
import base64
import functools
import http.server
import json
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright, expect

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

ROOT = Path(__file__).resolve().parents[1]
handler = functools.partial(QuietHandler, directory=ROOT)
fixtures = dict(catches=[
    dict(id="legacy", sp=25, nick="Pika groupe", game="HeartGold / SoulSilver", notes="À conserver", n=123),
    dict(id="ss", sp=152, game="SoulSilver", n=43),
], hunts=[], albums=[dict(title="Johto historique", game="HeartGold / SoulSilver", ids=[25, 152])], journal=[], wish=[])
image = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRygAAAAASUVORK5CYII=")
fixture_json = json.dumps(fixtures, ensure_ascii=False)

with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/"
    executable = os.getenv("CHROMIUM_EXECUTABLE")
    browser = pw.chromium.launch(executable_path=executable, args=["--no-sandbox"])
    context = browser.new_context(accept_downloads=True)
    context.route("https://raw.githubusercontent.com/**", lambda route: route.fulfill(
        status=200, body=image, content_type="image/png", headers={"Access-Control-Allow-Origin":"*"}))
    context.route("https://accounts.google.com/**", lambda route: route.abort())
    # Inject once; subsequent reloads must load what the app actually persisted.
    context.add_init_script(f"""if (!sessionStorage.seeded) {{
      localStorage.setItem('monshinydex.v1', {json.dumps(fixture_json)});
      sessionStorage.seeded='1';
    }}""")
    page = context.new_page()
    errors = []
    page.set_default_timeout(5000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: print(msg.text, flush=True) if msg.type == 'error' else None)
    page.on("dialog", lambda dialog: dialog.accept())
    page.goto(url)
    page.locator('#patchnotes[open] button').first.click()
    expect(page.locator("#nav [data-v=vit]")).to_be_visible()

    page.evaluate("catchForm(S.catches.find(c=>c.id==='legacy'))")
    game = page.locator("#dlg select[name=game]")
    expect(game).to_have_value("HeartGold / SoulSilver")
    assert game.locator("optgroup[label='Nintendo DS'] option").all_text_contents() == [
        "Diamant","Perle","Platine","HeartGold","SoulSilver","Noir","Blanc","Noir 2","Blanc 2"]
    page.locator("#dlg input[name=nick]").fill("Pika gardé")
    page.locator("#dlg button.pri").click()
    assert page.evaluate("S.catches.find(c=>c.id==='legacy').game") == "HeartGold / SoulSilver"

    page.locator("#nav [data-v=vit]").click()
    page.locator("#vitFilterToggle").click()
    page.locator("#vitFilters select[data-f=game]").select_option("HeartGold")
    expect(page.locator("#vitResults")).to_have_text("0 capture")
    page.locator("#vitFilters select[data-f=game]").select_option("HeartGold / SoulSilver")
    expect(page.locator("#vitResults")).to_have_text("2 captures")

    page.evaluate("catchForm(S.catches.find(c=>c.id==='legacy'))")
    game.select_option("HeartGold")
    page.locator("#dlg button.pri").click()
    assert page.evaluate("S.catches.find(c=>c.id==='legacy').notes") == "À conserver"
    assert page.evaluate("S.catches.find(c=>c.id==='legacy').n") == 123
    expect(page.locator("#vitResults")).to_have_text("2 captures")
    page.locator("#vitFilters select[data-f=game]").select_option("HeartGold")
    expect(page.locator("#vitResults")).to_have_text("1 capture")
    page.locator("#nav [data-v=albums]").click()
    expect(page.locator(".goal progress")).to_have_attribute("value", "2")
    page.locator(".goal [data-album]").click()
    expect(page.locator("#dlg select[name=scope]")).to_have_value("HeartGold / SoulSilver")
    page.evaluate("dlg.close()")

    page.evaluate("huntForm(152)")
    expect(page.locator("#dlg select[name=game] option[value='HeartGold / SoulSilver']")).to_have_count(0)
    page.locator("#dlg select[name=game]").select_option("Blanc 2")
    page.locator("#dlg button.pri").first.click()
    assert page.evaluate("S.hunts[0].game") == "Blanc 2"
    assert page.evaluate("S.catches[0].game") == "SoulSilver"
    page.reload()
    assert page.evaluate("S.hunts[0].game") == "Blanc 2"
    assert page.evaluate("S.catches.find(c=>c.id==='legacy').game") == "HeartGold"

    # Drive and local JSON restore share clean()/restore(); no live account is contacted.
    page.evaluate("restore(window.structuredClone(snapshot()),true)")
    assert page.evaluate("S.hunts[0].game") == "Blanc 2"
    page.evaluate(f"restore({fixture_json})")
    assert page.evaluate("S.catches.find(c=>c.id==='legacy').game") == "HeartGold / SoulSilver"
    assert page.evaluate("S.albums[0].game") == "HeartGold / SoulSilver"

    print('Formulaires et restauration vérifiés', flush=True)
    page.wait_for_function("Boolean(navigator.serviceWorker.controller)", timeout=10000)
    for game, basename in (("Perle", "Perle"), ("Perle Scintillante", "Perle_Scintillante"), ("HeartGold", "HeartGold"), ("SoulSilver", "Soulsilver")):
        path = page.evaluate("game=>gameSigilPath(game)", game)
        assert path.endswith("/"+basename+".png")
        assert page.evaluate("(async path=> Boolean(await caches.match(path)))",path)
    assert page.evaluate("gameSigilPath('HeartGold / SoulSilver')") == ""
    assert page.evaluate("gameSigilPath('Pokémon XD')") == ""
    context.set_offline(True)
    page.reload()
    expect(page.locator("#nav [data-v=visual]")).to_be_visible()
    assert page.evaluate("fetch(gameSigilPath('Perle')).then(r=>r.ok)")
    assert not errors, errors
    print("Capture, filtres, objectif, shasse, restauration et PWA hors ligne : OK")
