const ready=new WeakSet();
async function prepareDB(db){
 if(!db)throw Error('Missing DB');
 if(!ready.has(db)){
  await db.batch(schema.map(statement=>db.prepare(statement)));
  ready.add(db)
 }
}
// Handwork is parked while PAUSED is "true" (vars in wrangler.jsonc): every address returns 404
// and the scheduled refresh does nothing. To bring it back, see "Parked" in the README.
const parked=env=>env?.PAUSED==='true';
const gone=()=>new Response('Not found',{status:404,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
export default {async fetch(request,env){
 if(parked(env))return gone();
 const path=new URL(request.url).pathname;
 if(path==='/bicycle-repair/repair.mp4')return filmResponse(request,env.ASSETS);
 if(path==='/requests'||path==='/health'||path==='/searches'){
  try{await prepareDB(env.DB)}
  catch{return Response.json({error:'Storage unavailable'},{status:503})}
  if(path==='/health')return Response.json({status:'ready',service:'handwork',sources:await sourceHealth(env.DB).catch(()=>[])},{headers:{'Cache-Control':'no-store'}});
  if(path==='/searches')return handleSearches(request,env);
 return handleRequests(request,env)
 }
 const store=env?.DB?sourceStore(env.DB):undefined;
 if(path==='/tickets')return ticketFeed(store);
 if(path.startsWith('/feed/'))return feed(path.slice(6),store);
 return env.ASSETS.fetch(request)
},
// Cron Trigger: refresh every course source in the background.
async scheduled(event,env,ctx){if(!parked(env))ctx.waitUntil(refreshSources(env))}};

// Honour single byte ranges even when static storage serves the entire movie.
async function filmResponse(request,assets){
 const range=request.headers.get('Range')?.match(/^bytes=(\d*)-(\d*)$/i);
 if(request.method!=='GET'||!range||(!range[1]&&!range[2]))return assets.fetch(request);
 const response=await assets.fetch(request);
 if(response.status!==200||request.headers.has('If-Range'))return response;
 const bytes=await response.arrayBuffer(), size=bytes.byteLength;
 const start=range[1]?Number(range[1]):Math.max(0,size-Number(range[2]));
 const end=range[1]&&range[2]?Math.min(size-1,Number(range[2])):size-1;
 if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
 const headers=new Headers(response.headers);
 headers.delete('Content-Encoding');
 headers.set('Accept-Ranges','bytes');
 headers.set('Content-Range',`bytes ${start}-${end}/${size}`);
 headers.set('Content-Length',String(end-start+1));
 return new Response(new Uint8Array(bytes,start,end-start+1),{status:206,headers})
}
