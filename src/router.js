// Each panel that someone might share or return to has its own address.
// Opening a panel pushes its address, so the back button closes or steps back
// through panels instead of leaving the site. Unknown addresses show the board.
const baseTitle='Handwork — Practical courses in West Yorkshire';
let routing=false;
function pathOf(name){
 if(name==='detail'||name==='expired')return '/courses/'+encodeURIComponent(routeCourse);
 if(name.startsWith('path:'))return '/paths/'+encodeURIComponent(name.slice(5));
 return {paths:'/paths',about:'/about',privacy:'/privacy',saved:'/saved',journey:'/journey',planning:'/journey',
  providers:'/providers',suggest:'/suggest',free:'/free',freeResult:'/free',requestList:'/course-requests',requestLoading:'/course-requests',requestFailed:'/course-requests',requestAuth:'/course-requests'}[name]||null
}
function pageOf(pathname){
 const [,first='',second='']=pathname.split('/').map(part=>{try{return decodeURIComponent(part)}catch{return ''}});
 if(first==='courses'&&second)return {page:'course',id:second};
 if(first==='paths')return second?{page:'path',id:second}:{page:'paths'};
 return {page:{free:'free',providers:'providers',suggest:'suggest',about:'about',privacy:'privacy',saved:'saved',journey:'journey','course-requests':'requests'}[first]||'home'}
}
function syncUrl(name){
 const path=pathOf(name);
 if(!path)return;
 const heading=$('heading')?.textContent;
 document.title=heading?heading+' · Handwork':baseTitle;
 if(!routing&&location.pathname!==path)history.pushState({handwork:1},'',path)
}
function leaveUrl(){
 document.title=baseTitle;
 if(!routing&&location.pathname!=='/')history.pushState({handwork:1},'','/')
}
async function openPage(pathname,firstLoad){
 const {page,id}=pageOf(pathname);
 if(page==='course'){
  // Directory courses arrive with the first refresh. Wait for it before calling a course missing.
  data();
  if(!find(id)&&firstLoad)await firstLoad;
  return details(id)
 }
 const open={path:()=>showPath(id),paths:()=>showPaths(),free:freeCheck,providers:()=>providerForm(),suggest:()=>learnerForm(),about,privacy,saved:shortlist,journey:startJourney,requests:()=>loadDemand()}[page];
 if(open)open();else if(dialog.open)dialog.close()
}
function startRouter(){
 const firstLoad=refresh();
 if(location.pathname!=='/'){
  routing=true;
  openPage(location.pathname,firstLoad).finally(()=>routing=false)
 }
 addEventListener('popstate',()=>{
  routing=true;
  openPage(location.pathname).finally(()=>routing=false)
 })
}
startRouter();
