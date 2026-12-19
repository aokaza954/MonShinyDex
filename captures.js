/* Liens d’évolution et noms français des talents issus des données PokeAPI. */
const evolutionParents={
 2:1,3:2,5:4,6:5,8:7,9:8,11:10,12:11,14:13,15:14,17:16,18:17,
 20:19,22:21,24:23,25:172,26:25,28:27,30:29,31:30,33:32,34:33,35:173,36:35,
 38:37,39:174,40:39,42:41,44:43,45:44,47:46,49:48,51:50,53:52,55:54,57:56,
 59:58,61:60,62:61,64:63,65:64,67:66,68:67,70:69,71:70,73:72,75:74,76:75,
 78:77,80:79,82:81,85:84,87:86,89:88,91:90,93:92,94:93,97:96,99:98,101:100,
 103:102,105:104,106:236,107:236,110:109,112:111,113:440,117:116,119:118,121:120,122:439,124:238,
 125:239,126:240,130:129,134:133,135:133,136:133,139:138,141:140,143:446,148:147,149:148,153:152,
 154:153,156:155,157:156,159:158,160:159,162:161,164:163,166:165,168:167,169:42,171:170,176:175,
 178:177,180:179,181:180,182:44,183:298,184:183,185:438,186:61,188:187,189:188,192:191,195:194,
 196:133,197:133,199:79,202:360,205:204,208:95,210:209,212:123,217:216,219:218,221:220,224:223,
 226:458,229:228,230:117,232:231,233:137,237:236,242:113,247:246,248:247,253:252,254:253,256:255,
 257:256,259:258,260:259,262:261,264:263,266:265,267:266,268:265,269:268,271:270,272:271,274:273,
 275:274,277:276,279:278,281:280,282:281,284:283,286:285,288:287,289:288,291:290,292:290,294:293,
 295:294,297:296,301:300,305:304,306:305,308:307,310:309,315:406,317:316,319:318,321:320,323:322,
 326:325,329:328,330:329,332:331,334:333,340:339,342:341,344:343,346:345,348:347,350:349,354:353,
 356:355,358:433,362:361,364:363,365:364,367:366,368:366,372:371,373:372,375:374,376:375,388:387,
 389:388,391:390,392:391,394:393,395:394,397:396,398:397,400:399,402:401,404:403,405:404,407:315,
 409:408,411:410,413:412,414:412,416:415,419:418,421:420,423:422,424:190,426:425,428:427,429:200,
 430:198,432:431,435:434,437:436,444:443,445:444,448:447,450:449,452:451,454:453,457:456,460:459,
 461:215,462:82,463:108,464:112,465:114,466:125,467:126,468:176,469:193,470:133,471:133,472:207,
 473:221,474:233,475:281,476:299,477:356,478:361,496:495,497:496,499:498,500:499,502:501,503:502,
 505:504,507:506,508:507,510:509,512:511,514:513,516:515,518:517,520:519,521:520,523:522,525:524,
 526:525,528:527,530:529,533:532,534:533,536:535,537:536,541:540,542:541,544:543,545:544,547:546,
 549:548,552:551,553:552,555:554,558:557,560:559,563:562,565:564,567:566,569:568,571:570,573:572,
 575:574,576:575,578:577,579:578,581:580,583:582,584:583,586:585,589:588,591:590,593:592,596:595,
 598:597,600:599,601:600,603:602,604:603,606:605,608:607,609:608,611:610,612:611,614:613,617:616,
 620:619,623:622,625:624,628:627,630:629,634:633,635:634,637:636,651:650,652:651,654:653,655:654,
 657:656,658:657,660:659,662:661,663:662,665:664,666:665,668:667,670:669,671:670,673:672,675:674,
 678:677,680:679,681:680,683:682,685:684,687:686,689:688,691:690,693:692,695:694,697:696,699:698,
 700:133,705:704,706:705,709:708,711:710,713:712,715:714,723:722,724:723,726:725,727:726,729:728,
 730:729,732:731,733:732,735:734,737:736,738:737,740:739,743:742,745:744,748:747,750:749,752:751,
 754:753,756:755,758:757,760:759,762:761,763:762,768:767,770:769,773:772,783:782,784:783,790:789,
 791:790,792:790,804:803,809:808,811:810,812:811,814:813,815:814,817:816,818:817,820:819,822:821,
 823:822,825:824,826:825,828:827,830:829,832:831,834:833,836:835,838:837,839:838,841:840,842:840,
 844:843,847:846,849:848,851:850,853:852,855:854,857:856,858:857,860:859,861:860,862:264,863:52,
 864:222,865:83,866:122,867:562,869:868,873:872,879:878,886:885,887:886,892:891,899:234,900:123,
 901:217,902:550,903:215,904:211,907:906,908:907,910:909,911:910,913:912,914:913,916:915,918:917,
 920:919,922:921,923:922,925:924,927:926,929:928,930:929,933:932,934:933,936:935,937:935,939:938,
 941:940,943:942,945:944,947:946,949:948,952:951,954:953,956:955,958:957,959:958,961:960,964:963,
 966:965,970:969,972:971,975:974,979:57,980:194,981:203,982:206,983:625,997:996,998:997,1000:999,
 1011:840,1013:1012,1018:884,1019:1011,
}
const abilityNames={
 1:"Puanteur",2:"Crachin",3:"Turbo",4:"Armurbaston",5:"Fermeté",6:"Moiteur",7:"Échauffement",8:"Voile Sable",9:"Statik",10:"Absorbe-Volt",11:"Absorbe-Eau",12:"Benêt",
 13:"Ciel Gris",14:"Œil Composé",15:"Insomnia",16:"Homochromie",17:"Vaccin",18:"Torche",19:"Écran Poudre",20:"Tempo Perso",21:"Ventouse",22:"Intimidation",23:"Marque Ombre",24:"Peau Dure",
 25:"Garde Mystik",26:"Lévitation",27:"Pose Spore",28:"Synchro",29:"Corps Sain",30:"Médic Nature",31:"Paratonnerre",32:"Sérénité",33:"Glissade",34:"Chlorophylle",35:"Lumiattirance",36:"Calque",
 37:"Coloforce",38:"Point Poison",39:"Attention",40:"Armumagma",41:"Ignifu-Voile",42:"Magnépiège",43:"Anti-Bruit",44:"Cuvette",45:"Sable Volant",46:"Pression",47:"Isograisse",48:"Matinal",
 49:"Corps Ardent",50:"Fuite",51:"Regard Vif",52:"Hyper Cutter",53:"Ramassage",54:"Absentéisme",55:"Agitation",56:"Joli Sourire",57:"Plus",58:"Moins",59:"Météo",60:"Glu",
 61:"Mue",62:"Cran",63:"Écaille Spéciale",64:"Suintement",65:"Engrais",66:"Brasier",67:"Torrent",68:"Essaim",69:"Tête de Roc",70:"Sécheresse",71:"Piège Sable",72:"Esprit Vital",
 73:"Écran Fumée",74:"Force Pure",75:"Coque Armure",76:"Air Lock",77:"Pieds Confus",78:"Motorisé",79:"Rivalité",80:"Impassible",81:"Rideau Neige",82:"Gloutonnerie",83:"Colérique",84:"Délestage",
 85:"Ignifugé",86:"Simple",87:"Peau Sèche",88:"Télécharge",89:"Poing de Fer",90:"Soin Poison",91:"Adaptabilité",92:"Multi-Coups",93:"Hydratation",94:"Force Soleil",95:"Pied Véloce",96:"Normalise",
 97:"Sniper",98:"Garde Magik",99:"Annule Garde",100:"Frein",101:"Technicien",102:"Feuille Garde",103:"Maladresse",104:"Brise Moule",105:"Chanceux",106:"Boom Final",107:"Anticipation",108:"Prédiction",
 109:"Inconscient",110:"Lentiteintée",111:"Filtre",112:"Début Calme",113:"Querelleur",114:"Lavabo",115:"Corps Gel",116:"Solide Roc",117:"Alerte Neige",118:"Cherche Miel",119:"Fouille",120:"Téméraire",
 121:"Multi-Type",122:"Don Floral",123:"Mauvais Rêve",124:"Pickpocket",125:"Sans Limite",126:"Contestation",127:"Tension",128:"Acharné",129:"Défaitiste",130:"Corps Maudit",131:"Cœur Soin",132:"Garde-Ami",
 133:"Armurouillée",134:"Heavy Metal",135:"Light Metal",136:"Multiécaille",137:"Rage Poison",138:"Rage Brûlure",139:"Récolte",140:"Télépathe",141:"Lunatique",142:"Envelocape",143:"Toxitouche",144:"Régé-Force",
 145:"Cœur de Coq",146:"Baigne Sable",147:"Peau Miracle",148:"Analyste",149:"Illusion",150:"Imposteur",151:"Infiltration",152:"Momie",153:"Impudence",154:"Cœur Noble",155:"Phobique",156:"Miroir Magik",
 157:"Herbivore",158:"Farceur",159:"Force Sable",160:"Épine de Fer",161:"Mode Transe",162:"Victorieux",163:"Turbo Brasier",164:"Téra-Voltage",165:"Aroma-Voile",166:"Flora-Voile",167:"Bajoues",168:"Protéen",
 169:"Toison Épaisse",170:"Magicien",171:"Pare-Balles",172:"Battant",173:"Prognathe",174:"Peau Gelée",175:"Gluco-Voile",176:"Déclic Tactique",177:"Ailes Bourrasque",178:"Méga Blaster",179:"Toison Herbue",180:"Symbiose",
 181:"Griffe Dure",182:"Peau Féérique",183:"Poisseux",184:"Peau Céleste",185:"Amour Filial",186:"Aura Ténébreuse",187:"Aura Féérique",188:"Aura Inversée",189:"Mer Primaire",190:"Terre Finale",191:"Souffle Delta",192:"Endurance",
 193:"Escampette",194:"Repli Tactique",195:"Sable Humide",196:"Cruauté",197:"Bouclier-Carcan",198:"Filature",199:"Aquabulle",200:"Expert Acier",201:"Folle Furie",202:"Chasse-Neige",203:"Longue Portée",204:"Hydrata-Son",
 205:"Prioguérison",206:"Peau Électrique",207:"Surf Caudal",208:"Banc",209:"Fantômasque",210:"Synergie",211:"Rassemblement",212:"Corrosion",213:"Hypersommeil",214:"Prestance Royale",215:"Expuls’Organes",216:"Danseuse",
 217:"Batterie",218:"Boule de Poils",219:"Corps Coloré",220:"Animacœur",221:"Mèche Rebelle",222:"Receveur",223:"Osmose",224:"Boost Chimère",225:"Système Alpha",226:"Créa-Élec",227:"Créa-Psy",228:"Créa-Brume",
 229:"Créa-Herbe",230:"Métallo-Garde",231:"Spectro-Bouclier",232:"Prisme-Armure",233:"Cérébro-Force",234:"Lame Indomptable",235:"Égide Inflexible",236:"Libéro",237:"Ramasse Ball",238:"Effilochage",239:"Propulseur",240:"Armure Miroir",
 241:"Dégobage",242:"Nerfs d’Acier",243:"Turbine",244:"Punk Rock",245:"Expul’Sable",246:"Écailles Glacées",247:"Mûrissement",248:"Tête de Gel",249:"Cercle d’Énergie",250:"Mimétisme",251:"Brise-Barrière",252:"Boost Acier",
 253:"Corps Condamné",254:"Âme Vagabonde",255:"Entêtement",256:"Gaz Inhibiteur",257:"Voile Pastel",258:"Déclic Fringale",259:"Tir Vif",260:"Poing Invisible",261:"Breuvage Suspect",262:"Transistor",263:"Dent de Dragon",264:"Blanche Ruade",
 265:"Sombre Ruade",266:"Osmose Équine",267:"Osmose Équine",268:"Odeur Tenace",269:"Semencier",270:"Thermodynamique",271:"Courroupace",272:"Sel Purificateur",273:"Bien Cuit",274:"Aéroporté",275:"Chien de Garde",276:"Porte-Roche",
 277:"Turbine Éolienne",278:"Supermutation",279:"Commandant",280:"Grecharge",281:"Paléosynthèse",282:"Charge Quantique",283:"Corps en Or",284:"Urne du Fléau",285:"Épée du Fléau",286:"Bois du Fléau",287:"Perles du Fléau",288:"Pouls Orichalque",
 289:"Moteur à Hadrons",290:"Opportuniste",291:"Ruminant",292:"Incisif",293:"Général Suprême",294:"Collab",295:"Dépôt Toxique",296:"Armure Caudale",297:"Absorbe-Terre",298:"Force Fongique",299:"Œil Révélateur",300:"Nectar Mielleux",
 301:"Aux Petits Soins",302:"Chaîne Toxique",303:"Force Mémorielle",304:"Téramorphose",305:"Téra-Carapace",306:"Téraformation 0",307:"Emprise Toxique",308:"Transperceuse",309:"Peau Draconique",310:"Méga-Soleil",311:"Habanéruption",312:"Lévitaboost",
 313:"Crinière de Feu",314:"Aura Protectrice",
}

const natures=['Hardi','Solo','Brave','Rigide','Mauvais','Assuré','Docile','Relax','Malin','Lâche','Timide','Pressé','Sérieux','Jovial','Naïf','Modeste','Doux','Discret','Pudique','Foufou','Calme','Gentil','Malpoli','Prudent','Bizarre']
const ivStats=['PV','Attaque','Défense','Vitesse','Attaque Spé.','Défense Spé.']
function readIVs(packed){
 return ivStats.map((_,i)=>(packed>>>(i*5))&31)
}
function captureTraits(c){
 const details=[c.form,c.sex==='F'?'Femelle':c.sex==='M'?'Mâle':'',c.game,c.party,c.ball,c.nature,c.ability,c.place,c.method,c.date,c.n?c.n+' rencontres':'']
 if(Array.isArray(c.ivs)){
  const values=ivStats.flatMap((label,i)=>Number.isInteger(c.ivs[i])?[label+' '+c.ivs[i]]:[])
  if(values.length)details.push('IV '+values.join(' / '))
 }
 if(Array.isArray(c.dvs)&&c.dvs.length===5)details.push('DV '+['PV','Attaque','Défense','Vitesse','Spécial'].map((label,i)=>label+' '+c.dvs[i]).join(' / '))
 return details.filter(Boolean).map(esc).join(' · ')
}
function evolutionChoices(source){
 return SPECIES.filter(([id])=>{
  while(evolutionParents[id]){
   id=evolutionParents[id]
   if(id===source)return true
  }
  return false
 })
}
function evolveCapture(c,target){
 c.pastSpecies=[...new Set([...(c.pastSpecies||[]),c.sp])]
 c.pastForms=[...(Array.isArray(c.pastForms)?c.pastForms:[]).filter(x=>x?.sp!==c.sp),{sp:c.sp,form:String(c.form||''),sex:String(c.sex||''),game:String(c.game||'')}]
 const inherited=[[422,423],[412,413],[585,586],[669,670],[670,671],[710,711]].some(([a,b])=>a===c.sp&&b===target)
 const label=inherited&&knownForm(c.sp,c.form)?.[0]
 c.sp=target
 if(label&&knownForm(target,label))c.form=label
 else delete c.form
}
function evolutionPanel(c){
 const source=c.sp
 const choices=evolutionChoices(source)
 panel('Évolution de '+(c.nick||name(source)),`<p>Choisis le stade atteint par cet exemplaire.</p><div class="grid evolution-grid">${choices.map(([id,label])=>`<button data-target="${id}">${hidden(id,got())?'':img(id)}<strong>${hidden(id,got())?'#'+id:esc(label)}</strong></button>`).join('')}</div><button id="evolutionBack">Retour à la fiche</button>`)
 $('#evolutionBack').onclick=()=>tab==='vit'?openCapture(c.id):openSpecies(source)
 dlg.querySelectorAll('[data-target]').forEach(button=>button.onclick=()=>{
  const target=Number(button.dataset.target)
  const before={...c}
  evolveCapture(c,target)
  save(false,[[before,c]])
  render()
  tab==='vit'?openCapture(c.id):openSpecies(target)
 })
}
function dexOwned(){
 if(S.dexMode!=='shiny')return got()
 return new Set([...got(),...S.catches.flatMap(c=>c.pastSpecies||[])])
}

function normalizePID(value){
 const raw=String(value??'').trim()
 if(!/^(?:[0-9]{1,10}|0x[0-9a-f]{1,8})$/i.test(raw))return ''
 const number=Number(raw)
 return number<=0xffffffff?String(number):''
}
function capturePID(c){
 return normalizePID(c.pid)||normalizePID(/^(\d+):\d+:\d+$/.exec(c.sig||'')?.[1])
}
function pidField(value,suffix=''){
 return `<label>PID (facultatif)<input name="pid${suffix}" value="${esc(value)}" placeholder="Décimal ou 0x…"></label>`
}
function validatePID(input){
 input.setCustomValidity(!input.value.trim()||normalizePID(input.value)?'':'Saisis un PID valide en décimal ou en hexadécimal avec le préfixe 0x.')
}
function ivFields(values,suffix=''){
 return ivStats.map((label,i)=>`<label>IV ${label}<input type="number" min="0" max="31" name="iv${i}${suffix}" value="${esc(values?.[i])}"></label>`).join('')
}
function readIVFields(data,suffix=''){
 return ivStats.map((_,i)=>{
  const value=data.get('iv'+i+suffix)
  return value==null||value===''?null:Number(value)
 })
}
function isEvolution(source,target){
 for(let stage=evolutionParents[target];stage;stage=evolutionParents[stage]){
  if(stage===source)return true
 }
 return false
}
const identityText=value=>String(value??'').trim().normalize('NFC').toLocaleLowerCase('fr')
function captureMatch(local,found){
 if(local.sp!==found.sp&&!isEvolution(local.sp,found.sp)&&!isEvolution(found.sp,local.sp))return 0
 const localPID=capturePID(local),foundPID=capturePID(found)
 if(localPID&&foundPID&&localPID!==foundPID)return 0
 const sameSignature=Boolean(local.sig&&local.sig===found.sig)
 // Une signature moderne inclut aussi les identifiants du dresseur d’origine.
 if(localPID&&foundPID&&local.sig&&found.sig&&!sameSignature)return 0
 const nick=identityText(local.nick),foundNick=identityText(found.nick)
 const nature=identityText(local.nature),foundNature=identityText(found.nature)
 // Un surnom peut avoir été personnalisé dans le Dex après l’import.
 if(!sameSignature&&nick&&foundNick&&nick!==foundNick||nature&&foundNature&&nature!==foundNature)return 0
 if(local.sp===found.sp&&identityText(local.form)&&identityText(found.form)){
  const canonical=c=>identityText(knownForm(c.sp,c.form)?.[0]||c.form)
  if(canonical(local)!==canonical(found))return 0
 }
 for(const key of ['ivs','dvs']){
  if(local[key]?.some((value,i)=>Number.isInteger(value)&&Number.isInteger(found[key]?.[i])&&value!==found[key][i]))return 0
 }
 if(sameSignature)return 3
 if(localPID&&localPID===foundPID)return 2
 // Sans identifiant, une nature et un surnom concordants sont nécessaires.
 return nature&&nature===foundNature&&nick===foundNick?1:0
}
function importSignatureMatches(p,rank){
 return rank===3&&/^\d+:\d+:\d+$/.test(p.sig)&&capturePID(p)===p.sig.split(':')[0]
}
function historicalUnysMismatch(c,p,rank){
 // L’ancien lecteur inversait les groupes des codes 20 (Blanc) et 23
 // (Noir 2). Ne corriger que les anciennes fiches importées et signées.
 return importSignatureMatches(p,rank)&&c.notes==='Importé depuis une sauvegarde'&&(
  (c.game==='Noir 2 / Blanc 2'&&p.game==='Blanc')||
  (c.game==='Noir / Blanc'&&p.game==='Noir 2')
 )
}
function storedGameForImport(game){
 // Deux variations de séparateur du même groupe historique ; on ne réécrit pas la fiche.
 return game==='HeartGold/SoulSilver'||game==='HeartGold SoulSilver'?'HeartGold / SoulSilver':game
}
function importGamesCompatible(c,p,rank){
 const known=game=>GAME_LEGACY_MEMBERS.has(game)||(game!=='Autre'&&GAMES.includes(game))
 const localGame=storedGameForImport(c.game)
 return !known(localGame)||!known(p.game)||gameInScope(localGame,p.game)||gameInScope(p.game,localGame)||historicalUnysMismatch(c,p,rank)
}
function matchImportedCaptures(found,captures){
 const rows=found.map(p=>captures.map(c=>({capture:c,rank:captureMatch(c,p)})).filter(c=>c.rank)
  .map(m=>({...m,compatible:importGamesCompatible(m.capture,p,m.rank)})))
 const candidates=rows.map(matches=>matches.filter(m=>m.compatible))
 const claims=new Map()
 const result=found.map((p,i)=>{
  // Ne pas précocher un doublon ni arbitrer entre deux signatures identiques,
  // même si une des fiches locales contient des IV, une forme ou un PID différents.
  if(p.sig){
   const same=captures.filter(c=>c.sig===p.sig)
   if(same.length>1||same.length===1&&!candidates[i].some(m=>m.rank===3))return {status:'ambiguous'}
  }
  // Une simple ressemblance entre jeux incompatibles ne lie pas les
  // exemplaires. Un PID en conflit justifie en revanche une vérification.
  const bestRank=Math.max(0,...candidates[i].map(m=>m.rank))
  if(rows[i].some(m=>!m.compatible&&m.rank>=2&&m.rank>=bestRank))return {status:'ambiguous'}
  return {status:'new'}
 })
 for(const rank of [3,2,1]){
  const proposed=new Map()
  const uncertain=new Set()
  candidates.forEach((matches,i)=>{
   if(result[i].status!=='new'||Math.max(0,...matches.map(m=>m.rank))!==rank)return
   const best=matches.filter(m=>m.rank===rank)
   if(best.length!==1||claims.has(best[0].capture.id)){
    result[i]={status:'ambiguous'}
    best.forEach(match=>uncertain.add(match.capture.id))
    return
   }
   const id=best[0].capture.id
   if(!proposed.has(id))proposed.set(id,[])
   proposed.get(id).push({i,capture:best[0].capture})
  })
  for(const [id,rows] of proposed){
   claims.set(id,true)
   for(const {i,capture} of rows){
    result[i]=rows.length===1&&!uncertain.has(id)?{status:'match',capture}:{status:'ambiguous'}
   }
  }
  uncertain.forEach(id=>claims.set(id,true))
 }
 return result
}
// Seulement après le rapprochement univoque ci-dessus et avec confirmation
// dans l’aperçu d’import. Une simple ressemblance (surnom/nature) ne suffit pas.
function importGameRefinement(c,p){
 const localGame=storedGameForImport(c?.game)
 if(!GAME_LEGACY_MEMBERS.has(localGame)||!GAMES.includes(p.game)||p.game==='Autre')return ''
 const rank=captureMatch(c,p)
 const sig=importSignatureMatches(p,rank)
 const ivMatch=rank===2&&ivStats.every((_,i)=>Number.isInteger(c.ivs?.[i])&&c.ivs[i]===p.ivs?.[i])
 if(!sig&&!ivMatch)return ''
 return gameInScope(p.game,localGame)||historicalUnysMismatch(c,p,rank)?p.game:''
}
// Appelé uniquement pour une correspondance unique dans l’aperçu.
function importFormRefinement(c,p){
 if(!c||c.sp!==p.sp||identityText(c.form)||!p.form)return ''
 const rank=captureMatch(c,p)
 if(!importGamesCompatible(c,p,rank))return ''
 const zarbi=p.sp===201&&rank===3&&/^g2:\d+:\d+:\d+:201$/.test(p.sig)
 const ivMatch=rank===2&&ivStats.every((_,i)=>Number.isInteger(c.ivs?.[i])&&c.ivs[i]===p.ivs?.[i])
 if(!zarbi&&!importSignatureMatches(p,rank)&&!ivMatch)return ''
 return knownForm(p.sp,p.form)?.[0]||''
}
function captureNeedsUpdate(c,p){
 if(importFormRefinement(c,p))return true
 if(importGameRefinement(c,p))return true
 if(decorations(p).some(label=>!decorations(c).includes(label)))return true
 if(isEvolution(c.sp,p.sp)||(!c.sig&&p.sig)||(!capturePID(c)&&capturePID(p)))return true
 if(['nick','date','method','nature','ability','ball','sex'].some(key=>!c[key]&&p[key]))return true
 return ['ivs','dvs'].some(key=>p[key]?.some((value,i)=>Number.isInteger(value)&&!Number.isInteger(c[key]?.[i])))
}
