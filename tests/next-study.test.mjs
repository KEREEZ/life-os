import assert from 'node:assert/strict';
import {test} from 'node:test';
import {selectNextStudy, relativeStudyPath, studySupport, pickStudyProject, reviewStudyPatch} from '../src/lib/study/next-lesson.mjs';
const task=(id,module,studyDate,scheduledAt,extra={})=>({id,title:id,type:'task',status:'active',scheduledAt,metadata:{module,studyDate,studyPlan:'S5',timezone:'Africa/Casablanca',localStart:new Date(Date.parse(scheduledAt)+3600000).toISOString().slice(11,16),estimatedMinutes:39,...extra}});
const exam=(id,title,scheduledAt)=>({id,title,type:'event',status:'active',scheduledAt,metadata:{exam:true}});
const time=Date.parse('2026-12-14T21:30:00Z');
test('selects a current nearest-exam lesson and respects an explicit local midnight',()=>{
 const items=[
   exam('e1','Examen — Maladies de l’appareil cardiovasculaire','2026-12-29T10:30:00Z'),
   exam('e2','Examen — Techniques de communication','2027-01-06T10:30:00Z'),
   task('past','Cardio','2026-12-13','2026-12-13T11:30:00Z'),
   task('later exam','Communication','2026-12-14','2026-12-14T09:00:00Z'),
   task('review','Cardio','2026-12-14','2026-12-14T10:00:00Z',{studyNeedsReview:true}),
   {...task('done','Cardio','2026-12-14','2026-12-14T11:00:00Z'),status:'done'},
   task('next','Cardio','2026-12-14','2026-12-14T12:00:00Z'),
   task('tomorrow','Cardio','2026-12-15','2026-12-15T09:00:00Z'),
   {id:'unrelated',type:'task',status:'active',scheduledAt:'2026-12-14T10:00:00Z',metadata:{}}
 ];
 const result=selectNextStudy(items,time);
 assert.equal(result.lesson.id,'next'); assert.equal(result.exam.id,'e1');assert.equal(result.reviewCount,1);
 assert.equal(selectNextStudy(items,Date.parse('2026-12-14T23:10:00Z')).lesson.id,'tomorrow');
});
test('uses next scheduled day before catching up on old lessons and respects exam boundaries',()=>{
 const c=task('cardio','REVISION Cardio','2026-12-30','2026-12-30T09:00:00Z');
 const d=task('digestif','Digestif','2026-12-16','2026-12-16T09:00:00Z');
 const e=[exam('e1','Examen — Cardiologie','2026-12-29T10:30:00Z'),exam('e2','Examen — Digestif','2027-01-04T10:30:00Z')];
 assert.equal(selectNextStudy([...e,c,d],time).lesson.id,'digestif');
 assert.equal(selectNextStudy([...e,c],time),null);
 const review=task('r','Cardio','2026-12-14','2026-12-14T12:00:00Z',{studyNeedsReview:true});
 assert.equal(selectNextStudy([...e,review],time).lesson.id,'r');
});
test('exact course paths resolve without guessing, with distinct OCR and import statuses',()=>{
 const exact='Comunication/Cours fac/Principes de la communication médecin-patient.pdf';
 const lesson=task('communication','Communication','2026-12-24','2026-12-24T17:12:00Z',{sourcePath:'K:\\Desktop\\Revision S5\\'+exact.replaceAll('/','\\')});
 assert.equal(relativeStudyPath(lesson.metadata.sourcePath),exact);
 assert.equal(studySupport(lesson,{id:'source-test',pageCount:52}).status,'ready');
 assert.equal(studySupport(lesson,null).status,'not-imported');
 assert.equal(studySupport({...lesson,metadata:{...lesson.metadata,studySupportStatus:'ocr'}},null).status,'ocr');
 assert.equal(studySupport({...lesson,metadata:{...lesson.metadata,sourcePath:'Other/Lecture.ppt'}},null).status,'unsupported');
 assert.equal(relativeStudyPath('C:\\Private\\notes.pdf'),null);
 assert.equal(relativeStudyPath('../secrets.pdf'),null);
 assert.equal(studySupport({...lesson,metadata:{}},null).status,'unlinked');
});
test('review flag preserves all scheduling metadata; done does not rewrite it',()=>{
 const lesson=task('x','Cardio','2026-12-14','2026-12-14T12:00:00Z',{sourcePath:'Cardio/Cours.pdf'});
 assert.deepEqual(reviewStudyPatch(lesson,'review'),{id:'x',metadata:{...lesson.metadata,studyNeedsReview:true}});
 assert.deepEqual(reviewStudyPatch(lesson,'done'),{id:'x',status:'done'});
 assert.equal(pickStudyProject([{id:'not',name:'Weekend plan',status:'active'},{id:'yes',name:'Révisions S5 – Examens',status:'active'}]).id,'yes');
});
