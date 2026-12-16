let focusHuntId='',wakeScreen=null,wakePending=false
const previousClicks=new Map()
const mobileHuntOptions={wake:false,vibrate:false}
try{Object.assign(mobileHuntOptions,JSON.parse(localStorage.getItem(KEY+'.mobileHunt')||'{}'))}catch{}
function saveMobileHuntOptions(){
 try{localStorage.setItem(KEY+'.mobileHunt',JSON.stringify(mobileHuntOptions))}catch{}
}
function mobileWakeStatus(message){
 const status=$('#mobileWakeStatus')
 if(status)status.textContent=message
}
async function updateHuntWake(){
 const wanted=focusHuntId&&mobileHuntOptions.wake&&document.visibilityState==='visible'
 if(!wanted){
  const lock=wakeScreen
  wakeScreen=null
  if(lock)await lock.release().catch(()=>{})
  return
 }
 if(wakeScreen||wakePending)return
 if(!navigator.wakeLock){mobileWakeStatus('Le maintien de l’écran est indisponible sur ce navigateur.');return}
 wakePending=true
 try{
  const lock=await navigator.wakeLock.request('screen')
  if(!focusHuntId||!mobileHuntOptions.wake||document.visibilityState!=='visible'){await lock.release();return}
  wakeScreen=lock
  mobileWakeStatus('Écran maintenu allumé.')
  lock.addEventListener('release',()=>{
   if(wakeScreen===lock)wakeScreen=null
   mobileWakeStatus('Maintien de l’écran suspendu.')
  },{once:true})
 }catch{mobileWakeStatus('Le navigateur n’a pas pu maintenir l’écran allumé.')}
 finally{wakePending=false}
}
document.addEventListener('visibilitychange',updateHuntWake)
window.addEventListener('pagehide',()=>{
 focusHuntId=''
 updateHuntWake()
})
function openMobileHunt(h){
 if(!h)return
 focusHuntId=h.id
 active=h.id
 document.body.classList.remove('expanded')
 render()
}
function canUndoClick(h){
 const last=previousClicks.get(h.id)
 return !!last&&h.n===last.after&&h.phases===last.phase&&h.total===last.total
}
function rememberHuntClick(h,before){
 if(before===h.n)return
 previousClicks.set(h.id,{before,after:h.n,phase:h.phases,total:h.total})
 if(focusHuntId===h.id&&mobileHuntOptions.vibrate)navigator.vibrate?.(18)
}
function undoHuntClick(h){
 if(!h||!canUndoClick(h))return
 h.n=previousClicks.get(h.id).before
 previousClicks.delete(h.id)
 save(true);refreshCounter(h)
}
function renderMobileHunt(main,h){
 main.innerHTML=`<div class="focus-hunt-wrap">
 <div class="row"><button data-a="exitMobileHunt">← Retour aux shasses</button></div>
 ${huntCard(h,true,true)}
 <details id="mobileHuntOptions"><summary>Options du compteur</summary>
 <label class="inline-check"><input id="keepScreen" type="checkbox" ${mobileHuntOptions.wake?'checked':''} ${navigator.wakeLock?'':'disabled'}>Garder l’écran allumé</label>
 <label class="inline-check"><input id="vibrateHunt" type="checkbox" ${mobileHuntOptions.vibrate?'checked':''} ${navigator.vibrate?'':'disabled'}>Vibration à chaque clic</label>
 <p id="mobileWakeStatus" class="mut" role="status">${!navigator.wakeLock?'Maintien de l’écran indisponible sur ce navigateur.':wakeScreen?'Écran maintenu allumé.':''}</p>
 </details></div>`
 const options=$('#mobileHuntOptions')
 options.open=mobileOptionsOpen
 options.ontoggle=()=>{if(options.isConnected)mobileOptionsOpen=options.open}
 $('#keepScreen').onchange=e=>{mobileHuntOptions.wake=e.target.checked;saveMobileHuntOptions();mobileWakeStatus('');updateHuntWake()}
 $('#vibrateHunt').onchange=e=>{mobileHuntOptions.vibrate=e.target.checked;saveMobileHuntOptions()}
}
let mobileOptionsOpen=false
