type BankRow = {title:string;type:'finance';status:'done';dueDate:string;metadata:{kind:'expense'|'income';amount:number;currency:'MAD';importKey:string;category:string}};

function splitCsv(raw:string, delimiter:string) {
 const records:string[][]=[]; let row:string[]=[], value='', quoted=false;
 for(let i=0;i<raw.length;i++) {const c=raw[i]; if(c==='"'){if(quoted&&raw[i+1]==='"'){value+='"';i++;}else quoted=!quoted;}
 else if(!quoted&&c===delimiter){row.push(value.trim());value='';}
 else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&raw[i+1]==='\n')i++;row.push(value.trim());if(row.some(Boolean))records.push(row);row=[];value='';}
 else value+=c; }
 if(quoted)throw new Error('Unclosed quotation in CSV.');row.push(value.trim());if(row.some(Boolean))records.push(row);return records;
}
export function parseBankCsv(raw:string): BankRow[] {
 const clean=raw.replace(/^\uFEFF/,'');const first=clean.split(/\r?\n/)[0];const separator=first.includes(';')?';':',';
 const [header,...rows]=splitCsv(clean,separator);const columns=header?.map(v=>v.toLowerCase())||[];
 const d=columns.indexOf('date'),t=columns.indexOf('description'),a=columns.indexOf('amount'),c=columns.indexOf('category');
 if([d,t,a].some(i=>i<0))throw new Error('Expected date, description, amount and optional category columns.');
 if(rows.length>500)throw new Error('Import up to 500 transactions at a time.');
 const occurrences=new Map<string,number>();
 return rows.map((row,i)=>{const day=row[d],title=row[t],amount=Number(row[a]?.replace(',','.'));const parsed=new Date(`${day}T12:00:00Z`);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day||'')||!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==day||!title||!row[a]||!Number.isFinite(amount)||amount===0||Math.round(amount*100)/100!==amount)throw new Error(`Invalid date, description or signed amount on row ${i+2}.`);
 const key=JSON.stringify([day,title.toLowerCase(),amount]);const n=(occurrences.get(key)||0)+1;occurrences.set(key,n);
 return {title,type:'finance',status:'done',dueDate:parsed.toISOString(),metadata:{kind:amount<0?'expense':'income',amount:Math.abs(amount),currency:'MAD',category:row[c]||'Other',importKey:`${key}:${n}`}};});
}
export function remainingBankRows(rows:BankRow[], existing:{metadata?:{importKey?:string}}[]) {
 const keys=new Set(existing.map(i=>i.metadata?.importKey).filter(Boolean));return rows.filter(i=>!keys.has(i.metadata.importKey));
}
export function shareDraft(params:URLSearchParams) {
 const title=params.get('shareTitle')?.trim()||'',text=params.get('shareText')?.trim()||'',url=params.get('shareUrl')?.trim()||'';
 if(!title&&!text&&!url)return null;
 return {title:(title||text||url).slice(0,200),content:[text,url].filter(Boolean).join('\n').slice(0,20000),type:/https?:\/\//i.test(`${url} ${text}`)?'bookmark':'note',status:'inbox'};
}
