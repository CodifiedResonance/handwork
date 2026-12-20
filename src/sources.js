// Course sources are refreshed every two hours by a Cron Trigger (triggers in wrangler.jsonc)
// and saved in D1, so visitors get a recent copy without waiting on other sites.
// /health reports each source; the Source health workflow opens an issue if one breaks.
const sourceNames=['leeds','shipley','tickets'];
const staleAfter=26*3600000;
function sourceStore(db){
 return {
  async read(source){
   await prepareDB(db);
   const row=await db.prepare('SELECT body FROM source_cache WHERE source=? AND body IS NOT NULL').bind(source).first();
   return row?JSON.parse(row.body):null
  },
  async save(source,result){
   await prepareDB(db);
   const count=source==='tickets'?result.list.filter(t=>t.state!=='unknown').length:result.list.length;
   await db.prepare(`INSERT INTO source_cache (source,body,at,checked,count,partial,error) VALUES (?,?,?,?,?,?,NULL)
    ON CONFLICT(source) DO UPDATE SET body=excluded.body,at=excluded.at,checked=excluded.checked,count=excluded.count,partial=excluded.partial,error=NULL`)
    .bind(source,JSON.stringify(result),result.at,Date.now(),count,result.partial?1:0).run()
  },
  // Keeps the last good copy and records why this attempt failed.
  async fail(source,message){
   await prepareDB(db);
   await db.prepare(`INSERT INTO source_cache (source,checked,error) VALUES (?,?,?)
    ON CONFLICT(source) DO UPDATE SET checked=excluded.checked,error=excluded.error`)
    .bind(source,Date.now(),String(message||'Unavailable').slice(0,200)).run()
  }
 }
}
// A ticket check where every page failed tells us nothing, so it never replaces a good copy.
const ticketsReadable=d=>!d.list.length||d.list.some(t=>t.state!=='unknown');
async function refreshSources(env){
 const store=sourceStore(env.DB),report={};
 for(const source of ['leeds','shipley']){
  try{
   const result=await collect(source);
   if(!result.list.length)throw Error('No matching courses found');
   await store.save(source,result);memory.set(source,result);report[source]='ok'
  }catch(e){await store.fail(source,e.message).catch(()=>{});report[source]='failed: '+e.message}
 }
 try{
  const d=await checkTickets();
  if(!ticketsReadable(d))throw Error('No ticket page could be read');
  await store.save('tickets',d);report.tickets='ok'
 }
 catch(e){await store.fail('tickets',e.message).catch(()=>{});report.tickets='failed: '+e.message}
 return report
}
async function sourceHealth(db,now=Date.now()){
 const rows=(await db.prepare('SELECT source,at,checked,count,partial,error FROM source_cache').all()).results;
 return sourceNames.map(source=>{
  const r=rows.find(x=>x.source===source);
  if(!r)return {source,ok:false,problem:'Not refreshed yet'};
  const stale=!r.at||now-r.at>staleAfter, empty=source!=='tickets'&&r.at&&r.count===0;
  return {source,ok:!stale&&!empty,lastGood:r.at?new Date(r.at).toISOString():null,lastChecked:new Date(r.checked).toISOString(),
   count:r.count,partial:!!r.partial,error:r.error||null,
   problem:stale?'No good update for over a day'+(r.error?' ('+r.error+')':''):empty?'No courses found':null}
 })
}
