export const JOB_FORMAT = 'lifeos-study-plus-job-v1';
export const RESULT_FORMAT = 'lifeos-study-plus-result-v1';
export const PLUS_MODES = Object.freeze({summary:'Fais une fiche de révision concise avec points clés et pièges bien établis dans le support.',mindmap:'Fais une seule carte mentale sous forme de hiérarchie Markdown, avec des branches courtes.',
  medatlas:'Retourne exclusivement un tableau JSON de 3 à 6 étapes, chacune avec title, caption, page (numéro), evidence (court extrait exact de la page), visual (flow pour circulation, block pour obstruction, pulse pour activité électrique, person pour manifestation). Les extraits exacts doivent étayer chaque étape. Ne mets pas de citation Markdown [p. X] : indique le numéro dans page. Si aucune séquence pédagogique n’est étayée, retourne [].' });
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

export function decodeAtlasScenes(raw, pages) {
  const fenced = raw.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  let scenes;
  try { scenes = JSON.parse(fenced?.[1] ?? raw); }
  catch { throw Error('Animation non structurée.'); }
  if (Array.isArray(scenes) && !scenes.length) throw Error('Aucune séquence suffisamment documentée dans ce support.');
  const normalize = value => value.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
  const validText = (value,max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
  const pageText = new Map(pages.map(({page,text})=>[page,normalize(text)]));
  if (!Array.isArray(scenes) || scenes.length<3 || scenes.length>6 || !scenes.every(x=>x &&
      validText(x.title,100) && validText(x.caption,600) && Number.isSafeInteger(x.page) &&
      validText(x.evidence,600) && normalize(x.evidence).length>=15 &&
      ['flow','block','pulse','person'].includes(x.visual) && pageText.get(x.page)?.includes(normalize(x.evidence)))) {
    throw Error('Animation non validée : preuves exactes du cours requises.');
  }
  return scenes.map(({title,caption,page,evidence,visual})=>({title,caption,page,evidence,visual}));
}

export function checkPlusContent(result,pages) {
  if(result.mode === 'medatlas')return decodeAtlasScenes(result.content,pages);
  checkPlusCitations(result.content,pages);
  return result.content;
}
