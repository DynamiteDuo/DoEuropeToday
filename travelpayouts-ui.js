const travelpayoutsStorage='det-travelpayouts-url';
function savedTravelpayoutsUrl(){
 try{return localStorage.getItem(travelpayoutsStorage)||''}catch{return ''}
}
function partnerField(label,control){
 const field=el('label','field');field.append(el('span','',label),control);return field;
}
function openTravelpayouts(){
 const body=el('div','partner-form');
 body.append(el('p','','Search on your Travelpayouts White Label. Partner results open separately and may include flights that do not meet your city-time or transfer requirements.'));
 const base=el('input');base.type='url';base.placeholder='https://your-white-label.example/';base.value=whiteLabelUrl||savedTravelpayoutsUrl();
 const settings=el('details','partner-settings');settings.open=!base.value;
 const local=location.protocol==='file:'||['localhost','127.0.0.1'].includes(location.hostname);
 let save=null,status=null;
 if(local&&!whiteLabelUrl){
  settings.append(el('summary','','White Label address'));
  settings.append(partnerField('Your public HTTPS White Label URL',base));
  save=el('button','details','Save address');save.type='button';settings.append(save);
  status=el('p','pref-note');status.setAttribute('role','status');settings.append(status);
  settings.append(link('Travelpayouts setup guide ↗','https://support.travelpayouts.com/hc/en-us/articles/26857907357458-Setting-up-a-White-Label-with-Widget-type'));body.append(settings);
 }
 const routes=routeChoices();
 if(!routes.length){body.append(el('p','','Choose at least one city or enable Anywhere in Europe first.'));showModal('Travelpayouts search',body);return}
 const route=el('select');fill(route,routes.map((r,i)=>[String(i),r.map(c=>c.name).join(' → ')]));
 const end=el('select');fill(end,[[$('origin').value,airportName($('origin').value)],...returnChecks.filter(i=>i.checked&&i.value!==$('origin').value).map(i=>[i.value,airportName(i.value)])]);
 const departure=el('input');departure.type='date';departure.min=today;departure.max=addDays(today,FREE_DAYS);
 departure.value=dateMode==='exact'?$('date').value:addDays(today,7);
 const back=el('input');back.type='date';back.min=today;back.max=addDays(today,FREE_DAYS);
 const nights=type==='day'?0:dateMode==='flex'?+$('minNights').value:type==='weekend'?1:2;
 back.value=dateMode==='exact'&&type!=='day'?$('returnDate').value:addDays(departure.value,nights);
 const fields=el('div','partner-fields');
 fields.append(partnerField('Destination route',route),partnerField('Return UK airport',end),partnerField('Departure date',departure));
 if(type!=='day')fields.append(partnerField('Return date',back));
 body.append(fields);
 const output=el('div','partner-output');output.setAttribute('aria-live','polite');body.append(output);
 let activeBase=whiteLabelUrl||savedTravelpayoutsUrl();
 function refresh(){
  output.replaceChildren();
  if(!activeBase){output.append(el('p','',travelpayoutsWidget?'Use the embedded partner search below.':local?'Save your White Label address to create booking search links.':'Flight search is being set up. Please check back soon.'));return}
  const depart=departure.value,ret=type==='day'?depart:back.value;
  const n=daysBetween(depart,ret);
  const min=type==='day'?0:dateMode==='flex'?+$('minNights').value:type==='weekend'?1:2;
  const max=type==='day'?0:dateMode==='flex'?+$('maxNights').value:type==='weekend'?3:10;
  const stops=routes[+route.value];
  if(!depart||!ret||depart<today||ret>addDays(today,FREE_DAYS)||!Number.isFinite(n)||n<min||n>max||stops.length>n+1){
   output.append(el('p','','Choose dates within the next 14 days and the selected trip length, allowing enough nights for your cities.'));return;
  }
  try{
   const origin=$('origin').value,finish=end.value,adults=+$('people').value;
   const actions=el('div','actions');
   if(stops.length===1&&origin===finish){
    actions.append(link('Search '+stops[0].name+' flights ↗',travelpayoutsUrl(activeBase,origin,stops[0].id,depart,ret,adults)));
   }else{
    const codes=[origin,...stops.map(c=>c.id),finish];
    for(let i=0;i<codes.length-1;i++){
     const offset=i===stops.length?n:Math.max(i,Math.floor(n*i/stops.length));
     const date=addDays(depart,offset);
     actions.append(link(codes[i]+' → '+codes[i+1]+' · '+dayLabel(date)+' ↗',travelpayoutsUrl(activeBase,codes[i],codes[i+1],date,null,adults)));
    }
   }
   output.append(actions,el('p','pref-note','Verify dates, prices, transfers and time in the city on the partner site. Multi-leg links search each flight separately.'));
  }catch(error){output.append(el('p','',error.message))}
 }
 if(save)save.onclick=()=>{
  try{
   activeBase=travelpayoutsBase(base.value.trim());
   try{localStorage.setItem(travelpayoutsStorage,activeBase)}catch{}
   base.value=activeBase;status.textContent='Address saved in this browser.';refresh();
  }catch{status.textContent='Enter a valid public HTTPS White Label address.'}
 };
 departure.onchange=()=>{
  if(type==='day')back.value=departure.value;
  else if(departure.value)back.value=addDays(departure.value,nights);
  refresh();
 };
 [route,end,back].forEach(control=>control.onchange=refresh);
 if(travelpayoutsWidget){
  const widget=el('a','partner-widget-link','Open embedded partner search ↗');widget.href='/travelpayouts';widget.target='_blank';widget.rel='noopener noreferrer';body.append(widget);
 }
 refresh();showModal('Travelpayouts search',body);
}

