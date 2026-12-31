const {airports,cities}=require('./catalog.js');
const UK='Europe/London', MIN=60000, DAY=86400000;
const airportIds=new Set(airports.map(a=>a[0]));
const cityById=Object.fromEntries(cities.map(c=>[c.id,c]));
const coordinates={AMS:[52.37,4.90],CDG:[48.86,2.35],BER:[52.52,13.40],BCN:[41.39,2.17],DUB:[53.35,-6.26],AGP:[36.72,-4.42],BRU:[50.85,4.35]};
const formatters=new Map();
function parts(ms,zone){
 if(!formatters.has(zone))formatters.set(zone,new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}));
 return Object.fromEntries(formatters.get(zone).formatToParts(ms).map(p=>[p.type,p.value]));
}
function localDate(ms,zone){const p=parts(ms,zone);return p.year+'-'+p.month+'-'+p.day}
function addDays(s,n){return new Date(Date.parse(s+'T12:00:00Z')+n*DAY).toISOString().slice(0,10)}
function days(a,b){return Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/DAY)}
function instant(p,zone){
 if(!p||![p.year,p.month,p.day,p.hour,p.minute].every(Number.isInteger))return NaN;
 const target=Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second||0);
 let guess=target;
 for(let i=0;i<4;i++){const q=parts(guess,zone);guess+=target-Date.UTC(+q.year,+q.month-1,+q.day,+q.hour,+q.minute,p.second||0)}
 const q=parts(guess,zone);
 if(+q.year!==p.year||+q.month!==p.month||+q.day!==p.day||+q.hour!==p.hour||+q.minute!==p.minute)return NaN;
 return guess;
}
function atMinute(date,minute,zone){const [year,month,day]=date.split('-').map(Number);return instant({year,month,day,hour:Math.floor(minute/60),minute:minute%60},zone)}
function zone(id){return cityById[id]?.zone||UK}
function distance(a,b){return (a[0]-b[0])**2+((a[1]-b[1])*.65)**2}
function orderCities(list){
 const left=[...list],out=[];let point=[52,-1];
 while(left.length){left.sort((a,b)=>distance(coordinates[a.id],point)-distance(coordinates[b.id],point));const c=left.shift();out.push(c);point=coordinates[c.id]}
 return out;
}
function validDate(s){return typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s}
function validate(c,now=Date.now()){
 if(!c||!['day','weekend','multi'].includes(c.type)||!airportIds.has(c.origin))throw Error('Choose a valid trip type and UK airport.');
 if(!Number.isInteger(c.people)||c.people<1||c.people>4)throw Error('Choose 1–4 adults.');
 if(!['flex','exact'].includes(c.dateMode))throw Error('Choose flexible or exact dates.');
 if(!Array.isArray(c.returnAirports)||c.returnAirports.some(a=>!airportIds.has(a)))throw Error('Choose valid return airports.');
 if(!Array.isArray(c.cityIds)||c.cityIds.some(id=>!cityById[id])||new Set(c.cityIds).size!==c.cityIds.length)throw Error('Choose valid cities.');
 if(c.destination!=='any'&&!cityById[c.destination])throw Error('Choose a valid destination.');
 if(![3,5,7,9].includes(c.minHours))throw Error('Choose a valid minimum city time.');
 if(c.type!=='day'){
  const lo=c.type==='weekend'?1:2,hi=c.type==='weekend'?3:10;
  if(c.dateMode==='flex'&&(!Number.isInteger(c.minNights)||!Number.isInteger(c.maxNights)||c.minNights<lo||c.maxNights>hi||c.minNights>c.maxNights))throw Error('Choose a valid night range.');
  if(c.type==='multi'&&!c.anywhere&&!c.cityIds.length)throw Error('Select at least one city.');
 }
 if(c.dateMode==='exact'){
  if(!validDate(c.date)||!validDate(c.returnDate))throw Error('Choose valid dates.');
  const n=days(c.date,c.returnDate);
  if((c.type==='day'&&n!==0)||(c.type==='weekend'&&(n<1||n>3))||(c.type==='multi'&&(n<2||n>10)))throw Error('Dates do not fit the trip length.');
  const today=localDate(now,UK);
  if(c.date<today||c.returnDate>addDays(today,14))throw Error('Free searches must be within the next 14 days.');
 }
}
function routeChoices(c){
 if(c.type!=='multi')return (c.destination==='any'?cities:[cityById[c.destination]]).map(x=>[x]);
 const required=c.cityIds.map(id=>cityById[id]);
 if(!c.anywhere||required.length>=2)return required.length?[orderCities(required)]:[];
 const routes=[];
 for(const a of cities)for(const b of cities)if(a!==b&&(!required.length||[a,b].includes(required[0])))routes.push([a,b]);
 return routes;
}
function* plans(c,now=Date.now()){
 validate(c,now);
 const today=localDate(now,UK),limit=addDays(today,14),routes=routeChoices(c);
 const ends=[...new Set([c.origin,...c.returnAirports])];
 const lo=c.type==='day'?0:c.dateMode==='exact'?days(c.date,c.returnDate):c.minNights;
 const hi=c.type==='day'?0:c.dateMode==='exact'?lo:c.maxNights;
 const start=c.dateMode==='exact'?c.date:today;
 for(let date=start;date<=limit;date=addDays(date,1)){
  for(let n=lo;n<=hi;n++){
   const returnDate=addDays(date,n);
   if(returnDate>limit||(c.dateMode==='exact'&&returnDate!==c.returnDate))continue;
   for(const stops of routes){
    if(c.type==='multi'&&stops.length>n+1)continue;
    const destinations=stops.map(x=>x.id);
    for(const end of ends){
     const ids=[c.origin,...destinations,end],queryLegs=[];
     for(let i=0;i<ids.length-1;i++){
      const offset=i===0?0:i===ids.length-2?n:Math.max(i,Math.floor(n*i/stops.length));
      queryLegs.push({from:ids[i],to:ids[i+1],date:addDays(date,offset)});
     }
     yield {origin:c.origin,end,date,returnDate,nights:n,stops:destinations,queryLegs};
    }
   }
  }
  if(c.dateMode==='exact')break;
 }
}
function amount(price){
 const units={PRICE_UNIT_WHOLE:1,PRICE_UNIT_CENTI:100,PRICE_UNIT_MILLI:1000,PRICE_UNIT_MICRO:1000000};
 const divisor=units[price?.unit];if(!divisor||price.amount===null||price.amount===undefined)return NaN;
 const value=Number(price.amount)/divisor;return Number.isFinite(value)&&value>0?value:NaN;
}
function href(s){try{const u=new URL(s);return u.protocol==='https:'?u.href:null}catch{return null}}
function mergeContent(a={},b={}){
 const out={...a};
 for(const [k,v] of Object.entries(b))out[k]=v&&typeof v==='object'&&!Array.isArray(v)?mergeContent(out[k]||{},v):v;
 return out;
}
async function liveSearch(query,key,fetcher=fetch){
 const base='https://partners.api.skyscanner.net/apiservices/v3/flights/live/search';
 const headers={'x-api-key':key,'content-type':'application/json'};
 async function post(url,body){
  const response=await fetcher(url,{method:'POST',headers,...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});
  if(!response.ok){const error=Error('Skyscanner returned HTTP '+response.status+'.');error.status=response.status;throw error}
  return response.json();
 }
 let response=await post(base+'/create',{query}),content=response.content||{},token=response.sessionToken;
 const done=r=>['RESULT_STATUS_COMPLETE','completed','complete'].includes(r.status);
 const failed=r=>['RESULT_STATUS_FAILED','failed'].includes(r.status);
 if(failed(response))throw Error('Skyscanner could not complete this search.');
 for(let i=0;!done(response)&&token&&i<8;i++){
  await new Promise(r=>setTimeout(r,900));
  response=await post(base+'/poll/'+encodeURIComponent(token));
  if(failed(response))throw Error('Skyscanner could not complete this search.');
  content=response.action==='RESULT_ACTION_REPLACED'?response.content||{}:mergeContent(content,response.content||{});
 }
 if(!done(response))throw Error('Skyscanner search is still processing. Please try again.');
 return content;
}
function queryFor(legs,people){
 return {market:'UK',locale:'en-GB',currency:'GBP',adults:people,cabinClass:'CABIN_CLASS_ECONOMY',nearbyAirports:false,includeSustainabilityData:false,
  queryLegs:legs.map(l=>{const [year,month,day]=l.date.split('-').map(Number);return {originPlaceId:{iata:l.from},destinationPlaceId:{iata:l.to},date:{year,month,day}}})};
}
function normalize(content,plan){
 const r=content.results||{},places=r.places||{},legs=r.legs||{},segments=r.segments||{},carriers=r.carriers||{};
 const place=id=>places[id]?.iata||id;
 const offers=[];
 for(const it of Object.values(r.itineraries||{})){
  if(!Array.isArray(it.legIds)||it.legIds.length!==plan.queryLegs.length)continue;
  const flights=[];let valid=true;
  for(let i=0;i<it.legIds.length;i++){
   const leg=legs[it.legIds[i]],q=plan.queryLegs[i];if(!leg){valid=false;break}
   const segs=(leg.segmentIds||[]).map(id=>segments[id]).filter(Boolean);
   const from=place(leg.originPlaceId||segs[0]?.originPlaceId),to=place(leg.destinationPlaceId||segs.at(-1)?.destinationPlaceId);
   if(from!==q.from||to!==q.to){valid=false;break}
   const depart=instant(leg.departureDateTime||segs[0]?.departureDateTime,zone(from));
   const land=instant(leg.arrivalDateTime||segs.at(-1)?.arrivalDateTime,zone(to));
   if(!Number.isFinite(depart)||!Number.isFinite(land)||land<=depart||localDate(depart,zone(from))!==q.date){valid=false;break}
   const names=(leg.marketingCarrierIds||[]).map(id=>carriers[id]?.name).filter(Boolean);
   const fallback=segs.map(s=>carriers[s.marketingCarrierId]?.name).filter(Boolean);
   const airline=[...new Set(names.length?names:fallback)].join(' / ');
   if(!airline){valid=false;break}
   const carrierId=(leg.marketingCarrierIds||[])[0]||segs[0]?.marketingCarrierId;
   flights.push({from,to,depart,land,airline,logo:href(carriers[carrierId]?.imageUrl),stops:leg.stopCount??Math.max(0,segs.length-1)});
  }
  if(!valid)continue;
  for(const opt of it.pricingOptions||[]){
   if((opt.transferType||'').includes('SELF_TRANSFER'))continue;
   const price=amount(opt.price),links=(opt.items||[]).map(i=>({url:href(i.deepLink),agent:r.agents?.[i.agentId]?.name||'Booking partner'})).filter(i=>i.url);
   if(!Number.isFinite(price)||!links.length)continue;
   offers.push({flights,price,links});
  }
 }
 return offers;
}
function daytime(start,end,z){
 let total=0,day=localDate(start,z);
 for(let i=0;i<16;i++,day=addDays(day,1)){
  const open=atMinute(day,540,z),close=atMinute(day,1260,z);
  total+=Math.max(0,Math.min(end,close)-Math.max(start,open))/MIN;if(close>=end)break;
 }
 return Math.round(total);
}
function applyCriteria(offer,plan,c,now=Date.now()){
 const f=offer.flights;
 if(f.length!==plan.stops.length+1||f[0].depart<now+120*MIN)return null;
 const stops=plan.stops.map(id=>cityById[id]),stays=[],onward=[];
 if(localDate(f[0].land,stops[0].zone)!==plan.date)return null;
 if(c.type==='day'&&(localDate(f.at(-1).depart,stops.at(-1).zone)!==plan.date||localDate(f.at(-1).land,UK)!==plan.date))return null;
 if(c.type==='day'&&localDate(f.at(-1).land,UK)!==plan.returnDate)return null;
 for(let i=0;i<stops.length;i++){
  const city=stops[i],arrive=f[i].land+(35+city.transfer)*MIN,leave=f[i+1].depart-(120+city.transfer)*MIN;
  if(leave<=arrive)return null;
  stays.push({city,arrive,leave,date:localDate(arrive,city.zone)});
  if(i<stops.length-1)onward.push({from:city,to:stops[i+1],date:localDate(f[i+1].depart,city.zone),depart:f[i+1].depart,land:f[i+1].land,leave,cityIn:f[i+1].land+(35+stops[i+1].transfer)*MIN,airline:f[i+1].airline,logo:f[i+1].logo,stops:f[i+1].stops});
 }
 const firstMinutes=c.type==='day'?(stays[0].leave-stays[0].arrive)/MIN:stays.reduce((n,s)=>n+daytime(s.arrive,s.leave,s.city.zone),0);
 if(c.type==='day'&&firstMinutes<c.minHours*60)return null;
 const first=f[0],last=f.at(-1);
 return {key:[plan.origin,...plan.stops,plan.end,plan.date,plan.returnDate,first.depart,last.depart,offer.price].join('|'),type:c.type,origin:plan.origin,end:plan.end,date:plan.date,returnDate:plan.returnDate,nights:plan.nights,people:c.people,
  c:stops[0],next:stops[1]||stops[0],finalCity:stops.at(-1),stops,stays,onward,depart:first.depart,land:first.land,cityIn:stays[0].arrive,
  leaveCity:stays.at(-1).leave,returnFlight:last.depart,ukLand:last.land,firstMinutes,price:Math.round(offer.price*100)/100,airline:first.airline,returnAirline:last.airline,airlineLogo:first.logo,returnLogo:last.logo,
  bookingLinks:offer.links,flightStops:f.map(x=>x.stops),live:true};
}
async function searchPlan(plan,c,key,fetcher=fetch,now=Date.now()){
 // Skyscanner accepts up to six query legs. Longer journeys use separately booked one-way tickets.
 if(plan.queryLegs.length>6){
  const groups=[];
  for(const leg of plan.queryLegs){
   const single={...plan,queryLegs:[leg]};
   const content=await liveSearch(queryFor([leg],c.people),key,fetcher);
   groups.push(normalize(content,single).sort((a,b)=>a.price-b.price).slice(0,8));
  }
  let beam=[{flights:[],price:0,links:[]}];
  for(const group of groups){
   const next=[];
   for(const a of beam)for(const b of group){
    const prev=a.flights.at(-1),f=b.flights[0];
    if(prev&&f.depart<=prev.land)continue;
    next.push({flights:[...a.flights,...b.flights],price:a.price+b.price,links:[...a.links,...b.links]});
   }
   beam=next.sort((a,b)=>a.price-b.price).slice(0,64);
  }
  return beam.map(o=>applyCriteria(o,plan,c,now)).filter(Boolean);
 }
 const content=await liveSearch(queryFor(plan.queryLegs,c.people),key,fetcher);
 return normalize(content,plan).map(o=>applyCriteria(o,plan,c,now)).filter(Boolean);
}
module.exports={validate,plans,queryFor,normalize,applyCriteria,searchPlan,liveSearch,amount,instant,localDate,addDays,days};
