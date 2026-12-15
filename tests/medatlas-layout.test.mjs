import test from 'node:test';
import assert from 'node:assert/strict';
import * as atlas from '../src/lib/study/next-lesson.mjs';
let ui;
try {ui=await import('../src/lib/study/medatlas-layout.mjs')} catch(e) {if(e.code!=='ERR_MODULE_NOT_FOUND')throw e}
test('Cardio categories follow course topics rather than storage folders',()=>{
  assert.ok(ui,'visual organization module is missing')
  const sources=['5-ECG CONVENTIONNEL NORMAL.pdf','11-BRADYCARDIES.pptx','Insuffisance cardiaque.pdf','Rétrécissement mitral.pdf','Athérosclérose.pdf','Annales cardio.pdf'].map(path=>({path:'Patho Cardiaque/Cours fac/Cardio/'+path,module:'Patho Cardiaque'}));
  const by=Object.fromEntries(ui.atlasGroups(sources).map(g=>[g.name,g.items.length]));
  assert.deepEqual(by,{'Rythme et ECG':2,'Insuffisance cardiaque':1,'Valves et rhumatisme':1,'Artères et coronaires':1,'Annales et QCM':1});
  assert.match(ui.atlasSearch(sources[4].path),/atherosclerose/);
  assert.equal(typeof atlas.selectNextStudy,'function');
});
test('overview stays readable as the number of folders grows; no sources disappear',()=>{
  assert.ok(ui)
  const sources=Array.from({length:20},(_,i)=>({path:'Other/Distinct '+i+'/Doc.pdf',module:'Other'}));
  const groups=ui.atlasGroups(sources);
  assert.ok(groups.length<=7);
  assert.equal(groups.flatMap(g=>g.items).length,sources.length);
  const points=ui.atlasPoints(7,225);
  for(const pt of points) {
    assert.ok(pt.x>=69&&pt.x<=531&&pt.y>=25&&pt.y<=495);
    for(const other of points.filter(p=>p!==pt))assert.ok(Math.abs(pt.x-other.x)>=138||Math.abs(pt.y-other.y)>=50);
  }
});
