const view=new URLSearchParams(location.search).get('vue')
if(['hunt','vit'].includes(view)){tab=view;render()}
const install=document.querySelector('#installApp')
let pendingInstall
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pendingInstall=e;install.hidden=false})
window.addEventListener('appinstalled',()=>{install.hidden=true})
install.onclick=async()=>{
 if(pendingInstall){const prompt=pendingInstall;pendingInstall=null;await prompt.prompt();return}
 panel('Installer MonShinyDex','<p>Sur iPhone, ouvre ce site dans Safari, touche Partager puis « Sur l’écran d’accueil ». Active « Ouvrir comme app » si proposé.</p><p>Sur Android, ouvre le menu de Chrome puis « Ajouter à l’écran d’accueil » et « Installer ».</p><p>Pour retrouver ta collection sur un autre appareil, utilise Sauvegardes et restaure ta copie Drive ou ton fichier JSON.</p>')
}
if(navigator.standalone||matchMedia('(display-mode: standalone)').matches)install.hidden=true
