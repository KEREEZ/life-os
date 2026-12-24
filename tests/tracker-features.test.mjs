import test from 'node:test';
import assert from 'node:assert/strict';
import { dateKey, roadmapWindow, roadmapSpan, boardGroup } from '../src/lib/roadmap.mjs';
import { normalizeAgentPolicy, agentAllowed } from '../src/lib/agent-policy.mjs';

test('roadmap uses Morocco calendar dates including UTC midnight crossing',()=>{
  assert.equal(dateKey('2026-06-24T23:30:00Z'),'2026-06-25');
  assert.equal(dateKey(null),null);
  assert.equal(dateKey('invalid'),null);
});
test('week and month windows retain calendar-day bounds',()=>{
  const week=roadmapWindow('2026-12-24','week');
  assert.equal(week[0],'2026-12-21'); assert.equal(week.at(-1),'2026-12-27'); assert.equal(week.length,7);
  const month=roadmapWindow('2027-02-08','month'); assert.equal(month.length,28);
});
test('span clips cross-window task and handles missing date and reversed range',()=>{
  const days=roadmapWindow('2026-12-24','week');
  assert.deepEqual(roadmapSpan({startDate:'2026-12-20',dueDate:'2026-12-23'},days),{first:0,last:2});
  assert.deepEqual(roadmapSpan({dueDate:'2026-12-25'},days),{first:4,last:4});
  assert.deepEqual(roadmapSpan({scheduledAt:'2026-12-26'},days),{first:5,last:5});
  assert.equal(roadmapSpan({},days),null);
  assert.equal(roadmapSpan({startDate:'2026-12-26',dueDate:'2026-12-22'},days),null);
});
test('board groups based on actual LifeOS status without rewriting it',()=>{
  assert.equal(boardGroup('inbox'),'inbox'); assert.equal(boardGroup('active'),'active'); assert.equal(boardGroup('snoozed'),'snoozed'); assert.equal(boardGroup('done'),'done'); assert.equal(boardGroup('archived'),null);
});
test('per-agent disable controls are restrictive and undo remains available',()=>{
  const p=normalizeAgentPolicy({knowledge:false,annales:false,planner:false});
  for(const action of ['search','chief','index','extractPast','importPast','plan','apply']) assert.equal(agentAllowed(p,action),false);
  assert.equal(agentAllowed(p,'undo'),true);
  assert.equal(agentAllowed(normalizeAgentPolicy({}),'apply'),true);
  assert.equal(agentAllowed(normalizeAgentPolicy({knowledge:'false'}),'search'),true);
  assert.equal(agentAllowed(p,'unknown'),false);
});
