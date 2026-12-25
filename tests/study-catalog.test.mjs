import test from 'node:test';
import assert from 'node:assert/strict';
import { validateCatalog, catalogEntry, matchedCatalogSource, displayStudySources, fullStudyBackup } from '../src/lib/study/catalog.mjs';
const id='source-'+'a'.repeat(64),hash='b'.repeat(64);
const otherId='source-'+'c'.repeat(64),otherHash='d'.repeat(64);
const s={id,kind:'source',path:'Cardio/Old.pptx',module:'Cardio',hash,pages:[{page:1,text:'course'}]};
const old={id:otherId,kind:'source',path:'Cardio/Archive.pdf',module:'Cardio',hash:otherHash,pages:[{page:1,text:'old'}]};
const base={format:'lifeos-study-catalog-v1',active:[{path:'Cardio/01 - Current.pdf',sourceId:id,hash}],legacy:[{path:'Cardio/Old.ppt',sourceId:id,hash}],archivedSourceIds:[otherId]};
test('renamed source resolves to exact same id and page hash',()=>{
 const c=validateCatalog(base,[s,old]); const x=catalogEntry(c,'Cardio/01 - Current.pdf');
 assert.equal(x.sourceId,id); assert.equal(matchedCatalogSource(x,s),true);
 assert.equal(catalogEntry(c,'Cardio/Old.ppt').sourceId,id);
 assert.equal(matchedCatalogSource(x,{...s,hash:otherHash}),false);
 const current=displayStudySources([s,old],c);
 assert.equal(current[0].id,id); assert.equal(current[0].sourcePath,s.path);
 assert.equal(current[0].path,'Cardio/01 - Current.pdf'); assert.equal(current[1].archived,true);
 assert.equal(s.path,'Cardio/Old.pptx');
});
test('rejects invalid, unknown and duplicate catalog entries',()=>{
 for (const x of [
  {...base,active:[{...base.active[0],hash:otherHash}]},
  {...base,active:[{...base.active[0],path:'../escape.pdf'}]},
  {...base,active:[{...base.active[0],sourceId:'source-'+'e'.repeat(64)}]},
  {...base,active:[...base.active,...base.active]},
  {...base,active:[...base.active,{...base.active[0],path:'Cardio/Second.pdf'}]},
  {...base,legacy:[base.active[0]]},
  {...base,archivedSourceIds:[id]}
 ])assert.throws(()=>validateCatalog(x,[s,old]));
});
test('backup preserves stale saved materials, progress, and catalog',()=>{
 const material={id:'material-1',kind:'material',hash:otherHash,sourceId:id,content:'stale but saved'};
 const progress={id:'progress-material-1',kind:'progress',materialId:'material-1',data:{score:50}};
 const c=validateCatalog(base,[s,old]);
 const backup=fullStudyBackup([s,old,material,progress],c,'date');
 assert.deepEqual(backup.materials,[material]);assert.deepEqual(backup.progress,[progress]);
 assert.deepEqual(backup.sources,[s,old]);assert.equal(backup.catalog.active[0].sourceId,id);
 assert.deepEqual(JSON.parse(JSON.stringify(backup)),backup);
});
test('no catalog keeps old sources accessible; new sources are not incorrectly archived',()=>{
 assert.equal(displayStudySources([s,old],null).length,2);
 const fresh={...old,id:'source-'+'f'.repeat(64),path:'Cardio/New.pdf'};
 assert.equal(displayStudySources([s,old,fresh],validateCatalog(base,[s,old]))[2].archived,false);
});
