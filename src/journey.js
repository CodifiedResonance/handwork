// When the saved directory listings in initial.json and the default ticket records were last checked.
const checkedAt=Date.parse('2026-12-18T23:54:00Z');
const hour=3600000;
function ticketDates(id,records,now=Date.now()){
 return tickets.filter(t=>t.group===id).flatMap(t=>{
  const item=records[t.url]||{at:checkedAt,state:'open',deadline:t.deadline,fee:t.fee};
  if(item.state!=='open'||now>=Math.min(Date.parse(item.deadline),Date.parse(t.opens))||now-item.at>=48*hour)return [];
  return [{...t,fee:item.fee,deadline:item.deadline,at:item.at}]
 }).sort((a,b)=>a.start.localeCompare(b.start))
}
function refreshRecords(d){
 const records={...ticketRecords};
 for(const x of d.list){
  if(x.state!=='unknown'&&d.at>=(records[x.url]?.at||0))records[x.url]={...x,at:d.at}
 }
 ticketRecords=records;put('ticket-v2',records)
}
function listing(c,now){
 if(c.bookable){
  const dates=ticketDates(c.id,ticketRecords,now);
  if(!dates.length)return null;
  return {...c,...dates[0],dates}
 }
 if(c.start&&c.start<=ukDay(now))return null;
 if(c.until&&c.until<ukDay(now))return null;
 if(!c.source&&c.schedule!=='At your own pace'&&now>reviewExpiry(c))return null;
 return c
}
// A hand-picked listing stays up until the end of its review window (UK end of day).
function reviewExpiry(c){return Date.parse(c.reviewed+'T23:59:59Z')+reviewDays*24*hour}
function ukDay(now){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/London'}).format(new Date(now))}
const gbp=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',minimumFractionDigits:Number.isInteger(n)?0:2}).format(n);
// Directories list each run of a course separately. Show one card per course, with
// every start date, when the title, provider, place and timetable are the same.
function groupRuns(list){
 const groups=new Map(),out=[];
 const dated=list.filter(c=>c.source&&c.start&&!c.bookable).sort((a,b)=>a.start.localeCompare(b.start));
 for(const c of list)if(!dated.includes(c))out.push(c);
 for(const c of dated){
  const key=[c.title,c.provider,c.loc,c.schedule].join('|');
  const g=groups.get(key);
  if(g){g.runs.push({id:c.id,start:c.start,end:c.end,url:c.url});continue}
  const first={...c,runs:[{id:c.id,start:c.start,end:c.end,url:c.url}]};
  groups.set(key,first);out.push(first)
 }
 for(const g of groups.values())if(g.runs.length<2)delete g.runs;
 return out
}
function availability(c){
 if(c.runs)return c.runs.length+' start dates';
 if(c.bookable)return c.dates.length===1?'Dated workshop':c.dates.length+' dates';
 if(c.start)return 'Listed start';
 if(c.schedule==='At your own pace')return 'On demand';
 if(c.id==='grow'||c.id==='stand')return 'Check calendar';
 if(c.id==='site')return 'Check eligibility';
 return 'Enquire for dates'
}
function stamp(t){return new Date(t).toLocaleString('en-GB',{timeZone:'Europe/London',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}
function booking(c){
 const selected=c.dates.find(t=>t.start===suggestedDay);
 return '<h3>Choose a Saturday</h3>'+c.dates.map(t=>'<a href="'+esc(t.url)+'" target="_blank" rel="noopener noreferrer" class="row ticket"><span>'+date(t.start)+' · '+gbp(t.fee)+(selected===t?'<small class=chosen>Suggested date</small>':'')+'<small>Book before '+esc(stamp(Math.min(Date.parse(t.deadline),Date.parse(t.opens))))+'</small><small>Checked '+esc(stamp(t.at))+' UK time</small></span><b>View tickets</b></a>').join('')+'<p class=note>Prices and availability can change. Confirm the total at checkout. Saving a course does not reserve a seat.</p>'
}
const goals=['Surprise me','Woodwork','Construction','Gardening','Bike repair','Sewing','Plumbing','Welding'];
const times=['Saturdays','Sundays','Weekday evenings','Weekday daytime','Any time'];
const prefsDefault={goal:goals[0],time:times[0],delivery:'',place:'',budget:200};
function planLocation(p,c){
 // Keep the previous Leeds-and-online scope when reopening a v3 journey.
 if(p.venue==='Leeds & online')return c.loc==='Online'||districtOf(c)==='Leeds';
 return matchesLocation(c,p)
}
function planFor(p,all){
 const budget=Math.round(+p.budget*100), project=projectFor(p.goal);
 const candidates=all.filter(c=>{
  if(c.fee!=='free'&&typeof c.fee!=='number')return false;
  if(!planLocation(p,c))return false;
  if(c.schedule==='At your own pace')return true;
  if(c.id==='grow')return [times[0],times[4]].includes(p.time);
  if(!c.start)return false;
  const d=new Date(c.start+'T12:00:00Z').getUTCDay();
  return p.time===times[4]||p.time===times[0]&&d===6||p.time===times[1]&&d===0||p.time===times[3]&&d>0&&d<6&&/am/.test(c.schedule)
 });
 const free=candidates.filter(c=>c.fee==='free');
 const paid=candidates.filter(c=>c.bookable&&!['tools2','zip'].includes(c.id));
 let picks=[],spent=0;
 function take(c){
  if(!c||picks.some(k=>k.id===c.id))return false;
  const price=c.fee==='free'?0:Math.round(c.fee*100);
  if(spent+price>budget)return false;
  if(c.start&&picks.some(k=>k.start&&k.start>=c.start))return false;
  picks.push(c);spent+=price;return true;
 }
 const byId=id=>candidates.find(c=>c.id===id);
 if(project){
  // Only price the course that teaches this project. A prerequisite is
  // useful preparation but cannot stand in for the missing class.
  const desired=project.main||project.first;
  if(project.main)project.first.map(byId).forEach(take);
  desired.map(byId).forEach(take);
 }else if(p.goal===goals[0]){
  take(byId('patch')||free[0]);
  take(byId('grow'));
  if(take(byId('tools')))take(byId('swift'))||take(byId('shelf'));
  else take(byId('swift'))||take(byId('shelf'));
  if(!picks.some(c=>c.bookable)){take(byId('sew'));if(picks.length<3)take(byId('joint'))}
 }else{
  free.filter(c=>c.cat===p.goal).forEach(take);
  if(p.goal==='Woodwork'){
   if(take(byId('tools'))){
    let next=byId('tools2'),date=next?.dates.find(t=>t.start>byId('tools').start);
    if(!date||!take({...next,...date}))take(byId('swift'));
   }else take(byId('swift'))
  }else paid.filter(c=>c.cat===p.goal).forEach(take)
 }
 // A follow-on stays outside the total. Only suggest it if it fits the
 // remaining budget, chosen place, and the dates after the first project.
 let follow;
 if(project?.follow&&picks.length){
  const c=nextWorkshop(byId(project.follow),picks.at(-1).start,budget-spent);
  if(c&&(c.bookable||c.fee==='free'))follow=c
 }
 return {picks,spent:spent/100,left:(budget-spent)/100,follow}
}
const prompts={
 patch:'Locate a leak and patch a spare tube. Check the materials list before buying a repair kit.',
 grow:'Spend two hours on the community plot. Confirm the next first Saturday session with the group before you travel.',
 tools:'Make a small wooden project with reclaimed timber. The workshop supplies the tools.',
 swift:'Measure, cut and assemble a nest box to take home. Check the booking deadline before planning your Saturday.',
 shelf:'Practise choosing fixings for different walls and getting a shelf level.',
 joint:'Watch how the shelf fits into the side of a bookcase. You’ll need timber and tools to cut the joint yourself.',
 sew:'Learn to thread a machine and sew a seam. Borrow a machine if you can and practise on offcuts.',
 tools2:'Once you’ve completed Hand Tools Level 1, learn to cut furniture joints.',
 zip:'You’ll need to be comfortable threading and using a sewing machine before this workshop.'
};
function planForPath(id){
 const old=get('plan')?.prefs||planPrefs;
 planPrefs={...prefsDefault,budget:old.budget,time:old.time,...filtersForPlan(),goal:id?'project:'+id:goals[0]};
 journeyForm()
}
function filtersForPlan(){
 return {delivery:filters.delivery||'',place:filters.place||'',
  ...(filters.duration==='Saturdays'?{time:'Saturdays'}:{}),
  ...(filters.fee===choices.fee[2]?{budget:0}:{})}
}
function journeyForm(){
 const p=planPrefs;
 const opt=(v,name,chosen)=>'<option value="'+esc(v)+'" '+(v===chosen?'selected':'')+'>'+esc(name)+'</option>';
 const groups=routes.map(r=>'<optgroup label="'+esc(r.name)+'">'+r.projects.map(item=>opt('project:'+item.id,item.title,p.goal)).join('')+'</optgroup>').join('');
 const options=opt(goals[0],'Open to different skills',p.goal)+groups+'<optgroup label="By skill">'+goals.slice(1).map(g=>opt(g,g,p.goal)).join('')+'</optgroup>';
 const dropdown=(key,label,items)=>'<label for="'+key+'">'+label+'</label><div class=select><select id="'+key+'" name="'+key+'">'+items+'</select><i>'+icon('down')+'</i></div>';
 modal('<div class=eyebrow>Handwork</div>'+title('Build my journey')+
  '<form id=journeyform>'+dropdown('goal','What do you want to do?',options)+dropdown('time','When can you learn?',times.map(t=>opt(t,t,p.time)).join(''))+
  '<label for=budget>Total course budget (£)</label><input id=budget type=number name=budget required min=0 max=100000 step=0.01 value="'+esc(p.budget)+'">'+
  locationFields(p)+'<p class=note>Enter £0 for free courses. The budget covers tuition. We leave out unknown fees and funding that depends on eligibility.</p><button class="primary fill">Build my journey</button></form>'+
  (projectFor(p.goal)?btn('path','Back to skill path','text',projectFor(p.goal).id):''),'planning');
 watchLocation($('journeyform'));
 $('journeyform').onsubmit=e=>{e.preventDefault();planPrefs=Object.fromEntries(new FormData(e.currentTarget));planPrefs.budget=Number(planPrefs.budget);showJourney()}
}
function showJourney(){
 data();
 const p=planPrefs,plan=planFor(p,rows),selected=plan.picks,project=projectFor(p.goal);
 const savedPlan=get('plan');
 const key=JSON.stringify([p,selected.map(c=>[c.id,c.start,c.fee])]);
 const intro=project?project.title:p.goal===goals[0]?'Your first projects':p.goal;
 const step=c=>'<div class=step>'+row(c,[cost(c),c.start?date(c.start):c.schedule,c.loc].join(' · '))+'<p>'+esc(prompts[c.id]||c.desc)+'</p></div>';
 const target=project&&(project.main||project.first);
 const matched=selected.some(c=>!project||target.includes(c.id));
 let body=(!matched&&selected.length?'<h3>Preparation</h3>':'')+selected.map(step).join('');
 const hasWorkshop=plan.follow?.bookable||selected.some(c=>c.start||c.id==='grow');
 const online=p.delivery==='Online';
 const nearby=rows.filter(c=>(project?target.includes(c.id):p.goal===goals[0]?c.id==='stand':c.cat===p.goal)&&!selected.includes(c)&&
  (project||!['zip','tools2'].includes(c.id))&&planLocation(p,c)&&c.loc!=='Online').slice(0,2);
 const district=p.place?' in '+p.place:'';
 const needsClass=!matched||(!hasWorkshop&&!online);
 if(needsClass){
  const what=online?'an online course':matched?'an in-person class'+district:'a course'+district;
  body+='<p>We couldn’t confirm '+what+' for this time and budget.</p>';
  if(!online)body+=btn('requestFor','Request a local class','primary fill','plan');
  if(nearby.length)body+='<h3>Outside your plan</h3><p class=note>Check the date, the fee and any entry requirements with the provider. These options are outside your total.</p>'+nearby.map(c=>row(c)).join('');
 }
 const related=project||(selected.length?projectForCourse(selected.at(-1)):null);
 if(related&&matched){
  const follow=plan.follow;
  const optional=follow?row(follow,['Optional',cost(follow),follow.start?date(follow.start):'',follow.loc].filter(Boolean).join(' · ')):'';
  const extra=follow&&typeof follow.fee==='number'?'<p class=note>This extra workshop fits your remaining budget. It’s outside the total above.</p>':'';
  body+='<div class=reflection><strong>'+esc(related.next)+'</strong><p>'+esc(related.note)+'</p>'+optional+extra+btn('path','View skill path','text',related.id)+'</div>';
 }
 else if(related)body+=btn('path','Back to skill path','text',related.id);
 const scope=p.place||p.delivery||'';
 modal('<div class=eyebrow>'+esc([p.time,gbp(p.budget)+' budget',scope].filter(Boolean).join(' · '))+'</div>'+title(intro)+
  (selected.length?'<div class=total><b>'+gbp(plan.spent)+' in fees</b><span>'+gbp(plan.left)+' left</span></div><p class=note>Allow for materials, travel and meals. Check each date before paying.</p>':'')+
  body+'<div class=actions>'+(selected.length?btn('keep',savedPlan?.key===key?'Journey saved':'Save journey','primary'):'')+btn('editplan','Change answers','outline')+'</div><p id=planmsg role=status class=note>'+(savedPlan?.key&&savedPlan.key!==key?'Saving will replace your previous plan.':'')+'</p>'+
  (!needsClass&&!online?btn('requestFor','Request a different class','text','plan'):''),'journey');
 currentPlan={prefs:p,key}
}
function storePlan(){
 const ok=put('plan',currentPlan);
 $('planmsg').textContent=ok?'Saved on this device. Reopen under Saved. We recheck dates and costs when you return.':'Your browser could not save the plan.';
 if(ok){$('inside').querySelector('[data-action=keep]').textContent='Journey saved';$('begin').textContent='My journey'}
}
function startJourney(){
 const savedPrefs=get('plan')?.prefs;
 if(!savedPrefs){planPrefs={...prefsDefault,...filtersForPlan()};journeyForm();return}
 const {venue,...prefs}=savedPrefs;
 planPrefs=venue&&venue!=='Leeds & online'?{...prefs,delivery:venue==='In person only'?'In person':'Online',place:''}:savedPrefs;
 showJourney()
}
