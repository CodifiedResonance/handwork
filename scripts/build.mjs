import fs from 'node:fs';
const read=f=>fs.readFileSync('src/'+f,'utf8');
const shared=read('choices.js')+'\nconst tickets='+read('tickets.json')+';\n';
const app=shared+'const initial='+read('initial.json')+';\n'+['data.js','paths.js','location.js','journey.js','demand.js','app.js'].map(read).join('\n');
new Function(app);
fs.mkdirSync('worker',{recursive:true});
fs.mkdirSync('dist',{recursive:true});
fs.cpSync('assets','dist',{recursive:true});
for(const name of ['style.css','index.html','icon.svg','_headers'])fs.copyFileSync('src/'+name,'dist/'+name);
fs.writeFileSync('dist/app.js',app);
const sql=fs.readFileSync('drizzle/0000_handwork_requests.sql','utf8').split('--> statement-breakpoint').map(v=>v.trim()).filter(Boolean);
fs.writeFileSync('worker/index.js',shared+'const schema='+JSON.stringify(sql)+';\n'+['request-api.js','feed.js','ticketFeed.js','serve.js'].map(read).join('\n'));
console.log('Handwork static assets and Worker built');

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
