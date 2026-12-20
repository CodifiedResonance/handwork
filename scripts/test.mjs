import assert from 'node:assert/strict';
import fs from 'node:fs';
import {feed,parseLeeds,parseShipley} from '../src/feed.js';
const src=path=>fs.readFileSync('src/'+path,'utf8');
import {inspectTicket} from '../src/ticketFeed.js';
const tickets=JSON.parse(src('tickets.json'));
const courses=new Function('tickets',src('data.js')+';return catalog')(tickets);
const fixed=Date.parse('2026-12-18T23:58:00Z');
const oldNow=Date.now;Date.now=()=>fixed;
const initial=JSON.parse(src('initial.json'));
const all=courses.concat(initial);
assert.equal(all.length,new Set(all.map(c=>c.id)).size);
for(const c of all){assert.equal(new URL(c.url).protocol,'https:');assert(c.provider&&c.note&&c.title&&c.fee);assert(c.pic>=0&&c.pic<=14)}
const testL='<h3 class="title"><a href="/courses/ABC.1">Woodwork Taster</a></h3><p>Details</p><p>Wed, Mar 03, 2027 to Wed, Mar 03 2027 <br>10:00 AM to 4:00 PM (6 hours) at Hollybush Conservation Centre <br>Provided by Conservation Volunteers</p>';
assert.equal(parseLeeds(testL)[0].start,'2027-03-03');
assert.equal(parseLeeds(testL.replace('Woodwork Taster','English')) .length,0);
assert.equal(parseLeeds(testL.replace('/courses/','https://other.example/courses/')).length,0);
assert.equal(parseShipley('<a class="list__item row" href="/our-course-areas/horticulture-gardening/intro/" title="Garden" data-attendance="Adult Courses"><p>13 Weeks</p><p>Start Date: 12-Jan-2027</p></a>')[0].start,'2027-01-12');
const prev=globalThis.fetch;
globalThis.fetch=async()=>{throw Error('offline')};
assert.equal((await feed('leeds')).status,503);
globalThis.fetch=prev;
const client=src('app.js');
const model=new Function('tickets','initial','document','window','localStorage','fetch',src('choices.js')+'\n'+src('paths.js')+'\n'+src('location.js')+'\n'+src('journey.js')+'\n'+src('data.js')+'\n'+client.slice(0,client.indexOf('if(window.innerWidth'))+'\nreturn {refresh,results,planFor,prefsDefault,ticketDates,listing};');
const nodes={},d={getElementById:id=>nodes[id]??={value:'cost',classList:{toggle(){}}},querySelectorAll:()=>[],querySelector:()=>({classList:{toggle(){}}}),addEventListener(){}};
const board=model(tickets,initial,d,{},null,async()=>{throw Error('offline')});
await board.refresh();
assert.match(nodes.feedstatus.textContent,/saved directory/);
assert(board.results({}).length>=10);
assert.equal(board.results({})[0].fee,'free');
assert.equal(board.results({place:'Leeds',fee:'Free courses & activities'}).length,1);
console.log('Course URLs, directory parsing, offline fallback, sorting and filters passed.');
const {planFor,prefsDefault,ticketDates}=board;
const sample=planFor(prefsDefault,board.results({}));
assert.equal(sample.spent,147.68);
assert.equal(sample.left,52.32);
assert.deepEqual(sample.picks.map(c=>c.id),['patch','grow','tools','swift']);
assert.equal(ticketDates('tools',{},fixed+48*3600000).length,0);
assert.equal(ticketDates('tools',{[tickets[0].url]:{state:'closed',at:fixed}},fixed).length,1);
assert.equal(ticketDates('swift',{[tickets[7].url]:{state:'open',at:Date.parse(tickets[7].deadline),deadline:tickets[7].deadline}},Date.parse(tickets[7].deadline)).length,0);
for(const s of ['Sales ended','Sold out','Event ended','Event cancelled']) assert.equal(inspectTicket(s,tickets[0]).state,'closed');
assert.equal(inspectTicket('<html>Unavailable</html>',tickets[0]).state,'unknown');
for(const time of ['Saturdays','Sundays','Weekday evenings','Weekday daytime','Any time'])
for(const goal of ['Surprise me','Woodwork','Construction','Gardening','Bike repair','Sewing','Plumbing','Welding'])
for(const budget of [0,20,71,72,76.55,150,200,600]){
 const p=planFor({...prefsDefault,time,goal,budget},board.results({}));
 assert(p.spent<=budget && p.left>=0);
 for(const c of p.picks){
  assert(goal==='Surprise me'||goal===c.cat);
  if(c.bookable)assert(['Any time','Saturdays'].includes(time));
  assert(c.fee==='free'||typeof c.fee==='number');
 }
}
console.log('Passed 320 plan combinations, closures, expiry and budget tests.');
Date.now=oldNow;

{
 const worker=(await import('../worker/index.js')).default;
 const ASSETS={fetch:async()=>new Response('0123456789')};
 for(const [range,status,body] of [['0-',206,'0123456789'],['3-5',206,'345'],['-2',206,'89'],['9-12',206,'9'],['10-',416,'']]){
  const result=await worker.fetch(new Request('https://handwork.uk/bicycle-repair/repair.mp4',{headers:{Range:'bytes='+range}}),{ASSETS});
  assert.equal(result.status,status);
  assert.equal(await result.text(),body);
 }
}
