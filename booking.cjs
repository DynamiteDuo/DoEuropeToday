const {cities}=require('./catalog.js');
const {localDate,addDays}=require('./skyscanner.cjs');
const centers={AMS:[52.3731,4.8926],CDG:[48.8566,2.3522],BER:[52.5200,13.4050],BCN:[41.3851,2.1734],DUB:[53.3498,-6.2603],AGP:[36.7213,-4.4214],BRU:[50.8503,4.3517]};
const cityIds=new Set(cities.map(c=>c.id));
function validDate(s){return typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s}
function validate(q,now=Date.now()){
 if(!q||!cityIds.has(q.city)||!validDate(q.checkin)||!validDate(q.checkout))throw Error('Choose a valid city and hotel dates.');
 const today=localDate(now,'Europe/London');
 if(q.checkin<today||q.checkin>addDays(today,500)||q.checkout<=q.checkin)throw Error('Choose valid future check-in and check-out dates.');
 if(!Number.isInteger(q.adults)||q.adults<1||q.adults>4||!Number.isInteger(q.rooms)||q.rooms<1||q.rooms>q.adults)throw Error('Choose a valid number of adults and rooms.');
 if(q.page!==undefined&&(typeof q.page!=='string'||q.page.length>500))throw Error('Invalid results page.');
}
function searchBody(q){
 const [latitude,longitude]=centers[q.city];
 return {booker:{country:'gb',platform:'desktop',travel_purpose:'leisure'},currency:'GBP',
  checkin:q.checkin,checkout:q.checkout,guests:{number_of_adults:q.adults,number_of_rooms:q.rooms},
  coordinates:{latitude,longitude,radius:5},sort:{by:'price',direction:'ascending'},rows:12,...(q.page?{page:q.page}:{})};
}
function webUrl(s){
 try{const u=new URL(s);return u.protocol==='https:'&&(u.hostname==='booking.com'||u.hostname.endsWith('.booking.com'))?u.href:null}catch{return null}
}
function imageUrl(s){try{const u=new URL(s);return u.protocol==='https:'?u.href:null}catch{return null}}
function normalize(search,details){
 const byId=new Map((details?.data||[]).map(p=>[p.id,p]));
 return (search?.data||[]).flatMap(item=>{
  const d=byId.get(item.id)||{},currency=item.currency?.booker;
  const price=item.price?.display?.booker_currency,total=item.price?.total?.booker_currency;
  const url=webUrl(item.url)||webUrl(d.url?.web);
  const name=d.name?.['en-gb']||d.name?.['en-us']||Object.values(d.name||{})[0];
  if(currency!=='GBP'||!Number.isFinite(price)||price<=0||!url||!name)return [];
  const photos=Array.isArray(d.photos)?d.photos:[],photo=photos.map(p=>imageUrl(p.url||p.main||p)).find(Boolean)||null;
  return [{id:item.id,name,price,total:Number.isFinite(total)?total:null,currency,url,photo,
   address:d.location?.address?.['en-gb']||Object.values(d.location?.address||{})[0]||'',
   rating:Number.isFinite(d.rating?.review_score)?d.rating.review_score:null}];
 });
}
async function searchHotels(q,token,affiliate,{sandbox=false,fetcher=fetch,now=Date.now()}={}){
 validate(q,now);
 const base='https://demandapi'+(sandbox?'-sandbox':'')+'.booking.com/3.2';
 async function post(endpoint,body){
  const response=await fetcher(base+endpoint,{method:'POST',headers:{'Authorization':'Bearer '+token,'X-Affiliate-Id':affiliate,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
  if(!response.ok){const error=Error('Booking.com returned HTTP '+response.status+'.');error.status=response.status;throw error}
  return response.json();
 }
 const search=await post('/accommodations/search',searchBody(q));
 const ids=(search.data||[]).map(p=>p.id);
 if(!ids.length)return {hotels:[],nextPage:null,sandbox};
 const details=await post('/accommodations/details',{accommodations:ids,languages:['en-gb'],extras:['photos']});
 return {hotels:normalize(search,details),nextPage:search.metadata?.next_page||null,sandbox};
}
module.exports={validate,searchBody,normalize,searchHotels};
