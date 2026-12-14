export const JOB_FORMAT = 'lifeos-study-plus-job-v1';
export const RESULT_FORMAT = 'lifeos-study-plus-result-v1';
export const PLUS_MODES = Object.freeze({summary:'Fais une fiche de révision concise avec points clés et pièges bien établis dans le support.',mindmap:'Fais une seule carte mentale sous forme de hiérarchie Markdown, avec des branches courtes.'});
const SOURCE_ID = /^source-[a-f0-9]{64}$/;
const HASH = /^[a-f0-9]{64}$/;

export function validPlusSelection(id, mode) {
  return typeof id === 'string' && SOURCE_ID.test(id) && typeof mode === 'string' && Object.hasOwn(PLUS_MODES, mode);
}

function checkedPages(pages) {
  if (!Array.isArray(pages) || !pages.length || pages.length > 1500) throw Error('Pages invalides');
  let length = 0, hasText = false;
  const clean = pages.map(value => {
    const {page,text} = value ?? {};
    if (!Number.isSafeInteger(page) || page < 1 || page > 99999 || typeof text !== 'string') throw Error('Page invalide');
    length += text.length + 20;
    if (length > 90000) throw Error('Cours trop long : sépare-le en chapitres avant la génération.');
    if (text.trim()) hasText = true;
    return {page,text};
  });
  if (!hasText) throw Error('Ce cours doit être passé par OCR.');
  return clean;
}

export function parsePlusJob(job) {
  if (!job || job.format !== JOB_FORMAT || !validPlusSelection(job.sourceId,job.mode) ||
      typeof job.sourceHash !== 'string' || !HASH.test(job.sourceHash)) throw Error('Fichier de demande LifeOS invalide.');
  return {format:JOB_FORMAT,sourceId:job.sourceId,sourceHash:job.sourceHash,mode:job.mode,pages:checkedPages(job.pages)};
}

export function parsePlusResult(result) {
  if (!result || result.format !== RESULT_FORMAT || !validPlusSelection(result.sourceId,result.mode) ||
      typeof result.sourceHash !== 'string' || !HASH.test(result.sourceHash) ||
      typeof result.content !== 'string' || !result.content.trim() || result.content.length > 40000) throw Error('Résultat ChatGPT Plus invalide.');
  return {format:RESULT_FORMAT,sourceId:result.sourceId,sourceHash:result.sourceHash,mode:result.mode,content:result.content.trim()};
}

export function checkPlusCitations(content, pages) {
  const allowed = new Set(pages.filter(p=>p.text.trim()).map(p=>p.page));
  const citations = [...content.matchAll(/\[\s*p\.\s*(\d+)\s*\]/gi)];
  if (!citations.length || citations.some(([,n])=>!allowed.has(Number(n)))) {
    throw Error('Le résultat doit citer des pages du cours au format [p. X].');
  }
}
