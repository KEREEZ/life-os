/** @param {string} value */
export const atlasSearch=(value)=>value.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();

/** @param {{path:string,module:string}} source */
function category(source){
  const parts=source.path.split(/[\\/]/);
  const name=atlasSearch(parts.at(-1)??"");
  if(/annal|\bqcm\b|banque de questions/.test(name))return "Annales et QCM";
  if(/card/.test(atlasSearch(source.module))){
    if(/ecg|rythm|conduction|brady|tachy|fibrillation|arythm/.test(name))return "Rythme et ECG";
    if(/valv|rhumat|mitral|tricusp|retrecissement|aortique/.test(name))return "Valves et rhumatisme";
    if(/atheroscler|coron|ischem|infarct|angor/.test(name))return "Artères et coronaires";
    if(/insuffisance cardiaque/.test(name))return "Insuffisance cardiaque";
    if(/congenital|malformat/.test(name))return "Cardiopathies congénitales";
    if(/myocard|pericard/.test(name))return "Myocarde et péricarde";
    return "Autres chapitres";
  }
  const parent=parts.slice(1,-1).reverse().find(part=>!/^(cours( de la fac| fac)?|supports?|documents?)$/i.test(part));
  return parent??"Autres chapitres";
}

/** @template {{path:string,module:string}} T @param {T[]} sources */
export function atlasGroups(sources){
  /** @type {Map<string,T[]>} */
  const by=new Map();
  for(const source of sources){
    const name=category(source);
    const items=by.get(name)??[];
    items.push(source);
    by.set(name,items);
  }
  const natural=["Rythme et ECG","Valves et rhumatisme","Artères et coronaires","Insuffisance cardiaque","Cardiopathies congénitales","Myocarde et péricarde"];
  const entries=[...by].filter(([n])=>n!=="Autres chapitres").sort(([a,as],[b,bs])=>{
    const order=(/** @type {string} */ n)=>natural.includes(n)?natural.indexOf(n):natural.length;
    return order(a)-order(b)||bs.length-as.length||a.localeCompare(b,"fr");
  });
  const remaining=[...(by.get("Autres chapitres")??[]),...entries.slice(6).flatMap(([,items])=>items)];
  return [...entries.slice(0,6),...(remaining.length?[["Autres chapitres",remaining]]:[])].map(([name,items])=>({name,items}));
}

/** @param {number} count @param {number} rotation */
export function atlasPoints(count,rotation){
  return Array.from({length:count},(_,i)=>{
    const a=2*Math.PI*i/count+(rotation-(count===2?52:90))*Math.PI/180;
    return {x:300+210*Math.cos(a),y:260+184*Math.sin(a)};
  });
}
