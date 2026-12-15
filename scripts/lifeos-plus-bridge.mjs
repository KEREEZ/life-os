import {createServer} from 'node:http';
import {timingSafeEqual} from 'node:crypto';

export const PLUS_BRIDGE_HOST = '127.0.0.1';
export const PLUS_BRIDGE_PORT = 47643;
const SITE = 'https://life-os-iad6.vercel.app';
const MAX_JOB = 550000;

function json(res,status,data) {
  res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});
  res.end(JSON.stringify(data));
}
function authorized(value, token) {
  const supplied = typeof value === 'string' && value.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
  return !!supplied && timingSafeEqual(Buffer.from(supplied,'hex'),Buffer.from(token,'hex'));
}

export function createPlusBridge({token,generate,confirmPair,parseJob}) {
  if (!/^[0-9a-f]{64}$/.test(token)) throw Error('INVALID_PAIR_TOKEN');
  let active=false,pairing=false;
  const server=createServer(async (req,res)=>{
    if(req.socket.remoteAddress!==PLUS_BRIDGE_HOST||req.headers.host!==PLUS_BRIDGE_HOST+':'+req.socket.localPort||req.headers.origin!==SITE){
      return json(res,403,{error:'Connexion locale non autorisée.'});
    }
    const path=req.url;
    if(path!=='/pair'&&path!=='/animation')return json(res,404,{error:'Action inconnue.'});
    res.setHeader('access-control-allow-origin',SITE);
    res.setHeader('vary','Origin');
    if(req.method==='OPTIONS'){
      res.writeHead(204,{
        'access-control-allow-methods':'POST, OPTIONS',
        'access-control-allow-headers':'content-type, authorization',
        'access-control-allow-private-network':'true',
        'access-control-max-age':'600',
      });
      return res.end();
    }
    if(req.method!=='POST')return json(res,405,{error:'Action inconnue.'});
    if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']??''))return json(res,415,{error:'Format de demande non autorisé.'});
    if(path==='/pair'){
      req.resume();
      if(pairing)return json(res,409,{error:'Une confirmation Windows est déjà ouverte.'});
      pairing=true;
      try{
        if(!await confirmPair())return json(res,403,{error:'Association du PC annulée.'});
        return json(res,200,{token});
      }catch{return json(res,503,{error:'Impossible d’ouvrir la confirmation Windows.'})}
      finally{pairing=false}
    }
    if(!authorized(req.headers.authorization,token))return json(res,401,{error:'Associe ce PC à LifeOS avant de générer.'});
    if(active)return json(res,409,{error:'Une animation est déjà en cours sur ce PC.'});
    if(Number(req.headers['content-length'])>MAX_JOB)return json(res,413,{error:'Demande trop volumineuse.'});
    active=true;
    let job;
    const controller=new AbortController();
    res.on('close',()=>{if(!res.writableEnded)controller.abort()});
    try{
      const chunks=[];let count=0;
      for await(const chunk of req){
        count+=chunk.length;
        if(count>MAX_JOB){json(res,413,{error:'Demande trop volumineuse.'});return;}
        chunks.push(chunk);
      }
      try{job=parseJob(JSON.parse(Buffer.concat(chunks).toString('utf8')))}
      catch{return json(res,400,{error:'Demande LifeOS invalide.'})}
      if(job.mode!=='medatlas')return json(res,400,{error:'Ce service est réservé aux animations MedAtlas.'});
      const result=await generate(job,controller.signal);
      if(!res.destroyed)return json(res,200,result);
    }catch(e){
      if(!res.destroyed)json(res,503,{error:e?.message==='SIGN_IN_AGAIN_WITH_PILOT'
        ? 'Reconnecte LifeOS Plus à ChatGPT sur ce PC.'
        : 'ChatGPT Plus n’a pas pu générer une animation valide. Réessaie ou utilise le transfert manuel.'});
    }finally{active=false}
  });
  server.requestTimeout=90000;
  return server;
}
