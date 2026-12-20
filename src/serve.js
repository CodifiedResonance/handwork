const ready=new WeakSet();
async function prepareDB(db){
 if(!db)throw Error('Missing DB');
 if(!ready.has(db)){
  await db.batch(schema.map(statement=>db.prepare(statement)));
  ready.add(db)
 }
}
export default {async fetch(request,env){
 const path=new URL(request.url).pathname;
 if(path==='/requests'||path==='/health'){
  try{await prepareDB(env.DB)}
  catch{return Response.json({error:'Storage unavailable'},{status:503})}
  if(path==='/health')return Response.json({status:'ready',service:'handwork'},{headers:{'Cache-Control':'no-store'}});
  return handleRequests(request,env)
 }
 if(path==='/tickets')return ticketFeed();
 if(path.startsWith('/feed/'))return feed(path.slice(6));
 return env.ASSETS.fetch(request)
}};
