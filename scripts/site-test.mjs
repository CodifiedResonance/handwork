import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {setup} from './local.mjs';
import worker from '../worker/index.js';
const src=path=>fs.readFileSync('src/'+path,'utf8');
const tickets=JSON.parse(src('tickets.json'));
const day=86400000;

// Review dates: every hand-picked listing has one, and the window hides stale local listings only.
const {catalog,listing,reviewDays,missTerm}=new Function('tickets','initial',['choices.js','data.js','location.js','paths.js','journey.js'].map(src).join('\n')+'\nconst ticketRecords={};return {catalog,listing,reviewDays,missTerm}')(tickets,[]);
for(const c of catalog.filter(c=>!c.bookable))assert.match(c.reviewed,/^\d{4}-\d\d-\d\d$/,c.id);
const local=catalog.find(c=>c.id==='stand'),online=catalog.find(c=>c.id==='joint');
const expiry=Date.parse(local.reviewed+'T23:59:59Z')+reviewDays*day;
assert(listing(local,expiry-1000));
assert.equal(listing(local,expiry+1000),null);
assert(listing({...local,reviewed:'2027-01-30'},expiry+1000));
assert(listing(online,expiry+400*day));

// The review report names what is hidden and fails in strict mode.
const report=(now,...args)=>{try{return {out:execFileSync('node',['scripts/review-check.mjs',...args],{env:{...process.env,REVIEW_NOW:now},encoding:'utf8'}),code:0}}catch(e){return {out:e.stdout,code:e.status}}};
const soon=report('2027-01-25');
assert.match(soon.out,/Due for review/);assert.match(soon.out,/`stand`/);assert.equal(soon.code,0);
const late=report('2027-02-05','--strict');
assert.match(late.out,/Hidden from the site now/);assert.equal(late.code,1);
console.log('Review dates, expiry window and review report passed.');

// Search terms are cleaned and anything personal is dropped.
assert.equal(missTerm('  Electrician   COURSES! '),'electrician courses');
assert.equal(missTerm('dry-stone walling'),'dry-stone walling');
assert.equal(missTerm('me@example.com'),'');
assert.equal(missTerm('07700 900123'),'');
assert.equal(missTerm('ls7'),'ls7');
assert.equal(missTerm('ab'),'');
assert.equal(missTerm('x'.repeat(200)).length,60);

const DB=setup();
const post=(body,headers={})=>worker.fetch(new Request('https://handwork.uk/searches',{method:'POST',body:JSON.stringify(body),headers:{'content-type':'application/json','x-handwork':'search',origin:'https://handwork.uk',...headers}}),{DB});
assert.equal((await post({term:'upholstery'},{origin:'https://evil.example'})).status,403);
assert.equal((await post({term:'upholstery'},{'x-handwork':'request'})).status,403);
assert.equal((await post({term:'me@example.com'})).status,400);
assert.equal((await worker.fetch(new Request('https://handwork.uk/searches'),{DB})).status,405);
for(let i=0;i<3;i++)assert.equal((await post({term:'Upholstery'})).status,200);
await post({term:'stained glass'});
const counts=(await DB.batch([DB.prepare('SELECT term,count FROM search_misses ORDER BY term')]))[0].results;
assert.deepEqual(counts.map(r=>[r.term,r.count]),[['stained glass',1],['upholstery',3]]);
console.log('Search miss cleaning, authorisation and daily counts passed.');

// Every shareable page has its own metadata, and the sitemap lists them.
const read=f=>fs.readFileSync('dist/'+f,'utf8');
const joint=read('courses/joint.html');
assert.match(joint,/<title>Woodworking for Beginners · Common Woodworking · Handwork<\/title>/);
assert.match(joint,/<link rel=canonical href="https:\/\/handwork.uk\/courses\/joint">/);
assert.match(joint,/og:image" content="https:\/\/handwork.uk\/0.webp"/);
const ld=JSON.parse(joint.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
assert.equal(ld['@type'],'Course');assert.equal(ld.offers.price,0);assert.equal(ld.hasCourseInstance.courseMode,'online');
const tools=JSON.parse(read('courses/tools.html').match(/ld\+json">(.*?)<\/script>/)[1]);
assert.equal(tools.offers.price,76.55);assert.equal(tools.hasCourseInstance.location.address.addressLocality,'Leeds');
assert.match(read('paths/shelf.html'),/<title>Put up a shelf · Skill path · Handwork<\/title>/);
assert.match(read('index.html'),/"@type":"WebSite"/);
for(const f of ['about.html','privacy.html','paths.html','course-requests.html'])assert.match(read(f),/og:title/);
const sitemap=read('sitemap.xml');
for(const path of ['/courses/joint','/paths/shelf','/privacy','/courses/BT2627EBC004.5675'])assert(sitemap.includes('https://handwork.uk'+path+'<'),path);
assert.match(read('robots.txt'),/Sitemap: https:\/\/handwork.uk\/sitemap.xml/);
assert.match(fs.readFileSync('worker/index.js','utf8'),/search_misses/);

// Addresses map to panels and back.
const {pathOf,pageOf}=new Function('document','location','history','addEventListener','refresh',"let routeCourse='BT2627EBC004.5675';"+src('router.js').replace('startRouter();','')+';return {pathOf,pageOf}')({title:'Handwork'},{pathname:'/'},{},()=>{},()=>{});
assert.equal(pathOf('detail'),'/courses/BT2627EBC004.5675');
assert.equal(pathOf('path:shelf'),'/paths/shelf');
assert.equal(pathOf('requestList'),'/course-requests');
assert.equal(pathOf('menu'),null);
assert.deepEqual(pageOf('/courses/BT2627EBC004.5675'),{page:'course',id:'BT2627EBC004.5675'});
assert.deepEqual(pageOf('/paths'),{page:'paths'});
assert.deepEqual(pageOf('/paths/seam'),{page:'path',id:'seam'});
assert.deepEqual(pageOf('/course-requests'),{page:'requests'});
assert.deepEqual(pageOf('/%E0%A4%A'),{page:'home'});
assert.deepEqual(pageOf('/nothing-here'),{page:'home'});
assert.equal(pathOf('providers'),'/providers');
assert.deepEqual(pageOf('/providers'),{page:'providers'});
assert.deepEqual(pageOf('/suggest'),{page:'suggest'});
assert.match(read('providers.html'),/<title>For course providers · Handwork<\/title>/);
assert.match(read('suggest.html'),/og:title/);
assert.match(read('_headers'),/connect-src 'self' https:\/\/formspree.io/);
const bundle=read('app.js');
assert(bundle.includes('https://formspree.io/f/xqpbypbj')&&bundle.includes('https://formspree.io/f/xvkrwkaa'));
console.log('Shareable pages, structured data, sitemap and address routing passed.');

// "Could I learn for free?" gives an answer for every combination, and the key rules hold.
const {fundingAnswer,freeQuestions}=new Function(src('eligibility.js')+';return {fundingAnswer,freeQuestions}')();
const options=Object.fromEntries(freeQuestions.map(([k,,o])=>[k,o.map(([v])=>v)]));
let combos=0;
for(const live of options.live)for(const age of options.age)for(const work of options.work)for(const course of options.course)for(const quals of options.quals){
 const r=fundingAnswer({live,age,work,course,quals});combos++;
 assert(['free','maybe','fee'].includes(r.verdict)&&r.headline&&r.reasons.length,[live,age,work,course,quals].join());
}
const answer=(a)=>fundingAnswer({live:'yes',age:'24plus',work:'high',course:'level2',quals:'l2',...a}).verdict;
assert.equal(answer({live:'no'}),'fee');
assert.equal(answer({age:'under19'}),'free');
assert.equal(answer({course:'basics'}),'free');
assert.equal(answer({work:'out'}),'free');
assert.equal(answer({work:'low'}),'free');
assert.equal(answer({quals:'none'}),'free');
assert.equal(answer({}),'fee');
assert.equal(answer({course:'level3',age:'19-23',quals:'l2'}),'free');
assert.equal(answer({course:'level3',age:'19-23',quals:'l3'}),'fee');
assert.equal(answer({course:'level3',work:'low',quals:'l3'}),'maybe');
assert.equal(answer({course:'level3',quals:'l3'}),'fee');
assert.equal(answer({course:'community',work:'out'}),'maybe');
assert.equal(answer({course:'community'}),'fee');
assert.match(read('free.html'),/<title>Could I learn for free\? · Handwork<\/title>/);
assert.deepEqual(pageOf('/free'),{page:'free'});
const july=report('2027-07-01');
assert.match(july.out,/Funding rules/);
console.log('Free-course check: '+combos+' answer combinations, funding rules and review reminder passed.');

// Repeated runs of a directory course become one card with every start date.
{
 const m=new Function('tickets','initial',['choices.js','data.js','location.js','paths.js','journey.js'].map(src).join('\n')+'\nconst ticketRecords={};return {groupRuns,enrich,availability}')(tickets,[]);
 const initial=JSON.parse(src('initial.json')).map(m.enrich);
 const grouped=m.groupRuns(initial);
 const woodwork=grouped.filter(c=>c.title==='Creative Woodwork for Wellbeing');
 assert.equal(woodwork.length,1);
 assert.deepEqual(woodwork[0].runs.map(r=>r.start),['2027-01-18','2027-02-22']);
 assert.equal(woodwork[0].start,'2027-01-18');
 assert.equal(m.availability(woodwork[0]),'2 start dates');
 assert.equal(grouped.length,initial.length-1);
 assert(grouped.filter(c=>c.title!=='Creative Woodwork for Wellbeing').every(c=>!c.runs));
 console.log('Repeated course runs grouped into one card.');
}
