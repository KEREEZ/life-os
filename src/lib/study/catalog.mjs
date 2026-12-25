import { relativeStudyPath } from './next-lesson.mjs';

const sourceId = /^source-[a-f0-9]{64}$/;
const contentHash = /^[a-f0-9]{64}$/;
const format = 'lifeos-study-catalog-v1';

export function validateCatalog(input, sources) {
  if (!input || input.format !== format || !Array.isArray(input.active) ||
      !Array.isArray(input.legacy) || !Array.isArray(input.archivedSourceIds) ||
      input.active.length > 2000 || input.legacy.length > 2000 || input.archivedSourceIds.length > 2000)
    throw Error('Catalogue Study invalide.');
  const byId = new Map(sources.map(s => [s.id, s]));
  const paths = new Set();
  const activeIds = new Set();
  function entry(x, active) {
    if (!x || !sourceId.test(String(x.sourceId ?? '')) || !contentHash.test(String(x.hash ?? '')) ||
        typeof x.path !== 'string' || relativeStudyPath(x.path) !== x.path ||
        x.path.split('/').length < 2)
      throw Error('Lien de catalogue invalide.');
    const src = byId.get(x.sourceId);
    if (!src || src.kind !== 'source' || src.hash !== x.hash || !src.pages?.length)
      throw Error('Source du catalogue introuvable ou modifiée.');
    if (paths.has(x.path)) throw Error('Chemin du catalogue dupliqué.');
    paths.add(x.path);
    if (active) {
      if (activeIds.has(x.sourceId)) throw Error('Source active dupliquée.');
      activeIds.add(x.sourceId);
    }
    return {path:x.path,sourceId:x.sourceId,hash:x.hash};
  }
  const active = input.active.map(x => entry(x,true));
  const legacy = input.legacy.map(x => entry(x,false));
  const archivedSourceIds = [...new Set(input.archivedSourceIds)];
  if (archivedSourceIds.some(id => typeof id !== 'string' || !byId.has(id) || activeIds.has(id)))
    throw Error('Archive du catalogue invalide.');
  return {kind:'catalog',format,active,legacy,archivedSourceIds,updatedAt:new Date().toISOString()};
}

export function catalogEntry(catalog,path) {
  return catalog?.format === format ? [...(catalog.active??[]),...(catalog.legacy??[])].find(x => x.path === path) ?? null : null;
}

export function matchedCatalogSource(entry, source) {
  return !!entry && source?.kind === 'source' && source.hash === entry.hash && Array.isArray(source.pages) && source.pages.length > 0;
}

export function displayStudySources(sources,catalog) {
  const active = new Map((catalog?.format===format ? catalog.active : []).map(x => [x.sourceId,x]));
  const archived = new Set(catalog?.format===format ? catalog.archivedSourceIds : []);
  return sources.map(({pages,...s}) => {
    const alias = active.get(s.id);
    if (alias?.hash === s.hash) return {...s,path:alias.path,module:alias.path.split('/')[0],sourcePath:s.path,pageCount:pages.length,archived:false};
    return {...s,pageCount:pages.length,archived:archived.has(s.id)};
  });
}

export function fullStudyBackup(records,catalog, now=new Date().toISOString()) {
  return {version:1,exportedAt:now,sources:records.filter(r=>r.kind==='source'),
    materials:records.filter(r=>r.kind==='material'),progress:records.filter(r=>r.kind==='progress'),
    ...(catalog?.format===format ? {catalog} : {})};
}
