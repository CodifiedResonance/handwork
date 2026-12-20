export const leeds='https://www.leedsadultlearning.co.uk/courses', shipley='https://www.shipley.ac.uk/our-course-areas/horticulture-gardening/';
const decode=t=>t.replace(/<[^>]*>/g,' ').replace(/&(?:amp|#38);/g,'&').replace(/&(?:apos|#39);/g,"'").replace(/&quot;/g,'"').replace(/&nbsp;|\s+/g,' ').trim();
function iso(text){
 const m=text.match(/(\d{1,2})[- ]([A-Za-z]{3})[- ](20\d\d)/)||text.replace(/,/g,'').replace(/([A-Za-z]{3}) (\d\d) (20\d\d)/,'$2-$1-$3').match(/(\d\d)-([A-Za-z]{3})-(20\d\d)/);
 if(!m)return '';
 const month='JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(m[2]);
 return month<0?'':m[3]+'-'+String(month/3+1).padStart(2,'0')+'-'+m[1].padStart(2,'0');
}
const topics=[[/woodwork|carpentry|joinery/i,'Woodwork',0],[/gardening|horticulture|growing food|grow your own|allotment/i,'Gardening',2],[/sewing|dressmaking|clothes repair/i,'Sewing',7],[/plumbing/i,'Plumbing',6],[/plastering/i,'Construction',3],[/bricklaying|construction skills/i,'Construction',4],[/welding/i,'Welding',9],[/(bike|cycle) (maintenance|repair)/i,'Bike repair',1]];
export function parseLeeds(html){
 const found=[];
 const entries=html.split(/<h3\s+class="title">/i).slice(1);
 if(!entries.length)throw Error('Directory unavailable');
 for(const el of entries){
  const h=el.match(/href="(?:https:\/\/(?:www\.)?leedsadultlearning\.co\.uk)?\/courses\/([\w.-]+)"[^>]*>([^<]+)<\/a>/);
  if(!h)continue;
  const title=decode(h[2]), topic=topics.find(([test])=>test.test(title));if(!topic)continue;
  const line=decode(el.split('</p>')[1]||'');
  const m=line.match(/(\w{3}, \w{3} \d{1,2},? 20\d\d) to (\w{3}, \w{3} \d{1,2},? 20\d\d) (.+?) at (.+?) Provided by (.+)/i);
  if(!m||!iso(m[1])||!iso(m[2]))continue;
  const holly=/Hollybush/i.test(m[4])&&/Conservation Volunteers/.test(m[5]);
  const start=iso(m[1]),end=iso(m[2]);
  const time=m[3].replace(/\s*\(.*/,'').replace(/:00/g,'').replace(/ (AM|PM)/g,(_,a)=>a.toLowerCase()).replace(' to ','–');
  found.push({id:h[1],title,cat:topic[1],pic:topic[2],start,end,source:'Leeds Adult Learning',provider:holly?'TCV Hollybush':m[5],loc:m[4]+', Leeds',url:leeds+'/'+h[1],length:start===end?'1 day':Math.ceil(((Date.parse(end)-Date.parse(start))/86400000+1)/7)+' weeks',schedule:m[1].slice(0,3)+' · '+time,fee:holly?'askfund':'check',type:start===end?'Taster':'Course',desc:'See the session plan and entry requirements on Leeds Adult Learning.',note:holly?'TCV offers free adult learning for West Yorkshire residents on a low income or qualifying benefits. Evidence is required before starting. Check this session with Hollybush. Other fees vary by course.':'Confirm the fee and entry criteria with the provider before applying.'});
 }
 return found;
}
export function parseShipley(html){
 const found=[];
 const entries=html.match(/<a class="list__item row"[^>]*>[\s\S]*?<\/a>/g)||[];
 if(!entries.length)throw Error('Directory unavailable');
 for(const a of entries){
 const path=a.match(/href="(\/our-course-areas\/horticulture-gardening\/[a-z0-9-]+\/)"/)?.[1],title=decode(a.match(/title="([^"]+)"/)?.[1]||''), t=decode(a), start=iso(t.split('Start Date:')[1]||'');
 if(!path||!title||!start||!a.includes('data-attendance="Adult')) continue;
 found.push({id:path.split('/')[3],title,cat:'Gardening',pic:/design/i.test(title)?10:2,start,source:'Shipley College',provider:'Shipley College',loc:'Shipley College, Saltaire',url:'https://www.shipley.ac.uk'+path,length:t.match(/\d+ (?:Weeks?|Days?|Months?|Hours?)/i)?.[0]||'Check duration',schedule:'Check timetable',fee:'check',type:/Qualification/.test(a)?'Qualification':'Course',desc:'Explore the adult horticulture programme at Shipley College.',note:'Check fees and funding with the college.'});
 }
 return found;
}
const memory=new Map();
async function retrieve(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(7500),headers:{accept:'text/html'}});
 if(!r.ok)throw Error('Source unavailable');
 return r.text();
}
// Fetch and parse one directory. Throws if the directory can't be read.
export async function collect(src){
 let list=[],pages=1,partial=false;
 if(src==='leeds'){
  const first=await retrieve(leeds);list=parseLeeds(first);
  pages=Math.max(1,...[...first.matchAll(/href="\/courses\?page=(\d+)"/g)].map(x=>+x[1]));
  const more=await Promise.allSettled(Array.from({length:Math.min(pages,8)-1},(_,i)=>retrieve(leeds+'?page='+(i+2)).then(parseLeeds)));
  for(const p of more){if(p.status==='fulfilled')list.push(...p.value);else partial=true}
  if(pages>8)partial=true;
 }else list=parseShipley(await retrieve(shipley));
 return {at:Date.now(),partial,list:[...new Map(list.map(c=>[c.id,c])).values()]};
}
// Serve a directory from this isolate's copy (up to an hour old), then from the copy the
// scheduled refresh saved (up to six hours old). Only fetch the directory live if neither is
// recent, and fall back to the saved copy if that fails. store is optional; tests run without it.
export async function feed(src,store){
 if(!['leeds','shipley'].includes(src))return new Response('Unknown source',{status:404});
 const cached=memory.get(src);
 if(cached&&Date.now()-cached.at<3600000)return Response.json(cached);
 const saved=await store?.read(src).catch(()=>null);
 if(saved&&Date.now()-saved.at<6*3600000){memory.set(src,saved);return Response.json(saved,{headers:{'Cache-Control':'private, max-age=900'}})}
 try{
  const result=await collect(src);
  // An empty page usually means the directory changed or failed. Keep showing the last good copy.
  if(!result.list.length&&saved)return Response.json(saved);
  memory.set(src,result);
  if(result.list.length)await store?.save(src,result).catch(()=>{});
  return Response.json(result,{headers:{'Cache-Control':'private, max-age=900'}});
 }catch{
  if(saved)return Response.json(saved);
  return Response.json({error:true},{status:503})
 }
}
