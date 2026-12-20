// A path starts with a project. The subject is still available for people who
// already know which trade they want and for matching local class requests.
const routes=[
 {name:'Make',photo:'joint',summary:'Woodwork, sewing and metalwork',projects:[
  {id:'box',title:'Build a swift nest box',skill:'Woodwork',first:['swift'],follow:'joint',
   task:'Measure the boards, cut them to size and assemble a timber nest box to take home.',
   next:'Furniture joints',note:'For your next project, cut a groove in the side of a bookcase so the shelf rests on the timber itself.',more:['joint'],
   work:'Spend a shift with a timber reuse team to see how they select and prepare wood for other people’s projects.',workIds:['salvage']},
  {id:'joint',title:'Cut a joint for a bookcase',skill:'Woodwork',first:['joint'],follow:'tools',
   task:'Fit the end of one board into a groove in another. The aim is a shelf that sits square, with no gaps along the edges.',
   next:'From a joint to a piece of furniture',note:'Practise measuring and cutting in a workshop. The second hand tools class builds on the first.',more:['tools','tools2'],
   work:'Bench joiners make fitted pieces in a workshop. Site carpenters install them in buildings. Ask the college how much time you’ll spend on each.',workIds:['join']},
  {id:'seam',title:'Sew a straight seam',skill:'Sewing',first:['sew'],follow:'zip',
   task:'Use two scraps of fabric. Thread the machine and join the pieces with an even line of stitching.',
   next:'Make a pocket',note:'Once you can thread and use a machine, learn how to fit a pocket into a side seam.',more:['zip'],
   work:'Ask an alterations shop how they measure, pin and finish a garment for a customer.'},
  {id:'weld',title:'Join two pieces of metal',skill:'Welding',first:['weld'],
   task:'Work with a tutor to make your first welded joint and learn how to judge the finished seam.',
   next:'Choose a welding process',note:'Ask the tutor to show you finished samples of MIG and TIG welds and explain which materials each suits.',
   work:'Ask a local fabrication shop which process apprentices learn first and whether the college workshop covers it.'}
 ]},
 {name:'Repair',photo:'patch',summary:'Bikes and clothing',projects:[
  {id:'puncture',title:'Repair a puncture',skill:'Bike repair',first:['patch'],
   task:'Find the leak in a spare inner tube, fit a patch and check that the tube holds air.',
   next:'Work on your own bike',note:'Bring your bike to a community workshop. Ask a mechanic to help you check what caused the puncture and how to prevent the next one.',more:['stand'],
   work:'Ask about volunteering at the repair stand. Diagnosing faults on other people’s bikes is a useful step towards workshop work.'},
  {id:'hem',title:'Mend a hem or replace a zip',skill:'Sewing',first:['sew'],main:['zip'],
   task:'Use a scrap of fabric to practise the stitch you need before working on a favourite pair of trousers.',
   next:'Hems and zips',note:'Already comfortable threading and using a machine? Go straight to the alterations workshop.',more:['zip'],
   work:'Keep a record of how long three repairs take, including unpicking and pressing. Ask an alterations shop how they price those jobs.'}
 ]},
 {name:'Grow',photo:'grow',summary:'Food, planting and garden design',projects:[
  {id:'food',title:'Grow food on a shared plot',skill:'Gardening',first:['grow'],
   task:'Join a local growing group. Choose one crop to follow from soil preparation through to harvest.',
   next:'Look after a growing space',note:'Follow the same bed through the seasons. Keep notes on what you planted, when you watered and which plants thrived.',more:['GR2627DSC002.5576'],
   work:'Ask the lead grower about looking after the whole site, including the jobs that need doing in winter.'},
  {id:'garden',title:'Design a garden',skill:'Gardening',first:['garden-design-level-1-certificate-12-jan-2027'],
   task:'Measure a patch of ground, sketch its outline and mark where the light falls. Use the sketch to plan what to plant and where.',
   next:'See how the plan grows',note:'Help maintain a shared garden and compare what plants need in practice with the space you gave them on paper.',more:['grow'],
   work:'Ask a garden designer to show you the first sketch for a job alongside the plan the landscaper worked from.'}
 ]},
 {name:'Household essentials',photo:'shelf',summary:'Shelving, decorating and plumbing',projects:[
  {id:'shelf',title:'Put up a shelf',skill:'Construction',request:'Home repairs',first:['shelf'],follow:'tools',
   task:'Identify the wall, choose suitable fixings and practise fitting a level shelf with a tutor.',
   next:'Make the shelf yourself',note:'Learn to measure, cut and finish a piece of reclaimed timber for a space in your home.',more:['tools'],
   work:'For a first step into construction, ask which site qualifications you need and whether you qualify for a funded place.',workIds:['site']},
  {id:'paint',title:'Prepare and paint a room',skill:'Construction',request:'Painting & decorating',first:['paint'],
   task:'Learn to prepare a surface and leave a clean edge where the wall meets the woodwork.',
   next:'Check the finish',note:'Look at the dried surface in daylight. Ask a tutor how to spot marks caused by the preparation, brush or roller.',
   work:'Ask a decorator how they estimate the preparation time for a room before quoting for the finish.',workIds:['site']},
  {id:'plaster',title:'Plaster a wall',skill:'Construction',request:'Plastering',first:['plaster'],
   task:'Learn to spread plaster evenly on a practice wall and finish a smooth surface under supervision.',
   next:'Finish the room',note:'Ask a tutor how to assess a surface before decorating it. Look at where a poor finish shows through the paint.',more:['paint'],
   work:'Ask a plastering firm how new starters progress from preparing rooms to finishing their own walls.',workIds:['site']},
  {id:'pipes',title:'Fit a pipe joint',skill:'Plumbing',first:['pipes'],
   task:'Measure and join two lengths of pipe on a college training bench. Have a tutor check the fit.',
   next:'Follow the pipework',note:'Ask to see how the same joint fits into a complete training rig and how the tutor checks for leaks.',
   work:'Ask the college which parts of the qualification a local employer expects before taking on a trainee.'}
 ]}
];
const projects=routes.flatMap(r=>r.projects.map(p=>({...p,route:r.name})));
const projectFor=key=>projects.find(p=>'project:'+p.id===key);
function projectForCourse(c){
 return projects.find(p=>(p.main||p.first).includes(c.id))||projects.find(p=>p.more?.includes(c.id))||
  projects.find(p=>p.workIds?.includes(c.id)&&p.skill===c.cat)
}
function showPaths(expand=''){
 const sections=routes.map(route=>{
  const picture=image(catalog.find(c=>c.id===route.photo));
  const items=route.projects.map(p=>btn('path',esc(p.title),'project-link',p.id)).join('');
  return '<details name="routes" class="route" '+(expand===route.name?'open':'')+'><summary>'+picture+'<span><b>'+esc(route.name)+'</b><small>'+esc(route.summary)+'</small></span><i aria-hidden=true></i></summary><div class="project-list">'+items+'</div></details>'
 }).join('');
 modal('<div class=eyebrow>Skill paths</div>'+title('Start your path')+'<p>What would you like to be able to do?</p><div class=routes>'+sections+'</div><div class=route-foot><span>Have a time or budget in mind?</span>'+btn('planForPath','Build my journey','text')+'</div>','paths');
 const open=$('inside').querySelector('.route[open]');
 if(open)open.querySelector('summary').focus({preventScroll:true});
 $('inside').querySelectorAll('.route').forEach(item=>item.addEventListener('toggle',()=>{
  if(item.open&&item.isConnected&&item.getBoundingClientRect().bottom>dialog.getBoundingClientRect().bottom)item.scrollIntoView({block:'nearest'})
 }))
}
function nextWorkshop(c,after,remaining=Infinity){
 if(!c?.bookable)return c;
 const date=c.dates.find(d=>(!after||d.start>after)&&Math.round(d.fee*100)<=remaining);
 return date?{...c,...date}:null
}
function pathCourses(project,filter,lookup){
 const active=ids=>(ids||[]).map(lookup).filter(c=>c&&matchesLocation(c,filter));
 const first=active(project.first);
 let after=first.at(-1)?.start;
 const more=[];
 for(const item of active(project.more)){
  if(item.id==='tools2'&&!more.some(c=>c.id==='tools'))continue;
  const course=nextWorkshop(item,after);
  if(!course)continue;
  more.push(course);
  if(course.start)after=course.start
 }
 const primary=project.main||project.first;
 return {first,more,work:active(project.workIds),missing:![...first,...more].some(c=>primary.includes(c.id))}
}
function showPath(id){
 const p=projectFor('project:'+id);
 if(!p)return showPaths();
 data();
 const path=pathCourses(p,filters,find);
 const links=courses=>courses.map(c=>row(c)).join('');
 const main=links(path.first),more=links(path.more),needsClass=path.missing;
 const scope=filters.place?' in '+filters.place:filters.delivery==='Online'?' online':filters.delivery?' in person':'';
 const missing=needsClass?'<div class=missing><p>We have no current listing for this project'+esc(scope)+'. You can request a class near you.</p>'+btn('requestFor','Request a local class','text',p.request||p.skill)+'</div>':'';
 const course=main?'<h3>Where to start</h3>'+main:'';
 const work=p.work?'<h3>Working in the trade</h3><p>'+esc(p.work)+'</p>'+links(path.work):'';
 modal('<div class=eyebrow>'+esc(p.route+' · '+p.skill)+'</div>'+title(p.title)+'<p>'+esc(p.task)+'</p>'+course+
  (main?'':missing)+'<h3>'+esc(p.next)+'</h3><p>'+esc(p.note)+'</p>'+more+(main?missing:'')+work+
  '<div class=path-footer>'+btn('planForPath','Build my journey','primary fill',id)+(!needsClass?btn('requestFor','Request a local class','text',p.request||p.skill):'')+
  btn('paths','All skill paths','text',p.route)+'</div>','path:'+id)
}
