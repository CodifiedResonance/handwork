import fs from 'node:fs';
const read=f=>fs.readFileSync('src/'+f,'utf8');
const shared=read('choices.js')+'\nconst tickets='+read('tickets.json')+';\n';
const app=shared+read('site.js')+'\nconst initial='+read('initial.json')+';\n'+['data.js','paths.js','location.js','journey.js','demand.js','forms.js','eligibility.js','app.js','router.js'].map(read).join('\n');
new Function(app);
fs.mkdirSync('worker',{recursive:true});
fs.rmSync('dist',{recursive:true,force:true});
fs.mkdirSync('dist',{recursive:true});
fs.cpSync('assets','dist',{recursive:true});
for(const name of ['style.css','icon.svg','_headers'])fs.copyFileSync('src/'+name,'dist/'+name);
fs.writeFileSync('dist/app.js',app);
const sql=fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort().flatMap(f=>fs.readFileSync('drizzle/'+f,'utf8').split('--> statement-breakpoint')).map(v=>v.trim()).filter(Boolean);
// The Worker may only export its handler. Named exports in feed.js and ticketFeed.js are for tests,
// and current workerd refuses to start a Worker that exports strings or plain functions.
fs.writeFileSync('worker/index.js',(shared+'const schema='+JSON.stringify(sql)+';\n'+['request-api.js','search-api.js','feed.js','ticketFeed.js','sources.js','serve.js'].map(read).join('\n')).replace(/^export (?!default\b)/gm,''));

// Shareable pages. Each address gets its own title, description, preview image and
// structured data, so links show a proper preview and search engines can index them.
// The app reads the address and opens the matching panel.
const model=new Function('tickets','initial',read('choices.js')+'\n'+read('site.js')+'\n'+read('data.js')+'\n'+read('paths.js')+'\nreturn {site,catalog,enrich,photoKey,projects}')(JSON.parse(read('tickets.json')),JSON.parse(read('initial.json')));
const {site,catalog,enrich,photoKey,projects}=model;
if(!site.owner||!site.forms?.provider||!site.forms?.learner)console.warn('Warning: add the owner and both forms in src/site.js before launch.');
const attr=x=>String(x??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const clip=(t,n=158)=>t.length>n?t.slice(0,t.lastIndexOf(' ',n-1))+'…':t;
const template=read('index.html');
const defaults={title:'Handwork — Practical courses in West Yorkshire',description:template.match(/<meta name=description content="([^"]*)">/)[1],image:'hero',path:'/'};
function page({title,description,image,path,data,index=true}){
 const url=site.origin+path;
 const head=['<link rel=canonical href="'+attr(url)+'">',
  '<meta property="og:type" content="website"><meta property="og:site_name" content="Handwork">',
  '<meta property="og:title" content="'+attr(title)+'"><meta property="og:description" content="'+attr(description)+'">',
  '<meta property="og:url" content="'+attr(url)+'"><meta property="og:image" content="'+attr(site.origin+'/'+image+'.webp')+'">',
  '<meta name="twitter:card" content="summary_large_image">',
  index?'':'<meta name=robots content=noindex>',
  data?'<script type="application/ld+json">'+JSON.stringify(data).replace(/</g,'\\u003c')+'</script>':''].join('');
 return template.replace(/<title>[^<]*<\/title>/,'<title>'+attr(title)+'</title>')
  .replace(/<meta name=description content="[^"]*">/,'<meta name=description content="'+attr(description)+'">'+head)
}
const pages=[{...defaults,data:{'@context':'https://schema.org','@type':'WebSite',name:'Handwork',url:site.origin+'/'}},
 {path:'/paths',title:'Skill paths · Handwork',description:'Pick a first project — a shelf, a seam, a nest box, a puncture — and find the class that teaches it in West Yorkshire.',image:'shelf'},
 {path:'/about',title:'How Handwork works',description:'Where Handwork’s courses come from, what counts as free, how listings are checked and how to suggest a course.',image:'hero'},
 {path:'/privacy',title:'Privacy · Handwork',description:'What Handwork stores, why, and for how long. No adverts and no tracking cookies.',image:'hero'},
 {path:'/free',title:'Could I learn for free? · Handwork',description:'Five quick questions on West Yorkshire’s adult funding rules: whether a course could be free for you, and what to bring when you enrol.',image:'join'},
 {path:'/providers',title:'For course providers · Handwork',description:'See how many people in each West Yorkshire district want a practical class, fill places on an existing course, or run a class a group has asked for.',image:'join'},
 {path:'/suggest',title:'Suggest a course or correction · Handwork',description:'Tell Handwork about a practical class in West Yorkshire that isn’t listed, or a date, price or link that has changed.',image:'shelf'},
 {path:'/course-requests',title:'Course requests · Handwork',description:'Ask for a practical class at a time and price that suit you. When enough people in a district want the same class, Handwork takes it to a local provider.',image:'join'}];
const courseFee=c=>typeof c.fee==='number'?{'@type':'Offer',price:c.fee,priceCurrency:'GBP',category:'Paid'}:c.fee==='free'?{'@type':'Offer',price:0,priceCurrency:'GBP',category:'Free'}:undefined;
const courses=[...catalog,...JSON.parse(read('initial.json'))].map(enrich);
for(const c of courses){
 const online=c.loc==='Online';
 const path='/courses/'+encodeURIComponent(c.id);
 pages.push({path,image:photoKey(c),lastmod:c.reviewed,
  title:c.title+' · '+c.provider+' · Handwork',
  description:clip(c.desc+' '+(online?'Online':c.loc)+'.'),
  data:{'@context':'https://schema.org','@type':'Course',name:c.title,description:c.desc,url:site.origin+path,
   provider:{'@type':'Organization',name:c.provider},offers:courseFee(c),
   hasCourseInstance:{'@type':'CourseInstance',courseMode:online?'online':'onsite',
    location:online?undefined:{'@type':'Place',name:c.loc,address:{'@type':'PostalAddress',addressLocality:c.loc.split(', ').at(-1),addressRegion:'West Yorkshire',addressCountry:'GB'}},
    startDate:c.bookable?undefined:c.start,endDate:c.bookable?undefined:c.end}}})
}
for(const p of projects){
 const first=courses.find(c=>c.id===(p.main||p.first)[0]);
 pages.push({path:'/paths/'+p.id,title:p.title+' · Skill path · Handwork',description:clip(p.task),image:first?photoKey(first):'hero'})
}
// Files are named so that /courses/joint serves courses/joint.html without a redirect.
for(const p of pages){
 const file='dist'+(p.path==='/'?'/index':decodeURIComponent(p.path))+'.html';
 fs.mkdirSync(file.slice(0,file.lastIndexOf('/')),{recursive:true});
 fs.writeFileSync(file,page(p))
}
const day=new Date().toISOString().slice(0,10);
fs.writeFileSync('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pages.map(p=>'<url><loc>'+attr(site.origin+p.path)+'</loc><lastmod>'+(p.lastmod||day)+'</lastmod></url>').join('\n')+'\n</urlset>\n');
fs.writeFileSync('dist/robots.txt','User-agent: *\nDisallow: /feed/\nDisallow: /tickets\nDisallow: /requests\nDisallow: /searches\nDisallow: /saved\nDisallow: /journey\n\nSitemap: '+site.origin+'/sitemap.xml\n');
console.log('Handwork static assets, '+pages.length+' pages and Worker built');

import {createHash} from 'node:crypto';
// Keep repository uploads small. Serve one byte-for-byte copy of the MP4.
const player='bicycle-repair', out='dist/'+player;
fs.mkdirSync(out,{recursive:true});
const movie=Buffer.concat(fs.readdirSync(player).filter(f=>/^repair\.part\d+$/.test(f)).sort().map(f=>fs.readFileSync(player+'/'+f)));
if(createHash('sha256').update(movie).digest('hex')!=='c4b380a4cf1715babb7c6cfd8a1f2ffb389dd37ed95f946101f688684d0b998b')throw Error('Incomplete puncture film');
fs.writeFileSync(out+'/repair.mp4',movie);
fs.copyFileSync(player+'/cover.jpg',out+'/cover.jpg');
const html=fs.readFileSync(player+'/index.html','utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/);
fs.writeFileSync(out+'/player.js',script[1].replace("source='repair.mp4'","source='repair.mp4?v=2'"));
fs.writeFileSync(out+'/index.html',html.replace(script[0],'<script src="player.js"></script>'));
