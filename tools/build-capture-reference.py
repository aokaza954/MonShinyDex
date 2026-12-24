"""Compile locally downloaded factual tables into a static suggestion catalogue.

Inputs: PokeAPI CSVs, PKHeX master archive extracted, optional Poképédia
categorymembers JSON (page titles only). See CAPTURE-REFERENCE.md.
No external API calls at runtime.
"""
import csv, json, re, sys, unicodedata, hashlib
from pathlib import Path
from collections import defaultdict
src=Path(sys.argv[1])
root=Path(__file__).resolve().parents[1]
def rows(n):
    with (src/(n+'.csv')).open(encoding='utf-8-sig',newline='') as f: return list(csv.DictReader(f))
def norm(x): return ''.join(c for c in unicodedata.normalize('NFD',x.casefold().replace('’',"'").replace('œ','oe').replace('nº','n°')) if not unicodedata.combining(c))
def tidy(x):
    x=x.strip().replace('’',"'").replace('TAUPIQUEUR','Taupiqueur').replace('CHETIFLOR','Chétiflor').replace('RAMOLOSS','Ramoloss')
    x=re.sub(r' \((?:Kanto|Johto|Hoenn|Sinnoh|Unys|Kalos|Alola|Galar|Paldea|Hisui|RSE|RFVF|E)\)$','',x)
    aliases={"Cave Taupiqueur":"Grotte Taupiqueur","Grotte Revêche":"Grotte des Égarés","Forêt Vestigion":"Forêt de Vestigion","Mine Charbourg":"Mine de Charbourg","Les Eoliennes":"Parc Éolien","Grotte Retour":"Grotte du Retour","Ile Nouvellelune":"Île Nouvellune","Chemin Source":"Chemin de la Source","Entrée Charbourg":"Entrée de Charbourg","Pré Floraville":"Pré de Floraville","Bibl. Joliberges":"Bibliothèque de Joliberges","C. Com. Voilaroc":"Centre Commercial de Voilaroc","Marché Rivamar":"Marché de Rivamar","Rive Lac Courage":"Rive du Lac Courage","Rive Lac Savoir":"Rive du Lac Savoir","Rive Lac Vérité":"Rive du Lac Vérité","Ruines Bonville":"Ruines de Bonville","Temple Frimapic":"Temple de Frimapic","Source Adieu":"Source des Adieux","PWT":"Pokémon World Tournament","Village Myokara":"Myokara","Tour de Combat (RS) / Zone de Combat":"Tour de Combat"}
    x=re.sub(r' \((?:troisième|quatrième) génération\)$','',x)
    return aliases.get(x,x)
def valid(x):
    return bool(x and re.search(r'[a-zA-ZÀ-ÿ]',x) and not re.search(r'(?i)inutilisé|^inconnu|^sillonnant |endroit (?:myst|lointain|inconnu)|^île sevii \d+|^empty room|^sewer entrance|^\(|^\[|\\x|^liste |^catégorie:|^portail:|^lieu de ',x))
p=src/'PKHeX-master/PKHeX.Core/Resources'
def met(folder,stem,lo=0,hi=10000,exclude=()):
    lines=(p/f'text/locations/{folder}/text_{stem}_00000_fr.txt').read_text(encoding='utf-8-sig').splitlines()
    return [tidy(x) for i,x in enumerate(lines) if lo<=i<=hi and i not in exclude and valid(x)]
cats=json.loads((src/'categories.json').read_text()) if (src/'categories.json').exists() else {}
def category(s):
    return [tidy(x) for x in cats.get('Lieu de Pokémon '+s,[]) if valid(x)]
def cat(*s): return sum((category(x) for x in s),[])
names={r['location_id']:r['name'] for r in rows('location_names') if r['local_language_id']=='5'}
areas={r['id']:r['location_id'] for r in rows('location_areas')}
versions={r['identifier']:r['id'] for r in rows('versions')}
enc=defaultdict(set)
for e in rows('encounters'):
    if (loc:=areas.get(e['location_area_id'])) in names: enc[e['version_id']].add(tidy(names[loc]))
def encounters(*v): return sorted(set().union(*(enc[versions[x]] for x in v if x in versions)))
def combine(*parts,exclude=()):
    skip={norm(tidy(x)) for x in exclude}
    d={}
    # Wiki titles first, then technical location names / encounter evidence.
    for x in sum((list(a) for a in parts),[]):
        x=tidy(x)
        if valid(x) and norm(x) not in skip: d.setdefault(norm(x),x)
    return sorted(d.values(),key=norm)
places={}; sources={}; game_info={}
def add(games,gen,key,base=(),wiki=(),version=(),exclude=()):
    for g,v in zip(games,version or ['']*len(games)):
        e=encounters(v)
        if g in ('Épée','Bouclier'):
            e+=encounters('the-isle-of-armor-'+v,'the-crown-tundra-'+v)
        places[g]=combine(wiki,base,e,exclude=exclude)
        sources[g]={'wiki':len(wiki),'met':len(set(base)),'encounters':len(e),'total':len(places[g])}
        game_info[g]=[gen,key]
kanto=cat('Rouge et Bleu')
add(['Rouge','Bleu','Vert'],1,'',wiki=kanto,version=['red','blue','green-japan'])
add(['Jaune'],1,'',wiki=cat('Jaune'),version=['yellow'])
for games,c,v in [(['Or','Argent'],'Or et Argent',['gold','silver']),(['Cristal'],'Cristal',['crystal'])]:
    add(games,2,'',met('gen2','gsc',1,95,exclude=[29] if c!='Cristal' else []),cat(c),v)
for g in ['Rouge','Bleu','Vert','Jaune','Or','Argent','Cristal']:
    places[g+' (CV)']=places[g]; sources[g+' (CV)']=sources[g]; game_info[g+' (CV)']=game_info[g]
rse=met('gen3','rsefrlg',0,87)
rse=[x.replace('Tour de Combat (RS) / Zone de Combat','Tour de Combat') for x in rse]
# Kanto/Sevii do not leak into Hoenn; Emerald-only location IDs are separate.
for g,v,key in [('Rubis','ruby','rs'),('Saphir','sapphire','rs'),('Émeraude','emerald','e')]:
    extra=met('gen3','rsefrlg',197,212) if key=='e' else []
    add([g],3,key,rse+extra,cat('Émeraude' if key=='e' else 'Rubis et Saphir'),[v],exclude=['Zone de Combat','Tour Mirage','Planque Aqua' if g=='Rubis' else 'Planque Magma'] if key=='rs' else ['Tour de Combat (RS) / Zone de Combat','Tour de Combat'])
for g,v,key in [('Rouge Feu','firered','fr'),('Vert Feuille','leafgreen','lg')]:
    add([g],3,key,met('gen3','rsefrlg',88,196),cat('Rouge Feu et Vert Feuille'),[v])
for g,mark in [('Pokémon Colosseum','C'),('Pokémon XD','XD')]:
    raw=met('gen3','cxd',1,252)
    b=[m.group(1).strip() for r in raw for m in re.finditer(r'([^/]+?) \('+mark+r'\)',r)]
    extra=['Relique Sacrée','Centre de Formation Pokémon','Métro de Suerebe','Colisée de Phénacit'] if mark=='C' else ['Poké Place Grotte','Poké Place Oasis','Poké Place Roche','ONBS','Laboratoire de Pokémon Obscurs']
    add([g],3,'e',b,extra)
for g,v,k in [('Diamant','diamond','dp'),('Perle','pearl','dp'),('Platine','platinum','pt')]:
    add([g],4,k,met('gen4','hgss',1,125 if k=='pt' else 111),cat('Platine' if k=='pt' else 'Diamant et Perle'),[v],exclude=['GTS'] if k=='pt' else [])
add(['HeartGold','SoulSilver'],4,'hgss',met('gen4','hgss',126,234),cat('Or HeartGold et Argent SoulSilver')+cats.get('Route du Pokéwalker',[]),['heartgold','soulsilver'])
for g,v,k,exc in [('Noir','black','bw',['Forêt Blanche','Arbre Creux Blanc','PWT']),('Blanc','white','bw',['Ville Noire','Gratte-Ciel Noir','PWT']),('Noir 2','black-2','b2w2',['Forêt Blanche','Arbre Creux Blanc','Hangar Frigorifique','Route 10']),('Blanc 2','white-2','b2w2',['Ville Noire','Gratte-Ciel Noir','Hangar Frigorifique','Route 10'])]:
    add([g],5,k,met('gen5','bw2',4,153 if k=='b2w2' else 116,exclude=range(76,106)),cat('Noir 2 et Blanc 2' if k=='b2w2' else 'Noir et Blanc'),[v],exclude=exc+['Repaire Team Flare','Pokémon World Tournament'] if k=='bw' else exc+['Repaire Team Flare'])
add(['X','Y'],6,'xy',met('gen6','xy',6,169),cat('X et Y'),['x','y'])
for g,v,exc in [('Rubis Oméga','omega-ruby',['Planque Aqua']),('Saphir Alpha','alpha-sapphire',['Planque Magma'])]:
    add([g],6,'ao',met('gen6','xy',170,400),cat('Rubis Oméga et Saphir Alpha'),[v],exclude=exc)
for g,v,k,exc in [('Soleil','sun','sm',['Autel de la Lune','Lac du Halo Lunaire']),('Lune','moon','sm',['Autel du Soleil','Lac du Halo Solaire']),('Ultra-Soleil','ultra-sun','uu',['Autel de la Lune']),('Ultra-Lune','ultra-moon','uu',['Autel du Soleil'])]:
    add([g],7,k,met('gen7','sm',6,232 if k=='uu' else 197),cat('Ultra-Soleil et Ultra-Lune' if k=='uu' else 'Soleil et Lune'),[v],exclude=exc)
add(["Let's Go Pikachu","Let's Go Évoli"],7,'',met('gen7','gg',3),cat(": Let's Go, Pikachu et Let's Go, Évoli") or cats.get("Lieu de Pokémon : Let's Go, Pikachu et Let's Go, Évoli",[]),['lets-go-pikachu','lets-go-eevee'])
add(['Épée','Bouclier'],8,'swsh',met('gen8','swsh',6),cat('Épée et Bouclier'),['sword','shield'])
add(['Diamant Étincelant','Perle Scintillante'],8,'bdsp',met('gen8b','bdsp'),cat('Diamant Étincelant et Perle Scintillante'),['brilliant-diamond','shining-pearl'])
add(['Légendes Arceus'],8,'',met('gen8a','la',6),cats.get('Lieu de Légendes Pokémon : Arceus',[]),['legends-arceus'])
for g,v,exc in [('Écarlate','scarlet',['Académie Raisin']),('Violet','violet',['Académie Orange'])]:
    add([g],9,'sv',met('gen9','sv',6),cat('Écarlate et Violet'),[v],exclude=exc)
add(['Légendes Z-A'],9,'',met('gen9a','za',6)+['Illumis'],cats.get('Lieu de Légendes Pokémon : Z-A',[]),['legends-za'])
add(['Pokémon GO','Autre'],0,'')
# Localized numeric identifiers kept distinct from names to reuse canonical SAV labels.
an={int(r['ability_id']):r['name'] for r in rows('ability_names') if r['local_language_id']=='5'}
current=defaultdict(dict); past=defaultdict(lambda:defaultdict(dict))
for r in rows('pokemon_abilities'):
    current[int(r['pokemon_id'])][int(r['slot'])]=int(r['ability_id'])
for r in rows('pokemon_abilities_past'):
    past[int(r['pokemon_id'])][int(r['slot'])][int(r['generation_id'])]=int(r['ability_id'] or 0)
vg={r['id']:int(r['generation_id']) for r in rows('version_groups')}
order={r['id']:int(r['order']) for r in rows('version_groups')}
intro_order={}
intro={}
for r in rows('pokemon_forms'):
    pid=int(r['pokemon_id']); g=vg[r['introduced_in_version_group_id']]
    intro[pid]=min(g,intro.get(pid,99))
    intro_order[pid]=min(order[r['introduced_in_version_group_id']],intro_order.get(pid,99))
historical={}
for pid,slots in current.items():
    by=[]
    for g in range(3,10):
        if intro.get(pid,99)>g: by.append([]); continue
        vals=[]
        for slot in sorted(set(slots)|set(past[pid])):
            if slot==3 and g<5: continue
            eligible=sorted((year,a) for year,a in past[pid][slot].items() if year>=g)
            a=eligible[0][1] if eligible else slots.get(slot,0)
            if a in an and a not in [abs(x) for x in vals]: vals.append(-a if slot==3 else a)
        by.append(vals)
    historical[pid]=by
# Game-specific base species records from the documented personal table layout.
# [record size, first ability offset, ability width, number of slots, max species, presence test]
spec={
 'rs':(0x1c,0x16,1,2,386,None),'e':(0x1c,0x16,1,2,386,None),'fr':(0x1c,0x16,1,2,386,None),'lg':(0x1c,0x16,1,2,386,None),
 'dp':(0x2c,0x16,1,2,493,None),'pt':(0x2c,0x16,1,2,493,None),'hgss':(0x2c,0x16,1,2,493,None),
 'bw':(0x3c,0x18,1,3,649,None),'b2w2':(0x4c,0x18,1,3,649,None),'xy':(0x40,0x18,1,3,721,None),'ao':(0x50,0x18,1,3,721,None),
 'sm':(0x54,0x18,1,3,802,None),'uu':(0x54,0x18,1,3,807,None),
 'swsh':(0xb0,0x18,2,3,898,(0x21,64)),'bdsp':(0x44,0x18,2,3,493,(0x21,64)),'sv':(0x50,0x12,2,3,1025,(0x1c,255))
}
tables={}
for k,(size,start,width,count,maximum,present) in spec.items():
    data=(p/f'byte/personal/personal_{k}').read_bytes()
    assert len(data)%size==0 and len(data)//size>maximum,(k,len(data))
    table=[[]]
    for i in range(1,maximum+1):
        rec=data[i*size:(i+1)*size]
        vals=[]
        if not present or rec[present[0]]&present[1]:
            for slot in range(count):
                off=start+slot*width
                a=int.from_bytes(rec[off:off+width],'little')
                if a in an and a not in [abs(x) for x in vals]: vals.append(-a if slot==2 else a)
        table.append(vals)
    tables[k]=table
from location_audit import apply as audit_places, audit_summary
before_places=places
places,place_aliases=audit_places(places)
for g in sources: sources[g]={**sources[g],'total':len(places[g])}
data={'places':places,'placeAliases':place_aliases,'games':game_info,'names':an,'history':historical,'tables':tables,'introOrder':intro_order}
(root/'capture-reference-data.js').write_text('// Generated by tools/build-capture-reference.py. See CAPTURE-REFERENCE.md.\nconst captureReferenceData='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
(root/'capture-reference-audit.json').write_text(json.dumps({'coverage':sources,'phase2':audit_summary(before_places,places,place_aliases),'species_or_forms':len(historical),'ability_names':len(an),'tables':{k:sum(bool(x) for x in v) for k,v in tables.items()},'sources':{f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in sorted([*src.glob('*.csv'),*src.glob('categories.json'),*src.glob('pkhex.tar.gz')])}},ensure_ascii=False,indent=2)+'\n')
