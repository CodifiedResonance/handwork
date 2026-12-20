import assert from 'node:assert/strict';
import {setup} from './local.mjs';
import worker from '../worker/index.js';
const DB=setup(), realFetch=globalThis.fetch, realNow=Date.now;
const leedsPage='<h3 class="title"><a href="/courses/ABC.1">Woodwork Taster</a></h3><p>Details</p><p>Wed, Mar 03, 2027 to Wed, Mar 03 2027 <br>10:00 AM to 4:00 PM (6 hours) at Hollybush Conservation Centre <br>Provided by Conservation Volunteers</p>';
const shipleyPage='<a class="list__item row" href="/our-course-areas/horticulture-gardening/intro/" title="Garden" data-attendance="Adult Courses"><p>13 Weeks</p><p>Start Date: 12-Jan-2027</p></a>';
let pages={leeds:leedsPage,shipley:shipleyPage,tickets:''};
globalThis.fetch=async url=>{
 url=String(url);
 if(url.includes('leedsadultlearning')){if(pages.leeds===null)throw Error('offline');return new Response(pages.leeds)}
 if(url.includes('shipley.ac.uk'))return new Response(pages.shipley);
 if(pages.tickets===null)throw Error('offline');
 return new Response('Gone',{status:404})
};
async function cron(){const jobs=[];await worker.scheduled({},{DB},{waitUntil:p=>jobs.push(p)});return Promise.all(jobs)}
const health=async()=>(await (await worker.fetch(new Request('https://handwork.uk/health'),{DB})).json()).sources;
const bySource=list=>Object.fromEntries(list.map(s=>[s.source,s]));

// Before any refresh, every source reports that it hasn't run.
let h=bySource(await health());
assert.equal(h.leeds.ok,false);assert.equal(h.leeds.problem,'Not refreshed yet');

// A refresh saves each source and /health reports them as fine.
const [report]=await cron();
assert.deepEqual(report,{leeds:'ok',shipley:'ok',tickets:'ok'});
h=bySource(await health());
assert(h.leeds.ok&&h.shipley.ok&&h.tickets.ok);
assert.equal(h.leeds.count,1);

// Two hours later, with the directory offline, visitors still get the saved copy.
const t0=realNow();
Date.now=()=>t0+2*3600000;
pages.leeds=null;
let r=await worker.fetch(new Request('https://handwork.uk/feed/leeds'),{DB});
assert.equal(r.status,200);assert.equal((await r.json()).list[0].id,'ABC.1');

// A failed refresh keeps the good copy and records the error; a day later it is flagged.
const [failed]=await cron();
assert.match(failed.leeds,/^failed/);
h=bySource(await health());
assert.equal(h.leeds.ok,true);assert.equal(h.leeds.error,'offline');
Date.now=()=>t0+27*3600000;
h=bySource(await health());
assert.equal(h.leeds.ok,false);assert.match(h.leeds.problem,/over a day \(offline\)/);

// A directory that loads but has no matching courses is reported, not saved over the good copy.
pages.leeds=leedsPage.replace('Woodwork Taster','Spanish for Beginners');
const [empty]=await cron();
assert.equal(empty.leeds,'failed: No matching courses found');
r=await worker.fetch(new Request('https://handwork.uk/feed/leeds'),{DB});
assert.equal((await r.json()).list[0].id,'ABC.1');

// A ticket check where no page could be read is a failure and keeps the last good copy.
pages.tickets=null;
const [blind]=await cron();
assert.equal(blind.tickets,'failed: No ticket page could be read');
h=bySource(await health());
assert.equal(h.tickets.error,'No ticket page could be read');

// Parked: every address is a 404 and the scheduled refresh does nothing.
const parkedEnv={DB,PAUSED:'true'};
for(const path of ['/','/courses/joint','/health','/feed/leeds','/requests']){
 const res=await worker.fetch(new Request('https://handwork.uk'+path),parkedEnv);
 assert.equal(res.status,404,path);
}
let ran=false;await worker.scheduled({},parkedEnv,{waitUntil:()=>{ran=true}});
assert.equal(ran,false);

Date.now=realNow;globalThis.fetch=realFetch;
console.log('Scheduled refresh, saved copies, failure handling and source health passed.');
