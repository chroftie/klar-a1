import {mergeState,normalizeState} from './study.js';
import {library} from './library.js';

const privateHeaders={'cache-control':'private, no-store','x-content-type-options':'nosniff'};
const json=(body,status=200)=>Response.json(body,{status,headers:privateHeaders});
const progressLimit=1_650_000;

async function progress(request,db,userId){
  if(!userId)return json({error:'Oturum aç.'},401);
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(userId));
  const account=Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('');
  const select=db.prepare('SELECT revision, snapshot, legacy_owner FROM progress WHERE user_id = ?').bind(userId);
  if(request.method==='GET'){
    const row=await select.first();
    return json({account,legacy:row?.legacy_owner===1,state:row?normalizeState(JSON.parse(row.snapshot)):null});
  }
  if(request.method!=='POST'||request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Geçersiz istek.'},405);
  if(request.headers.get('x-klar-account')!==account)return json({error:'Oturum değişti.'},412);
  const body=await readSnapshot(request);
  if(!body)return json({error:'İlerleme verisi okunamadı.'},400);
  for(let attempt=0;attempt<4;attempt++){
    const row=await select.first();
    const next=row?mergeState(normalizeState(JSON.parse(row.snapshot)),body):body;
    const snapshot=JSON.stringify(next);
    if(new TextEncoder().encode(snapshot).byteLength>progressLimit)return json({error:'İlerleme verisi çok büyük.'},413);
    if(row?.snapshot===snapshot)return json(next);
    const result=row?await db.prepare('UPDATE progress SET snapshot = ?, revision = revision + 1 WHERE user_id = ? AND revision = ?')
      .bind(snapshot,userId,row.revision).run():await db.prepare('INSERT OR IGNORE INTO progress (user_id, revision, snapshot, legacy_owner) VALUES (?, 1, ?, 0)')
      .bind(userId,snapshot).run();
    if(result.meta.changes===1)return json(next);
  }
  return json({error:'Eşitlemeyi yeniden dene.'},409);
}

async function readSnapshot(request){
  if(!request.body||!request.headers.get('content-type')?.startsWith('application/json'))return null;
  const decoder=new TextDecoder();
  const reader=request.body.getReader();
  let size=0, text='';
  try{
    while(true){
      const {value,done}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>progressLimit){await reader.cancel();return null;}
      text+=decoder.decode(value,{stream:true});
    }
    const raw=JSON.parse(text+decoder.decode());
    return Array.isArray(raw?.attempts)&&Array.isArray(raw?.sessions)?normalizeState(raw):null;
  }catch{return null;}
}

async function pdf(request,bucket,id){
  const key='pdf/'+id;
  const size=library[id];
  if(!['GET','HEAD'].includes(request.method))return json({error:'Geçersiz istek.'},405);
  const headers=new Headers({...privateHeaders,'content-type':'application/pdf','content-disposition':`inline; filename="${id}.pdf"`,'accept-ranges':'bytes','content-length':size});
  if(request.method==='HEAD'){
    const object=await bucket.head(key);
    return object?new Response(null,{headers}):json({error:'PDF bulunamadı.'},404);
  }
  const rangeHeader=request.headers.get('range');
  if(!rangeHeader){
    const object=await bucket.get(key);
    return object?new Response(object.body,{headers}):json({error:'PDF bulunamadı.'},404);
  }
  const range=/^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
  const start=range?.[1]?Number(range[1]):Math.max(0,size-Number(range?.[2]));
  const end=range?.[1]&&range[2]?Math.min(size-1,Number(range[2])):size-1;
  if(!range||!(start<=end&&start<size)){
    headers.set('content-range',`bytes */${size}`);headers.delete('content-length');
    return new Response(null,{status:416,headers});
  }
  const object=await bucket.get(key,{range:{offset:start,length:end-start+1}});
  if(!object)return json({error:'PDF bulunamadı.'},404);
  headers.set('content-range',`bytes ${start}-${end}/${size}`);
  headers.set('content-length',end-start+1);
  return new Response(object.body,{status:206,headers});
}

export default {
  async fetch(request,env){
    const path=new URL(request.url).pathname;
    try{
      if(path==='/api/progress')return await progress(request,env.DB,request.headers.get('oai-authenticated-user-id'));
      const id=/^\/api\/library\/([a-z0-9-]+)\.pdf$/.exec(path)?.[1];
      if(id&&Object.hasOwn(library,id))return await pdf(request,env.BUCKET,id);
      return await env.ASSETS.fetch(request);
    }catch(error){
      console.error('Klar request failed',path,error instanceof Error?error.message:String(error));
      return json({error:'İşlem tamamlanamadı.'},503);
    }
  }
};
