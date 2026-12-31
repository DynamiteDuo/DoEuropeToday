const $=id=>document.getElementById(id);
let type='day', current=[], saved=[], previewMode=false, configured=false, bookingConfigured=false, bookingSandbox=false, travelpayoutsWidget=false, liveState=null, busy=false;
try { saved=JSON.parse(localStorage.getItem('det-saved')||'[]'); if(!Array.isArray(saved)) saved=[]; } catch {}
function option(value,label){const o=document.createElement('option');o.value=value;o.textContent=label;return o}
function fill(el,items){items.forEach(([v,l])=>el.append(option(v,l)))}
fill($('origin'),airports);
fill($('destination'),[['any','Anywhere in Europe · cheapest'],...cities.map(c=>[c.id,c.name])]);
const cityChecks=[];
for(const c of cities){
 const label=el('label','airport-check'),input=el('input');input.type='checkbox';input.value=c.id;
 label.append(input,el('span','',c.name));$('multiCities').append(label);cityChecks.push(input);
}
const returnChecks=[];
for(const [id,name] of airports){
 const label=el('label','airport-check');
 const input=el('input');input.type='checkbox';input.value=id;
 label.append(input,el('span','',name+' ('+id+')'));
 $('returnAirports').append(label);returnChecks.push(input);
 input.onchange=updateReturnSummary;
}
function updateReturnSummary(){
 const origin=$('origin').value;
 returnChecks.forEach(input=>{input.disabled=input.value===origin;if(input.disabled)input.checked=false;input.parentElement?.classList.toggle('current-airport',input.disabled)});
 const n=returnChecks.filter(i=>i.checked).length;
 $('returnSummary').textContent=n?'Same + '+n+' other '+(n===1?'airport':'airports'):'Same as departure';
}
$('origin').onchange=updateReturnSummary;updateReturnSummary();
function dateString(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function addDays(s,n){const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return dateString(d)}
const today=dateString(new Date());
const FREE_DAYS=14;
$('date').min=today;$('date').value=addDays(today,7);
$('returnDate').value=addDays(today,9);
let dateMode='flex';
function updateDateControls(){
 const minDays=type==='day'?0:type==='weekend'?1:2;
 const maxDays=type==='day'?0:type==='weekend'?3:10;
 $('lengthOptions').hidden=type==='day'||dateMode==='exact';
 $('date').required=dateMode==='exact';
 $('returnDate').required=dateMode==='exact'&&type!=='day';
 $('returnDate').disabled=type==='day';
 $('returnDateField').hidden=type==='day';
 const departure=$('date').value||today;
 $('returnDate').min=addDays(departure,minDays);
 $('returnDate').max=addDays(departure,maxDays);
 if(type==='day'||$('returnDate').value<$('returnDate').min)$('returnDate').value=$('returnDate').min;
 if(type!=='day'&&$('returnDate').value>$('returnDate').max)$('returnDate').value=$('returnDate').max;
 $('exactDates').hidden=dateMode!=='exact';
 $('flexNote').hidden=dateMode!=='flex';
 $('flexNote').textContent=(type==='day'?'Same-day returns. ':'')+'Search from '+dayLabel(today)+' to '+dayLabel(addDays(today,FREE_DAYS))+'.';
}
document.querySelectorAll('[name="dateMode"]').forEach(r=>r.onchange=()=>{dateMode=r.value;updateDateControls()});
$('date').onchange=updateDateControls;
updateDateControls();
function connectRange(lowId,highId,rangeId,refresh){
 const low=$(lowId),high=$(highId),range=$(rangeId);
 function paint(changed){
  if(+low.value>+high.value){if(changed===low)high.value=low.value;else low.value=high.value}
  const min=+low.min,max=+low.max;
  range.style.setProperty('--lo',100*(+low.value-min)/(max-min)+'%');
  range.style.setProperty('--hi',100*(+high.value-min)/(max-min)+'%');
  refresh();
 }
 low.oninput=()=>paint(low);high.oninput=()=>paint(high);paint();return paint;
}
const paintNights=connectRange('minNights','maxNights','nightsRange',()=>{
 const lo=+$('minNights').value,hi=+$('maxNights').value;
 $('nightsSummary').textContent=lo===hi?lo+' '+(lo===1?'night':'nights'):lo+'–'+hi+' nights';
 updateDateControls();
});
const lengthSettings={weekend:[1,3,1,3],multi:[2,10,2,4]};
function updateLengthControls(){
 $('lengthOptions').hidden=type==='day';
 if(type==='day'){updateDateControls();return}
 const [min,max,lo,hi]=lengthSettings[type];
 for(const id of ['minNights','maxNights']){$(id).min=min;$(id).max=max}
 $('minNights').value=lo;$('maxNights').value=hi;
 $('lengthMin').textContent=min+' '+(min===1?'night':'nights');
 $('lengthMax').textContent=max+' nights';paintNights();
}
function dayLabel(s){return new Date(s+'T12:00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})}
function airportName(id){return airports.find(a=>a[0]===id)?.[1]||id}
function city(id){return cities.find(c=>c.id===id)}
const partsCache=new Map(), instantCache=new Map(), formatters=new Map();
function localParts(ms,zone){
 const key=zone+'|'+ms;if(partsCache.has(key))return partsCache.get(key);
 if(!formatters.has(zone))formatters.set(zone,new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}));
 const parts=Object.fromEntries(formatters.get(zone).formatToParts(ms).map(p=>[p.type,p.value]));
 partsCache.set(key,parts);return parts;
}
function localInstant(date,mins,zone){
 const cacheKey=zone+'|'+date+'|'+mins;if(instantCache.has(cacheKey))return instantCache.get(cacheKey);
 const [y,m,d]=date.split('-').map(Number);
 const target=Date.UTC(y,m-1,d,Math.floor(mins/60),mins%60);
 let guess=target;
 for(let i=0;i<3;i++){const p=localParts(guess,zone);const shown=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute);guess+=target-shown}
 instantCache.set(cacheKey,guess);return guess;
}
function timeAt(ms,zone){return new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(ms)}
const UK='Europe/London', minute=60000;
function duration(m){return Math.floor(m/60)+'h'+(m%60?' '+m%60+'m':'')}
const coordinates={AMS:[52.37,4.90],CDG:[48.86,2.35],BER:[52.52,13.40],BCN:[41.39,2.17],DUB:[53.35,-6.26],AGP:[36.72,-4.42],BRU:[50.85,4.35]};
function distance(a,b){return (a[0]-b[0])**2+((a[1]-b[1])*.65)**2}
function orderCities(list){
 const remaining=[...list],ordered=[];let point=[52,-1];
 while(remaining.length){
  remaining.sort((a,b)=>distance(coordinates[a.id],point)-distance(coordinates[b.id],point));
  const next=remaining.shift();ordered.push(next);point=coordinates[next.id];
 }
 return ordered;
}
function routeChoices(){
 if(type!=='multi'){
  const selected=$('destination').value;
  return (selected==='any'?cities:[city(selected)]).filter(Boolean).map(c=>[c]);
 }
 const required=cityChecks.filter(i=>i.checked).map(i=>city(i.value));
 const anywhere=$('multiAnywhere').checked;
 if(!anywhere)return required.length?[orderCities(required)]:[];
 if(required.length>=2)return [orderCities(required)];
 const routes=[];
 for(const a of cities)for(const b of cities){
  if(a===b)continue;
  if(required.length&&!([a,b].includes(required[0])))continue;
  routes.push([a,b]);
 }
 return routes;
}
function daysBetween(a,b){return Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/86400000)}
function daytime(start,end,zone){
 if(end<=start)return 0;
 let total=0;
 const first=localParts(start,zone);
 let day=first.year+'-'+first.month+'-'+first.day;
 for(let i=0;i<=FREE_DAYS+1;i++,day=addDays(day,1)){
  const open=localInstant(day,540,zone),close=localInstant(day,1260,zone);
  total+=Math.max(0,Math.min(end,close)-Math.max(start,open))/minute;
  if(close>=end)break;
 }
 return Math.round(total);
}
function makeTrips(){
 const routes=routeChoices(),trips=[];
 const lower=type==='day'?0:dateMode==='exact'?(type==='weekend'?1:2):+$('minNights').value;
 const upper=type==='day'?0:dateMode==='exact'?(type==='weekend'?3:10):+$('maxNights').value;
 const origin=$('origin').value;
 const ends=[origin,...returnChecks.filter(i=>i.checked&&i.value!==origin).map(i=>i.value)];
 const people=+$('people').value,home=$('home').value.trim(),minimum=+$('minHours').value*60;
 const limit=addDays(today,FREE_DAYS);
 function generate(date,returnDate){
  if(!date||!returnDate||date<today||returnDate>limit)return;
  const nights=daysBetween(date,returnDate);
  if(nights<lower||nights>upper)return;
  for(const stops of routes){
   if(type==='multi'&&stops.length>nights+1)continue;
   for(let variant=0;variant<2;variant++){
    const depart=localInstant(date,370+variant*65,UK);
    if(depart<Date.now()+120*minute)continue;
    const first=stops[0],last=stops[stops.length-1];
    const flight=first.flight+(origin==='STN'||origin==='LTN'||origin==='LGW'?0:10);
    const land=depart+flight*minute;
    const cityIn=land+(35+first.transfer)*minute;
    const returnFlight=localInstant(returnDate,1210+variant*35,last.zone);
    const leaveCity=returnFlight-(120+last.transfer)*minute;
    const ukLand=returnFlight+(last.flight+10)*minute;
    const stays=[],onward=[];
    let arrival=cityIn,valid=true;
    for(let i=0;i<stops.length;i++){
     const c=stops[i];
     const offset=i===0?0:Math.max(i,Math.floor(nights*i/stops.length));
     const stayDate=addDays(date,offset);
     let leave=leaveCity;
     if(i<stops.length-1){
      const next=stops[i+1];
      const nextOffset=Math.max(i+1,Math.floor(nights*(i+1)/stops.length));
      const nextDate=addDays(date,nextOffset);
      const departure=localInstant(nextDate,720,c.zone);
      const arrivalFlight=departure+120*minute;
      leave=departure-(120+c.transfer)*minute;
      const nextIn=arrivalFlight+(35+next.transfer)*minute;
      onward.push({from:c,to:next,date:nextDate,depart:departure,land:arrivalFlight,leave,cityIn:nextIn,airline:['easyJet','Ryanair','British Airways'][(cities.indexOf(c)+i)%3]});
     }
     if(leave<=arrival){valid=false;break}
     stays.push({city:c,arrive:arrival,leave,date:stayDate});
     if(i<onward.length)arrival=onward[i].cityIn;
    }
    if(!valid)continue;
    const firstMinutes=type==='day'?(leaveCity-cityIn)/minute:stays.reduce((sum,stay)=>sum+daytime(stay.arrive,stay.leave,stay.city.zone),0);
    if(type==='day'&&firstMinutes<minimum)continue;
    for(const end of ends){
     const adjustment=end===origin?0:((airports.findIndex(a=>a[0]===end)%5)-3)*4;
     const price=(stops.reduce((sum,c)=>sum+c.price,0)+20*(stops.length-1)+variant*17+(Number(date.slice(-2))*7%19)+(origin==='STN'?0:12)+adjustment)*people;
     const key=[type,origin,stops.map(c=>c.id).join(','),end,date,returnDate,variant,people,home].join('|');
     const carriers=['easyJet','Ryanair','British Airways'];
     const airline=carriers[(airports.findIndex(a=>a[0]===origin)+cities.indexOf(first)+variant)%carriers.length];
     const returnAirline=carriers[(airports.findIndex(a=>a[0]===end)+cities.indexOf(last)+variant+1)%carriers.length];
     trips.push({key,type,origin,end,date,returnDate,people,c:first,next:stops[1]||first,finalCity:last,stops,stays,onward,depart,land,cityIn,leaveCity,returnFlight,ukLand,firstMinutes,price,flight,variant,home,airline,returnAirline,nights});
    }
   }
  }
 }
 if(dateMode==='exact'){
  generate($('date').value,type==='day'?$('date').value:$('returnDate').value);
 }else{
  for(let offset=0;offset<=FREE_DAYS;offset++){
   for(let n=lower;n<=upper&&offset+n<=FREE_DAYS;n++){
    generate(addDays(today,offset),addDays(today,offset+n));
   }
  }
 }
 return trips;
}
function title(t){return (t.stops||[t.c,t.next].filter((c,i)=>i===0||t.type==='multi')).map(c=>c.name).join(' → ')}
function saveTrip(t){const i=saved.findIndex(s=>s.key===t.key);if(i>=0)saved.splice(i,1);else saved.push(t);try{localStorage.setItem('det-saved',JSON.stringify(saved))}catch{} updateCount()}
function updateCount(){$('savedCount').textContent=saved.length}
function flightLink(from,to,date,people){
 const q='Flights from '+from+' to '+to+' on '+date+' for '+people+' adult'+(people===1?'':'s');
 return 'https://www.google.com/travel/flights?q='+encodeURIComponent(q);
}
function mapLink(from,to){return 'https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(from)+'&destination='+encodeURIComponent(to)+'&travelmode=transit'}
function link(label,url){const a=document.createElement('a');a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function details(t,container){
 const panel=el('div','trip-expanded');
 panel.append(el('strong','','Door-to-door breakdown'));
 const timeline=el('div','timeline');
 function step(label,desc){const s=el('div','step');s.append(el('b','',label),el('span','',desc));timeline.append(s)}
 step(timeAt(t.depart,UK),'Flight departs '+airportName(t.origin)+' · allow time to reach the airport and check in');
 step(timeAt(t.land,t.c.zone),'Arrive at '+t.c.airport+' · allow 35 min for arrival formalities');
 for(let i=0;i<t.stays.length;i++){
  const stay=t.stays[i],c=stay.city;
  step(timeAt(stay.arrive,c.zone),dayLabel(stay.date)+' · Estimated arrival in '+c.name+' city centre');
  if(i<t.onward.length){
   const leg=t.onward[i];
   step(timeAt(leg.leave,c.zone),dayLabel(leg.date)+' · Leave '+c.name+' for the airport');
   step(timeAt(leg.depart,c.zone),'Flight to '+leg.to.name);
   step(timeAt(leg.land,leg.to.zone),'Arrive at '+leg.to.airport);
  }
 }
 step(timeAt(t.leaveCity,t.finalCity.zone),'Leave '+t.finalCity.name+' for the airport · includes 120 min check-in buffer');
 step(timeAt(t.returnFlight,t.finalCity.zone),'Return flight to '+airportName(t.end));
 step(timeAt(t.ukLand,UK),'Estimated UK arrival · '+dayLabel(t.returnDate));
 panel.append(timeline);
 for(const c of t.stops)panel.append(el('strong','','Ideas in '+c.name),el('p','route',c.ideas.join('  ·  ')));
 const actions=el('div','actions');
 if(t.live){
  t.bookingLinks.forEach((item,i)=>actions.append(link('Book with '+item.agent+(t.bookingLinks.length>1?' · ticket '+(i+1):'')+' ↗',item.url)));
 }else if(t.type!=='multi'&&t.end===t.origin){
  const q='Return flights '+t.origin+' to '+t.c.id+' departing '+t.date+' returning '+t.returnDate+' '+t.people+' adults';
  actions.append(link('Find flights · Google Flights ↗','https://www.google.com/travel/flights?hl=en&gl=uk&q='+encodeURIComponent(q)));
 }else{
  actions.append(link('Search outbound flight ↗',flightLink(t.origin,t.c.id,t.date,t.people)));
  for(const leg of t.onward)actions.append(link(leg.from.name+' → '+leg.to.name+' flights ↗',flightLink(leg.from.id,leg.to.id,leg.date,t.people)));
  actions.append(link('Search return flight ↗',flightLink(t.finalCity.id,t.end,t.returnDate,t.people)));
 }
 if(t.home)actions.append(link('Home to departure airport ↗',mapLink(t.home,airportName(t.origin)+' airport')));
 for(const c of t.stops)actions.append(link(c.name+' airport to city ↗',mapLink(c.airport+' airport',c.name+' city centre')));
 actions.append(link('City to return airport ↗',mapLink(t.finalCity.name+' city centre',t.finalCity.airport+' airport')));
 if(t.end!==t.origin){
  panel.append(el('p','route',t.live?'UK onward travel is separate and excluded from the flight fare.':'UK onward travel is separate and excluded from the sample fare.'));
  actions.append(link('UK onward flight search ↗',flightLink(t.end,t.origin,t.returnDate,t.people)));
  actions.append(link('Compare UK ground travel ↗',mapLink(airportName(t.end)+' airport',airportName(t.origin)+' airport')));
 }
 const save=el('button','',saved.some(s=>s.key===t.key)?'Remove saved':'♡ Save trip');
 save.onclick=()=>{saveTrip(t);save.textContent=saved.some(s=>s.key===t.key)?'Remove saved':'♡ Save trip'};
 actions.append(save);panel.append(actions,el('p','route',t.live?'Flight prices and times are from Skyscanner. Airport transfer times are estimates. Confirm the final fare with the booking partner.':'Partner searches may require you to confirm dates, airports and fares. Transfers and flight availability are illustrative.'));
 if(t.live&&t.bookingLinks.length>1)panel.append(el('p','route','This journey requires separate bookings. Check every ticket is available before booking.'));
 const choose=el('button','details','Choose trip & find hotels ↓'),hotelArea=el('div','hotel-area');hotelArea.hidden=true;
 choose.onclick=()=>{
  if(hotelArea.hidden){hotelArea.replaceChildren();hotelArea.append(hotelPlanner(t))}
  hotelArea.hidden=!hotelArea.hidden;choose.textContent=hotelArea.hidden?'Choose trip & find hotels ↓':'Close hotel options ↑';
 };
 panel.append(choose,hotelArea);
 const direct=el('p','route','Airline websites (search again for your route) · ');
 direct.append(link('Ryanair ↗','https://www.ryanair.com/gb/en/flights'),document.createTextNode(' · '),link('easyJet ↗','https://www.easyjet.com/en/home.html'));
 if(!t.live)panel.append(direct);
 const credits=el('p','route','Image credits · ');
 for(const c of t.stops){
  const m=cityMedia[c.id];credits.append(link(c.name+' · '+m.author,m.source),document.createTextNode(' · '),link('Licence',m.license),document.createTextNode(' · '));
 }
 credits.append(el('span','','Photos cropped to fit; fallback illustrations by DoEuropeToday.'));panel.append(credits);
 const logoCredits=el('p','route','Airline logo sources · ');
 for(const name of new Set([t.airline,...t.onward.map(leg=>leg.airline),t.returnAirline]))if(airlineMedia[name])logoCredits.append(link(name,airlineMedia[name].source),document.createTextNode(' · '));
 if(!t.live&&logoCredits.childNodes.length>1)panel.append(logoCredits);container.append(panel);
}
function hotelPlanner(t){
 const box=el('section','hotel-planner');
 box.append(el('h3','','Find a place to stay'),el('p','route','Choose a city and dates for accommodation. Hotels are optional for day trips.'));
 const fields=el('div','hotel-fields');
 function field(label,input){const wrap=el('label','field');wrap.append(el('span','',label),input);fields.append(wrap)}
 const place=el('select');fill(place,t.stops.map(c=>[c.id,c.name]));
 const checkin=el('input');checkin.type='date';checkin.min=today;
 const checkout=el('input');checkout.type='date';
 const rooms=el('select');fill(rooms,Array.from({length:t.people},(_,i)=>[String(i+1),String(i+1)+' '+(i===0?'room':'rooms')]));
 function setDates(){
  const i=t.stops.findIndex(c=>c.id===place.value);
  checkin.value=t.stays[i].date;
  checkout.value=i<t.stops.length-1?t.stays[i+1].date:t.returnDate;
  if(checkout.value<=checkin.value)checkout.value=addDays(checkin.value,1);
  checkout.min=addDays(checkin.value,1);
 }
 setDates();
 field('City',place);field('Check-in',checkin);field('Check-out',checkout);field('Rooms',rooms);
 box.append(fields);
 const actions=el('div','actions'),search=link('Search on Booking.com ↗','#');
 const results=el('div','hotel-results');let version=0;
 const liveButton=el('button','details','Find available hotels');
 function update(){
  const c=city(place.value);
  version++;results.replaceChildren();liveButton.disabled=false;
  const valid=checkin.value&&checkout.value&&checkin.value>=today&&checkout.value>checkin.value;
  liveButton.disabled=!valid;
  if(!valid){search.removeAttribute('href');return}
  const params=new URLSearchParams({ss:c.name,checkin:checkin.value,checkout:checkout.value,group_adults:String(t.people),no_rooms:rooms.value,group_children:'0'});
  search.href='https://www.booking.com/searchresults.html?'+params.toString();
 }
 place.onchange=()=>{setDates();update();updateDirections()};
 checkin.onchange=()=>{if(checkin.value){checkout.min=addDays(checkin.value,1);if(checkout.value<checkout.min)checkout.value=checkout.min}update()};
 checkout.onchange=update;rooms.onchange=update;
 const hotel=el('input');hotel.type='text';hotel.placeholder='Hotel name or address';
 const hotelLabel=el('label','field');hotelLabel.append(el('span','','Selected hotel (optional)'),hotel);
 const directions=link('Airport to hotel directions ↗','#');directions.hidden=true;
 function updateDirections(){
  const c=city(place.value);directions.hidden=!hotel.value.trim();
  if(!directions.hidden)directions.href=mapLink(c.airport+' airport',hotel.value.trim());
 }
 hotel.oninput=updateDirections;
 async function find(page,requestVersion,query){
  liveButton.disabled=true;
  if(!page)results.replaceChildren(el('p','route',bookingSandbox?'Searching Booking.com sandbox…':'Searching Booking.com…'));
  try{
   const response=await fetch('/api/hotels/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...query,...(page?{page}:{})})});
   const data=await response.json();if(!response.ok)throw Error(data.error||'Hotel search failed.');
   if(requestVersion!==version)return;
   if(!page)results.replaceChildren();else results.querySelector('.hotel-more')?.remove();
   if(data.sandbox)results.append(el('p','route','Booking.com sandbox · test properties only'));
   if(!data.hotels.length&&!page)results.append(el('p','route','No available properties returned for these dates.'));
   for(const h of data.hotels){
    const card=el('article','hotel-result');
    if(h.photo){const img=el('img','hotel-photo');img.src=h.photo;img.alt=h.name;img.loading='lazy';img.onerror=()=>img.hidden=true;card.append(img)}
    const info=el('div','hotel-result-info');info.append(el('strong','',h.name));
    if(h.address)info.append(el('p','route',h.address));
    if(h.rating!==null)info.append(el('p','route',h.rating+' / 10 guest score'));
    const money=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(n);
    info.append(el('p','hotel-price',money(h.price)+' · '+(bookingSandbox?'test price':'display price for stay')));
    if(h.total!==null&&h.total!==h.price)info.append(el('p','route','Estimated total including additional charges '+money(h.total)));
    const buttons=el('div','actions'),select=el('button','','Use for directions');
    select.onclick=()=>{hotel.value=[h.name,h.address,city(place.value).name].filter(Boolean).join(', ');updateDirections();hotelLabel.scrollIntoView({block:'nearest',behavior:'smooth'})};
    buttons.append(link('View on Booking.com ↗',h.url),select);info.append(buttons);card.append(info);results.append(card);
   }
   if(data.nextPage){
    const more=el('button','details hotel-more','More hotels');
    more.onclick=()=>{more.disabled=true;find(data.nextPage,requestVersion,query)};results.append(more);
   }
  }catch(error){
   if(requestVersion===version){results.append(el('p','hotel-error',error.message));const more=results.querySelector('.hotel-more');if(more)more.disabled=false}
  }finally{if(requestVersion===version)liveButton.disabled=false}
 }
 liveButton.onclick=()=>{
  const query={city:place.value,checkin:checkin.value,checkout:checkout.value,adults:t.people,rooms:+rooms.value};
  find(null,++version,query);
 };
 if(bookingConfigured)actions.append(liveButton);
 actions.append(search);update();
 if(!bookingConfigured)box.append(el('p','route','Live hotel prices require Booking.com Demand API partner access. The link opens a Booking.com search.'));
 else if(bookingSandbox)box.append(el('p','route','Booking.com sandbox is enabled. Results are test properties.'));
 box.append(actions,results,hotelLabel);
 const maps=el('div','actions');maps.append(directions);box.append(maps);
 box.append(el('p','route','City-time estimates still use city-centre transfers. Check the hotel journey before booking.'));
 return box;
}
function destinationPhoto(c){
 const media=cityMedia[c.id],img=el('img');
 img.alt=c.name;img.loading='lazy';img.src=media.src;
 img.onerror=()=>{if(!img.dataset.fallback){img.dataset.fallback='true';img.src=media.fallback;img.alt=c.name+' illustration'}};
 return img;
}
function flightLine(label,airline,departure,arrival,fromZone,toZone,logoUrl,stops=0){
 const line=el('div','flight-line'),media=airlineMedia[airline];
 const logo=el('img','airline-logo');logo.alt='';
 const image=logoUrl||media?.src;if(image)logo.src=image;else logo.hidden=true;
 const fallback=el('span','airline-fallback',airline);fallback.dataset.airline=airline;fallback.hidden=Boolean(image);
 logo.onerror=()=>{logo.hidden=true;fallback.hidden=false};
 const dep=localParts(departure,fromZone),arr=localParts(arrival,toZone);
 const depDate=dep.year+'-'+dep.month+'-'+dep.day,arrDate=arr.year+'-'+arr.month+'-'+arr.day;
 const times=timeAt(departure,fromZone)+' → '+timeAt(arrival,toZone);
 const dates=dayLabel(depDate)+(arrDate!==depDate?' → '+dayLabel(arrDate):'');
 line.append(el('span','flight-label',label),logo,fallback,el('span','flight-airline',airline),el('b','',times),el('span','flight-date',dates));
 if(stops>0)line.append(el('span','flight-meta',stops+' '+(stops===1?'stop':'stops')));
 const departureMinutes=Number(dep.hour)*60+Number(dep.minute);
 const warning=departureMinutes<7*60?'Early flight':departureMinutes>23*60?'Late flight':null;
 if(warning){
  const badge=el('span','flight-warning','⚠ '+warning);
  badge.title=warning==='Early flight'?'Departs before 07:00 local time':'Departs after 23:00 local time';
  line.append(badge);
 }
 return line;
}
function routeHeading(t){
 const heading=el('h3','route-heading');
 const arrow=()=>el('span','route-arrow','→');
 heading.append(el('span','uk-airport',airportName(t.origin)),arrow());
 t.stops.forEach((c,i)=>{if(i)heading.append(arrow());heading.append(el('span','visited-city',c.name))});
 heading.append(arrow(),el('span','uk-airport',airportName(t.end)));
 return heading;
}
function render(){
 const list=$('results');list.replaceChildren();
 const sorted=[...current].sort((a,b)=>$('sort').value==='time'?b.firstMinutes-a.firstMinutes:a.price-b.price);
 if(!sorted.length){list.append(el('div','empty',previewMode?'No example routes match these choices.':'No matching live flights found in the routes searched so far.'));appendLiveMore(list);return}
 for(const t of sorted.slice(0,visibleCount)){
  const card=el('article','trip'), main=el('div','trip-main');
  const tile=el('div','city-tile photo-tile');tile.append(destinationPhoto(t.c));
  if(t.stops.length>1)tile.append(destinationPhoto(t.stops[1]));
  if(t.stops.length>2)tile.append(el('span','photo-count','+'+(t.stops.length-2)));
  const info=el('div');
  const codes=[t.origin,...t.stops.map(c=>c.id),t.end].join(' → ');
  info.append(routeHeading(t),el('div','route',codes+' · '+dayLabel(t.date)),el('span','tag',t.type==='day'?'Day trip':t.type==='weekend'?t.nights+'-night break':'Multi-leg · '+t.nights+' nights'));
  info.append(flightLine('Out',t.airline,t.depart,t.land,UK,t.c.zone,t.airlineLogo,t.flightStops?.[0]));
  t.onward.forEach((leg,i)=>info.append(flightLine('Leg '+(i+2),leg.airline,leg.depart,leg.land,leg.from.zone,leg.to.zone,leg.logo,leg.stops)));
  info.append(flightLine('Return',t.returnAirline,t.returnFlight,t.ukLand,t.finalCity.zone,UK,t.returnLogo,t.flightStops?.at(-1)));
  info.append(el('div','flight-meta',t.live?'Local times · Skyscanner':'Local times · Sample flights')); 
  main.append(tile,info);
  const time=el('div','timebox');time.append(el('strong','',duration(t.firstMinutes)),el('small','',t.type==='day'?'in '+t.c.name:'estimated city time'));
  const price=el('div','pricebox');price.append(el('strong','','£'+Number(t.price).toLocaleString('en-GB',{minimumFractionDigits:t.live?2:0,maximumFractionDigits:2})),el('small','',t.live?' flights total':' flights total · sample'),el('div','flight-meta','£'+(t.price/t.people).toFixed(t.live?2:0)+' / person'));
  const button=el('button','details','View trip ↓');button.setAttribute('aria-expanded','false');
  button.onclick=()=>{const old=card.querySelector('.trip-expanded');if(old){old.remove();button.textContent='View trip ↓';button.setAttribute('aria-expanded','false')}else{details(t,card);button.textContent='Close trip ↑';button.setAttribute('aria-expanded','true')}};
  price.append(el('br'),button);card.append(main,time,price);list.append(card);
 }
 if(sorted.length>visibleCount){
  const more=el('button','details more-results','Show more trips ('+(sorted.length-visibleCount)+' remaining)');
  more.onclick=()=>{visibleCount+=14;render()};list.append(more);
 }else appendLiveMore(list);
}
function appendLiveMore(list){
 if(!previewMode&&liveState?.hasMore){const b=el('button','details more-results','Search more routes');b.disabled=busy;b.onclick=loadLiveBatch;list.append(b)}
}
function showModal(title,content){$('modalTitle').textContent=title;$('modalBody').replaceChildren(content);$('modal').showModal()}
function paragraph(s){return el('p','',s)}
function panel(which){
 if(which==='explore'){window.scrollTo({top:0,behavior:'smooth'});return}
 const body=el('div');
 if(which==='how'){
  body.append(paragraph('Choose a trip type, UK departure airport and date. Compare estimated time in the city after arrival transfers and the return airport buffer.'),paragraph('Open a trip to see the breakdown, city ideas and links to search with travel partners. Confirm schedules and prices with the provider before booking.'));
  showModal('How it works',body);
 }else if(which==='pricing'){
  body.append(paragraph('Free · Search trips departing within 14 days.'),paragraph('Premium · Planned monthly subscription for searches further ahead. Pricing and payments are not available in this prototype.'));
  showModal('Simple plans',body);
 }else if(which==='saved'){
  if(!saved.length) body.append(paragraph('No saved trips yet. Open a trip and select Save trip to keep it on this device.'));
  else saved.forEach(t=>{const row=el('div','step');row.append(el('b','','£'+t.price),el('span','',title(t)+' · '+dayLabel(t.date)));const b=el('button','details','Remove');b.onclick=()=>{saveTrip(t);$('modal').close();panel('saved')};row.append(b);body.append(row)});
  showModal('Saved trips',body);
 }
}
document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>panel(b.dataset.panel));
$('closeModal').onclick=()=>$('modal').close();
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{
 type=b.dataset.type;
 document.querySelectorAll('.tab').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-selected',String(x===b))});
 $('multiFields').hidden=type!=='multi';$('destinationField').hidden=type==='multi';
 updateLengthControls();
});
$('searchForm').onsubmit=async e=>{
 e.preventDefault();
 if(type==='multi'&&cityChecks.filter(i=>i.checked).length>(dateMode==='exact'?daysBetween($('date').value,$('returnDate').value):+$('maxNights').value)+1){showModal('Check your trip length',paragraph('Increase the maximum nights to allow enough time for the cities you selected.'));return}
 if(type==='multi'&&!$('multiAnywhere').checked&&!cityChecks.some(i=>i.checked)){showModal('Choose places to include',paragraph('Select at least one city or turn on Anywhere in Europe.'));return}
 if(dateMode==='exact'&&($('date').value<today||(type!=='day'&&$('returnDate').value<$('date').value)))return;
 if(type!=='day'&&dateMode==='exact'){const n=daysBetween($('date').value,$('returnDate').value);const min=type==='weekend'?1:2,max=type==='weekend'?3:10;if(n<min||n>max){showModal('Check your trip length',paragraph('Choose dates between '+min+' and '+max+' nights apart.'));return}}
 if(dateMode==='exact'&&($('date').value>addDays(today,FREE_DAYS)||$('returnDate').value>addDays(today,FREE_DAYS))){
  const body=el('div');body.append(paragraph('Searches beyond 14 days are planned for Premium. Choose a date within the next 14 days to continue in this prototype.'));
  showModal('Premium search',body);return;
 }
 $('resultTitle').textContent=type==='day'?'Day trip options':type==='weekend'?'Weekend options':'Multi-leg options';
 const range=dateMode==='flex'?'Next 14 days':dayLabel($('date').value)+' – '+dayLabel(type==='day'?$('date').value:$('returnDate').value);
 $('resultSubtitle').textContent='Routes from '+airportName($('origin').value)+' · '+range;
 if(previewMode){visibleCount=14;current=makeTrips();render();note('Sample preview · Flights, prices and airlines are illustrative.'+(bookingConfigured?' Hotel search is available in trip details.':''));return}
 if(!configured){showModal('Connect Skyscanner',paragraph('Run the local app with an approved Skyscanner API key, or choose Explore sample trips.'));return}
 await startLiveSearch(readCriteria());
};
$('sort').onchange=()=>{visibleCount=14;render()};
updateCount();
function readCriteria(){
 return {type,origin:$('origin').value,returnAirports:returnChecks.filter(i=>i.checked).map(i=>i.value),
  destination:$('destination').value,cityIds:cityChecks.filter(i=>i.checked).map(i=>i.value),anywhere:$('multiAnywhere').checked,
  people:+$('people').value,minHours:+$('minHours').value,dateMode,date:$('date').value,
  returnDate:type==='day'?$('date').value:$('returnDate').value,
  minNights:type==='day'?0:+$('minNights').value,maxNights:type==='day'?0:+$('maxNights').value};
}
function note(text){$('connectionNote').textContent=text}
async function loadLiveBatch(){
 if(busy||!liveState?.hasMore)return;
 busy=true;$('searchButton').disabled=true;
 const state=liveState;
 try{
  for(let i=0;i<3&&state.hasMore;i++){
   note('Searching Skyscanner for flights matching your criteria…');
   const response=await fetch('/api/flights/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({criteria:state.criteria,offset:state.offset})});
   const data=await response.json();
   if(!response.ok)throw Error(data.error||'Live search could not be completed.');
   const found=data.results.map(t=>({...t,home:state.home}));
   const merged=new Map([...current,...found].map(t=>[t.key,t]));current=[...merged.values()];
   state.offset=data.nextOffset;state.hasMore=data.hasMore;
   if(current.length>=8)break;
  }
  note(current.length+' matching flight options found. '+(state.hasMore?'More routes remain to be searched.':'Search complete for the selected destinations and dates.'));
 }catch(error){
  note(error.message+' You can retry this search.');
 }finally{
  busy=false;$('searchButton').disabled=false;render();
 }
}
async function startLiveSearch(criteria){
 liveState={criteria,offset:0,hasMore:true,home:$('home').value.trim()};
 current=[];visibleCount=14;render();
 await loadLiveBatch();
}
async function checkConnection(){
 $('searchButton').disabled=true;
 try{
  if(location.protocol==='file:')throw Error('Local server required');
  const response=await fetch('/api/status');if(!response.ok)throw Error('Local server required');
  const data=await response.json();configured=Boolean(data.configured);bookingConfigured=Boolean(data.bookingConfigured);bookingSandbox=Boolean(data.bookingSandbox);travelpayoutsWidget=Boolean(data.travelpayoutsWidget);
 }catch{configured=false}
 if(configured){
  note('Skyscanner configured. Choose your criteria and select Find trips.');
  $('connectionActions').hidden=true;
  $('results').replaceChildren(el('div','empty','Choose your trip preferences to search live flights.'));
 }else{
  note(bookingConfigured?(bookingSandbox?'Booking.com sandbox configured. Explore sample trips to test hotel searches.':'Booking.com configured. Explore sample trips to search hotels while Skyscanner access is pending.'):'Live flights need approved Skyscanner partner access.');
  $('connectionActions').hidden=false;
  $('results').replaceChildren(el('div','empty','Connect Skyscanner to see live flight results, or explore the sample preview.'));
 }
 $('searchButton').disabled=false;
}
$('previewButton').onclick=()=>{
 previewMode=true;liveState=null;visibleCount=14;current=makeTrips();render();
 note('Sample preview · Flights, prices and airlines are illustrative.');
 $('connectionActions').hidden=true;
};

checkConnection();
