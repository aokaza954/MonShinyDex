/* Le stockage reste compatible : un jeu est toujours un libellé, pas un index.
   Les familles historiques servent à lire les anciennes fiches, jamais à en déduire un opus. */
const GAME_CATALOG = [
 ['Game Boy', [['Rouge'], ['Bleu'], ['Vert'], ['Jaune']]],
 ['Game Boy Color', [['Or'], ['Argent'], ['Cristal']]],
 ['Console virtuelle', [['Rouge (CV)'], ['Bleu (CV)'], ['Vert (CV)'], ['Jaune (CV)'], ['Or (CV)'], ['Argent (CV)'], ['Cristal (CV)']]],
 ['Game Boy Advance', [['Rubis','Rubis'], ['Saphir','Saphir'], ['Émeraude','Emeraude'], ['Rouge Feu','Rouge_Feu'], ['Vert Feuille','Vert_Feuille']]],
 ['GameCube', [['Pokémon Colosseum'], ['Pokémon XD']]],
 ['Nintendo DS', [['Diamant','Diamant'], ['Perle','Perle'], ['Platine','Platine'], ['HeartGold','HeartGold'], ['SoulSilver','Soulsilver'], ['Noir','Noir'], ['Blanc','Blanc'], ['Noir 2','Noir_2'], ['Blanc 2','Blanc2']]],
 ['Nintendo 3DS', [['X','X'], ['Y','Y'], ['Rubis Oméga','Rubis_Omega'], ['Saphir Alpha','Saphir_Alpha'], ['Soleil','Soleil'], ['Lune','Lune'], ['Ultra-Soleil','Ultra_Soleil'], ['Ultra-Lune','Ultra_Lune']]],
 ['Nintendo Switch', [["Let's Go Pikachu",'Lets_Go_Pikachu'], ["Let's Go Évoli",'Lets_Go_Evoli'], ['Épée','Epee'], ['Bouclier','Bouclier'], ['Diamant Étincelant','Diamant_Etincelant'], ['Perle Scintillante','Perle_Scintillante'], ['Légendes Arceus','Legendes_Arceus'], ['Écarlate','Ecarlate'], ['Violet','Violet'], ['Légendes Z-A','Legendes_ZA']]],
 ['Autres', [['Pokémon GO'], ['Autre']]]
];
const GAMES = GAME_CATALOG.flatMap(([, entries]) => entries.map(([label]) => label));
const GAME_SIGILS = new Map(GAME_CATALOG.flatMap(([, entries]) => entries.filter(([, icon]) => icon)));
const GAME_LEGACY_MEMBERS = new Map([
 ['Rouge / Bleu (CV)', ['Rouge (CV)', 'Bleu (CV)', 'Vert (CV)', 'Jaune (CV)']],
 ['Or / Argent / Cristal', ['Or', 'Argent', 'Cristal', 'Or (CV)', 'Argent (CV)', 'Cristal (CV)']],
 ['Rubis / Saphir / Émeraude', ['Rubis', 'Saphir', 'Émeraude']],
 ['Rouge Feu / Vert Feuille', ['Rouge Feu', 'Vert Feuille']],
 ['Diamant / Perle / Platine', ['Diamant', 'Perle', 'Platine']],
 ['HeartGold / SoulSilver', ['HeartGold', 'SoulSilver']],
 ['Noir / Blanc', ['Noir', 'Blanc']],
 ['Noir 2 / Blanc 2', ['Noir 2', 'Blanc 2']],
 ['X / Y', ['X', 'Y']],
 ['Rubis Oméga / Saphir Alpha', ['Rubis Oméga', 'Saphir Alpha']],
 ['Soleil / Lune', ['Soleil', 'Lune']],
 ['Ultra-Soleil / Ultra-Lune', ['Ultra-Soleil', 'Ultra-Lune']],
 ["Let's Go", ["Let's Go Pikachu", "Let's Go Évoli"]],
 ['Épée / Bouclier', ['Épée', 'Bouclier']],
 ['Diamant Étincelant / Perle Scintillante', ['Diamant Étincelant', 'Perle Scintillante']],
 ['Écarlate / Violet', ['Écarlate', 'Violet']]
]);

function gameInScope(game, scope) {
 return !scope || game === scope || Boolean(GAME_LEGACY_MEMBERS.get(scope)?.includes(game));
}

function gameSigilPath(game) {
 const icon = GAME_SIGILS.get(game);
 return icon ? './assets/game-sigles/' + icon + '.png' : '';
}

function gameOptions(selected, first, historical=[]) {
 // Une ancienne valeur apparaît lorsque nécessaire, jamais comme choix dans une fiche neuve.
 const old = [...new Set([selected, ...historical])].filter(game => typeof game === 'string' && game && !GAMES.includes(game));
 return opts([], selected, first)
  + GAME_CATALOG.map(([group, entries]) => `<optgroup label="${esc(group)}">${opts(entries.map(([label]) => label), selected)}</optgroup>`).join('')
  + (old.length ? `<optgroup label="Anciens libellés">${opts(old, selected)}</optgroup>` : '');
}
