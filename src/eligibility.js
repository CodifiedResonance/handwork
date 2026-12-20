// "Could I learn for free?" A short guide to West Yorkshire's Adult Skills Fund rules.
// Answers stay in the page and are never sent. The provider makes the final decision.
// Rules: West Yorkshire Combined Authority ASF funding rules 2026 to 2027 (fundingYear in data.js).
const freeQuestions=[
 ['live','Do you live in West Yorkshire?',[['yes','Yes'],['no','No']]],
 ['age','How old will you be when the course starts?',[['under19','Under 19'],['19-23','19 to 23'],['24plus','24 or over']]],
 ['work','What’s your work situation?',[['out','Not working, or claiming Universal Credit, JSA or ESA'],['low','Working or self-employed, earning under £26,800 a year before tax'],['high','Working, earning £26,800 or more a year']]],
 ['course','What kind of course?',[['community','A short hobby or community class'],['level2','A qualification up to Level 2, such as a Level 1 award'],['level3','A Level 3 qualification'],['basics','English, maths, digital skills or ESOL']]],
 ['quals','Your highest qualification so far',[['none','Below a full Level 2, or none'],['l2','A full Level 2, such as five GCSEs at grade 4 or above'],['l3','A full Level 3, such as A levels, or higher']]]
];
const freeThreshold='£26,800';
function fundingAnswer(a){
 const lowIncome=a.work==='out'||a.work==='low';
 if(a.live==='no')return {verdict:'fee',headline:'West Yorkshire funding is for people who live here',
  reasons:['Free places paid for by the West Yorkshire Combined Authority need a West Yorkshire postcode at the start of the course.'],
  next:['If you live elsewhere in England, ask the provider or your own council what funding is available where you live.']};
 if(a.age==='under19')return {verdict:'free',headline:'College courses for 16 to 18 year olds are usually free',
  reasons:['Learning for under-19s is funded differently from adult courses, and college study programmes are normally free.'],
  next:['Ask the college about its courses for 16 to 18 year olds. Some short adult classes are only for people aged 19 or over.']};
 if(a.course==='basics')return {verdict:'free',headline:'Likely free',
  reasons:['English and maths up to GCSE level are free if you don’t already have a grade 4 (C) or above in that subject.','Essential digital skills courses are free if you’re assessed as below Level 2.',
   lowIncome?'ESOL is free when you’re not working or earn under '+freeThreshold+'.':'ESOL is free when you’re not working or earn under '+freeThreshold+'. Above that, ask the provider about the fee.']};
 if(a.course==='community')return lowIncome
  ?{verdict:'maybe',headline:'Often free on a low income',reasons:['Hobby and community classes are not covered by the same rules as qualifications. Each provider sets its own fee waivers, and many waive the fee if you’re on benefits or a low income.'],next:['Ask the provider about its fee waiver or fee remission policy before you enrol.']}
  :{verdict:'fee',headline:'Expect to pay a fee',reasons:['Hobby and community classes usually charge a fee unless you’re on benefits or a low income. Councils and colleges often keep these fees low.']};
 if(a.course==='level2'){
  if(lowIncome)return {verdict:'free',headline:'Likely free',reasons:[a.work==='out'?'Courses up to Level 2 are fully funded if you’re not working or claiming an out-of-work benefit.':'Courses up to Level 2 are fully funded if you earn under '+freeThreshold+' a year before tax.']};
  if(a.quals==='none')return {verdict:'free',headline:'Likely free for your first full Level 2',reasons:['Your first full Level 2 qualification is free at any age from 19. Short awards may not count as a full Level 2, so check with the provider.']};
  return {verdict:'fee',headline:'Part-funded: you pay some of the cost',reasons:['If you already hold a full Level 2 and earn '+freeThreshold+' or more, courses up to Level 2 are co-funded. The provider will tell you your share.']};
 }
 if(a.age==='19-23'&&a.quals!=='l3')return {verdict:'free',headline:'Likely free for your first full Level 3',reasons:['If you’re 19 to 23 and don’t already have a full Level 3, your first one is free whatever you earn.']};
 if(lowIncome)return {verdict:'maybe',headline:'Free if the course is on the Free Courses for Jobs list',reasons:['Level 3 courses on the approved Free Courses for Jobs list are free if you’re not working or earn under '+freeThreshold+'. Ask the provider whether your course is on the list.']};
 return {verdict:'fee',headline:'Expect to pay, or use an Advanced Learner Loan',reasons:['Level 3 courses usually charge a fee if you earn '+freeThreshold+' or more and already have a full Level 3. You may be able to take out an Advanced Learner Loan, which you repay once you earn enough.']};
}
let freeAnswers={};
function freeCheck(){
 const groups=freeQuestions.map(([key,label,opts])=>'<fieldset class=choices><legend>'+esc(label)+'</legend>'+opts.map(([v,t])=>'<label><input type=radio name="'+key+'" value="'+v+'" required '+(freeAnswers[key]===v?'checked':'')+'><span>'+esc(t)+'</span></label>').join('')+'</fieldset>').join('');
 modal('<div class=eyebrow>Funding</div>'+title('Could I learn for free?')+
  '<p>Many adults in West Yorkshire can study for free. Answer five questions for a quick guide. Your answers stay on this device and aren’t sent anywhere.</p>'+
  '<form id=freeform>'+groups+'<button class="primary fill">See my answer</button></form>'+
  '<p class=note>Based on the West Yorkshire Combined Authority’s Adult Skills Fund rules for '+esc(fundingYear.label)+'. The provider checks your eligibility and makes the final decision.</p>','free');
 const form=$('freeform');
 const sync=()=>{const course=new FormData(form).get('course');form.querySelector('[name=quals]').closest('fieldset').hidden=!['level2','level3'].includes(course)};
 form.addEventListener('change',sync);sync();
 form.onsubmit=e=>{
  e.preventDefault();
  freeAnswers=Object.fromEntries(new FormData(form));
  if(!['level2','level3'].includes(freeAnswers.course))delete freeAnswers.quals;
  if(['level2','level3'].includes(freeAnswers.course)&&!freeAnswers.quals){form.querySelector('[name=quals]').focus();return}
  freeResult(fundingAnswer(freeAnswers))
 }
}
function freeResult(r){
 const bring=r.verdict==='fee'&&freeAnswers.live==='no'?'':'<h3>What to bring when you enrol</h3><p>Photo ID, proof of your West Yorkshire address, and proof of your work situation, such as a wage slip or Universal Credit statement from the last three months.</p>';
 modal('<div class=eyebrow>Could I learn for free?</div>'+title(r.headline)+r.reasons.map(t=>'<p>'+esc(t)+'</p>').join('')+(r.next||[]).map(t=>'<p>'+esc(t)+'</p>').join('')+bring+
  '<p class=note>This is a guide, not a decision. Providers also check your residency and immigration status. Rules for '+esc(fundingYear.label)+'. <a href="'+fundingYear.rules+'" target="_blank" rel="noopener noreferrer">Read the funding rules</a> or <a href="'+fundingYear.page+'" target="_blank" rel="noopener noreferrer">find funded providers</a>.</p>'+
  '<div class=actions>'+btn('freeCourses','Show free and funded courses','primary')+btn('free','Change answers','outline')+'</div>','freeResult')
}
