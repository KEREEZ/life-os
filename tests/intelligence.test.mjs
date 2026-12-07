import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBriefing, studySchedule, forecastBalance, parseCapture } from '../src/lib/intelligence.ts';

const item = (id, type, dueDate, metadata = {}, status = 'active') => ({id, title:id, type, dueDate, createdAt:'2026-12-01', metadata, status});
test('briefing separates overdue work, study and appointments', () => {
  const result = buildBriefing([item('old','task','2026-12-06'), item('lesson','task','2026-12-07',{studyPlan:true}), item('dentist','event','2026-12-07'), item('finished','task','2026-12-06',{},'done')], '2026-12-07');
  assert.deepEqual(result.overdue.map(i=>i.id), ['old']);
  assert.deepEqual(result.study.map(i=>i.id), ['lesson']);
  assert.deepEqual(result.events.map(i=>i.id), ['dentist']);
});
test('study reschedule keeps completed lessons and appointments untouched', () => {
  const result = studySchedule([item('old','task','2026-12-06',{studyPlan:true}),item('fixed','event','2026-12-06'),item('done','task','2026-12-06',{studyPlan:true},'done')], '2026-12-07', 2);
  assert.deepEqual(result, [{id:'old',date:'2026-12-07'}]);
});
test('forecast includes dated recurring obligations and excludes foreign currency', () => {
  const records = [item('seed','finance','2026-12-01',{kind:'income',amount:1000,openingBalance:true},'done'),item('bill','finance','2026-12-10',{kind:'expense',amount:50,recurring:'monthly'}),item('allowance','finance','2026-12-20',{kind:'income',amount:3600,recurring:'quarterly'}),item('eur','finance','2026-12-10',{kind:'expense',amount:40,currency:'EUR',recurring:'monthly'})];
  assert.equal(forecastBalance(records,'2026-12-07','2026-12-15').projected,950);
  assert.equal(forecastBalance(records,'2026-12-07','2026-12-31').projected,4550);
});
test('capture recognizes expenses and does not guess ambiguous inputs', () => {
  assert.deepEqual(parseCapture('Spent 8.75 MAD on gaming','2026-12-07'),{title:'gaming',type:'finance',status:'done',dueDate:'2026-12-07T12:00:00.000Z',metadata:{kind:'expense',amount:8.75,currency:'MAD'}});
  assert.equal(parseCapture('maybe buy something','2026-12-07'),null);
});
