"""Drive workflow with a browser, in-memory HTTP fixtures, and no real accounts."""
import functools,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
here=Path(__file__).resolve().parent
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_): pass
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=here.parent)) as s,sync_playwright() as pw:
 threading.Thread(target=s.serve_forever,daemon=True).start()
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
 context=browser.new_context()
 fixture=dict(catches=[dict(id='legacy',sp=25,game='Diamant / Perle / Platine',n=123,date='2026-12-10',notes='Témoin'),dict(id='exact',sp=152,game='SoulSilver',n=83,date='2026-12-11')],hunts=[],albums=[],journal=[],wish=[])
 context.add_init_script(f"""localStorage.setItem('monshinydex.v1',{json.dumps(json.dumps(fixture))});localStorage.setItem('monshinydex.v1.patchnotes','9999');
 window.google={{accounts:{{oauth2:{{initTokenClient:({{callback}})=>({{requestAccessToken:()=>callback({{access_token:'fictif'}})}})}}}}}};
 """)
 context.route('https://raw.githubusercontent.com/**',lambda r:r.abort())
 context.route('https://accounts.google.com/**',lambda r:r.abort())
 files=[]; copies={}; rejected=[]; requests=[]; expired=False
 def fulfill(route):
  req=route.request; url=req.url; method=req.method
  requests.append((method,url))
  assert req.headers.get('authorization')=='Bearer fictif'
  cors={'Access-Control-Allow-Origin':'*'}
  if expired:
   return route.fulfill(status=401,json={},headers=cors)
  if '/upload/' in url:
   parts=req.post_data.split(req.headers['content-type'].split('boundary=')[1])
   first=json.loads(parts[1].split('\r\n\r\n')[1].strip('\r\n- '))
   backup=json.loads(parts[2].split('\r\n\r\n')[1].strip('\r\n- '))
   f=dict(id=str(len(files)+1),createdTime='2026-12-12T10:01:00Z',name=first['name'])
   assert first['parents']==['appDataFolder']
   files.insert(0,f);copies[f['id']]=backup
   return route.fulfill(json=f,headers=cors)
  if '?alt=media' in url:
   return route.fulfill(json=copies[url.split('/files/')[1].split('?')[0]],headers=cors)
  return route.fulfill(json=dict(files=files),headers=cors)
 context.route('https://www.googleapis.com/**',fulfill)
 p=context.new_page();p.set_default_timeout(6000); p.on('pageerror',lambda e: rejected.append(str(e)))
 decision={'accept':True}; dialogs=[]
 def ondialog(d):
  dialogs.append(d.message)
  d.accept() if decision['accept'] else d.dismiss()
 p.on('dialog',ondialog)
 p.goto(f'http://127.0.0.1:{s.server_port}/')
 p.locator('#nav [data-tool=backup]').click()
 p.locator('#connect').click()
 expect(p.locator('#push')).to_be_visible()
 p.locator('#push').click()
 expect(p.locator('[data-copy="1"]')).to_be_visible()
 assert [x['game'] for x in copies['1']['catches']]==['Diamant / Perle / Platine','SoulSilver']
 p.evaluate("S.catches[0].game='Platine'")
 decision['accept']=False
 p.locator('[data-copy="1"]').click()
 p.wait_for_function('() => !busy')
 assert p.evaluate("S.catches[0].game")=='Platine'
 decision['accept']=True
 p.locator('[data-copy="1"]').click()
 p.wait_for_function('() => !busy')
 assert p.evaluate("S.catches.map(c=>c.game)") == ['Diamant / Perle / Platine','SoulSilver']
 p.locator('#nav [data-tool=backup]').click()
 p.locator('#auto').click()
 p.evaluate("S.catches[0].game='Perle'; scheduleSync()")
 expect(p.locator('[data-copy="2"]')).to_be_visible(timeout=12000)
 assert files[0]['name']=='MonShinyDex-auto.json'
 assert copies['2']['catches'][0]['game']=='Perle'
 expired=True
 p.locator('#push').click()
 expect(p.locator('#connect')).to_be_visible()
 assert p.evaluate("S.catches[0].game")=='Perle'
 assert not rejected,rejected
 assert any('Google Drive indisponible' in d for d in dialogs),dialogs
 print('Drive simulé : connexion, sauvegarde, refus de restauration, restauration, synchro et expiration du jeton OK.',flush=True)
 browser.close()
