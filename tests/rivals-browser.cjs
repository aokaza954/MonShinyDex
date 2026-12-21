// Chromium and local Postgres WASM; no real user, backend or OAuth session.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const {PGlite}=require('@electric-sql/pglite');
const root=path.resolve(__dirname,'..');
const shotDir=process.env.RIVAL_SHOTS;
const a='00000000-0000-0000-0000-000000000001',b='00000000-0000-0000-0000-000000000002',c='00000000-0000-0000-0000-000000000003';
const DPP='Diamant / Perle / Platine';
const score=(game,n)=>({pokemon:'Pikachu',gen:1,game,method:'Rencontres',n,date:'2026-12-10'});
const series=[score(DPP,20),score('Perle',50),score('Diamant',70),score('Autre',80)];
const payloads=[],pageErrors=[];
let db,chain=Promise.resolve(),server,browser;
async function rpc(user,name,args){
 const work=async()=>{
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[user||'']);
  const sql=name==='dex_rivals'?'select public.dex_rivals($1,$2,$3) as value':'select public.dex_race($1,$2,$3) as value';
  await db.exec('set role authenticated');try{return ((await db.query(sql,args)).rows[0]).value;}finally{await db.exec('reset role')}
 };
 const next=chain.then(work);chain=next.catch(()=>{});return next;
}
const call=(user,op,arg='',scores=[])=>rpc(user,'dex_rivals',[op,arg,JSON.stringify(scores)]);
const race=(user,op,arg='',payload={})=>rpc(user,'dex_race',[op,arg,JSON.stringify(payload)]);
(async()=>{
 db=new PGlite();
 await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $q$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $q$;`);
 for(const id of [a,b,c])await db.query('insert into auth.users values($1)',[id]);
 for(const f of ['rivals.sql','race-battle.sql'])await db.exec(await fs.readFile(path.join(root,'supabase',f),'utf8'));
 const A=await call(a,'profile','Alice'), B=await call(b,'profile','Bob');await call(c,'profile','Cam');
 await call(a,'invite',B.code);const pending=(await call(b,'list')).duels[0];assert.equal(pending.accepted,false);
 await assert.rejects(call(a,'share',pending.id,series),/indisponible/);
 const id=(await call(b,'accept',pending.id)).duels[0].id;
 await call(a,'share',id,series);await call(b,'share',id,[score('Perle',60),score('Platine',100)]);
 assert.deepEqual((await call(b,'list')).duels[0].other,series);
 await assert.rejects(call(c,'share',id,[]),/indisponible/);
 const ticket=(await call(b,'new_link')).ticket;await call(c,'redeem',ticket);
 await assert.rejects(call(a,'redeem',ticket),/déjà utilisé/);
 for(const f of ['rivals.sql','race-battle.sql'])await db.exec(await fs.readFile(path.join(root,'supabase',f),'utf8'));
 assert.deepEqual((await call(b,'list')).duels.find(d=>d.name==='Alice').other,series);
 await db.exec('set role authenticated');
 try{await assert.rejects(db.query('select * from dex_private.duels'),/permission denied/);await assert.rejects(db.query('select * from dex_private.race_members'),/permission denied/)}finally{await db.exec('reset role')}
 console.log('SQL local: invitation code et lien, acceptation, scores exacts/historiques, isolation des comptes OK');

 server=http.createServer(async(req,res)=>{
  try{
   const u=new URL(req.url,'http://localhost');
   if(u.pathname.startsWith('/rest/v1/rpc/')){
    const parts=[];for await(const data of req)parts.push(data);
    const body=JSON.parse(Buffer.concat(parts));payloads.push(body);
    const name=u.pathname.split('/').pop();const who=req.headers.authorization==='Bearer fake-a'?a:b;
    const args=name==='dex_rivals'?[body.op,body.argument||'',JSON.stringify(body.scores||[])]:[body.operation,body.argument||'',JSON.stringify(body.payload||{})];
    try{const json=await rpc(who,name,args);res.setHeader('content-type','application/json');return res.end(JSON.stringify(json))}
    catch(error){return res.writeHead(400,{'content-type':'application/json'}).end(JSON.stringify({message:error.message}))}
   }
   const f=path.join(root,u.pathname==='/'?'index.html':u.pathname.slice(1));
   if(!f.startsWith(root+'/'))throw Error();
   const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};
   const bytes=await fs.readFile(f);res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');res.end(bytes);
  }catch{res.writeHead(404).end()}
 });await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const fixture={catches:[...series.map((s,i)=>({...s,id:'cap'+i,sp:25,game:i===3?'':s.game,notes:'interne',pid:'1',pin:i===0})),{id:'secret',sp:133,game:'HeartGold',n:10,nick:'Privé',notes:'secret'}],hunts:[],albums:[],journal:[],wish:[]};
 browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 const ctx=await browser.newContext({serviceWorkers:'block'});const page=await ctx.newPage();page.setDefaultTimeout(5000);
 page.on('pageerror',e=>pageErrors.push(e.message));page.on('dialog',d=>{pageErrors.push(d.message());d.dismiss()});
 await ctx.route('https://**',route=>route.abort());
 await page.addInitScript(f=>{
  const ownFetch=window.fetch;window.fetch=(wanted,init)=>{
   const u=new URL(wanted,location.href);
   return ownFetch(u.hostname.endsWith('.supabase.co')?u.pathname+u.search:wanted,init);
  };
  if(sessionStorage.seeded)return;
  localStorage.setItem('monshinydex.v1',JSON.stringify(f));
  localStorage.setItem('monshinydex.v1.patchnotes','9999');
  localStorage.setItem('monshinydex.rival.session',JSON.stringify({id:'s',session:'fake-a',refreshToken:'fake-z',expiresAt:Date.now()+3600000}));
  sessionStorage.seeded='1';
 },fixture);
 await page.goto(url);await page.locator('#nav [data-rivals]').click();
 const duel=page.locator('[data-duel]').first();
 await page.locator('#duoSearch').fill('Évoli');
 assert.equal(await page.locator('#duoList [data-species="133"]').count(),0);
 await page.locator('[data-view=full]').click();
 assert.match(await page.locator('#duoList [data-species="133"]').getAttribute('class'),/duo-me/);
 await page.reload();await page.locator('#nav [data-rivals]').click();
 await page.waitForSelector('[data-view=full][aria-pressed=true]');
 await page.locator('[data-view=shared]').click();
 await page.locator('#duoSearch').fill('Pikachu');
 assert.match(await page.locator('#duoList [data-species="25"]').textContent(),/Moi ×4/);
 await page.locator('#duoSearch').fill('');
 console.log('Dex partagé par défaut, données privées séparées, vue mémorisée et doublons OK');
 // Confirmed scores only, even when the comparison is on the full local Dex.
 const livingA=[...series,{pokemon:'Électrode',game:'Légendes Pokémon : Arceus',n:10,form:'Hisui'},{pokemon:'Noctali',game:'HeartGold',n:20},{pokemon:'Zarbi',game:'HeartGold',n:30}];
 const livingB=[score('Perle',60),score('Platine',100),{pokemon:'Électrode',game:'HeartGold',n:7,form:'Standard'},{pokemon:'Ho-Oh',game:'HeartGold',n:30}];
 await call(a,'share',id,livingA);await call(b,'share',id,livingB);
 await page.locator('#reload').click();await page.waitForFunction(()=>document.querySelector('#duoScore')?.textContent.includes('4'));
 await page.locator('[data-view=full]').click();
 await page.locator('[data-duo-mode=living]').click();
 await page.locator('#livingGens [data-living-gen="1"]').click();
 await page.locator('#livingGens [data-living-gen="2"]').click();
 assert.match(await page.locator('.living-progress strong').textContent(),/5\s*\/\s*251/);
 assert.deepEqual(await page.locator('.living-stats strong').allTextContents(),['2','1','2','246']);
 assert.equal(await page.locator('#livingList [data-species="133"]').count(),0);
 assert.match(await page.locator('#livingList [data-species="25"]').textContent(),/Moi ×4/);
 await page.setViewportSize({width:320,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.setViewportSize({width:1200,height:900});
 await ctx.route('https://raw.githubusercontent.com/PokeAPI/sprites/**',route=>route.fulfill({path:path.join(root,'icon-180.png'),contentType:'image/png',headers:{'access-control-allow-origin':'*'}}));
 await page.locator('#livingExport').click();
 await page.locator('#livingExportDownload').waitFor();
 await page.waitForFunction(()=>!document.querySelector('#livingExportDownload')?.disabled);
 const png=await page.evaluate(()=>document.querySelector('#livingExportCanvas').toDataURL());
 assert.ok(png.startsWith('data:image/png;base64,'));
 const dlPromise=page.waitForEvent('download');await page.locator('#livingExportDownload').click();const dl=await dlPromise;
 assert.equal(dl.suggestedFilename(),'MonShinyDex-Living-Dex-1.png');
 assert.equal(await page.locator('#livingExportStatus').textContent(),'Aperçu prêt.');
 await page.locator('#dlg [data-a=close]').click();
 await page.locator('#livingInclude').check();
 await page.locator('#livingExport').click();
 assert.equal(await page.locator('#livingExportPage option').count(),6);
 await page.locator('#livingExportPage').selectOption('4');
 await page.waitForFunction(()=>!document.querySelector('#livingExportDownload')?.disabled);
 const dlLastPromise=page.waitForEvent('download');await page.locator('#livingExportDownload').click();const dlLast=await dlLastPromise;
 assert.equal(dlLast.suggestedFilename(),'MonShinyDex-Living-Dex-5.png');
 await page.locator('#livingExportOrientation').selectOption('landscape');
 assert.equal(await page.locator('#livingExportPage option').count(),4,'251 espèces : 3 pages paysage et intégral');
 assert.equal(await page.locator('#livingExportPage').inputValue(),'2');
 await page.waitForFunction(()=>!document.querySelector('#livingExportDownload')?.disabled);
 const wideDlPromise=page.waitForEvent('download');await page.locator('#livingExportDownload').click();const wideDl=await wideDlPromise;
 assert.equal(wideDl.suggestedFilename(),'MonShinyDex-Living-Dex-3-Paysage.png');
 const wideBytes=await fs.readFile(await wideDl.path());assert.equal(wideBytes.readUInt32BE(16),2724);assert.equal(wideBytes.readUInt32BE(20),1716);

 await page.locator('#dlg [data-a=close]').click();
 await page.locator('#livingSearch').fill('Évoli');
 assert.match(await page.locator('#livingList [data-species="133"]').getAttribute('class'),/duo-none/);
 await page.locator('#livingMissing').click();
 assert.equal(await page.locator('#livingMissing').getAttribute('aria-pressed'),'true');
 await page.locator('#livingSearch').fill('Pikachu');
 assert.equal(await page.locator('#livingList [data-species="25"]').count(),0);
 await page.locator('#livingMissing').click();await page.locator('#livingForms').selectOption('split');
 await page.locator('#livingSearch').fill('Électrode');
 const electrode=page.locator('#livingList [data-species="101"]');
 assert.equal(await electrode.count(),2);
 assert.equal(await electrode.filter({hasText:'Hisui'}).evaluate(e=>e.classList.contains('duo-me')),true);
 assert.equal(await electrode.filter({hasText:'Kanto'}).evaluate(e=>e.classList.contains('duo-rival')),true);
 await page.locator('#livingSearch').fill('Zarbi');
 assert.equal(await page.locator('#livingList .duo-me').count(),1);
 assert.match(await page.locator('#livingList .duo-me').textContent(),/Forme non précisée/);
 assert.match(await page.locator('#livingUncertain').textContent(),/hors progression/);
 // Independent per-rival filters survive reload; local captures are not submitted.
 await page.reload();await page.locator('#nav [data-rivals]').click();
 await page.waitForSelector('#livingForms');
 assert.equal(await page.locator('#livingForms').inputValue(),'split');
 assert.equal(await page.locator('#livingInclude').isChecked(),true);
 assert.equal(await page.locator('#livingSearch').inputValue(),'Zarbi');
 assert.equal(await page.locator('#livingGens [aria-pressed=true]').count(),2);
 assert.deepEqual((await call(a,'list')).duels[0].mine,livingA);
 // Restore fixture exactly for other scenarios.
 await call(a,'share',id,series);await call(b,'share',id,[score('Perle',60),score('Platine',100)]);
 await page.locator('#reload').click();await page.waitForFunction(()=>document.querySelector('#livingSummary')?.textContent.includes('0 /'));
 await page.locator('[data-duo-mode=compare]').click();
 await page.locator('[data-view=shared]').click();
 await page.locator('#duoSearch').fill('');
 console.log('Living Dex: union, générations cumulées, formes confirmées, forme inconnue, recherche, non-partagés, persistance et confidentialité OK');


 await duel.locator('button[value=compare]').click();
 const games=await page.locator('#ranking tbody small').allTextContents();
 assert.deepEqual(games,[DPP,'Perle','Diamant','Autre','Platine']);
 assert.equal(await page.locator('#ranking tbody tr').filter({hasText:'Perle'}).filter({hasText:'★ 50'}).count(),1);
 await page.locator('#comparison [data-filter=game]').selectOption('Diamant');
 assert.deepEqual(await page.locator('#ranking tbody small').allTextContents(),['Diamant']);
 await duel.locator('button[value=share]').click();
 assert.equal(await page.locator('#picks input:checked').count(),4,'represelect old current versions');
 await page.locator('#shareBack').click();
 await page.evaluate(()=>{catchForm(S.catches.find(x=>x.id==='cap0'));});
 await page.locator('#dlg select[name=game]').selectOption('Platine');
 await page.locator('#dlg button.pri').click();
 await duel.locator('button[value=share]').click();
 const refined=page.locator('#picks label').filter({hasText:' · Platine ·'});
 assert.equal(await refined.locator('input').isChecked(),false);
 assert.equal((await call(a,'list')).duels[0].mine[0].game,DPP);
 const retained=page.locator('#picks label').filter({hasText:'Déjà partagé'});
 assert.equal(await retained.locator('input').isChecked(),true);
 await page.locator('#publish').click();
 await page.locator('#previewConfirm').click();
 await page.waitForFunction(()=>!dlg.open);
 assert.deepEqual((await call(a,'list')).duels[0].mine.slice().sort((x,y)=>x.n-y.n),series);
 await duel.locator('button[value=share]').click();
 await retained.locator('input').uncheck();
 await refined.locator('input').check();
 await page.locator('#publish').click();
 await page.locator('#previewConfirm').click();
 await page.waitForFunction(()=>!dlg.open);
 const after=(await call(a,'list')).duels[0].mine;
 assert.equal(after.filter(s=>s.n===20).length,1);
 assert.equal(after.find(s=>s.n===20).game,'Platine');
 assert.equal(after.some(s=>s.notes||s.pid),false);
 console.log('Partage manuel : le score historique reste publié par défaut et peut être remplacé explicitement.');
 const racePanel=page.locator('#racePanel');
 await racePanel.locator('summary').click();
 const create=page.locator('#raceCreate'),join=page.locator('#raceJoin');
 assert.equal(await create.locator('[name=game]').inputValue(),'');
 assert.equal(await join.locator('[name=game]').inputValue(),'');
 await create.locator('[name=species]').selectOption('25');
 const before=payloads.filter(p=>p.operation==='create').length;
 await create.locator('button').click();
 assert.equal(payloads.filter(p=>p.operation==='create').length,before);
 await create.locator('[name=game]').selectOption('HeartGold');
 await create.locator('button').click();
 await page.waitForFunction(()=>S.hunts.some(h=>h.game==='HeartGold'));
 const room=(await race(a,'list'))[0];const shared=await race(a,'read',room.id);
 assert.equal(payloads.find(p=>p.operation==='create').payload.game,'HeartGold');
 const other=await race(b,'join',shared.code,{game:'SoulSilver'});assert.equal(other.members.length,2);
 await assert.rejects(race(c,'read',room.id),/indisponible/);
 await page.locator('[data-race-action=inc]').click();
 await page.waitForFunction(()=>S.hunts[0].n===1);
 await page.waitForTimeout(1000);
 assert.equal((await race(b,'read',room.id)).members.find(m=>m.name==='Alice').state.count,1);
 if(!await racePanel.evaluate(e=>e.open))await racePanel.locator('summary').click();
 await join.locator('[name=code]').fill(shared.code);
 await join.locator('[name=game]').selectOption('SoulSilver');
 await join.locator('button').click();
 await page.waitForTimeout(600);
 assert.equal(await page.evaluate(()=>S.hunts[0].game),'HeartGold');
 console.log('Race: champs vides requis, sélection exacte, deux membres, compteur réel SQL, reliaison sans écrasement du jeu local OK');
 await page.locator('details.duo-share summary').click();
 await page.locator('#shareChoose').click();
 await page.locator('#shareList input[value=cap2]').uncheck();
 await page.locator('#shareList input[value=secret]').uncheck();
 await page.locator('#shareSave').click();
 await page.locator('#previewConfirm').click();
 await page.waitForTimeout(1900);
 let auto=(await call(a,'list')).duels[0].mine;
 assert.equal(auto.some(s=>s.game==='Platine'&&s.n===20),true);
 assert.equal(auto.some(s=>s.n===70),false);
 assert.equal(auto.some(s=>s.game==='Autre'&&s.n===80),true);
 assert.equal(auto.some(s=>s.notes||s.pid),false);
 await page.evaluate(()=>catchForm(S.catches.find(x=>x.id==='cap0')));
 await page.locator('#dlg select[name=game]').selectOption('Diamant');
 await page.locator('#dlg button.pri').click();
 await page.waitForTimeout(1900);
 auto=(await call(a,'list')).duels[0].mine;
 assert.equal(auto.some(s=>s.game==='Diamant'&&s.n===20),true);
 // Second authenticated account in a separate browser context, no real data.
 const mobile=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844}});
 const bob=await mobile.newPage();bob.setDefaultTimeout(10000);bob.on('pageerror',e=>pageErrors.push(e.message));
 await mobile.route('https://**',route=>route.abort());
 await bob.addInitScript(()=>{
  const original=window.fetch;window.fetch=(wanted,init)=>{const u=new URL(wanted,location.href);return original(u.hostname.endsWith('.supabase.co')?u.pathname+u.search:wanted,init)};
  if(sessionStorage.seeded)return;
  localStorage.setItem('monshinydex.v1',JSON.stringify({catches:[{id:'bobfav',sp:25,game:'SoulSilver',pin:true,n:8}],hunts:[],albums:[],journal:[],wish:[]}));
  localStorage.setItem('monshinydex.v1.patchnotes','9999');
  localStorage.setItem('monshinydex.rival.session',JSON.stringify({id:'s',session:'fake-b',refreshToken:'fake-z',expiresAt:Date.now()+3600000}));
  sessionStorage.seeded='1';
 });
 await bob.goto(url);await bob.locator('#mobileNav [data-rivals]').click();
 assert.equal(await bob.locator('#mobileNav [data-rivals]').getAttribute('aria-current'),'page');
 for(const width of [320,360,375,390,430]){
  await bob.setViewportSize({width,height:844});
  const nav=await bob.evaluate(()=>[...document.querySelectorAll('#mobileNav button')].map(b=>{
   const range=document.createRange();range.selectNodeContents(b.querySelector("span"));const lines=[...range.getClientRects()].filter(r=>r.width>0);
   return lines.length===1 && lines[0].width<=b.clientWidth+1&&b.getBoundingClientRect().height>=44
  }));
  assert.deepEqual(nav,[true,true,true,true,true],'mobile nav '+width);
 }
 await bob.setViewportSize({width:390,height:844});
 await bob.waitForFunction(()=>S.hunts.some(h=>h.game==='SoulSilver'));
 assert.equal(await bob.locator('#raceContent').textContent().then(x=>x.includes('HeartGold')),true);
 assert.equal(await bob.locator('.rival-favs').innerText(),'Favoris non partagés.');
 await page.locator('#favoriteToggle').click();
 await page.locator('#favoriteConfirm').click();
 await bob.waitForFunction(()=>document.querySelector('.rival-favs')?.textContent.includes('Pikachu'),{},{timeout:12000});
 const favorites=(await call(b,'list')).duels.find(d=>d.name==='Alice').otherFavorites;
 assert.deepEqual(favorites,[{pokemon:'Pikachu',game:'Diamant'}]);
 await page.evaluate(()=>{S.catches.find(c=>c.id==='cap0').pin=false;S.catches.find(c=>c.id==='secret').pin=true;save()});
 await bob.waitForFunction(()=>document.querySelector('.rival-favs')?.textContent.includes('Évoli'),{},{timeout:12000});
 assert.deepEqual((await call(b,'list')).duels.find(d=>d.name==='Alice').otherFavorites,[{pokemon:'Évoli',game:'HeartGold'}]);
 if(shotDir){await page.setViewportSize({width:1200,height:1000});await page.screenshot({path:path.join(shotDir,'Rivalites-apres-PC.png'),fullPage:true});await bob.screenshot({path:path.join(shotDir,'Rivalites-apres-Mobile.png'),fullPage:true})}
 assert.equal(await bob.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.locator('#favoriteToggle').click();await page.locator('#favoriteConfirm').click();
 await bob.waitForFunction(()=>document.querySelector('.rival-favs')?.textContent.includes('Favoris non partagés'),{},{timeout:12000});
 await bob.reload();await bob.locator('#mobileMore').click();await bob.locator('#nav [data-rivals]').click();await bob.waitForSelector('.rival-favs');
 assert.match(await bob.locator('.rival-favs').innerText(),/non partagés/);
 // A late update cannot undo revocation and cannot publish to an unrelated rival.
 await call(a,'favorites_update',id,[{pokemon:'Pikachu',game:'HeartGold',notes:'secret'}]);
 assert.equal((await call(b,'list')).duels.find(d=>d.name==='Alice').otherFavorites,null);
 await assert.rejects(call(c,'favorites_enable',id,[]),/indisponible/);
 const n=await bob.evaluate(()=>S.hunts.length);assert.equal(n,1);
 await mobile.setOffline(true);
 await bob.locator('[data-race-action=inc]').click();
 await bob.waitForTimeout(500);
 await mobile.setOffline(false);
 await bob.waitForTimeout(3500);
 assert.equal((await race(b,'read',room.id)).members.find(m=>m.mine).state.count,1);
 assert.equal(await bob.evaluate(()=>S.hunts.length),1);
 // Old grouped game on server remains unchanged and legacy room can acquire own game after a code-free resume.
 const legacy=await race(a,'create','',{species:25,method:'Rencontres',odds:8192});
 await race(b,'join',legacy.code);
 const legacyRead=await race(b,'read',legacy.id);assert.equal(legacyRead.members.find(m=>m.mine).game,null);
 const legacyUpdated=await race(b,'game',legacy.id,{game:'HeartGold / SoulSilver'});
 assert.equal(legacyUpdated.members.find(m=>m.mine).game,'HeartGold / SoulSilver');
 const countBefore=(await race(b,'read',room.id)).members.find(m=>m.mine);
 const stale=await race(b,'sync',room.id,{version:countBefore.version-1,phase:0,previous:0,count:0,seconds:0,running:false,history:[]});
 assert.equal(stale.accepted,false);assert.equal(stale.members.find(m=>m.mine).state.count,countBefore.state.count);
 // Malformed historical rows must not block removal.
 await call(c,'share',(await call(c,'list')).duels[0].id,[null,12,{pokemon:'Pikachu',game:'HeartGold / SoulSilver',n:'invalid'}]);
 assert.equal((await call(b,'list')).duels.length,2);
 await call(b,'remove',(await call(b,'list')).duels.find(d=>d.name==='Cam').id);
 assert.equal((await call(b,'list')).duels.length,1);
 console.log('Deux navigateurs : favoris opt-in, changement, retrait, rechargement, course reprise sans code, coupure et reprise, ancienne course groupée, retrait après score invalide OK');
 const finish=await race(a,'finish',room.id,{version:(await race(a,'read',room.id)).members.find(m=>m.mine).version,phase:0,previous:0,count:1,seconds:0,running:false,history:[]});
 assert.equal(finish.finished,true);
 assert.equal((await race(b,'read',room.id)).members.find(m=>m.winner).name,'Alice');
 console.log('Partage automatique: version corrigée transmise, exclusion respectée, inconnu conservé comme Autre, PID/notes non transmis. Fin de course SQL OK.');
 assert.deepEqual(pageErrors,[]);
})().catch(err=>{console.error(err);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();if(server)server.close();if(db)await db.close()});
