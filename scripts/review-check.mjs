// Lists hand-picked courses and ticket dates that need a human check soon.
// Prints a Markdown report, or nothing when everything is current.
//   npm run review                 warn about anything due in the next 14 days
//   REVIEW_WARN_DAYS=30 npm run review
//   node scripts/review-check.mjs --strict   exit 1 if a listing is already hidden
import fs from 'node:fs';
const src=f=>fs.readFileSync(new URL('../src/'+f,import.meta.url),'utf8');
const tickets=JSON.parse(src('tickets.json'));
const {catalog,reviewDays,onlineReviewDays,fundingYear}=new Function('tickets',src('choices.js')+'\n'+src('data.js')+'\nreturn {catalog,reviewDays,onlineReviewDays,fundingYear}')(tickets);

const day=86400000;
const now=process.env.REVIEW_NOW?Date.parse(process.env.REVIEW_NOW):Date.now();
const warn=Number(process.env.REVIEW_WARN_DAYS||14)*day;
const show=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/London'});
const endOf=iso=>Date.parse(iso+'T23:59:59Z');

const hidden=[],due=[],tickets_=[],ending=[];
for(const c of catalog){
 const line='`'+c.id+'` '+c.title+' · '+c.provider+(c.url?' · '+c.url:'');
 if(c.bookable){
  const open=tickets.filter(t=>t.group===c.id&&Date.parse(t.deadline)>now).sort((a,b)=>a.start.localeCompare(b.start));
  if(!open.length)hidden.push(line+' — no bookable dates left. Add new Eventbrite dates to `src/tickets.json`.');
  else if(Date.parse(open.at(-1).start)-now<30*day)tickets_.push(line+' — last listed date is '+show(open.at(-1).start)+'. Add later dates to `src/tickets.json` if the provider has them.');
  continue;
 }
 if(!/^\d{4}-\d\d-\d\d$/.test(c.reviewed||'')){hidden.push(line+' — no review date in `reviewedOn` (src/data.js).');continue}
 const online=c.schedule==='At your own pace';
 const expiry=endOf(c.reviewed)+(online?onlineReviewDays:reviewDays)*day;
 if(expiry<=now)(online?due:hidden).push(line+' — last reviewed '+show(c.reviewed)+(online?'. Check the link still works.':'. Hidden since '+show(expiry)+'.'));
 else if(expiry-now<warn)due.push(line+' — last reviewed '+show(c.reviewed)+'. '+(online?'Review':'Hidden')+' after '+show(expiry)+'.');
 if(c.until&&endOf(c.until)>now&&endOf(c.until)-now<warn)ending.push(line+' — listing ends '+show(c.until)+'.');
}
const used=new Set(catalog.filter(c=>c.bookable).map(c=>c.id));
const stale=tickets.filter(t=>Date.parse(t.deadline)<=now);
const orphans=tickets.filter(t=>!used.has(t.group));

const funding=[];
if(endOf(fundingYear.ends)-now<45*day)funding.push('The free-course check uses Adult Skills Fund rules for '+fundingYear.label+', which end '+show(endOf(fundingYear.ends))+'. Check the new rules and update `fundingYear` in `src/data.js` and the questions in `src/eligibility.js`.');
const sections=[
 ['Hidden from the site now',hidden],
 ['Funding rules',funding],
 ['Due for review',due],
 ['Running out of ticket dates',tickets_],
 ['Listings ending soon',ending],
 ['Past ticket dates you can remove from tickets.json',stale.map(t=>'`'+t.group+'` '+t.start+' · '+t.url)],
 ['Ticket dates with no matching course',orphans.map(t=>'`'+t.group+'` '+t.url)]
].filter(([,items])=>items.length);

if(sections.length){
 console.log('# Handwork listings to review\n\nChecked '+show(now)+'. After checking a listing with the provider, update its date in `reviewedOn` in `src/data.js`.\n');
 for(const [heading,items] of sections)console.log('## '+heading+'\n\n'+items.map(i=>'- '+i).join('\n')+'\n');
}
if(process.argv.includes('--strict')&&hidden.length)process.exitCode=1;
