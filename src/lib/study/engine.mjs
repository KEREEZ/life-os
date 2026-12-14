export function scoreQcm(questions, answers) {
  return questions.map((q,i) => {
    const expected = [...new Set(q.correct)].sort((a,b)=>a-b);
    const selected = [...new Set(answers[i] || [])].sort((a,b)=>a-b);
    return expected.length > 0 && expected.length === selected.length && expected.every((v,j)=>v===selected[j]);
  });
}
export function reviewCard(previous, rating, now = Date.now()) {
  const days = rating === 'again' ? 0 : rating === 'hard' ? 1 : Math.max(1, (previous?.interval || 0) * 2 || 2);
  return {interval:days, due: new Date(now + (days ? days*86400000 : 600000)).toISOString()};
}
export function normalizeSource(input) {
  if (!input || typeof input.path !== 'string' || !Array.isArray(input.pages)) throw Error('Document invalide');
  const path = input.path.replaceAll('\\','/');
  if (!path || path.length>500 || path.startsWith('/') || path.includes(':') || path.split('/').includes('..')) throw Error('Chemin relatif requis');
  const pages = input.pages.map((p,i)=>({page:Number.isInteger(p.page)&&p.page>0?p.page:i+1,text:String(p.text||'')}));
  if (!pages.length || !pages.some(p=>p.text.trim()) || pages.reduce((n,p)=>n+p.text.length,0)>800000) throw Error('Document vide ou trop volumineux');
  return {path,pages,module:path.split('/').length>1?path.split('/')[0]:'Sans module'};
}
