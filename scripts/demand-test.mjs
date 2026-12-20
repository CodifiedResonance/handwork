import fs from 'node:fs';
const jar=new Map();
import assert from 'node:assert/strict';
import {setup} from './local.mjs';
import worker from '../worker/index.js';
const DB=setup(), fixed=Date.now(), save=Date.now;
const payload={skill:'Welding',area:'Leeds',slot:'Saturdays',budget:200,consent:true};
async function call(id,method='GET',params={},status=200,origin='https://example.org'){
 const headers={'content-type':'application/json','x-handwork':'request',origin};
 if(id&&!jar.has(id)){const r=await worker.fetch(new Request('https://example.org/requests'),{DB});assert.equal(r.status,200);const value=r.headers.get('set-cookie');assert.match(value,/HttpOnly; Secure; SameSite=Strict/);jar.set(id,value.split(';')[0])}
 if(id)headers.cookie=jar.get(id);
 const req=new Request('https://example.org/requests',{method,headers,body:method==='GET'?undefined:JSON.stringify({...payload,...params})});
 const r=await worker.fetch(req,{DB});
 assert.equal(r.status,status);
 const text=await r.text();
 assert(!text.includes('demo-'));
 return JSON.parse(text)
}
await call(null,'POST',{},401);
await call(1,'POST',{consent:false},400);
await call(1,'POST',{slot:'Not a day'},400);
await call(1,'POST',{budget:-1},400);
await call(1,'POST',{},403,'https://other.example');
for(let i=1;i<=4;i++)await call(i,'POST');
let d=await call(1,'POST');
assert.equal(d.mine.length,1);assert.equal(d.groups.length,0);
d=await call(5,'POST',{budget:0});
assert.equal(d.groups[0].total,5);assert.equal(d.groups[0].needFree,null);assert.equal(d.groups[0].at200,null);
for(let i=6;i<=12;i++)d=await call(i,'POST');
assert.equal(d.groups[0].total,12);assert.equal(d.groups[0].at200,11);
assert.equal((await call(13)).mine.length,0);
assert.equal((await call(13,'DELETE')).groups[0].total,12);
assert.equal((await call(1,'POST',{area:'Wakefield'})).groups[0].total,11);
assert.equal((await call(2,'POST',{slot:'Sundays'})).groups[0].total,10);
assert.equal((await call(3,'DELETE')).groups[0].total,9);
Date.now=()=>fixed+91*86400000;d=await call(1);assert.equal(d.mine.length+d.groups.length,0);
Date.now=save;
for(const id of [...Array.from({length:15},(_,i)=>i),'join','shelf','taster','zip','swift','hero']){
 assert(fs.statSync('dist/'+id+'.webp').size>5000)
}
console.log('Demand, consent, grouping, budget suppression, authorisation, edits, expiry, withdrawal and 21 assets passed.');
