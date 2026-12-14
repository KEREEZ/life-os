import glossary from './glossary-wikipedia.json' with {type:'json'};

const normalize = (value) => value.normalize('NFKC').replace(/\s+/g, ' ').trim();
const exact = new Map();
const folded = new Map();
for (const [sigle, definitions] of Object.entries(glossary.entries)) {
  const key = normalize(sigle);
  exact.set(key, [...new Set([...(exact.get(key)??[]), ...definitions])]);
  const upper = key.toUpperCase();
  folded.set(upper, [...new Set([...(folded.get(upper)??[]), ...definitions])]);
}

export const glossarySource = glossary.source;
export const glossaryLicense = glossary.license;

/** @param {string} selection */
export function lookupSigle(selection) {
  const raw = normalize(selection);
  if (!raw || raw.length > 80) return null;
  const clean = raw.replace(/^[\s(\[\{«“"‘']+|[\s)\]\}»”"’',;:.!?]+$/gu, '');
  for (const sigle of [raw, clean]) {
    const definitions = exact.get(sigle) ?? folded.get(sigle.toUpperCase());
    if (definitions?.length) return {sigle, definitions};
  }
  return null;
}
