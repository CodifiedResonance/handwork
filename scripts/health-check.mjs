// Reads /health and prints a Markdown report of course sources that need attention,
// or nothing when every source is fine. Used by the Source health workflow.
//   node scripts/health-check.mjs            checks https://handwork.uk/health
//   HEALTH_URL=http://127.0.0.1:8787/health node scripts/health-check.mjs
const url=process.env.HEALTH_URL||'https://handwork.uk/health';
const names={leeds:'Leeds Adult Learning directory',shipley:'Shipley College directory',tickets:'Workshop ticket pages (Eventbrite)'};
let problems=[];
try{
 const r=await fetch(url,{headers:{'cache-control':'no-cache'}});
 if(!r.ok)throw Error('HTTP '+r.status);
 const health=await r.json();
 if(!Array.isArray(health.sources)||!health.sources.length)throw Error('No source report in /health');
 problems=health.sources.filter(s=>!s.ok).map(s=>'- **'+(names[s.source]||s.source)+'**: '+s.problem+(s.lastGood?'. Last good update '+s.lastGood+'.':'.')+(s.error?' Latest error: '+s.error+'.':''));
}catch(e){problems=['- **'+url+'** could not be read: '+e.message]}
if(problems.length){
 console.log('# Handwork course sources need attention\n\nChecked '+new Date().toISOString()+'. The site keeps showing the last good copy, and directory listings older than 48 hours are hidden.\n\n'+problems.join('\n')+'\n\nIf a directory changed its page layout, the parser in `src/feed.js` needs updating. Run `npm test` after any change.');
}
