"""Phase 2: version-scoped corrections of factual names, not a legality checker.
Sources and coverage in LOCATION-AUDIT.md. No network access or changes to user data.
Run on the original generated catalogue (or from build-capture-reference.py).
"""
import json
import re
import unicodedata
from pathlib import Path
from collections import defaultdict

def fold(x):
    return ''.join(c for c in unicodedata.normalize("NFD",x.casefold().replace("’","'").replace("œ","oe").replace("nº","n°")) if not unicodedata.combining(c)).strip()

def apply(places):
    places={g:set(names) for g,names in places.items()}
    aliases=defaultdict(dict)
    def games(g): return [g]+([g+' (CV)'] if g+' (CV)' in places else [])
    def scope(gs): return [g for base in gs for g in games(base)]
    def add(gs,*names):
        for g in scope(gs): places[g].update(names)
    def remove(gs,*names):
        for g in scope(gs):
            places[g].difference_update(names)
            for x in names: aliases[g].pop(x,None)
    def rename(gs,canonical,*old):
        for g in scope(gs):
            found=[v for v in old if v in places[g]]
            if found or canonical in places[g]:
                places[g].difference_update(old); places[g].add(canonical)
                for v in old:
                    if fold(v)!=fold(canonical): aliases[g][v]=canonical
                # Retarget earlier aliases; prevent stale and chained targets.
                for k,v in list(aliases[g].items()):
                    if v in old: aliases[g][k]=canonical
    def synonym(gs,canonical,*other):
        for g in scope(gs):
            if canonical in places[g]:
                for v in other:
                    if fold(v)!=fold(canonical): aliases[g][v]=canonical
    rby=['Rouge','Bleu','Vert','Jaune']
    gsc=['Or','Argent','Cristal']
    rse=['Rubis','Saphir','Émeraude']
    frlg=['Rouge Feu','Vert Feuille']
    hgss=['HeartGold','SoulSilver']
    dppt=['Diamant','Perle','Platine']
    bdsp=['Diamant Étincelant','Perle Scintillante']
    bw=['Noir','Blanc']; b2w2=['Noir 2','Blanc 2']
    xy=['X','Y']; oras=['Rubis Oméga','Saphir Alpha']
    sm=['Soleil','Lune']; usum=['Ultra-Soleil','Ultra-Lune']
    lgpe=["Let's Go Pikachu","Let's Go Évoli"]; swsh=['Épée','Bouclier']
    sv=['Écarlate','Violet']; za=['Légendes Z-A']; la=['Légendes Arceus']
    gc=['Pokémon Colosseum','Pokémon XD']
    # Preserve the historical in-game name before the remakes' localization changes.
    for new,old in [('Caverne Azurée','Grotte Inconnue'),('Laboratoire de Cramois\'Île','Laboratoire Pokémon'),('Laboratoire Pokémon du Professeur Chen','Labo Pokémon du Prof. Chen')]:
        rename(rby,old,new)
    rename(frlg,'Labo Pokémon du Prof. Chen','Laboratoire Pokémon du Professeur Chen')
    rename(frlg,"Laboratoire Pokémon","Laboratoire de Cramois'Île")
    rename(gsc,'Labo Pokémon de Chen','Laboratoire Pokémon du Professeur Chen')
    for canonical,other in [('Grotte','Grotte Sombre'),('Cave Taupiqueur','Grotte Taupiqueur'),('Centrale','Centrale abandonnée')]:
        rename(rby+gsc+frlg+hgss,canonical,other)
        rename(lgpe,other,canonical)
    for old,new in [('Tour Ferraille','Tour Carillon'),('Antre Noire','Antre Noir'),('Manoir Céladon','Résidence Céladon'),('Square du Mont Sélénite','Aire de repos du Mont Sélénite'),('Station de Radio de Kanto','Tour Radio de Kanto'),('Train Magnet','Train Magnétique'),('Souterrain','Doublon-Tunnel')]:
        rename(gsc,old,new)
        rename(hgss,new,old)
    # GSC's mountain and cave swap names in the remakes; do not merge two areas.
    rename(gsc,'Mont Argent','Mont Argenté')
    # The modern mountain name is not an alias for the original cave.
    for g in scope(gsc): aliases[g].pop('Mont Argenté',None)
    synonym(hgss,'Grotte Argentée','Mont Argent')
    rename(gsc,'Station de Radio de Kanto','Tour Radio Lavan.')
    rename(gsc,'Tour Radio de Doublonville','Tour Radio')
    rename(hgss,'Tour Radio de Doublonville','Tour Radio')
    rename(gsc,'Bateau Express','Aquaria')
    rename(hgss,'Aquaria','Bateau Express')
    rename(rby+frlg+gsc,'Manoir Céladon','Résidence Céladon')
    rename(rby+frlg,'Casino Rocket','Casino de Céladopole')
    rename(gsc+hgss,'Casino de Céladopole','Casino Rocket')
    for gs,name in [(rby+frlg,'Casino Rocket'),(gsc+hgss,'Casino de Céladopole')]: add(gs,name)
    add(lgpe,'Salle d\'arcade Rocket','Pension Pokémon')
    add(rby+frlg,'Pension Pokémon')
    add(gsc+hgss,'Pension Pokémon','Laboratoire du Professeur Orme')
    add(hgss,'Casino de Doublonville','Boutique du Pokéathlon','Tour de Combat')
    # Gen II: the tower is Crystal-exclusive, including Virtual Console.
    rename(['Cristal'],'Tour de Combat','Tour de Combat (deuxième génération)')
    remove(['Or','Argent'],'Tour de Combat','Tour de Combat (deuxième génération)')
    rename(['Cristal'],'Centre de communication Pokémon (Japon)','Pokémon Communication Center')
    for n in (19,20,21,40,41):
        # Game Boy met strings use Route, modern encyclopedias use Chenal.
        rename(gsc,f'Route {n}',f'Chenal {n}')
        synonym(hgss,f'Chenal {n}',f'Route {n}')
    for old,new in [('Grotte Island',"Grotte de l'Îlot"),('Village Myokara','Myokara')]:
        rename(rse,old,new); rename(oras,new,old)
    add(['Émeraude'],'Tour de Combat')
    add(rse+oras,'Pension Pokémon','Laboratoire du Professeur Seko')
    add(rse,'Ligue Pokémon')
    # Team bases are opposite in the paired Hoenn games. Both appear in Emerald.
    rename(['Rubis','Rubis Oméga'],'Planque Magma','Planque')
    rename(['Saphir','Saphir Alpha'],'Planque Aqua','Planque')
    remove(['Rubis','Rubis Oméga'],'Planque Aqua')
    remove(['Saphir','Saphir Alpha'],'Planque Magma')
    remove(['Émeraude'],'Planque')
    for gs in [rby+frlg,gsc]:
        rename(gs,'Souterrain (Routes 5-6)','Souterrain (Azuria ⇄ Carmin sur Mer)')
        rename(gs,'Souterrain (Routes 7-8)','Souterrain (Lavanville ⇄ Céladopole)')
    rename(lgpe,'Souterrain (Azuria ⇄ Carmin sur Mer)','Souterrain (Routes 5-6)')
    rename(lgpe,'Souterrain (Lavanville ⇄ Céladopole)','Souterrain (Routes 7-8)')
    for n in range(1,8): rename(frlg,f'Île {n}',f'Île {n} (ville)')
    rename(frlg,'Chambre Jonquatre','Chambre Jonquatr')
    rename(frlg,'Entrée Canyon','Entrée du Canyon')
    rename(frlg,"Pré de l'Île 5",'Pré Ile 5')
    rename(frlg,'Entrepôt Rocket','Entrepôt')
    rename(frlg,'Centre commercial de Céladopole','Cent. Commercial')
    # Rhode: abbreviations from the internal tables, with distinct locations retained.
    for official,raw in [('Centre de Formation Pokémon','CFP'),('Colisée de Phénacit','Colisee Phénacit'),('Colosseum de Pyrite','Colosseum Pyrite'),('Colosseum de Suerebe','Colosseum Suerebe'),('Colosseum de Targare','Colosseum Targare'),('Colosseum de Rhode','Colosseum Rhode'),('Métro de Suerebe','Station de Suerebe')]:
        rename(gc,official,raw)
    rename(['Pokémon XD'],'Laboratoire de Pokémon Obscurs','Labo Ombre')
    rename(['Pokémon XD'],'Poké Place Grotte','Grotte')
    rename(['Pokémon XD'],'Poké Place Oasis','Oasis')
    rename(['Pokémon XD'],'Poké Place Roche','Roche')
    add(['Pokémon XD'],'Poké Place','Magasin de Mécanique de Zack')
    # Sinnoh before/after BDSP localization revision.
    pairs=[('Bâtiment Galaxie de Voilaroc','QG Team Galaxie','QG Galaxie','Centre Galaxie de Voilaroc'),
      ('Centre Commercial Voilaroc','Centre Commercial de Voilaroc'),('Chemin Source','Chemin de la Source'),
      ('Entrée Charbourg','Entrée de Charbourg'),('Forêt Vestigion','Forêt de Vestigion'),
      ('Grotte Retour','Grotte du Retour'),('Grotte Revêche','Grotte des Égarés','Grotte Revèche'),
      ('Grotte Ruineman.','Grotte du Ruinophile','Grotte Ruinem.'),('Les Éoliennes','Parc Éolien'),
      ('Mine Charbourg','Mine de Charbourg'),('Pré Floraville','Pré de Floraville'),
      ('Rive Lac Courage','Rive du Lac Courage'),('Rive Lac Savoir','Rive du Lac Savoir'),('Rive Lac Vérité','Rive du Lac Vérité'),
      ('Ruines Bonville','Ruines de Bonville'),('Source Adieu','Source des Adieux'),('Temple Frimapic','Temple de Frimapic'),
      ('Tunnel Ruineman.','Tunnel du Ruinophile','Tunnel Runiem.')]
    for old,new,*other in pairs:
        rename(dppt,old,new,*other)
        rename(bdsp,new,old,*other)
    rename(dppt,'Musée Minier de Charbourg','Musée Minier')
    rename(dppt,'Casino de Voilaroc','Casino')
    rename(dppt,'Café Combats','Café Combat')
    rename(['Platine'],'Centre Galaxie de Vestigion','Team G Vestigion')
    add(dppt+bdsp,'Laboratoire du Professeur Sorbier','Pension Pokémon')
    remove(bdsp,'Casino de Voilaroc','Casino','Pension Pokémon')
    add(bdsp,'Garderie Pokémon')
    # The Great Marsh, Underground and Ramanas Park are not exchangeable across releases.
    for gs in [dppt,bdsp]: add(gs,'Ligue Pokémon')
    # Unys: distinct sequels, but old gym buildings are still visitable.
    for gs in [bw,b2w2]:
        rename(gs,'Route Victoire','Route Victoire (Noir et Blanc)','Route Victoire (Noir 2 et Blanc 2)')
        rename(gs,'Centre Commercial R9','Centre Commercial')
        add(gs,'Laboratoire du Professeur Keteleeria','Pension Pokémon')
    remove(bw,"Manoir de l'Étrange")
    # Preserve the ordinary exclusive city; both challenges can be unlocked by keys,
    # but no unverified opposite-city label is inserted.
    for gs in [bw,b2w2]:
        remove(['Noir' if gs==bw else 'Noir 2'],'Forêt Blanche')
        remove(['Blanc' if gs==bw else 'Blanc 2'],'Ville Noire')
    # Kalos route numbers and nicknames refer to the same route.
    for n,alias in {1:'Sentier Croquis',2:'Chemin Progrès',3:'Chemin Ouvert',4:'Route Fleurie',5:'Chemin du Versant',6:'Allée du Palais',7:'Chemin des Berges',8:'Falaise Muraille',9:'Piste Piquante',10:'Route Menhir',11:'Chemin Miroir',12:'Chemin Fourrage',13:"Steppe d'Illumis",15:'Chemin Brun',16:'Chemin Tristesse',17:'Route Mammochon',18:'Chemin des Gorges',19:'Chemin du Val',20:'Bois du Dédale',21:'Chemin Final',22:'Chemin Détour'}.items():
        rename(xy,f'Route {n}',alias)
    rename(xy,'Fort-Vanitas','Fort de Vanitas')
    remove(xy,'Kalos (Sillonnant)')
    add(xy,'Pension Pokémon','Laboratoire du Professeur Platane')
    # Both parallel-world altars and lakes are possible in all four Alola games.
    add(sm+usum,'Autel du Soleil','Autel de la Lune','Lac du Halo Lunaire','Lac du Halo Solaire','Laboratoire du Professeur Euphorbe','Garderie Pokémon')
    remove(sm+usum,'New Lavandia','Autel du Soleil et de la Lune')
    # DLC-specific regional categories plus official names for the eight Galar stadia.
    rename(swsh,'Tour de Combat','Tour de Combat (huitième génération)')
    add(swsh,'Boutique Watt','Maison du joueur','Laboratoire du Professeur Magnolia','Garderie Pokémon')
    # French localization "Terra-Dôme" stays separate from its four biomes.
    rename(sv,'Lac Cristallin','Lac Cristallin (Septentria)')
    add(sv,'Exlor')
    # ZA qualifier suffixes are page disambiguation, not part of the place.
    for n in ['Méga-Dimension','Mer Primaire','Société Quazar','Terre Finale']:
        rename(za,n,n+' (lieu)')
    rename(za,'Le Ball-Bazar','Ball-Bazar')
    rename(za,'Grand Hôtel Le Crésus','Le Crésus')
    # Do not collapse subareas into their parent article (Hisui, parks and gates).
    # All named stadia / gyms confirmed from the main-series gym table. Names are
    # descriptive in games that do not store a separate met-location ID.
    kanto_gyms=["Arène d'Argenta","Arène d'Azuria",'Arène de Carmin sur Mer','Arène de Céladopole','Arène de Parmanie','Arène de Safrania',"Arène de Cramois'Île",'Arène de Jadielle']
    johto_gyms=['Arène de Mauville',"Arène d'Écorcia",'Arène de Doublonville','Arène de Rosalia',"Arène d'Oliville","Arène d'Irisia","Arène d'Acajou","Arène d'Ébènelle"]
    hoenn_gyms=['Arène de Mérouville','Arène de Myokara','Arène de Lavandia','Arène de Vermilava','Arène de Clémenti-Ville','Arène de Cimetronelle',"Arène d'Algatia","Arène d'Atalanopolis"]
    sinnoh_gyms=['Arène de Charbourg','Arène de Vestigion',"Arène d'Unionpolis",'Arène de Voilaroc','Arène de Verchamps','Arène de Joliberges','Arène de Frimapic','Arène de Rivamar']
    unys_gyms=["Arène d'Ogoesse",'Arène de Maillard','Arène de Volucité','Arène de Méanville','Arène de Port Yoneuve','Arène de Parsemille','Arène de Flocombe','Arène de Janusia']
    add(rby+frlg+lgpe+gsc+hgss,*kanto_gyms)
    add(gsc+hgss,*johto_gyms)
    add(rse+oras,*hoenn_gyms)
    add(dppt+bdsp,*sinnoh_gyms)
    add(bw+b2w2,*unys_gyms)
    add(b2w2,'Arène de Pavonnay',"Arène d'Ondes-sur-Mer",'Arène de Papeloa')
    add(xy,'Arène de Neuvartault','Arène de Relifac-le-Haut','Arène de Yantreizh','Arène de Port Tempères',"Arène d'Illumis",'Arène de Romant-sous-Bois','Arène de Flusselles',"Arène d'Auffrac-les-Congères")
    add(sv,'Arène de Sevaro','Arène de Cuencia','Arène de Levalendura','Arène de Jarramanca','Arène de Mezclamora','Arène de Frigao',"Arène d'Alforneira",'Arène du Mont Nappé')
    add(swsh,'Stade de Smashings')
    # generic spelling differences without geographical change
    for g in list(places):
        if g.endswith(' (CV)'): continue
        rename([g],'École des Dresseurs','Ecole Dresseurs','École de Dresseurs')
        rename([g],'Bâtiment Étrange','Bâtiment Etrange')
        rename([g],'Événement (Pokéwalker)','Evénement (Pokéwalker)')
    # Alias generic article names only when the target is still a valid suggestion.
    cleaned={}
    for g,vals in places.items():
        by={}
        for value in sorted(vals): by.setdefault(fold(value),value)
        places[g]=sorted(by.values(),key=fold)
        cleaned[g]={a:by[fold(v)] for a,v in sorted(aliases[g].items()) if fold(v) in by and fold(a)!=fold(v) and fold(a) not in by}
    return places,cleaned

def audit_summary(before,after,aliases):
    return {'before':sum(map(len,before.values())), 'after':sum(map(len,after.values())),
            'aliases':sum(map(len,aliases.values())), 'games':{
                g:{'before':len(before[g]),'after':len(v),
                   'added':sorted(set(v)-set(before[g]),key=fold),
                   'removed':sorted(set(before[g])-set(v),key=fold),
                   'aliases':len(aliases[g])} for g,v in after.items()}}


def main():
    root=Path(__file__).resolve().parents[1]
    p=root/'capture-reference-data.js'; raw=p.read_text()
    d=json.loads(raw.split('const captureReferenceData=')[1][:-2])
    if 'placeAliases' in d: raise SystemExit('Phase 2 already applied; run full source generator for a clean rebuild.')
    d['places'],d['placeAliases']=apply(d['places'])
    p.write_text('// Generated by tools/build-capture-reference.py and location_audit.py. See LOCATION-AUDIT.md.\nconst captureReferenceData='+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\n')
if __name__=='__main__': main()
