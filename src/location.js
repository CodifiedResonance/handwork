// Delivery is independent of the venue label. Map provider locations to the
// same West Yorkshire districts used when a learner requests a local class.
const modes=['All','In person','Online'];
function districtOf(c){
 if(!c||c.loc==='Online')return '';
 if(requestAreas.includes(c.district))return c.district;
 if(c.source==='Shipley College'||/\b(Saltaire|Shipley)\b/i.test(c.loc))return 'Bradford';
 return requestAreas.find(area=>c.loc.split(', ').includes(area))||''
}
function matchesLocation(c,f){
 if(f.delivery==='Online')return c.loc==='Online';
 if(f.place)return districtOf(c)===f.place;
 return f.delivery!=='In person'||c.loc!=='Online'
}
function locationFields({delivery,place}){
 const mode=place?'In person':delivery||'All';
 const pills=modes.map(v=>'<label><input type=radio name=delivery value="'+(v==='All'?'':v)+'" '+(v===mode?'checked':'')+'><span>'+v+'</span></label>').join('');
 const options=['All districts',...requestAreas].map((v,i)=>'<option value="'+(i?v:'')+'" '+(v===place?'selected':'')+'>'+v+'</option>').join('');
 return '<fieldset class=delivery><legend>Attendance</legend><div>'+pills+'</div></fieldset><div id=district '+(mode==='Online'?'hidden':'')+'><label for=optplace>West Yorkshire district</label><div class=select><select id=optplace name=place>'+options+'</select><i>'+icon('down')+'</i></div><p class=note id=locationHint '+(mode!=='All'?'hidden':'')+'>Choose a district to see in-person courses there.</p></div>'
}
function watchLocation(form){
 const field=form.elements;
 function sync(){
  const mode=field.delivery.value;
  if(mode!=='In person')field.place.value='';
  $('district').hidden=mode==='Online';
  $('locationHint').hidden=!!mode
 }
 form.addEventListener('change',e=>{
  if(e.target===field.place&&field.place.value)field.delivery.value='In person';
  sync()
 });
 sync();
 return sync
}
function filterLabel(f){
 return f.place||f.delivery||'West Yorkshire'
}
function forms(locationOnly=false){
 const extra=locationOnly?'':Object.keys(choices).map(k=>'<label for="opt'+k+'">'+choices[k][0]+'</label><div class=select><select name="'+k+'" id="opt'+k+'">'+choices[k].slice(1).map((v,i)=>'<option value="'+(i?esc(v):'')+'" '+(filters[k]===v?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select><i>'+icon('down')+'</i></div>').join('');
 modal(title(locationOnly?'Where to learn':'Filter courses')+'<form id=filterform>'+locationFields(filters)+extra+'<p class=note hidden id=noresults>There are no matching courses. You can request a local class or change your filters.</p><div class=actions><button class=primary id=apply>Apply</button><button type=button class=outline id=clear>Reset</button></div></form>','form');
 const form=$('filterform'), sync=watchLocation(form);
 const read=()=>Object.fromEntries(Object.entries({...filters,...Object.fromEntries(new FormData(form))}).filter(x=>x[1]));
 function preview(){
  const n=results(read()).length;
  $('noresults').hidden=!!n;
  $('apply').textContent=n?'Show results ('+n+')':'Request a course'
 }
 form.addEventListener('change',preview);preview();
 $('clear').onclick=()=>{form.querySelectorAll('select').forEach(el=>el.selectedIndex=0);form.elements.delivery.value='';sync();preview()};
 form.onsubmit=e=>{e.preventDefault();filters=read();render();if(!results(filters).length)requestFor('');else browse()}
}
