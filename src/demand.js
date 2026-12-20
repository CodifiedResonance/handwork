let requestState={mine:[],groups:[]};
let requestSeq=0,lastRequest=null;
async function requestCall(method='GET',payload){
 const r=await fetch('/requests',{method,headers:{'Content-Type':'application/json','X-Handwork':'request'},body:payload?JSON.stringify(payload):undefined,cache:'no-store',signal:AbortSignal.timeout(13000)});
 if(r.status===401)return null;
 const data=await r.json();
 if(!r.ok||!Array.isArray(data.mine)||!Array.isArray(data.groups))throw Error(data.error||'Cannot load requests.');
 requestState=data;
 return data;
}
function demandGate(){
 modal(title('Allow cookies to manage requests')+'<p>Handwork needs a first-party cookie to recognise your requests in this browser. Enable cookies and reopen the request form.</p>','requestAuth')
}
async function loadDemand(mode='list',defaults={}){
 const seq=++requestSeq;
 modal(title('Course requests')+'<p role=status>Checking local requests…</p>','requestLoading');
 try{
  const data=await requestCall();
  if(seq!==requestSeq||!dialog.open||view!=='requestLoading')return;
  if(!data)return demandGate();
  if(mode==='form')requestForm(defaults);else requestList()
 }catch{
  if(seq===requestSeq&&dialog.open&&view==='requestLoading')modal(title('Course requests')+'<p>Requests are unavailable just now. You can still browse courses and save a journey.</p>'+btn('requests','Try again','outline'),'requestFailed')
 }
}
const sameClass=(a,b)=>a.area===b.area&&a.slot===b.slot&&a.skill===b.skill;
function requestFor(from){
 const p=from==='plan'?planPrefs:{};
 const query=q.trim().toLowerCase();
 let skill=requestSkills.find(v=>query&&v.toLowerCase()===query)||requestSkills.find(v=>query.length>=4&&v.toLowerCase().includes(query));
 if(from==='plan'){const target=projectFor(p.goal);skill=target?.request||target?.skill||(requestSkills.includes(p.goal)?p.goal:'')}
 else if(from==='details')skill=projectForCourse(openCourse)?.request||openCourse?.cat;
 else if(requestSkills.includes(from))skill=from;
 else if(!skill&&category!==cats[0])skill=category;
 const area=from==='plan'?p.place:(from==='details'?districtOf(openCourse):'')||filters.place;
 const slot=requestTimes.includes(p.time)?p.time:filters.duration==='Saturdays'?'Saturdays':'';
 const budget=p.budget===undefined?(filters.fee==='Free courses & activities'?0:''):Math.floor(p.budget);
 loadDemand('form',{skill,slot,area,budget})
}
function requestForm(defaults={},locked=false){
 const state=requestState;
 const drop=(name,label,opts,chosen)=>'<label for="rq-'+name+'">'+label+'</label><div class=select><select required id="rq-'+name+'" name="'+name+'"><option value="">Choose one</option>'+opts.map(v=>'<option '+(v===chosen?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select><i>'+icon('down')+'</i></div>';
 const old=state.mine.find(r=>r.skill===defaults.skill);
 const values=locked&&old?old:defaults;
 modal('<div class=eyebrow>Local learning</div>'+title(locked?'Edit your request':'Request a course')+'<p>Tell us what you’d turn up for. When 12 requests match by skill, district and time, Handwork prepares a summary for a local provider.</p><form id=requestForm>'+
 drop('skill','What do you want to learn?',requestSkills,values.skill)+
 drop('area','Where could you attend?',requestAreas,values.area)+
 drop('slot','When works for you?',requestTimes,values.slot)+
 '<label for=rq-budget>Maximum course fee (£)</label><input id=rq-budget required type=number name=budget min=0 max=100000 step=1 inputmode=numeric placeholder="Enter 0 for free only" value="'+esc(values.budget??'')+'">'+
 '<p id=rq-note class=note></p><label class=agree><input type=checkbox name=consent required><span>Count my request for 90 days. Handwork can share group totals and budget ranges with learners and providers.</span></label><p class=note>A cookie lets you edit or withdraw this request in this browser. Clearing cookies loses that access. No names or contact details are shown. This won’t book a place or contact a provider.</p>'+
 '<button class="primary fill" id=rq-submit>Count me in</button><div class=warning role=status id=rq-message></div></form>'+btn('requests','View course requests','text'),'requestForm');
 const form=$('requestForm');
 if(locked)$('rq-skill').disabled=true;
 function update(){
  const prev=state.mine.find(r=>r.skill===$('rq-skill').value);
  $('rq-note').textContent=prev?'You already requested this skill in '+prev.area+' · '+prev.slot+'. Saving replaces that request.':'One request per skill. Enter 0 if you need a free place.';
  $('rq-submit').textContent=prev?'Update request':'Count me in'
 }
 update();$('rq-skill').onchange=update;
 form.onsubmit=e=>{
  e.preventDefault();
  const input=new FormData(form);
  changeRequest('POST',{skill:$('rq-skill').value,slot:input.get('slot'),area:input.get('area'),budget:Number(input.get('budget')),consent:input.has('consent')})
 }
}
async function changeRequest(method,value){
 const seq=++requestSeq;
 const submit=$('rq-submit'),note=$('rq-message');
 if(!submit||submit.disabled)return;
 submit.disabled=true;note.textContent=method==='POST'?'Saving…':'Withdrawing…';
 try{
  const data=await requestCall(method,value);
  if(seq!==requestSeq||!dialog.open||!note.isConnected)return;
  if(!data)return demandGate();
  lastRequest=method==='POST'?value:null;
  requestList(method==='POST'?'You’re counted for '+value.skill.toLowerCase()+' in '+value.area+'.':'Request withdrawn.')
 }catch{
  submit.disabled=false;note.textContent='We couldn’t confirm the change. Check your requests before trying again.'
 }
}
function budgetSummary(g){
 return [[g.needFree,'need a free place'],[g.at50,'can pay £50'],[g.at100,'can pay £100'],[g.at200,'can pay £200']].filter(([n])=>n>=5).map(([n,t])=>n+' '+t).join(' · ')
}
function requestList(message=''){
 const {mine,groups}=requestState;
 const lastSaved=message&&lastRequest?mine.findIndex(m=>m.skill===lastRequest.skill):-1;
 const own=mine.map((m,i)=>{
  const group=groups.find(g=>sameClass(g,m));
  return '<div class="requestcard"><strong>'+esc(m.skill)+'</strong><p>'+esc(m.area+' · '+m.slot+' · '+(m.budget===0?'Free only':'Up to '+gbp(m.budget)))+'</p><small>'+(group?group.total+' requests':'Counted · Fewer than 5 requests')+' · Expires '+date(ukDay(m.expires))+'</small><div class=actions>'+btn('editRq','Edit','outline',i)+btn('withdrawRq','Withdraw','text',i)+btn('notifyRq','Email me if it runs','text',i)+'</div></div>'
 }).join('');
 const listed=groups.map((g,i)=>{
  const joined=mine.some(m=>sameClass(g,m)),ready=g.total>=targetCount;
  return '<div class=requestcard><div class=rq-head><strong>'+esc(g.skill)+'</strong><b>'+g.total+' requests</b></div><p>'+esc(g.area+' · '+g.slot)+'</p><progress max="12" value="'+Math.min(g.total,12)+'" aria-label="Requests towards a group of twelve"></progress><small>'+(ready?'Ready for a provider':(12-g.total)+' more to reach 12')+'</small>'+(budgetSummary(g)?'<p class=note>'+budgetSummary(g)+'</p>':'')+'<div class=actions>'+(ready?btn('briefRq','Provider summary','outline',i):'')+(joined?'<span class=note>You’re in this group</span>':btn('joinRq','Join this group','text',i))+btn('askGroup','I could run this','text',i)+'</div></div>'
 }).join('');
 modal('<div class=eyebrow>West Yorkshire</div>'+title('Course requests')+(message?'<p class=success role=status>'+esc(message)+'</p>'+(lastSaved>=0?'<p class=note>Want to hear if this class is arranged? '+btn('notifyRq','Email me if it runs','text',lastSaved)+'</p>':''):'')+'<p>Missing a class at the right time or price? Request it here. At 12 matching requests, we prepare a summary to take to a provider.</p>'+btn('newRq','Request a course','primary fill')+(own?'<h3>Your requests</h3>'+own:'')+'<h3>Local groups</h3>'+(listed||'<p>No group has reached five requests yet.</p>')+'<p class=note>Run courses in West Yorkshire? '+btn('providers','Work with Handwork','text')+'</p>'+'<p class=note>We group requests by skill, district and time. Totals appear from five requests. Budget counts can overlap. No one is committed to attending or paying.</p>','requestList')
}
function withdrawRequest(m){
 modal(title('Withdraw your request?')+'<p>'+esc(m.skill+' · '+m.area+' · '+m.slot)+'</p><p>Your request will be deleted and removed from the group total.</p><div class=actions><button id=rq-submit class=primary>Withdraw</button>'+btn('requests','Keep request','outline')+'</div><p role=status id=rq-message></p>','withdraw');
 $('rq-submit').onclick=()=>changeRequest('DELETE',{skill:m.skill})
}
function providerSummary(g){
 const text=[g.skill+' in '+g.area+' · '+g.slot,'Handwork · '+date(ukDay(Date.now())),g.total+' requests for a local '+g.skill.toLowerCase()+' course. Preferred time is '+g.slot+'.',budgetSummary(g)?'Maximum fees reported by the group (counts overlap)\n'+budgetSummary(g):'No price band has enough responses to share.','Could you offer a session? Please include possible dates, capacity, the full cost including materials and any funded places.','These are expressions of interest. No places have been booked.'].join('\n\n');
 modal('<div class=eyebrow>Local demand</div>'+title('Provider summary')+'<p>Copy this to discuss a class with a local provider. Nothing is sent automatically.</p><textarea id=rq-brief aria-label="Provider summary" rows=13 readonly>'+esc(text)+'</textarea><div class=actions><button id=copyRq class=primary>Copy summary</button>'+btn('askGroup','I’m a provider','outline',requestState.groups.indexOf(g))+btn('requests','Back','text')+'</div><p id=rq-copy role=status class=note></p>','brief');
 $('copyRq').onclick=async()=>{try{await navigator.clipboard.writeText(text);$('rq-copy').textContent='Copied.'}catch{$('rq-brief').select();$('rq-copy').textContent='Text selected. Use your device’s Copy command.'}}
}

function demandText(g){
 return g.skill+' in '+g.area+' · '+g.slot+' · '+g.total+' requests'+(budgetSummary(g)?' · '+budgetSummary(g):'')+' · checked '+date(ukDay(Date.now()))
}
function askAboutGroup(g){
 if(!g)return providerForm();
 providerForm({course:g.skill,area:g.area,interest:providerInterests[2],demand:demandText(g)})
}
