const {test}=require('node:test'),assert=require('node:assert/strict')
const ctx=require('node:vm').runInNewContext(require('fs').readFileSync(__dirname+'/../forms.js','utf8')+';({displayForms,formSprite})')
const {displayForms,formSprite}=ctx
test('Catalogue • identifiants uniques et résolution sans chemin libre',()=>{
 for(const [id,list] of Object.entries(displayForms))for(const [label,sprite] of list){
  assert.match(String(sprite),/^\d+[-a-z0-9]*$/)
  assert.equal(formSprite(+id,label),sprite,id+' '+label)
 }
 assert.equal(displayForms[201].length,28)
 assert.equal(displayForms[869].length,63)
 assert.equal(formSprite(201,'?'),'201-question')
 assert.equal(formSprite(422,'Est'),'422-east')
 assert.equal(formSprite(423,'Mer Occident'),423)
 assert.equal(formSprite(487,'Origine'),10007)
 assert.equal(formSprite(19,'Alola'),10091)
 assert.equal(formSprite(422,'../../x'),422)
})
test('Dimorphisme • le sexe ne masque pas un costume ou une variante régionale',()=>{
 assert.equal(formSprite(25,'','F'),'female/25')
 assert.equal(formSprite(25,'','M'),25)
 assert.equal(formSprite(19,'Alola','F'),10091)
 assert.equal(formSprite(902,'','F'),'10248')
 assert.equal(formSprite(592,'','F'),'592-female')
 assert.equal(formSprite(678,'','F'),'10025')
 assert.equal(formSprite(876,'','F'),'10186')
 assert.equal(formSprite(25,'inconnue','F'),25)
})
