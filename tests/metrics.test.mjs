import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMetrics, summarizeMetrics } from '../src/lib/metrics.ts';

test('Anki snapshot preserves deck progress and totals',()=>{
 const snapshot=parseMetrics({source:'anki',date:'2026-12-07',decks:[{name:'Cardiology',new:12,learning:3,review:25,total:150}],reviewedToday:31});
 assert.deepEqual(summarizeMetrics(snapshot),{due:40,total:150,reviewedToday:31});
});
test('health import accepts missing readings without fabricating zeros',()=>{
 const snapshot=parseMetrics({source:'health',date:'2026-12-07',steps:5500,sleepMinutes:420});
 assert.deepEqual(summarizeMetrics(snapshot),{steps:5500,sleepMinutes:420});
});
test('screen time groups minutes without rounding each app first',()=>{
 const snapshot=parseMetrics({source:'screen',date:'2026-12-07',apps:[{name:'Anki',category:'study',seconds:90},{name:'Browser',category:'study',seconds:30},{name:'Genshin',category:'gaming',seconds:3600}]});
 assert.deepEqual(summarizeMetrics(snapshot),{totalMinutes:62,studyMinutes:2,gamingMinutes:60,socialMinutes:0,otherMinutes:0});
});
test('rejects malformed, impossible, and disallowed metric data',()=>{
 assert.throws(()=>parseMetrics({source:'health',date:'2026-02-30',steps:3}));
 assert.throws(()=>parseMetrics({source:'health',date:'2026-12-07',weightKg:-1}));
 assert.throws(()=>parseMetrics({source:'screen',date:'2026-12-07',apps:[{name:'a',category:'study',seconds:-5}]}));
});
