// Counts searches that found no course, by term and day. Nothing about the searcher is stored.
const missLimit=500,missDays=365;
async function handleSearches(request,env){
 const reply=(obj,status=200)=>Response.json(obj,{status,headers:{'Cache-Control':'no-store'}});
 if(request.method!=='POST')return reply({error:'Unsupported method.'},405);
 if(request.headers.get('origin')!==new URL(request.url).origin||!request.headers.get('content-type')?.startsWith('application/json')||request.headers.get('x-handwork')!=='search')return reply({error:'Forbidden.'},403);
 const raw=await request.text();
 if(raw.length>300)return reply({error:'Invalid search.'},400);
 const form=await Promise.resolve().then(()=>JSON.parse(raw)).catch(()=>null);
 const term=missTerm(form?.term);
 if(!term)return reply({error:'Invalid search.'},400);
 const now=Date.now(),day=new Date(now).toISOString().slice(0,10),oldest=new Date(now-missDays*86400000).toISOString().slice(0,10);
 const db=env.DB;
 try{
  await db.batch([
   db.prepare('DELETE FROM search_misses WHERE day < ?').bind(oldest),
   // Cap new terms per day so the table cannot be flooded. Known terms always count.
   db.prepare(`INSERT INTO search_misses (term,day,count) SELECT ?,?,1
    WHERE (SELECT count(*) FROM search_misses WHERE day=?) < ? OR EXISTS (SELECT 1 FROM search_misses WHERE term=? AND day=?)
    ON CONFLICT(term,day) DO UPDATE SET count=count+1`).bind(term,day,day,missLimit,term,day)
  ]);
  return reply({ok:true})
 }catch{return reply({error:'Storage unavailable'},503)}
}
