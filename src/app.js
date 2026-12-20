const $=id=>document.getElementById(id);
const icons={
save:'<path d="M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z"/>',
pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
down:'<path d="m6 9 6 6 6-6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
sliders:'<path d="M3 7h3m4 0h11M3 17h11m4 0h3"/><circle cx="8" cy="7" r="2.3"/><circle cx="16" cy="17" r="2.3"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4"/>',
check:'<path d="m4 12 5 5L20 6"/>',
'All skills':'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
Woodwork:'<path d="m3 19 10-10 2 2L5 21zM9 5l2-2c4-1 6 3 8 5l2 2-4 4-5-6-1-2z"/>',
Construction:'<path d="M3 16a9 9 0 0 1 6-10M15 6a9 9 0 0 1 6 10M9 12V5q3-2 6 0v7"/><rect x="2" y="16" width="20" height="4" rx="1.5"/>',
'Bike repair':'<circle cx="5" cy="16" r="4"/><circle cx="19" cy="16" r="4"/><path d="m5 16 4-8h7l-5 8H5m6 0L8 5H6m13 11L15 4h-2"/>',
Gardening:'<path d="M12 21v-6Q2 16 2 6q10 0 10 9M12 12Q12 3 22 3q0 9-10 9M6 21h12"/>',
Sewing:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8 8 13 12M8 16l13-12"/>',
Plumbing:'<path d="M20 5l-4 4-2-2 4-4a6 6 0 0 0-8 7l-7 7a2.8 2.8 0 1 0 4 4l7-7a6 6 0 0 0 6-9Z"/>',
Welding:'<path d="M12 2c3 3 4 7 3 10l4-3q5 11-7 13Q0 20 5 10l4 3q-1-6 3-11z"/>'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+icons[k]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const cats=['All skills','Woodwork','Construction','Gardening','Bike repair','Sewing','Plumbing','Welding'];
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/London'}).format(new Date());
const date=s=>new Date(s+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const live={leeds:{title:'Leeds Adult Learning',url:'https://www.leedsadultlearning.co.uk/courses'},shipley:{title:'Shipley College',url:'https://www.shipley.ac.uk/our-course-areas/horticulture-gardening/'}};
const get=k=>{try{return JSON.parse(localStorage.getItem('hw2:'+k))}catch{return null}};
function put(k,v){try{localStorage.setItem('hw2:'+k,JSON.stringify(v));return true}catch{return false}}
let openCourse,suggestedDay,routeCourse;
let saved=get('saved')||{},rows=[],category=cats[0],q='',filters={},view='',last='',timer;
const dialog=$('dialog');
let ticketRecords=get('ticket-v2')||{},ticketStatus='Checking workshop dates…',planPrefs={...prefsDefault},currentPlan;
if(get('plan'))$('begin').textContent='My journey';
function data(){
 const now=Date.now();
 rows=[...catalog];
 for(const [id,source] of Object.entries(live)){
 const d=source.data||get(id);
 if(d){if(now-d.at<48*hour)rows.push(...d.list)}
 else if(now-checkedAt<48*hour)rows.push(...initial.filter(c=>c.source===source.title));
 }
 rows=groupRuns(rows.map(c=>listing(c,now)).filter(Boolean).map(enrich))
}
const find=id=>rows.find(c=>c.id===id||c.runs?.some(r=>r.id===id));
const cost=c=>({free:'Free',donation:'Donation',vol:'Volunteer',fund:'Free if eligible',askfund:'Funding available',check:'Check price'}[c.fee]||gbp(c.fee));
const priceRank=c=>({free:0,donation:1,vol:1,fund:2,askfund:3,check:9999}[c.fee]??c.fee);
const image=c=>{
 const k=photoKey(c);
 const focus=({3:72,5:60,13:68,10:65,taster:42,join:52})[k]||50;
 return '<div class="photo" style="--focus:'+focus+'%"><img alt="" loading="lazy" decoding="async" src="/'+k+'.webp?v=4"></div>'
};
const info=(ic,str)=>'<div class="info">'+icon(ic)+'<span>'+esc(str)+'</span></div>';
const label=c=>'<span class="tag '+(c.fee==='free'?'free':['askfund','fund'].includes(c.fee)?'fund':'')+'">'+cost(c)+'</span>';
const btn=(act,txt,cl='',id='',day='')=>'<button class="'+cl+'" data-action="'+act+'" data-id="'+esc(id)+'"'+(day?' data-day="'+esc(day)+'"':'')+'>'+txt+'</button>';
const card=c=>'<article class=card>'+image(c)+label(c)+'<button data-action=save data-id="'+esc(c.id)+'" aria-label="'+(saved[c.id]?'Remove ':'Save ')+esc(c.title)+'" aria-pressed="'+!!saved[c.id]+'" class="mark '+(saved[c.id]?'on':'')+'">'+icon('save')+'</button><div class=cardbody><div class=eyebrow>'+esc(c.cat)+' · '+esc(availability(c))+'</div><h3>'+btn('detail',esc(c.title),'',c.id)+'</h3><p class=provider>'+esc(c.provider)+'</p>'+info('pin',c.loc)+info('clock',c.length+(c.start?'':' · '+c.schedule))+(c.start?info('calendar',date(c.start)+(c.runs?' + '+(c.runs.length-1)+' more':'')+' · '+c.schedule):'')+'</div></article>';
const choices={
 fee:['Price','Any price','Free courses & activities','Funding available','Paid courses','Check with provider','Donation','Free or funded'],
 type:['Learning format','Any format','Taster','Workshop','Course','Qualification','Volunteering','Guide'],
 duration:['Time commitment','Any length','One day or less','Multiple weeks','Self-paced','Evenings or weekends','Saturdays']
};
function match(c,f){
 if(!matchesLocation(c,f))return false;
 if(f.type&&f.type!==c.type)return false;
 if(f.fee&&!(f.fee===choices.fee[7]?['free','fund','askfund'].includes(c.fee):f.fee===choices.fee[2]?c.fee==='free':f.fee===choices.fee[3]?['fund','askfund'].includes(c.fee):f.fee===choices.fee[4]?typeof c.fee==='number':f.fee===choices.fee[6]?c.fee==='donation':c.fee==='check'))return false;
 if(f.duration&&!(f.duration===choices.duration[2]?/^(1 day|Day session)|hours?/i.test(c.length):f.duration===choices.duration[3]?/weeks?|year/i.test(c.length):f.duration===choices.duration[4]?c.schedule==='At your own pace':f.duration===choices.duration[6]?/sat/i.test(c.schedule):/evening|sat|sun/i.test(c.schedule)))return false;
 return true
}
const matchesText=(c,text)=>text.toLowerCase().split(/\s+/).every(w=>[c.cat,c.title,c.original,c.loc,districtOf(c),c.provider,c.schedule,/sat/i.test(c.schedule)?'Saturday weekend':'',c.type,c.desc,cost(c),c.cat==='Woodwork'?'carpentry joinery timber DIY':'',c.cat==='Bike repair'?'cycle bicycle mechanic':'',c.cat==='Gardening'?'horticulture growing':''].join(' ').toLowerCase().includes(w));
function results(f){
 const list=rows.filter(c=>match(c,f)&&(category===cats[0]||category===c.cat)&&matchesText(c,q));
 return list.sort((a,b)=>$('sort').value==='title'?a.title.localeCompare(b.title):$('sort').value==='date'?(a.start||'z').localeCompare(b.start||'z'):priceRank(a)-priceRank(b));
}
function updateCount(){
 const n=Object.keys(saved).length;$('count').textContent=n||'';document.querySelector('.saved').classList.toggle('on',!!n)
}
function render(){
 data();updateCount();
 $('locationName').textContent=filterLabel(filters);
 const list=results(filters),applied=Object.values(filters).filter(v=>!(v==='In person'&&filters.place)),n=applied.length;
 $('chips').innerHTML=cats.map(k=>'<button data-action="category" aria-pressed="'+(category===k)+'" data-id="'+k+'" class="'+(category===k?'selected':'')+'">'+icon(k)+k+'</button>').join('');
 $('fcount').textContent=n||'';$('filters').classList.toggle('on',!!n);
 $('total').textContent=list.length;$('need').hidden=!list.length;
 $('summary').innerHTML=n||q||category!==cats[0]?esc([q?'“'+q+'”':'',category===cats[0]?'':category,...applied].filter(Boolean).join(' · '))+btn('reset','Clear all','text')+(list.length?btn('requestFor','Request a course','text'):''):'';
 const missing=filters.place?'No matching courses in '+filters.place:'No matching courses';
 const guidance=filters.place?'Tell us which class you want in '+filters.place+' and when you could attend. We count requests from people who can make the same time.':'Request a local class at a time and price that suit you, or clear your filters.';
 $('grid').innerHTML=list.length?list.map(card).join(''):'<div class=empty><h3>'+esc(missing)+'</h3><p>'+esc(guidance)+'</p>'+btn('requestFor','Request a course','primary')+btn('reset','Show all courses','text')+'</div>';
}
function modal(content,name){
 view=name;$('inside').innerHTML='<div class=panel>'+content+'</div>';if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
 const h=$('heading');if(h){h.tabIndex=-1;h.focus({preventScroll:true});h.style.outline='none'}
 if(typeof syncUrl==='function')syncUrl(name)
}
const title=t=>'<h2 id=heading>'+esc(t)+'</h2>';
const row=(c,subtitle)=>btn('detail',image(c)+'<span>'+esc(c.title)+'<small>'+esc(subtitle||[cost(c),c.start?date(c.start):c.length,c.loc].join(' · '))+'</small></span>','row',c.id,c.bookable?c.start:'');
function toggle(id){
 const c=find(id)||saved[id]||openCourse;if(!c||c.id!==id)return;
 if(saved[id])delete saved[id];else saved[id]=c;
 const ok=put('saved',saved);updateCount();
 const el=[...document.querySelectorAll('.mark')].find(x=>x.dataset.id===id);
 if(el){el.classList.toggle('on',!!saved[id]);el.setAttribute('aria-pressed',!!saved[id]);el.setAttribute('aria-label',(saved[id]?'Remove ':'Save ')+c.title)}
 const msg=ok?(saved[id]?'Saved on this device':'Removed from saved'):'Changes last for this session only';
 if(dialog.open){const b=$('inside').querySelector('[data-action=save]');if(b)b.innerHTML=icon(saved[id]?'check':'save')+(saved[id]?'Saved':'Save');$('savehint').textContent=msg}
 else{clearTimeout(timer);$('toast').textContent=msg;timer=setTimeout(()=>$('toast').textContent='',1800)}
}
function shortlist(){
 const list=Object.values(saved);const journey=get('plan');
 modal(title('Saved courses')+(journey?btn('journey','My journey · '+esc(journey.prefs.time)+' · '+gbp(journey.prefs.budget),'row')+btn('forget','Remove saved journey','text'):'')+'<p>Your shortlist stays in this browser. Open a course to remove it or check the next start.</p>'+(list.length?list.map(c=>find(c.id)?row(find(c.id)):row(c,'No longer listed · See alternatives')).join(''):'<div class=empty><h3>Start your shortlist</h3><p>Use the bookmark on a course to keep it here.</p>'+btn('browse','Browse courses','primary')+'</div>'),'saved')
}
function details(id,day){
 routeCourse=id;
 if(view!=='detail')suggestedDay=view==='journey'||view.startsWith('path:')?day:undefined;
 data();const c=find(id);if(c&&c.id!==id)id=routeCourse=c.id;const old=saved[id]||openCourse;
 if(view!=='detail')last=view;
 if(!c){
  const prior=old?.id===id?old:catalog.find(x=>x.id===id);
  const similar=rows.filter(x=>x.cat===(prior?.cat||'Bike repair')).slice(0,3);
  modal(title('No current listing')+'<p>'+esc(prior?.title||'This course')+' is no longer listed. Its date may have passed or we couldn’t confirm the booking page.</p>'+(saved[id]?btn('remove','Remove from saved','outline',id):'')+(similar.length?'<h3>Other options</h3>'+similar.map(k=>row(k)).join(''):'')+btn('browse','Browse courses','text'),'expired');return;
 }
 openCourse=c;
 const src=Object.values(live).find(x=>x.title===c.source);
 const fresh=src?.data?.list.some(x=>x.id===id);
 const ref=fresh?'Directory checked '+stamp(src.data.at):c.reviewed?'Reviewed '+date(c.reviewed):'Directory listing saved '+date(ukDay(checkedAt));
 const related=projectForCourse(c);
 const prev=last==='journey'?btn('showplan','Back to my journey','text'):last==='saved'?btn('saved','Back to saved','text'):last.startsWith('path:')?btn('path','Back to skill path','text',last.slice(5)):related?btn('path','Skill path · '+esc(related.title),'text',related.id):btn('paths','Skill paths','text');
 if(id==='patch'){
  const player='<iframe class="film" title="Patch a puncture with Handwork" src="/bicycle-repair/" allow="fullscreen" allowfullscreen></iframe>';
  const save=btn('save',icon(saved[id]?'check':'save')+(saved[id]?'Saved':'Save'),'outline',id);
  modal('<div class=eyebrow>Bike repair · Free</div>'+title(c.title)+'<p>Handwork · 1 min film</p>'+player+
    '<p>Choose <strong>Step by step</strong> to pause after each instruction.</p><p>'+esc(c.desc)+'</p><p class=note>'+esc(c.note)+'</p>'+
    '<div class=actions><a class=primary href="/bicycle-repair/" target="_blank" rel="noopener">Open larger player</a>'+save+'</div><p class=note id=savehint role=status></p>'+
    '<p class=note><a href="'+esc(c.url)+'" target="_blank" rel="noopener noreferrer">Read Park Tool’s written guide</a></p>'+prev+btn('requestFor','Request a local workshop','text','details'),'detail');
  return
 }
 const tutorial={joint:['n3e6Ba6IfhM','Paul Sellers'],sew:['IGITrkYdjJs','Made to Sew']}[id];
 const alternate=tutorial?'<p class=note><a target="_blank" rel="noopener noreferrer" href="'+esc(c.url)+'">Full course on the provider’s website</a></p>':'';
 const note=c.provider===recycle&&c.bookable?' Adult workshop. '+(c.id==='shelf'?'':'Tools supplied. '):'';
 const target=tutorial?'https://www.youtube.com/watch?v='+tutorial[0]:c.url;
 const button=tutorial?'Watch lesson':c.schedule==='At your own pace'?'Open guide':c.provider===lcb?'Check next intake':c.start?'Check places':'View at provider';
 modal(image(c)+label(c)+'<div class=eyebrow>'+esc(c.cat+' · '+c.type+' · '+availability(c))+'</div>'+title(c.title)+'<p>'+esc(c.provider)+'</p>'+info('pin',c.loc)+info('clock',c.length+' · '+c.schedule)+(c.runs?'<h3>Start dates</h3>'+c.runs.map(r=>'<a href="'+esc(r.url)+'" target=_blank rel="noopener noreferrer" class="row"><span>'+date(r.start)+(r.end&&r.end!==r.start?' – '+date(r.end):'')+'</span><b>View at provider</b></a>').join(''):c.start&&!c.bookable?info('calendar',date(c.start)+(c.end&&c.end!==c.start?' – '+date(c.end):'')):'')+'<h3>What you’ll do</h3><p>'+esc(c.desc)+'</p><p>'+esc(c.note+note)+'</p>'+(c.original?'<p class=note>Provider title · '+esc(c.original)+'</p>':'')+(c.bookable?booking(c):'<div class=note>'+esc(ref)+' · Confirm dates, fees and places with '+esc(c.provider)+'.</div>')+'<div class=actions>'+(c.bookable?'':'<a class=primary target="_blank" rel="noopener noreferrer" href="'+esc(target)+'">'+button+'</a>')+btn('save',icon(saved[id]?'check':'save')+(saved[id]?'Saved':'Save'),'outline',id)+'</div>'+alternate+'<p class=note id=savehint role=status></p>'+(['fund','askfund'].includes(c.fee)||c.type==='Qualification'?'<p class=note>'+btn('free','Could this be free for you?','text')+'</p>':'')+correction(c)+prev+btn('requestFor','Request a different date or price','text','details'),'detail')
}
function about(){
 modal(title('How it works')+'<p>Start with something you want to do. Find a lesson, a workshop or a qualification in West Yorkshire. If the class you need is missing, you can join others asking for it.</p>'+btn('paths','Start your path','text')+btn('requests','Request a missing course','text')+'<h3>What counts as free?</h3><p>Free means there’s no stated tuition fee for the intended group. Check age and postcode rules, equipment and travel. Funded courses have separate eligibility checks. Volunteering is unpaid.</p>'+btn('free','Could I learn for free?','text')+'<h3>Course sources</h3><p>Handwork checks two directories when you visit. It looks for selected practical subjects and hides past start dates. Directory results may be cached for an hour. We check selected ticket pages for closure, date changes and prices. We hide dated listings after 48 hours without confirmation. Other local listings need a new review after 45 days. Enquiry listings have no confirmed place.</p>'+Object.values(live).map(s=>'<p><a target=_blank rel=noopener href="'+s.url+'">'+s.title+'</a><br><span class=note>'+esc(s.status||'Checking…')+'</span></p>').join('')+'<p>'+esc(ticketStatus)+'</p><p>Each hand-picked course shows the date we last checked it with the provider. Photographs are illustrative. The provider confirms availability, funding and enrolment.</p>'+btn('refresh','Check listings','outline')+'<h3>Who runs Handwork</h3><p>'+esc(site.owner||'Handwork is an independent guide to practical learning in West Yorkshire.')+' We are not a course provider and we don’t take payment or commission for listings.</p>'+'<h3>Suggest a course or correction</h3><p>Know a class we’ve missed, or spotted a date or price that has changed? Let us know and we’ll check it with the provider.</p>'+btn('suggest','Suggest a course or correction','text')+
 '<h3>For course providers</h3><p>Colleges, community groups and tutors can ask about local demand, fill places on an existing course or offer to run a class people have asked for.</p>'+btn('providers','Work with Handwork','text')+'<h3>Accessibility</h3><p>We aim for Handwork to work with a keyboard, a screen reader and text zoom up to 200%. If something gets in your way, please tell us using the suggestion form'+(site.contact?' or at '+esc(site.contact):'')+'.</p>'+btn('privacy','Privacy','text'),'about')
}
function correction(c){
 return '<p class=note>'+btn('correct','Spotted something out of date?','text',c.id)+'</p>'
}
function privacy(){
 const who=site.owner?esc(site.owner)+(site.contact?' You can contact us at <a href="mailto:'+esc(site.contact)+'">'+esc(site.contact)+'</a>.':''):'Handwork is responsible for the information described here.';
 modal(title('Privacy')+'<p>Handwork collects as little as it can. There are no adverts, no tracking cookies and no analytics that identify you.</p><p>'+who+'</p>'+
 '<h3>Kept on your device</h3><p>Saved courses, your journey and recent course checks are stored in this browser’s local storage. They are not sent to us. Clearing site data removes them.</p>'+
 '<h3>Course requests</h3><p>When you request a course, we set a cookie called <code>__Host-handwork</code> holding a random code, so you can edit or withdraw your request in this browser. We store a scrambled version of that code with the skill, district, time and maximum fee you chose. We don’t collect your name or contact details. Requests are deleted when you withdraw them or after 90 days. Group totals are shown only once five or more requests match. We use your request because you tick the consent box, and you can withdraw it at any time.</p>'+
 '<h3>Searches that find nothing</h3><p>When a search returns no courses, we count the words searched for each day, without recording who searched. This tells us which courses people are looking for. Searches that look like an email address or a long number are not counted. Counts are deleted after 12 months.</p>'+
 '<h3>Messages you send us</h3><p>Suggestions, provider enquiries and “email me if this class runs” messages are sent through Formspree, which emails them to Handwork. They include whatever you type, such as your name and email address. We use them only to reply or to tell you about the class you asked about, and we delete them when they are no longer needed or when you ask. An email left for a class is not linked to your anonymous course request.</p>'+
 '<h3>Hosting</h3><p>Handwork runs on Cloudflare, which processes your IP address to deliver the site and protect it from abuse. Course links take you to providers’ own websites, which have their own privacy policies.</p>'+
 '<h3>Your rights</h3><p>You can ask what we hold about you, or ask us to delete it'+(site.contact?' by emailing '+esc(site.contact):' using the suggestion form')+'. If you are unhappy with how we handle your information, you can complain to the Information Commissioner’s Office at <a href="https://ico.org.uk/make-a-complaint/" target="_blank" rel="noopener noreferrer">ico.org.uk</a>.</p>'+btn('about','How it works','text'),'privacy')
}
async function refresh(){
 if(refresh.busy)return;
 refresh.busy=true;$('feedstatus').textContent='Checking course directories…';
 const workshopCheck=checkAvailability();await Promise.all(Object.entries(live).map(async ([id,s])=>{
 s.status='Checking…';s.data=get(id)||undefined;s.ok=false;
 try{
 const r=await fetch('/feed/'+id,{signal:AbortSignal.timeout(17000),cache:'no-store'});
 if(!r.ok)throw Error();
 const d=await r.json();if(!Array.isArray(d.list))throw Error();
 s.data=d;s.ok=!d.partial;put(id,d);
 s.status=(d.partial?'Partial update · ':'Updated · ')+new Date(d.at).toLocaleString('en-GB',{timeZone:'Europe/London'})+' UK time';
 }catch{s.status='Unavailable · '+(Date.now()-(s.data?.at||checkedAt)<48*hour?'using recent listings':'older listings hidden')}
 }));
 await workshopCheck;
 refresh.busy=false;render();
 if(dialog.open){if(view==='form')$('filterform').dispatchEvent(new Event('change'));if(view==='about')about();if(view==='detail'&&openCourse.id!=='patch')details(openCourse.id);if(view==='journey')showJourney();if(view==='saved')shortlist();if(view.startsWith('path:'))showPath(view.slice(5))}

 const n=Object.values(live).filter(s=>s.ok).length;
 $('feedstatus').textContent=['Using saved directory listings and hand-picked courses.','One directory updated. Includes saved and hand-picked courses.','Two directories updated. Includes hand-picked courses.'][n]+' Check places with providers.'
}
async function checkAvailability(){
 try{
  const r=await fetch('/tickets',{signal:AbortSignal.timeout(32000),cache:'no-store'});if(!r.ok)throw Error();
  const d=await r.json();refreshRecords(d);ticketStatus='Workshop tickets · '+d.list.filter(c=>c.state!=='unknown').length+' of '+d.list.length+' pages checked at '+stamp(d.at)+'. '+(d.partial?'Some checks failed. Each date shows its last successful check.':'');
 }catch{ticketStatus='Ticket updates unavailable. Only dates checked within 48 hours are shown.'}
}
function browse(){dialog.close();$('board').scrollIntoView({behavior:'smooth'})}
function reset(){category=cats[0];q='';$('query').value='';filters={};$('sort').value='cost';render();$('chips').scrollLeft=0}
$('sort').onchange=render;
$('search').onsubmit=e=>{e.preventDefault();q=$('query').value.trim();render();browse();noteMiss()};
$('query').oninput=()=>{q=$('query').value.trim();render();noteMiss()};
const missed=new Set();let missTimer;
function noteMiss(){
 clearTimeout(missTimer);
 const term=missTerm(q);
 if(!term||missed.has(term)||rows.some(c=>matchesText(c,q)))return;
 missTimer=setTimeout(()=>{
  if(missTerm(q)!==term||missed.has(term))return;
  missed.add(term);
  fetch('/searches',{method:'POST',headers:{'Content-Type':'application/json','X-Handwork':'search'},body:JSON.stringify({term}),keepalive:true}).catch(()=>{})
 },1500)
}
dialog.onclose=()=>{dialog.querySelector('.film')?.remove();view='';last='';if(typeof leaveUrl==='function')leaveUrl()};
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}};
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');if(!b)return;
 if(b.tagName==='A'&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey)e.preventDefault();
 const {action:a,id}=b.dataset;
 const actions={
 requests:()=>loadDemand(),requestFor:()=>requestFor(id),newRq:()=>requestForm({area:filters.place}),
 editRq:()=>requestForm(requestState.mine[+id],true),withdrawRq:()=>withdrawRequest(requestState.mine[+id]),
 joinRq:()=>requestForm(requestState.groups[+id]),briefRq:()=>providerSummary(requestState.groups[+id]),journey:startJourney,showplan:showJourney,editplan:journeyForm,keep:storePlan,forget:()=>{put('plan',null);planPrefs={...prefsDefault};$('begin').textContent='Build my journey';shortlist()},remove:()=>{delete saved[id];put('saved',saved);updateCount();shortlist()},browse,about,privacy,free:freeCheck,freeCourses:()=>{filters={fee:choices.fee[7]};category=cats[0];render();browse()},providers:()=>providerForm(),suggest:()=>learnerForm(),correct:()=>learnerForm('correction',{title:(find(id)||openCourse)?.title||id,id}),notifyRq:()=>learnerForm('notify',requestState.mine[+id]),askGroup:()=>askAboutGroup(requestState.groups[+id]),refresh:()=>{if(!refresh.busy){refresh();about()}},reset,close:()=>dialog.close(),paths:()=>showPaths(id),path:()=>showPath(id),planForPath:()=>planForPath(id),save:()=>toggle(id),saved:shortlist,filters:()=>forms(),place:()=>forms(true),detail:()=>details(id,b.dataset.day),category:()=>{category=id;render();const chip=$('chips').querySelector('.selected');chip.focus({preventScroll:true});$('chips').scrollLeft=chip.offsetLeft-$('chips').offsetLeft-30},menu:()=>modal(title('Handwork')+[['browse','Courses'],['journey','Build my journey'],['paths','Skill paths'],['requests','Course requests'],['place','Location'],['free','Could I learn for free?'],['about','How it works'],['suggest','Suggest a course'],['providers','For providers'],['privacy','Privacy']].map(([a,b])=>btn(a,b,'row')).join(''),'menu')};
 actions[a]?.()
});
if(window.innerWidth<540)$('query').placeholder='Carpentry, plumbing…';
render();
let activeCheck=Date.now();
function recheck(){
 if(document.hidden||Date.now()-activeCheck<1800000)return;
 activeCheck=Date.now();render();refresh()
}
document.addEventListener('visibilitychange',recheck);
setInterval(recheck,60000);
document.addEventListener('click',event=>{
 const a=event.target.closest('a.ticket');if(!a)return;
 if(!ticketDates(openCourse.id,ticketRecords).some(t=>t.url===a.href)){event.preventDefault();details(openCourse.id)}
});
