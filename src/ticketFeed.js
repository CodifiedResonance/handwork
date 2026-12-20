// Ticket URLs are fixed at build time. Never fetch a visitor-supplied URL.
export function inspectTicket(html,t,now=Date.now()){
 const matches=html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
 const text=html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
 if(/\b(event ended|sales ended|event cancelled|event postponed|tickets sold out|sold out|event has ended)\b/i.test(text))return {state:'closed'};
 for(const m of matches){
  let data;try{data=JSON.parse(m[1])}catch{continue}
  for(const o of [data].flat()){
   if(!o?.startDate)continue;
   if(o.url?.split('?')[0]!==t.url)continue;
   if((o.eventStatus&&!/EventScheduled$/.test(o.eventStatus))||Date.parse(o.startDate)!==Date.parse(t.opens)||Date.parse(o.endDate)!==Date.parse(t.ends)||Date.parse(o.startDate)<=now)return {state:'closed'};
   const offer=[o.offers].flat().find(x=>x?.availability?.endsWith('InStock')&&x.priceCurrency==='GBP');
   if(!offer)return {state:'closed'};
   const deadline=offer.availabilityEnds||t.deadline;
   if(!(Date.parse(deadline)>now)||Date.parse(offer.availabilityStarts)>now)return {state:'closed'};
   const fee=Number(offer.lowPrice??offer.price);
   if(!Number.isFinite(fee)||fee<=0)return {state:'unknown'};
   return {state:'open',deadline,fee};
  }
 }
 return {state:'unknown'};
}
let ticketRun;
async function checkTickets(){
 const list=[],pending=tickets.filter(t=>Date.parse(t.opens)>Date.now()&&Date.parse(t.deadline)>Date.now());
 async function run(){
  while(pending.length){
   const t=pending.shift();let result;
   try{
    const response=await fetch(t.url,{signal:AbortSignal.timeout(9500),headers:{accept:'text/html'},cf:{cacheTtl:1800,cacheEverything:true}});
    result=response.ok?inspectTicket(await response.text(),t):{state:[404,410].includes(response.status)?'closed':'unknown'};
   }catch{result={state:'unknown'}}
   list.push({...result,url:t.url});
  }
 }
 await Promise.all([run(),run(),run()]);
 const d={at:Date.now(),list,partial:list.some(t=>t.state==='unknown')};memory.set('tickets',d);return d;
}
// Same order as directories: this isolate's copy, then the scheduled refresh's copy
// (up to three hours old, or 30 minutes if some pages couldn't be checked), then a live check.
export async function ticketFeed(store){
 const cached=memory.get('tickets');
 if(cached&&Date.now()-cached.at<(cached.partial?300000:1800000))return Response.json(cached);
 const saved=await store?.read('tickets').catch(()=>null);
 if(saved&&Date.now()-saved.at<(saved.partial?1800000:3*3600000)){memory.set('tickets',saved);return Response.json(saved)}
 ticketRun??=checkTickets().then(async d=>{if(!d.list.length||d.list.some(t=>t.state!=='unknown'))await store?.save('tickets',d).catch(()=>{});return d}).finally(()=>ticketRun=null);
 return Response.json(await ticketRun);
}
