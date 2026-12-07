import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBankCsv, remainingBankRows, shareDraft } from '../src/lib/imports.ts';

test('signed CSV handles quoted descriptions and semicolon decimal commas',()=>{
 const rows=parseBankCsv('date;description;amount\r\n2026-12-07;"Coffee; snack";-12,50\r\n2026-12-08;Grant;3600');
 assert.deepEqual(rows.map(r=>[r.title,r.metadata.kind,r.metadata.amount]),[['Coffee; snack','expense',12.5],['Grant','income',3600]]);
});
test('reject malformed dates and unrecognized column layouts',()=>{
 assert.throws(()=>parseBankCsv('date,description,amount\n2026-02-30,Food,-20'));
 assert.throws(()=>parseBankCsv('date,description,debit\n2026-12-07,Food,20'));
});
test('reimport skips previously imported rows but preserves repeated purchases',()=>{
 const rows=parseBankCsv('date,description,amount\n2026-12-07,Coffee,-10\n2026-12-07,Coffee,-10');
 assert.notEqual(rows[0].metadata.importKey,rows[1].metadata.importKey);
 assert.deepEqual(remainingBankRows(rows,[rows[0]]),[rows[1]]);
});
test('shared link or text becomes a draft, with no automatic saving',()=>{
 assert.deepEqual(shareDraft(new URLSearchParams({shareTitle:'Article',shareText:'Read this',shareUrl:'https://example.com'})),{title:'Article',content:'Read this\nhttps://example.com',type:'bookmark',status:'inbox'});
 assert.equal(shareDraft(new URLSearchParams()),null);
});
