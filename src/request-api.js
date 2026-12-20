async function handleRequests(request,env){
 const cookie=request.headers.get('cookie')?.match(/(?:^|;\s*)__Host-handwork=([a-f0-9]{64})(?:;|$)/)?.[1];
 const token=cookie||Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
 const member=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),n=>n.toString(16).padStart(2,'0')).join('');
 const reply=(obj,status=200)=>Response.json(obj,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie',...(status===200?{'Set-Cookie':'__Host-handwork='+token+'; Path=/; Max-Age=7776000; HttpOnly; Secure; SameSite=Strict'}:{})}});
 if(!env?.DB)return reply({error:'Course requests are unavailable right now.'},503);
 const db=env.DB,now=Date.now(),expires=now+90*86400000;
 if(!['GET','POST','DELETE'].includes(request.method))return reply({error:'Unsupported method.'},405);
 const commands=[db.prepare('DELETE FROM course_requests WHERE expires <= ?').bind(now)];
 if(request.method!=='GET'){
  const origin=request.headers.get('origin');
  if(origin!==new URL(request.url).origin||!request.headers.get('content-type')?.startsWith('application/json')||request.headers.get('x-handwork')!=='request')return reply({error:'Open Handwork to manage a request.'},403);
  if(!cookie)return reply({error:'Cookies required.'},401);
  const raw=await request.text();
  if(raw.length>1024)return reply({error:'Invalid request.'},400);
  const form=await Promise.resolve().then(()=>JSON.parse(raw)).catch(()=>null);
  if(!form||!requestSkills.includes(form.skill))return reply({error:'Choose a skill.'},400);
  const {skill,area,slot,budget}=form;
  if(request.method==='DELETE'){
   commands.push(db.prepare('DELETE FROM course_requests WHERE member=? AND skill=?').bind(member,skill))
  }else{
   if(form.consent!==true||!requestAreas.includes(area)||!requestTimes.includes(slot)||!Number.isInteger(budget)||budget<0||budget>100000)return reply({error:'Check the area, time, whole-pound budget and consent box.'},400);
   commands.push(db.prepare('INSERT INTO course_requests (member,skill,area,slot,budget,expires) VALUES(?,?,?,?,?,?) ON CONFLICT(member,skill) DO UPDATE SET area=excluded.area,slot=excluded.slot,budget=excluded.budget,expires=excluded.expires').bind(member,skill,area,slot,budget,expires));
  }
 }
 // Keep small groups private. Publish only the numbers that can cover each price point.
 commands.push(db.prepare('SELECT skill,area,slot,budget,expires FROM course_requests WHERE member=? AND expires>? ORDER BY expires DESC').bind(member,now));
 commands.push(db.prepare(`SELECT skill,area,slot,count(*) AS total,
 CASE WHEN SUM(budget>=50)>=5 THEN SUM(budget>=50) END AS at50,
 CASE WHEN SUM(budget>=100)>=5 THEN SUM(budget>=100) END AS at100,
 CASE WHEN SUM(budget>=200)>=5 THEN SUM(budget>=200) END AS at200,
 CASE WHEN SUM(budget=0)>=5 THEN SUM(budget=0) END AS needFree
 FROM course_requests WHERE expires>? GROUP BY skill,area,slot HAVING count(*)>=5 ORDER BY total DESC,skill,area,slot`).bind(now));
 try{
  const result=await db.batch(commands);
  return reply({mine:result.at(-2).results,groups:result.at(-1).results});
 }catch{return reply({error:'We couldn’t confirm your requests. Please check again.'},503)}
}
