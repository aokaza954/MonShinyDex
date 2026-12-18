importScripts('./forms.js','./games.js','./captures.js?v=vitrine-1','./distinctions.js')
let BY
const name=id=>BY.get(id)[1]

const HOENN=[252,253,254,255,256,257,258,259,260,261,262,263,264,265,266,267,268,269,270,271,272,273,274,275,290,291,292,276,277,285,286,327,278,279,283,284,320,321,300,301,352,343,344,299,324,302,339,340,370,341,342,349,350,318,319,328,329,330,296,297,309,310,322,323,363,364,365,331,332,361,362,337,338,298,325,326,311,312,303,307,308,333,334,360,355,356,315,287,288,289,316,317,357,293,294,295,366,367,368,359,353,354,336,335,369,304,305,306,351,313,314,345,346,347,348,280,281,282,371,372,373,374,375,376,377,378,379,382,383,384,380,381,385,386,358];
const POS=['0123','0132','0213','0312','0231','0321','1023','1032','2013','3012','2031','3021','1203','1302','2103','3102','2301','3201','1230','1320','2130','3120','2310','3210'];
const G3ORD=['GAEM','GAME','GEAM','GEMA','GMAE','GMEA','AGEM','AGME','AEGM','AEMG','AMGE','AMEG','EGAM','EGMA','EAGM','EAMG','EMGA','EMAG','MGAE','MGEA','MAGE','MAEG','MEGA','MEAG'];
// Identifiants d’origine des fiches, indépendants du classement du menu.
// Référence : https://github.com/kwsch/PKHeX/blob/master/PKHeX.Core/Game/Enums/GameVersion.cs
const VER={
  1:'Saphir',2:'Rubis',3:'Émeraude',4:'Rouge Feu',5:'Vert Feuille',
  7:'HeartGold',8:'SoulSilver',10:'Diamant',11:'Perle',12:'Platine',
  15:'Autre', // Code commun à Colosseum et XD : ne pas trancher.
  20:'Blanc',21:'Noir',22:'Blanc 2',23:'Noir 2',24:'X',25:'Y',26:'Saphir Alpha',27:'Rubis Oméga',
  30:'Soleil',31:'Lune',32:'Ultra-Soleil',33:'Ultra-Lune',34:'Pokémon GO',
  35:'Rouge (CV)',36:'Autre',37:'Bleu (CV)',38:'Jaune (CV)',39:'Or (CV)',40:'Argent (CV)',41:'Cristal (CV)',
  42:"Let's Go Pikachu",43:"Let's Go Évoli",44:'Épée',45:'Bouclier',47:'Légendes Arceus',
  48:'Diamant Étincelant',49:'Perle Scintillante',50:'Écarlate',51:'Violet',52:'Légendes Z-A',
  56:'Rouge Feu',57:'Vert Feuille'
};
const BALLID={1:'Master Ball',2:'Hyper Ball',3:'Super Ball',4:'Poké Ball',5:'Safari Ball',6:'Filet Ball',7:'Scuba Ball',8:'Faiblo Ball',9:'Bis Ball',10:'Chrono Ball',11:'Luxe Ball',12:'Honor Ball',13:'Sombre Ball',14:'Soin Ball',15:'Rapide Ball'};
const ball=i=>i?BALLID[i]||'Autre':'';
function gameOf(v,language){
  // Le code 36 désigne Vert en japonais et Bleu à l’international.
  if(v===36)return language===1?'Vert (CV)':[2,3,4,5,7].includes(language)?'Bleu (CV)':'Autre';
  return VER[v]||'Autre';
}
/* Noms allemands et anglais, pour reconnaître un nom d'espèce par défaut (gén. 2 et 3) */
const ALT=[["Bisasam","Bulbasaur"],["Bisaknosp","Ivysaur"],["Bisaflor","Venusaur"],["Glumanda","Charmander"],["Glutexo","Charmeleon"],["Glurak","Charizard"],["Schiggy","Squirtle"],["Schillok","Wartortle"],["Turtok","Blastoise"],["Raupy","Caterpie"],["Safcon","Metapod"],["Smettbo","Butterfree"],["Hornliu","Weedle"],["Kokuna","Kakuna"],["Bibor","Beedrill"],["Taubsi","Pidgey"],["Tauboga","Pidgeotto"],["Tauboss","Pidgeot"],["Rattfratz","Rattata"],["Rattikarl","Raticate"],["Habitak","Spearow"],["Ibitak","Fearow"],["Rettan","Ekans"],["Arbok","Arbok"],["Pikachu","Pikachu"],["Raichu","Raichu"],["Sandan","Sandshrew"],["Sandamer","Sandslash"],["Nidoran♀","Nidoran♀"],["Nidorina","Nidorina"],["Nidoqueen","Nidoqueen"],["Nidoran♂","Nidoran♂"],["Nidorino","Nidorino"],["Nidoking","Nidoking"],["Piepi","Clefairy"],["Pixi","Clefable"],["Vulpix","Vulpix"],["Vulnona","Ninetales"],["Pummeluff","Jigglypuff"],["Knuddeluff","Wigglytuff"],["Zubat","Zubat"],["Golbat","Golbat"],["Myrapla","Oddish"],["Duflor","Gloom"],["Giflor","Vileplume"],["Paras","Paras"],["Parasek","Parasect"],["Bluzuk","Venonat"],["Omot","Venomoth"],["Digda","Diglett"],["Digdri","Dugtrio"],["Mauzi","Meowth"],["Snobilikat","Persian"],["Enton","Psyduck"],["Entoron","Golduck"],["Menki","Mankey"],["Rasaff","Primeape"],["Fukano","Growlithe"],["Arkani","Arcanine"],["Quapsel","Poliwag"],["Quaputzi","Poliwhirl"],["Quappo","Poliwrath"],["Abra","Abra"],["Kadabra","Kadabra"],["Simsala","Alakazam"],["Machollo","Machop"],["Maschock","Machoke"],["Machomei","Machamp"],["Knofensa","Bellsprout"],["Ultrigaria","Weepinbell"],["Sarzenia","Victreebel"],["Tentacha","Tentacool"],["Tentoxa","Tentacruel"],["Kleinstein","Geodude"],["Georok","Graveler"],["Geowaz","Golem"],["Ponita","Ponyta"],["Gallopa","Rapidash"],["Flegmon","Slowpoke"],["Lahmus","Slowbro"],["Magnetilo","Magnemite"],["Magneton","Magneton"],["Porenta","Farfetch’d"],["Dodu","Doduo"],["Dodri","Dodrio"],["Jurob","Seel"],["Jugong","Dewgong"],["Sleima","Grimer"],["Sleimok","Muk"],["Muschas","Shellder"],["Austos","Cloyster"],["Nebulak","Gastly"],["Alpollo","Haunter"],["Gengar","Gengar"],["Onix","Onix"],["Traumato","Drowzee"],["Hypno","Hypno"],["Krabby","Krabby"],["Kingler","Kingler"],["Voltobal","Voltorb"],["Lektrobal","Electrode"],["Owei","Exeggcute"],["Kokowei","Exeggutor"],["Tragosso","Cubone"],["Knogga","Marowak"],["Kicklee","Hitmonlee"],["Nockchan","Hitmonchan"],["Schlurp","Lickitung"],["Smogon","Koffing"],["Smogmog","Weezing"],["Rihorn","Rhyhorn"],["Rizeros","Rhydon"],["Chaneira","Chansey"],["Tangela","Tangela"],["Kangama","Kangaskhan"],["Seeper","Horsea"],["Seemon","Seadra"],["Goldini","Goldeen"],["Golking","Seaking"],["Sterndu","Staryu"],["Starmie","Starmie"],["Pantimos","Mr. Mime"],["Sichlor","Scyther"],["Rossana","Jynx"],["Elektek","Electabuzz"],["Magmar","Magmar"],["Pinsir","Pinsir"],["Tauros","Tauros"],["Karpador","Magikarp"],["Garados","Gyarados"],["Lapras","Lapras"],["Ditto","Ditto"],["Evoli","Eevee"],["Aquana","Vaporeon"],["Blitza","Jolteon"],["Flamara","Flareon"],["Porygon","Porygon"],["Amonitas","Omanyte"],["Amoroso","Omastar"],["Kabuto","Kabuto"],["Kabutops","Kabutops"],["Aerodactyl","Aerodactyl"],["Relaxo","Snorlax"],["Arktos","Articuno"],["Zapdos","Zapdos"],["Lavados","Moltres"],["Dratini","Dratini"],["Dragonir","Dragonair"],["Dragoran","Dragonite"],["Mewtu","Mewtwo"],["Mew","Mew"],["Endivie","Chikorita"],["Lorblatt","Bayleef"],["Meganie","Meganium"],["Feurigel","Cyndaquil"],["Igelavar","Quilava"],["Tornupto","Typhlosion"],["Karnimani","Totodile"],["Tyracroc","Croconaw"],["Impergator","Feraligatr"],["Wiesor","Sentret"],["Wiesenior","Furret"],["Hoothoot","Hoothoot"],["Noctuh","Noctowl"],["Ledyba","Ledyba"],["Ledian","Ledian"],["Webarak","Spinarak"],["Ariados","Ariados"],["Iksbat","Crobat"],["Lampi","Chinchou"],["Lanturn","Lanturn"],["Pichu","Pichu"],["Pii","Cleffa"],["Fluffeluff","Igglybuff"],["Togepi","Togepi"],["Togetic","Togetic"],["Natu","Natu"],["Xatu","Xatu"],["Voltilamm","Mareep"],["Waaty","Flaaffy"],["Ampharos","Ampharos"],["Blubella","Bellossom"],["Marill","Marill"],["Azumarill","Azumarill"],["Mogelbaum","Sudowoodo"],["Quaxo","Politoed"],["Hoppspross","Hoppip"],["Hubelupf","Skiploom"],["Papungha","Jumpluff"],["Griffel","Aipom"],["Sonnkern","Sunkern"],["Sonnflora","Sunflora"],["Yanma","Yanma"],["Felino","Wooper"],["Morlord","Quagsire"],["Psiana","Espeon"],["Nachtara","Umbreon"],["Kramurx","Murkrow"],["Laschoking","Slowking"],["Traunfugil","Misdreavus"],["Icognito","Unown"],["Woingenau","Wobbuffet"],["Girafarig","Girafarig"],["Tannza","Pineco"],["Forstellka","Forretress"],["Dummisel","Dunsparce"],["Skorgla","Gligar"],["Stahlos","Steelix"],["Snubbull","Snubbull"],["Granbull","Granbull"],["Baldorfish","Qwilfish"],["Scherox","Scizor"],["Pottrott","Shuckle"],["Skaraborn","Heracross"],["Sniebel","Sneasel"],["Teddiursa","Teddiursa"],["Ursaring","Ursaring"],["Schneckmag","Slugma"],["Magcargo","Magcargo"],["Quiekel","Swinub"],["Keifel","Piloswine"],["Corasonn","Corsola"],["Remoraid","Remoraid"],["Octillery","Octillery"],["Botogel","Delibird"],["Mantax","Mantine"],["Panzaeron","Skarmory"],["Hunduster","Houndour"],["Hundemon","Houndoom"],["Seedraking","Kingdra"],["Phanpy","Phanpy"],["Donphan","Donphan"],["Porygon2","Porygon2"],["Damhirplex","Stantler"],["Farbeagle","Smeargle"],["Rabauz","Tyrogue"],["Kapoera","Hitmontop"],["Kussilla","Smoochum"],["Elekid","Elekid"],["Magby","Magby"],["Miltank","Miltank"],["Heiteira","Blissey"],["Raikou","Raikou"],["Entei","Entei"],["Suicune","Suicune"],["Larvitar","Larvitar"],["Pupitar","Pupitar"],["Despotar","Tyranitar"],["Lugia","Lugia"],["Ho-Oh","Ho-Oh"],["Celebi","Celebi"],["Geckarbor","Treecko"],["Reptain","Grovyle"],["Gewaldro","Sceptile"],["Flemmli","Torchic"],["Jungglut","Combusken"],["Lohgock","Blaziken"],["Hydropi","Mudkip"],["Moorabbel","Marshtomp"],["Sumpex","Swampert"],["Fiffyen","Poochyena"],["Magnayen","Mightyena"],["Zigzachs","Zigzagoon"],["Geradaks","Linoone"],["Waumpel","Wurmple"],["Schaloko","Silcoon"],["Papinella","Beautifly"],["Panekon","Cascoon"],["Pudox","Dustox"],["Loturzel","Lotad"],["Lombrero","Lombre"],["Kappalores","Ludicolo"],["Samurzel","Seedot"],["Blanas","Nuzleaf"],["Tengulist","Shiftry"],["Schwalbini","Taillow"],["Schwalboss","Swellow"],["Wingull","Wingull"],["Pelipper","Pelipper"],["Trasla","Ralts"],["Kirlia","Kirlia"],["Guardevoir","Gardevoir"],["Gehweiher","Surskit"],["Maskeregen","Masquerain"],["Knilz","Shroomish"],["Kapilz","Breloom"],["Bummelz","Slakoth"],["Muntier","Vigoroth"],["Letarking","Slaking"],["Nincada","Nincada"],["Ninjask","Ninjask"],["Ninjatom","Shedinja"],["Flurmel","Whismur"],["Krakeelo","Loudred"],["Krawumms","Exploud"],["Makuhita","Makuhita"],["Hariyama","Hariyama"],["Azurill","Azurill"],["Nasgnet","Nosepass"],["Eneco","Skitty"],["Enekoro","Delcatty"],["Zobiris","Sableye"],["Flunkifer","Mawile"],["Stollunior","Aron"],["Stollrak","Lairon"],["Stolloss","Aggron"],["Meditie","Meditite"],["Meditalis","Medicham"],["Frizelbliz","Electrike"],["Voltenso","Manectric"],["Plusle","Plusle"],["Minun","Minun"],["Volbeat","Volbeat"],["Illumise","Illumise"],["Roselia","Roselia"],["Schluppuck","Gulpin"],["Schlukwech","Swalot"],["Kanivanha","Carvanha"],["Tohaido","Sharpedo"],["Wailmer","Wailmer"],["Wailord","Wailord"],["Camaub","Numel"],["Camerupt","Camerupt"],["Qurtel","Torkoal"],["Spoink","Spoink"],["Groink","Grumpig"],["Pandir","Spinda"],["Knacklion","Trapinch"],["Vibrava","Vibrava"],["Libelldra","Flygon"],["Tuska","Cacnea"],["Noktuska","Cacturne"],["Wablu","Swablu"],["Altaria","Altaria"],["Sengo","Zangoose"],["Vipitis","Seviper"],["Lunastein","Lunatone"],["Sonnfel","Solrock"],["Schmerbe","Barboach"],["Welsar","Whiscash"],["Krebscorps","Corphish"],["Krebutack","Crawdaunt"],["Puppance","Baltoy"],["Lepumentas","Claydol"],["Liliep","Lileep"],["Wielie","Cradily"],["Anorith","Anorith"],["Armaldo","Armaldo"],["Barschwa","Feebas"],["Milotic","Milotic"],["Formeo","Castform"],["Kecleon","Kecleon"],["Shuppet","Shuppet"],["Banette","Banette"],["Zwirrlicht","Duskull"],["Zwirrklop","Dusclops"],["Tropius","Tropius"],["Palimpalim","Chimecho"],["Absol","Absol"],["Isso","Wynaut"],["Schneppke","Snorunt"],["Firnontor","Glalie"],["Seemops","Spheal"],["Seejong","Sealeo"],["Walraisa","Walrein"],["Perlu","Clamperl"],["Aalabyss","Huntail"],["Saganabyss","Gorebyss"],["Relicanth","Relicanth"],["Liebiskus","Luvdisc"],["Kindwurm","Bagon"],["Draschel","Shelgon"],["Brutalanda","Salamence"],["Tanhel","Beldum"],["Metang","Metang"],["Metagross","Metagross"],["Regirock","Regirock"],["Regice","Regice"],["Registeel","Registeel"],["Latias","Latias"],["Latios","Latios"],["Kyogre","Kyogre"],["Groudon","Groudon"],["Rayquaza","Rayquaza"],["Jirachi","Jirachi"],["Deoxys","Deoxys"]];
const span=(map,from,chars)=>[...chars].forEach((c,i)=>map[from+i]=c);
const AZ='ABCDEFGHIJKLMNOPQRSTUVWXYZ',az=AZ.toLowerCase(),D='0123456789';
const C2={0x7F:' ',0xE0:"'",0xE3:'-',0xE6:'?',0xE7:'!',0xE8:'.',0xEF:'♂',0xF3:'/',0xF4:',',0xF5:'♀'},C3={0:' ',0xAB:'!',0xAC:'?',0xAD:'.',0xAE:'-',0xB4:"'",0xB5:'♂',0xB6:'♀',0xB8:',',0xBA:'/'},C4={0x1AB:'!',0x1AC:'?',0x1AD:',',0x1AE:'.',0x1B1:'/',0x1B3:"'",0x1BB:'♂',0x1BC:'♀',0x1BD:'+',0x1BE:'-',0x1DE:' ',0x19F:'Œ',0x1A0:'œ'};
span(C2,0x80,AZ);span(C2,0xA0,az);span(C2,0xF6,D);
span(C3,1,'ÀÁÂÇÈÉÊË');span(C3,0x16,'à');span(C3,0x19,'çèéêë');span(C3,0x20,'îï');span(C3,0x24,'ô');span(C3,0xA1,D);span(C3,0xBB,AZ);span(C3,0xD5,az);
span(C4,0x121,D+AZ+az);for(let i=0;i<64;i++)C4[0x15F+i]=String.fromCharCode(0xC0+i);
function decode(map,codes,end){let s='';for(const c of codes){if(c===end)break;s+=map[c]??'?'}return /^\?*$/.test(s)?'':s.trim()}
const plain=s=>s.normalize('NFD').replace(/[^a-z0-9]/gi,'').toUpperCase();
const custom=(nick,sp)=>nick&&![name(sp),...(ALT[sp-1]||[])].some(n=>plain(n)==plain(nick))?nick:'';
const u16=(b,o)=>b[o]|b[o+1]<<8;
const u32=(b,o)=>(u16(b,o)|u16(b,o+2)<<16)>>>0;
const sum16=(b,from,to)=>{let s=0;for(let i=from;i<to;i+=2)s+=u16(b,i);return s&0xFFFF};
const metDate=(b,o)=>{const[y,m,d]=[b[o],b[o+1],b[o+2]];return y<100&&m>=1&&m<=12&&d>=1&&d<=31?`${2000+y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`:''};
const utf16=(b,o,n)=>{let s='';for(let i=0;i<n;i++){const c=u16(b,o+i*2);if(!c||c==0xFFFF)break;s+=String.fromCharCode(c)}return s};

function lcrng(data,seed){
  for(let i=0;i<data.length;i+=2){
    seed=(Math.imul(seed,0x41C64E6D)+0x6073)>>>0;
    data[i]^=seed>>>16&0xFF;data[i+1]^=seed>>>24;
  }
}

/* Générations 4 à 7 : on cherche partout les fiches dont la somme de contrôle est juste */
function scanPk(buf,size){
  const block=(size-8)/4,old=size==136,out=[];
  const work=new Uint8Array(size-8),rec=new Uint8Array(size);
  for(let o=0;o+size<=buf.length;o+=4){
    if(u16(buf,o+4)!=0&&!old)continue;
    const chk=u16(buf,o+6),pid=u32(buf,o);
    if(!chk&&!pid)continue;
    work.set(buf.subarray(o+8,o+size));
    lcrng(work,old?chk:pid);
    if(sum16(work,0,work.length)!=chk)continue;
    const order=POS[((pid>>>13)&31)%24];
    rec.set(buf.subarray(o,o+8));
    for(let i=0;i<4;i++){const k=+order[i];rec.set(work.subarray(k*block,(k+1)*block),8+i*block)}
    const sp=u16(rec,8),ver=rec[old?0x5F:0xDF],tid=u16(rec,12),sid=u16(rec,14);
    if(!BY.has(sp)||sp>(old?649:807)||!(ver in VER)||ver>(old?23:41)||ver===34)continue;
    if(u32(rec,old?0x38:0x74)>>>30&1)continue;
    const flags=rec[old?0x40:0x1D],gen45=old&&ver!=20&&ver!=21&&ver!=22&&ver!=23;
    const named=u32(rec,old?0x38:0x74)>>>31&&!gen45;
    const pv=old?pid:u32(rec,0x18);
    const hatched=!!metDate(rec,old?0x78:0xD1);
    const gen5Origin=ver>=20&&ver<=23;
    const natureIndex=old?(gen5Origin?rec[0x41]:pid%25):rec[0x1C];
    out.push({sp,form:storedForm(sp,flags>>>3,old?45:67,ver),method:hatched?'Œufs':'',shiny:(tid^sid^(pv&0xFFFF)^(pv>>>16))<(old?8:16),
      pid:String(pv),sig:`${pv}:${tid}:${sid}`,game:gameOf(ver,rec[0xE3]),ivs:readIVs(u32(rec,old?0x38:0x74)),
      nature:natures[natureIndex]||'',
      distinctions:readDistinctions(rec,old?flagsPK4:flagsPK7),
      leafCrown:old&&(rec[0x41]&0x3f)===0x3f,
      ability:abilityNames[rec[old?0x15:0x14]]||'',sex:flags&4?'':flags&2?'F':'M',
      ball:ball(old?([7,8,10,11,12].includes(ver)?Math.max(rec[0x83],rec[0x86]):rec[0x83]):rec[0xDC]),
      nick:named?utf16(rec,old?0x48:0x40,old?11:13):gen45&&u32(rec,0x38)>>>31?decode(C4,Array.from({length:11},(_,i)=>u16(rec,0x48+i*2)),0xFFFF):'',
      date:metDate(rec,old?0x7B:0xD4)});
  }
  return out;
}

/* Génération 3 */
function gen3(buf){
  if(buf.length<0xE000)return[];
  const slot=base=>{
    const sec={};let index=-1;
    for(let i=0;i<14;i++){
      const o=base+i*0x1000;
      if(o+0x1000>buf.length||u32(buf,o+0xFF8)!=0x08012025)continue;
      sec[u16(buf,o+0xFF4)]=buf.subarray(o,o+0xF80);index=u32(buf,o+0xFFC);
    }
    return{sec,index,n:Object.keys(sec).length};
  };
  const slots=[slot(0),slot(0xE000)].filter(s=>s.n==14).sort((a,b)=>b.index-a.index);
  if(!slots.length)return[];
  const sec=slots[0].sec,pc=new Uint8Array(9*0xF80),out=[];
  for(let i=5;i<14;i++)pc.set(sec[i],(i-5)*0xF80);
  const read=(b,o)=>{
    if(o+80>b.length)return;
    const pid=u32(b,o),ot=u32(b,o+4);
    if(!pid&&!ot)return;
    const d=b.slice(o+32,o+80),key=(pid^ot)>>>0;
    for(let i=0;i<48;i++)d[i]^=key>>>(8*(i%4))&0xFF;
    if(sum16(d,0,48)!=u16(b,o+28))return;
    const ord=G3ORD[pid%24],g=ord.indexOf('G')*12,m=ord.indexOf('M')*12;
    const id=u16(d,g),sp=id<=251?id:HOENN[id-277],origin=u16(d,m+2),ver=origin>>>7&15;
    if(!id||!BY.has(sp)||u32(d,m+4)>>>30&1)return;
    const tid=ot&0xFFFF,sid=ot>>>16;
    out.push({sp,form:sp===201?unownPID(pid):'',shiny:(tid^sid^(pid&0xFFFF)^(pid>>>16))<8,pid:String(pid),sig:`${pid}:${tid}:${sid}`,
      game:ver>=1&&ver<=5?gameOf(ver):'Autre',ivs:readIVs(u32(d,m+4)),distinctions:readG3Ribbons(u32(d,m+8)),nature:natures[pid%25],sex:'',ball:ball(origin>>>11&15),nick:b[o+18]==1?'':custom(decode(C3,b.subarray(o+8,o+18),0xFF),sp),date:'',method:ver&&!(origin&127)?'Œufs':''});
  };
  for(let o=4;o<4+420*80;o+=80)read(pc,o);
  for(let o=0;o<=sec[1].length-80;o+=4)read(sec[1],o);
  return out;
}

/* Génération 2 (versions occidentales) */
function gen2(buf){
  if(buf.length<0x8000||buf.length>0x8100)return[];
  const out=[],lists=[[20,32],[6,48]];
  for(const[cap,size]of lists)for(let o=0;o+cap+2+cap*size<=0x8000;o++){
    const n=buf[o];
    if(n<1||n>cap||buf[o+n+1]!=0xFF)continue;
    const base=o+cap+2;let ok=true;
    for(let i=0;i<n&&ok;i++){
      const listed=buf[o+1+i],p=base+i*size,sp=buf[p],lvl=buf[p+0x1F];
      ok=sp>=1&&sp<=251&&(listed==sp||listed==0xFD)&&lvl>=1&&lvl<=100;
    }
    if(!ok)continue;
    for(let i=0;i<n;i++){
      if(buf[o+1+i]==0xFD)continue;
      const p=base+i*size,sp=buf[p],a=buf[p+0x15],b=buf[p+0x16],atk=a>>4,tid=buf[p+6]<<8|buf[p+7];
      out.push({sp,form:sp===201?unownDV(a,b):'',shiny:(a&15)==10&&b==0xAA&&[2,3,6,7,10,11,14,15].includes(atk),
        // Une fiche G2 native n’indique pas de version d’origine fiable.
        dvs:[((atk&1)<<3)|((a&1)<<2)|((b>>4&1)<<1)|(b&1),atk,a&15,b>>4,b&15],sig:`g2:${tid}:${a}:${b}:${sp}`,game:'Or / Argent / Cristal',sex:'',ball:'',nick:custom(decode(C2,buf.subarray(base+cap*size+cap*11+i*11,base+cap*size+cap*11+i*11+11),0x50),sp),date:'',method:''});
    }
  }
  return out;
}

function readSave(buf){
  let all=gen2(buf);
  if(!all.length)all=gen3(buf);
  if(!all.length)all=scanPk(buf,136).concat(scanPk(buf,232));
  // Plusieurs copies d’une même signature (équipe, PC, ancien bloc…) ne
  // doivent pas faire choisir arbitrairement l’origine de la dernière lue.
  const rows=new Map();
  for(const p of all){
    const previous=rows.get(p.sig);
    if(previous&&(previous.sp!==p.sp||previous.form!==p.form))p.form=''
    if(previous&&previous.game!==p.game){
      p.game=[...GAME_LEGACY_MEMBERS.keys()].find(group=>
        gameInScope(previous.game,group)&&gameInScope(p.game,group))||'Autre';
    }
    rows.set(p.sig,p);
  }
  return [...rows.values()];
}

self.onmessage=({data})=>{
  BY=data.species
  try{
    const rows=data.gen?readSwitchPokemon(data.bytes,data.gen):readSave(data.bytes)
    self.postMessage({result:rows})
  }catch{
    self.postMessage({error:'Sauvegarde illisible ou incomplète.'})
  }
}

// PKHeX.Core/PKM/{PK4,PK5,PK6,PK7,Shared/G8PKM,PK9}.cs et Util/Conversion/FormConverter.cs.
// Les blocs 136 et 232 octets sont communs à deux générations. Le jeu d’origine
// ne détermine pas toujours le format après transfert.
function unownPID(pid){
 const bits=((pid>>>24&3)<<6)|((pid>>>16&3)<<4)|((pid>>>8&3)<<2)|(pid&3)
 return displayForms[201][bits%28][0]
}
function unownDV(a,b){
 const bits=((a&0x60)<<1)|((a&6)<<3)|((b&0x60)>>3)|((b&6)>>1)
 return String.fromCharCode(65+Math.floor(bits/10))
}
const saveOrder={
 128:[0,1,2,3],172:[0,1],386:[0,1,2,3],412:[0,1,2],413:[0,1,2],
 422:[0,1],423:[0,1],479:[0,1,2,3,4,5],483:[0,1],484:[0,1],487:[0,1],492:[0,1],
 550:[0,1,2],585:[0,1,2,3],586:[0,1,2,3],641:[0,1],642:[0,1],645:[0,1],
 646:[0,2,1],647:[0,1],649:[0,1,2,3,4],658:[0,1],
 666:[1,2,3,4,5,6,0,7,8,9,10,11,12,13,14,15,16,17,18,19],
 669:[0,1,2,3,4],670:[0,1,2,3,4,5],671:[0,1,2,3,4],676:[0,1,2,3,4,5,6,7,8,9],
 710:[0,1,2,3],711:[0,1,2,3],718:[0,1,1,0],720:[0,1],741:[0,1,2,3],744:[0,1],
 745:[0,1,2],800:[0,1,2],801:[0,1],849:[0,1],854:[0,1],855:[0,1],
 892:[0,1],893:[0,1],898:[0,1,2],901:[0,1],905:[0,1],925:[1,0],
 931:[0,1,2,3],978:[0,1,2],982:[0,1],999:[0,1],1012:[0,1],1013:[0,1],1017:[0,1,2,3]
}
function storedForm(sp,code,format,origin,decoration){
 const choices=displayForms[sp]
 if(!choices||!Number.isInteger(code)||code<0)return ''
 const gen=format===45?5:format===67?7:format
 let pos=saveOrder[sp]?.[code]
 if(sp===201)pos=code
 if(sp===25){
  // Pas de distinction sûre costume/casquette pour un PK6 transférable.
  if(!code||gen<7||(format===67&&![30,31,32,33].includes(origin)))return ''
  pos=code<=7||gen>=8&&code<=9?code+6:undefined
 }
 if(sp===133)return '' // Évoli partenaire : PB7 non pris en charge
 if(sp===172&&format!==45)return ''
 if((sp===483||sp===484)&&gen<8)return ''
 if(sp===128&&gen<9||sp===550&&code===2&&gen<8)return ''
 if(sp===493||sp===773){
  // En G4 le type inconnu décale les types suivants. Éviter les cas ambigus.
  if(format===45&&code>=9&&origin<20)return ''
  if(code>17||code===17&&gen<6)return ''
  const type=displayForms[773][code]?.[1]
  pos=sp===773?code:code===0?0:choices.findIndex(([,s])=>s===String(type).replace('773-','493-'))
 }
 if(sp===774)pos=code%7
 if(sp===774&&code>=14)return ''
 if(sp===869){
  if(code>=9||!Number.isInteger(decoration)||decoration<0||decoration>6)return ''
  pos=decoration*9+code
 }
 if(pos===undefined&&code){
  const region=sp===52&&code===2?'Galar':code===(sp===80||sp===555?2:1)?choices[1]?.[0]:''
  const first={Alola:7,Galar:8,Hisui:8,Paldea:9}[region]
  if(first&&gen>=first)return region
 }
 return choices[pos]?.[0]||''
}
