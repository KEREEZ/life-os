import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = (p) => readFileSync(new URL('../src/components/life-os/'+p,import.meta.url),'utf8');
test('study lesson precedes timeline and secondary widgets follow primary focus',()=>{
 const v=read('views/dashboard-view.tsx');
 assert.ok(v.indexOf('<NextStudyLesson projectId=')<v.indexOf('<DailyTimeline />'),'next study must be visible before timeline');
 assert.ok(v.indexOf('title="Today\'s focus"')<v.indexOf('<PersonalMetrics />'),'today tasks must be before device metrics');
 assert.ok(v.indexOf('title="Today\'s focus"')<v.indexOf('<IntelligencePanel />'),'today tasks must be before optional intelligence');
});
test('navigation exposes selected view and mobile search width cannot exceed viewport',()=>{
 const s=read('sidebar.tsx'),t=read('topbar.tsx');
 assert.ok(s.includes('aria-current={active ? "page" : undefined}'));
 assert.ok(t.includes('max-w-[calc(100vw-2rem)]'),'search popover must fit narrow screens');
});
