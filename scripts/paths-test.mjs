import fs from 'node:fs';
import assert from 'node:assert/strict';
const src=path=>fs.readFileSync('src/'+path,'utf8');
const fixed=Date.parse('2026-12-20T00:00:00Z');
const now=Date.now;
Date.now=()=>fixed;
const init=['choices.js','data.js','location.js','paths.js','journey.js'].map(src).join('\n');
const model=new Function('tickets','initial',init+`
 const ticketRecords={};
 const courses=catalog.concat(initial).map(c=>listing(c,Date.now())).filter(Boolean).map(enrich);
 return {districtOf,matchesLocation,requestAreas,requestSkills,projectForCourse,projectFor,courses,routes,projects,times,planFor,prefsDefault,pathCourses,nextWorkshop}
`);
const {districtOf,matchesLocation,requestAreas,requestSkills,projectForCourse,projectFor,courses,routes,projects,times,planFor,prefsDefault,pathCourses,nextWorkshop}=model(JSON.parse(src('tickets.json')),JSON.parse(src('initial.json')));
const course=id=>courses.find(c=>c.id===id), p=id=>projectFor('project:'+id);
assert.deepEqual(routes.map(r=>r.name),['Make','Repair','Grow','Household essentials']);
assert.equal(new Set(projects.map(p=>p.id)).size,12);
assert.equal(projectForCourse(course('join')).id,'joint');
assert.equal(projectForCourse(course('zip')).id,'hem');
assert.equal(projectForCourse(course('sew')).id,'seam');
assert.equal(projectForCourse(course('patch')).route,'Repair');
assert.equal(districtOf(course('garden-design-level-1-certificate-12-jan-2027')),'Bradford');
assert.equal(districtOf({loc:'Shipley College, Saltaire'}),'Bradford');
assert.equal(districtOf(course('joint')),'');
assert(courses.every(c=>c.loc==='Online'||requestAreas.includes(districtOf(c))));
assert.deepEqual(courses.filter(c=>matchesLocation(c,{place:'Bradford'})).map(c=>c.loc).sort(),['Saltaire, Bradford district','Trinity Green, Bradford']);
for(const area of requestAreas)assert(courses.some(c=>matchesLocation(c,{place:area})),'no course in '+area);
assert(courses.filter(c=>matchesLocation(c,{delivery:'Online'})).every(c=>c.loc==='Online'));
assert(!courses.some(c=>matchesLocation(c,{delivery:'In person'})&&c.loc==='Online'));
assert.equal(pathCourses(p('shelf'),{},course).more[0].start,'2027-02-06');
assert.equal(pathCourses(p('shelf'),{place:'Kirklees'},course).missing,true);
assert.equal(pathCourses(p('shelf'),{},id=>id==='shelf'?null:course(id)).missing,true);
assert.equal(pathCourses(p('hem'),{},id=>id==='zip'?null:course(id)).missing,true);
assert.equal(nextWorkshop(course('tools'),'2027-02-06'),null);
assert.equal(planFor({...prefsDefault,goal:'project:shelf',budget:142.25},courses).follow,undefined);
assert.equal(planFor({...prefsDefault,goal:'project:shelf',budget:142.26},courses).follow.start,'2027-02-06');
assert.equal(planFor({...prefsDefault,goal:'project:box'},courses).spent,71.13);
let plans=0;
for(const project of projects){
 assert(requestSkills.includes(project.request||project.skill));
 assert(!/^(try|explore)\b/i.test(project.title));
 for(const id of [...project.first,...(project.more||[]),...(project.workIds||[])])assert(course(id),id);
 for(const delivery of ['','Online','In person']){
  for(const place of delivery==='In person'?['',...requestAreas]:['']){
   const scope={delivery,place};
   const path=pathCourses(project,scope,course);
   for(const c of [...path.first,...path.more,...path.work])assert(matchesLocation(c,scope));
   for(const time of times)for(const budget of [0,35,65.71,71.13,200]){
    const plan=planFor({...scope,time,budget,goal:'project:'+project.id},courses);
    plans++;
    assert(plan.spent<=budget&&plan.left>=0);
    assert.equal(Math.round((plan.spent+plan.left)*100),Math.round(budget*100));
    for(const c of plan.picks){
     assert([...project.first,...(project.main||[])].includes(c.id));
     assert(matchesLocation(c,scope));
     if(c.bookable)assert(time==='Saturdays'||time==='Any time');
    }
    if(plan.follow){
     assert(matchesLocation(plan.follow,scope));
     assert(plan.follow.fee==='free'||plan.follow.fee<=plan.left);
     if(plan.picks.at(-1).start&&plan.follow.start)assert(plan.follow.start>plan.picks.at(-1).start)
    }
   }
  }
 }
}
Date.now=now;
console.log('Passed '+plans+' project plans, locations, request skills, fee boundaries, expired options and class order.');
