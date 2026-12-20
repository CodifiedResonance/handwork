// Messages that need a human reply go to Formspree, which emails them to Handwork.
// Provider enquiries and learner messages use separate forms (see site.forms).
// Anonymous course requests stay in D1; an email here is optional and kept apart from them.
const formField=(name,label,attrs='',value='')=>'<label for="f-'+name+'">'+label+'</label><input id="f-'+name+'" name="'+name+'" '+attrs+' value="'+esc(value)+'">';
const formText=(name,label,value,required)=>'<label for="f-'+name+'">'+label+'</label><textarea id="f-'+name+'" name="'+name+'" rows=5 maxlength=3000 '+(required?'required':'')+'>'+esc(value||'')+'</textarea>';
const formChoose=(name,label,opts,chosen,required)=>'<label for="f-'+name+'">'+label+'</label><div class=select><select id="f-'+name+'" name="'+name+'" '+(required?'required':'')+'>'+(required?'<option value="">Choose one</option>':'<option value="">Not sure</option>')+opts.map(v=>'<option '+(v===chosen?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select><i>'+icon('down')+'</i></div>';
const formHidden=values=>Object.entries(values).filter(([,v])=>v!==undefined&&v!=='').map(([k,v])=>'<input type=hidden name="'+esc(k)+'" value="'+esc(v)+'">').join('');
// Formspree drops submissions that fill in _gotcha. People never see it.
const trap='<input type=text name=_gotcha tabindex=-1 autocomplete=off aria-hidden=true class=trap>';
const providerInterests=['See local demand for a course','Fill places on a course we already run','Run a class that a group has asked for','List our courses on Handwork','Something else'];

function providerForm(prefill={}){
 modal('<div class=eyebrow>For course providers</div>'+title('Work with Handwork')+
  '<p>Handwork counts how many people in each West Yorkshire district want a practical class, when they could attend and what they could pay. Colleges, community groups and tutors can use that to fill places or plan a new class.</p>'+
  '<p>Tell us what you’re looking for and we’ll reply by email. Nothing you send here is published.</p>'+
  '<form id=sendform>'+formHidden({_subject:'Handwork provider enquiry'+(prefill.course?' · '+prefill.course:''),form:'provider',page:location.href,demand:prefill.demand})+trap+
  formField('organisation','Organisation','required maxlength=120 autocomplete=organization',prefill.organisation)+
  formField('name','Your name','required maxlength=80 autocomplete=name')+
  formField('email','Email','type=email required maxlength=120 autocomplete=email')+
  formField('phone','Phone (optional)','type=tel maxlength=30 autocomplete=tel')+
  formChoose('interest','What would you like to do?',providerInterests,prefill.interest,true)+
  formField('course','Course or subject','maxlength=120',prefill.course)+
  formChoose('district','District',requestAreas,prefill.area,false)+
  formText('message','Anything else we should know?','',false)+
  (prefill.demand?'<p class=note>We’ll include the current request totals for this group.</p>':'')+
  '<button class="primary fill" id=send>Send enquiry</button><div class=warning role=status id=sendnote></div></form>'+
  btn('requests','See current course requests','text'),'providers');
 watchSend('Thanks. Your enquiry has reached the Handwork team and we’ll reply by email.')
}

// mode: 'suggest' (a missing course or a change), 'correction' (from a course) or 'notify' (after a request).
function learnerForm(mode='suggest',prefill={}){
 const notify=mode==='notify';
 const kinds=['A course you’d like listed','Something out of date on a listing','Something else'];
 const heading=notify?'Email me if this class runs':mode==='correction'?'Report a change':'Suggest a course or correction';
 const intro=notify?'<p>Your request for <strong>'+esc(prefill.skill+' in '+prefill.area+' · '+prefill.slot)+'</strong> is counted anonymously. If you’d like to hear when a class like this is arranged, leave your email. It is sent to Handwork separately and isn’t linked to your request.</p>'
  :mode==='correction'?'<p>Tell us what has changed about <strong>'+esc(prefill.title)+'</strong>, such as a date, price or link.</p>'
  :'<p>Know a practical class in West Yorkshire that isn’t listed, or spotted a date, price or link that has changed? Tell us here.</p>';
 modal('<div class=eyebrow>Handwork</div>'+title(heading)+intro+'<form id=sendform>'+
  formHidden({_subject:notify?'Handwork: email me if '+prefill.skill+' runs':'Handwork: '+(mode==='correction'?'change to '+prefill.title:'suggestion'),form:'learner',type:notify?'Email me if this class runs':undefined,
   page:location.href,course:prefill.title,course_link:prefill.id?site.origin+'/courses/'+prefill.id:undefined,
   skill:prefill.skill,district:prefill.area,time:prefill.slot,max_fee:prefill.budget===undefined?undefined:(prefill.budget===0?'Free only':'£'+prefill.budget)})+trap+
  (notify?'':formChoose('type','What is it about?',kinds,mode==='correction'?kinds[1]:'',true)+formText('message','Details','',true))+
  formField('email',notify?'Email':'Email (optional, only if you’d like a reply)','type=email maxlength=120 autocomplete=email '+(notify?'required':''))+
  (notify?formField('name','First name (optional)','maxlength=60 autocomplete=given-name')+'<label class=agree><input type=checkbox name=consent value="Agreed to be emailed about this class" required><span>Email me about this class. I can ask Handwork to delete my email at any time.</span></label>':'')+
  '<button class="primary fill" id=send>'+(notify?'Email me if it runs':'Send')+'</button><div class=warning role=status id=sendnote></div></form>'+
  (notify?btn('requests','Back to course requests','text'):btn('about','How it works','text')),notify?'notify':mode==='correction'?'correction':'suggest');
 watchSend(notify?'Thanks. We’ll email you if a class like this is arranged.':'Thanks. Your message has reached Handwork.')
}

function watchSend(done){
 const form=$('sendform'),send=$('send'),note=$('sendnote');
 const url=form.querySelector('[name=form]').value==='provider'?site.forms.provider:site.forms.learner;
 form.onsubmit=async e=>{
  e.preventDefault();
  if(send.disabled)return;
  send.disabled=true;note.textContent='Sending…';
  try{
   const r=await fetch(url,{method:'POST',body:new FormData(form),headers:{Accept:'application/json'},signal:AbortSignal.timeout(15000)});
   const reply=await r.json().catch(()=>({}));
   if(!r.ok)throw Error(reply.errors?.map(x=>x.message).join(' ')||'');
   if(!form.isConnected)return;
   form.outerHTML='<p class=success role=status>'+esc(done)+'</p>'
  }catch(err){
   if(!form.isConnected)return;
   send.disabled=false;note.textContent='We couldn’t send that. '+(err.message?err.message+' ':'')+'Please try again in a moment.'
  }
 }
}
