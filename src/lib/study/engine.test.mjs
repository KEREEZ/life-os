import {test} from 'node:test';
import assert from 'node:assert/strict';
import {scoreQcm,reviewCard,normalizeSource} from './engine.mjs';
test('all-or-nothing scoring, selection order irrelevant',()=>assert.deepEqual(scoreQcm([{correct:[0,2]},{correct:[1]},{correct:[0,1]}],[[2,0],[1,2],[0]]),[true,false,false]));
test('review intervals',()=>{assert.equal(reviewCard({interval:2},'good',0).interval,4);assert.equal(reviewCard({},'again',0).due,new Date(600000).toISOString())});
test('folder path and page preservation',()=>{assert.equal(normalizeSource({path:'Cardio/a.pdf',pages:[{page:3,text:'ECG'}]}).pages[0].page,3);assert.throws(()=>normalizeSource({path:'../bad',pages:[{text:'a'}]}));assert.throws(()=>normalizeSource({path:'a.pdf',pages:[{text:''}]}))});
