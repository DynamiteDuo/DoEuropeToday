// Provider-independent matching for normalised, timed flight offers.
// No sample fares are generated here. See flight-provider-plan.md for the contract.
const {airports,cities}=require('./catalog.js');
const cityById=new Map(cities.map(c=>[c.id,c]));
const ukAirports=new Set(airports.map(a=>a[0]));
const MIN=60000;
const formatters=new Map();
function partsAt(ms,zone){
 if(!formatters.has(zone))formatters.set(zone,new Intl.DateTimeFormat('en-GB',{
  timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
 }));
 return Object.fromEntries(formatters.get(zone).formatToParts(ms).map(p=>[p.type,p.value]));
}
function localDay(ms,zone){
 const p=partsAt(ms,zone);return p.year+'-'+p.month+'-'+p.day;
}
function shiftDay(day,n){
 return new Date(Date.parse(day+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
}
function localMinute(day,minute,zone){
 const [y,m,d]=day.split('-').map(Number);
 const target=Date.UTC(y,m-1,d,Math.floor(minute/60),minute%60);
 let guess=target;
 for(let i=0;i<4;i++){
  const p=partsAt(guess,zone);
  const shown=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute);
  guess+=target-shown;
 }
 return guess;
}
function daylightMinutes(start,end,zone){
 if(end<=start)return 0;
 let day=localDay(start,zone),total=0;
 // Trips longer than 31 days are outside the planner's supported range.
 for(let i=0;i<32;i++,day=shiftDay(day,1)){
  const open=localMinute(day,540,zone),close=localMinute(day,1260,zone);
  total+=Math.max(0,Math.min(end,close)-Math.max(start,open))/MIN;
  if(close>=end)return Math.round(total);
 }
 return 0;
}
function instant(value){
 if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(value))return NaN;
 return Date.parse(value);
}
function sliceTimes(slice,from,to){
 if(!slice||!Array.isArray(slice.segments)||!slice.segments.length)return null;
 const segments=slice.segments;
 let last=from,previous=-Infinity,first;
 for(const s of segments){
  const dep=instant(s.departAt),arr=instant(s.arriveAt);
  if(s.origin!==last||!Number.isFinite(dep)||!Number.isFinite(arr)||dep<previous||arr<=dep)return null;
  if(first===undefined)first=dep;
  last=s.destination;previous=arr;
 }
 return last===to?{depart:first,arrive:previous}:null;
}
function matchOffer(offer,criteria){
 if(!offer||!criteria||!['day','weekend','multi'].includes(criteria.type))return null;
 if(!Array.isArray(criteria.stops)||!criteria.stops.length||!ukAirports.has(criteria.origin)||!ukAirports.has(criteria.end))return null;
 const stops=criteria.stops.map(id=>cityById.get(id));
 if(stops.some(c=>!c)||new Set(criteria.stops).size!==stops.length)return null;
 if(criteria.type!=='multi'&&stops.length!==1)return null;
 const route=[criteria.origin,...criteria.stops,criteria.end];
 if(!Array.isArray(offer.slices)||offer.slices.length!==route.length-1)return null;
 const times=offer.slices.map((s,i)=>sliceTimes(s,route[i],route[i+1]));
 if(times.some(t=>!t))return null;
 if(offer.live!==true||!Number.isFinite(offer.total)||offer.total<=0||offer.currency!=='GBP')return null;
 if(offer.expiresAt&&(!Number.isFinite(instant(offer.expiresAt))||instant(offer.expiresAt)<=Date.now()))return null;
 if(criteria.date&&localDay(times[0].depart,'Europe/London')!==criteria.date)return null;
 const finalZone=stops.at(-1).zone;
 if(criteria.returnDate&&localDay(times.at(-1).depart,finalZone)!==criteria.returnDate)return null;
 if(criteria.type==='day'&&localDay(times.at(-1).arrive,'Europe/London')!==localDay(times[0].depart,'Europe/London'))return null;
 if(criteria.type!=='day'){
  const first=localDay(times[0].depart,'Europe/London'),last=localDay(times.at(-1).depart,finalZone);
  const nights=Math.round((Date.parse(last+'T12:00:00Z')-Date.parse(first+'T12:00:00Z'))/86400000);
  const lo=criteria.minNights??(criteria.type==='weekend'?1:2);
  const hi=criteria.maxNights??(criteria.type==='weekend'?3:10);
  if(!Number.isFinite(lo)||!Number.isFinite(hi)||nights<lo||nights>hi)return null;
 }
 const arrivalBuffer=criteria.arrivalBuffer??35,departureBuffer=criteria.departureBuffer??120;
 if(!Number.isFinite(arrivalBuffer)||arrivalBuffer<0||!Number.isFinite(departureBuffer)||departureBuffer<0)return null;
 const stays=[];
 for(let i=0;i<stops.length;i++){
  const c=stops[i],transfer=criteria.transfers?.[c.id]??c.transfer;
  if(!Number.isFinite(transfer)||transfer<0)return null;
  const arrive=times[i].arrive+(arrivalBuffer+transfer)*MIN;
  const leave=times[i+1].depart-(departureBuffer+transfer)*MIN;
  if(leave<=arrive)return null;
  const minutes=criteria.type==='day'?Math.floor((leave-arrive)/MIN):daylightMinutes(arrive,leave,c.zone);
  if(minutes<=0)return null;
  stays.push({city:c.id,zone:c.zone,arrive,leave,minutes,transferMinutes:transfer});
 }
 if(criteria.type==='day'&&(!Number.isFinite(criteria.minCityMinutes)||criteria.minCityMinutes<0||stays[0].minutes<criteria.minCityMinutes))return null;
 return {...offer,stays,estimatedCityMinutes:stays.reduce((sum,s)=>sum+s.minutes,0)};
}
function matchingOffers(offers,criteria){
 if(!Array.isArray(offers))return [];
 return offers.map(o=>matchOffer(o,criteria)).filter(Boolean).sort((a,b)=>a.total-b.total);
}
module.exports={matchOffer,matchingOffers,daylightMinutes};
