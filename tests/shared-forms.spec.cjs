const {test}=require('node:test'),assert=require('node:assert/strict')
const {chromium}=require('playwright'),fs=require('node:fs/promises'),path=require('node:path')
const score=(pokemon,n,form)=>({pokemon,gen:4,game:'Platine',method:'Rencontres',n,date:'2026-12-10',...(form?{form}:{})})
const basic=[score('Sancoki',10),score('Tritosor',20)]
const captures=basic.map((s,i)=>({...s,id:'cap'+i,sp:422+i,form:'Mer Orient',nick:'Privé',notes:'privé',pid:'1'}))
test('Deux rivaux : formes réellement partagées, confidentialité, PNG/PSD et révocation',{skip:!process.env.BASE_URL},async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
 const shared={alice:[],bob:structuredClone(basic)},errors=[],sent=[],requests=[]
 const profile=who=>{const other=who==='alice'?'bob':'alice';return {code:who,name:who,duels:[{id:'duel-1',name:other,accepted:true,mine:shared[who],other:shared[other]}]}}
 async function account(who,width){
  const ctx=await b.newContext({viewport:{width,height:900},serviceWorkers:'block'}),p=await ctx.newPage()
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',async d=>{errors.push(d.message());await d.dismiss()})
  await ctx.route('https://**',r=>r.abort())
  await ctx.route('https://raw.githubusercontent.com/PokeAPI/sprites/**',r=>{requests.push(r.request().url());return r.fulfill({path:path.join(__dirname,'../icon-180.png'),contentType:'image/png',headers:{'access-control-allow-origin':'*'}})})
  await ctx.route('**/rest/v1/rpc/**',async r=>{
   const args=r.request().postDataJSON()
   let data={rooms:[]}
   if(r.request().url().endsWith('/dex_rivals')){
    if(args.op==='share'){shared[who]=structuredClone(args.scores);sent.push({who,scores:args.scores})}
    data=profile(who)
   }
   await r.fulfill({json:data,headers:{'access-control-allow-origin':'*'}})
  })
  await p.addInitScript(({who,catches})=>{
   const original=window.fetch;window.fetch=(wanted,init)=>{const u=new URL(wanted,location.href);return original(u.hostname.endsWith('.supabase.co')?u.pathname+u.search:wanted,init)}
   localStorage.setItem('monshinydex.v1.patchnotes','9999')
   if(sessionStorage.seeded)return
   localStorage.setItem('monshinydex.v1',JSON.stringify({catches,hunts:[],albums:[],journal:[],wish:[]}))
   localStorage.setItem('monshinydex.rival.session',JSON.stringify({id:'s',session:'fake-'+who,refreshToken:'fake-z',expiresAt:Date.now()+3600000}))
   sessionStorage.seeded='1'
  },{who,catches:who==='bob'?captures:[]})
  await p.goto(process.env.BASE_URL);await p.locator(width<650?'#mobileNav [data-rivals]':'#nav [data-rivals]').click()
  await p.locator('#duoRival').waitFor()
  return p
 }
 const tile=(p,id)=>p.locator('#livingList [data-species="'+id+'"]')
 const src=async(p,id)=>await tile(p,id).locator('img').getAttribute('src')
 try{
  const a=await account('alice',1440),bob=await account('bob',390)
  await a.locator('[data-duo-mode=living]').click()
  assert.match(await tile(a,422).textContent(),/Forme non précisée/)
  assert.equal(await tile(a,422).locator('img').count(),0)
  assert.equal(await tile(a,423).locator('img').count(),0)
  assert.match(await a.locator('.living-progress strong').innerText(),/2\s*\/\s*1025/)
  await tile(a,422).click();await a.locator('.rival-capture-column .capture-portrait [aria-label="Forme non précisée"]').waitFor()
  await a.locator('#dlg [data-a=close]').click()
  assert.equal(sent.length,0,'no automatic disclosure')
  // Explicit manual permission for form only; the historic scores remain selected.
  await bob.locator('#duoPublish').click()
  assert.equal(await bob.locator('#shareForms').isChecked(),false)
  assert.equal(await bob.locator('#shareDetails').isChecked(),false)
  await bob.locator('#shareForms').check()
  await bob.locator('#allScores').click()
  await bob.locator('#publish').click()
  assert.match(await bob.locator('.share-preview').innerText(),/forme\(s\) envoyée/)
  await bob.locator('#previewConfirm').click()
  await bob.waitForFunction(()=>!document.querySelector('#dlg').open)
  assert.deepEqual(shared.bob,basic.map(s=>({...s,form:'Mer Orient'})))
  await a.locator('#reload').click();await a.waitForFunction(()=>document.querySelector('#livingList [data-species="422"] img')?.src.includes('422-east.png'))
  assert.match(await src(a,423),/423-east\.png$/)
  assert.match(await tile(a,422).textContent(),/Mer Orient/)
  await bob.locator('[data-duo-mode=living]').click()
  assert.equal(await src(bob,422),await src(a,422));assert.equal(await src(bob,423),await src(a,423))
  assert.equal(await bob.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  // Grouped and split: old unshared forms do not credit the other variant.
  await a.locator('#livingSearch').fill('422')
  await a.locator('#livingForms').selectOption('split')
  assert.equal(await tile(a,422).count(),1)
  assert.match(await src(a,422),/422-east\.png$/)
  await a.locator('#livingInclude').check()
  assert.equal(await tile(a,422).count(),2)
  assert.match(await tile(a,422).filter({hasText:'Mer Occident'}).getAttribute('class'),/duo-none/)
  await a.locator('#livingInclude').uncheck();await a.locator('#livingForms').selectOption('grouped')
  await a.locator('#livingSearch').fill('')
  await a.locator('#livingExport').click()
  await a.waitForFunction(()=>!document.querySelector('#livingExportDownload').disabled)
  assert.equal(await a.locator('#livingExportStatus').textContent(),'Aperçu prêt.')
  assert.ok(requests.some(u=>u.endsWith('/422-east.png'))&&requests.some(u=>u.endsWith('/423-east.png')))
  const [png]=await Promise.all([a.waitForEvent('download'),a.locator('#livingExportDownload').click()])
  assert.equal((await fs.readFile(await png.path())).subarray(1,4).toString(),'PNG')
  const [psd]=await Promise.all([a.waitForEvent('download'),a.locator('#livingExportPsd').click()])
  assert.equal((await fs.readFile(await psd.path())).subarray(0,4).toString(),'8BPS')
  await a.locator('#dlg [data-a=close]').click()
  // Different forms on both accounts: same representative on both perspectives.
  shared.alice=[score('Sancoki',30,'Mer Occident')]
  for(const p of [a,bob]){await p.locator('#reload').click();await p.waitForFunction(()=>document.querySelector('#livingList [data-species="422"]')?.classList.contains('duo-both'))}
  assert.equal(await src(a,422),await src(bob,422));assert.match(await tile(a,422).textContent(),/Mer Occident · \+1/)
  // Auto-share form-only, then revoke without removing existing scores.
  await bob.locator('[data-duo-mode=compare]').click()
  await bob.locator('details.duo-share summary').click();await bob.locator('#shareChoose').click()
  await bob.locator('#shareForms').check();await bob.locator('#shareSave').click();await bob.locator('#previewConfirm').click()
  await bob.waitForTimeout(2000)
  assert.deepEqual(shared.bob,basic.map(s=>({...s,form:'Mer Orient'})))
  // A real capture form edit must update the rival automatically, without
  // a manual reload or any other private capture field.
  await bob.evaluate(()=>catchForm(S.catches.find(c=>c.id==='cap1')))
  await bob.locator('#dlg select[name=form]').selectOption('Mer Occident')
  await bob.locator('#dlg form button.pri').click()
  await a.waitForFunction(()=>document.querySelector('#livingList [data-species="423"] img')?.src.endsWith('/423.png'),null,{timeout:15000})
  assert.deepEqual(shared.bob,[{...basic[0],form:'Mer Orient'},{...basic[1],form:'Mer Occident'}])
  assert.match(await tile(a,423).textContent(),/Mer Occident/)
  await bob.locator('#duoPublish').click();await bob.locator('#shareForms').uncheck()
  await bob.locator('#shareSave').click();await bob.locator('#previewConfirm').click()
  await bob.waitForTimeout(2200)
  assert.deepEqual(shared.bob,basic)
  await a.locator('#reload').click();await a.waitForFunction(()=>document.querySelector('#livingList [data-species="423"]')?.textContent.includes('Forme non précisée'))
  assert.equal(await tile(a,423).locator('img').count(),0)
  await a.reload();await a.locator('#nav [data-rivals]').click();await tile(a,423).waitFor()
  assert.equal(await tile(a,423).locator('img').count(),0)
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})
