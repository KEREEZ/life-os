import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as glossary from '../src/lib/study/glossary.mjs';
import snapshot from '../src/lib/study/glossary-wikipedia.json' with {type:'json'};
test('resolves sigles locally across the full alphabet, with aliases and selection punctuation',()=>{
 for (const [abbrev,part] of [['(ECG),','électrocardio'],['DII','électrocardiogramme'],['CCMH','hémoglobine'],['GxPx','grossesses'],['SAHA','séborrhée'],['ZDV','zidovudine'],['γ','gamète'],['℞','prescription']]) {
   assert.ok(glossary.lookupSigle(abbrev)?.definitions.some(d=>d.toLowerCase().includes(part)),abbrev);
 }
});
test('retains ambiguous meanings and declines ordinary phrases and unknown keys',()=>{
 const cc=glossary.lookupSigle('CC')?.definitions.join(' ');
 assert.match(cc,/choc cardiogénique/);
 assert.match(cc,/corps cétoniques/);
 assert.equal(glossary.lookupSigle('le patient présente un ECG'),null);
 assert.equal(glossary.lookupSigle('constructor'),null);
 assert.equal(glossary.lookupSigle('   '),null);
});

test('includes every alphabetical section and the extra symbol, number and Greek lists',()=>{
 for(const name of ['Symboles','Chiffres','Lettres_grecques',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']) {
   assert.ok(snapshot.counts[name]>0, name);
 }
 assert.equal(Object.values(snapshot.counts).reduce((a,b)=>a+b,0),2812);
 assert.equal(Object.keys(snapshot.entries).length,2887);
 assert.match(glossary.glossarySource,/oldid=242269066$/);
});
