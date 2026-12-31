const test=require('node:test');
const assert=require('node:assert/strict');
const {matchOffer,matchingOffers,daylightMinutes}=require('./flight-matching.cjs');
const slice=(origin,destination,departAt,arriveAt)=>({segments:[{origin,destination,departAt,arriveAt}]});
const criteria={type:'day',origin:'BRS',end:'BRS',stops:['DUB'],date:'2027-01-05',returnDate:'2027-01-05',minCityMinutes:300};
const offer={live:true,total:90,currency:'GBP',slices:[
 slice('BRS','DUB','2027-01-05T07:00:00Z','2027-01-05T08:10:00Z'),
 slice('DUB','BRS','2027-01-05T20:00:00Z','2027-01-05T21:10:00Z')
]};
test('calculates city time after transfers and airport buffers',()=>{
 const result=matchOffer(offer,criteria);
 assert.equal(result.stays[0].minutes,485);
 assert.equal(result.stays[0].transferMinutes,35);
});
test('rejects short stays, wrong dates, currencies and ambiguous timestamps',()=>{
 assert.equal(matchOffer(offer,{...criteria,minCityMinutes:600}),null);
 assert.equal(matchOffer(offer,{...criteria,date:'2027-01-06'}),null);
 assert.equal(matchOffer({...offer,currency:'EUR'},criteria),null);
 const bad=structuredClone(offer);bad.slices[0].segments[0].departAt='2027-01-05T07:00:00';
 assert.equal(matchOffer(bad,criteria),null);
});
test('checks the selected return airport and ranks matching prices',()=>{
 const endOffer=structuredClone(offer);endOffer.slices[1].segments[0].destination='CWL';
 assert.ok(matchOffer(endOffer,{...criteria,end:'CWL'}));
 assert.equal(matchOffer(endOffer,criteria),null);
 assert.deepEqual(matchingOffers([{...offer,total:120},offer,{...offer,total:0}],criteria).map(o=>o.total),[90,120]);
});
test('daylight time uses the destination timezone across daylight saving',()=>{
 assert.equal(daylightMinutes(Date.parse('2027-03-28T07:00:00Z'),Date.parse('2027-03-28T20:00:00Z'),'Europe/Paris'),720);
});
test('multi-leg checks every city stay',()=>{
 const multi={live:true,total:140,currency:'GBP',slices:[
  slice('BRS','DUB','2027-01-05T07:00:00Z','2027-01-05T08:10:00Z'),
  slice('DUB','CDG','2027-01-06T12:00:00Z','2027-01-06T15:00:00+01:00'),
  slice('CDG','CWL','2027-01-08T18:00:00+01:00','2027-01-08T18:40:00Z')
 ]};
 const result=matchOffer(multi,{type:'multi',origin:'BRS',end:'CWL',stops:['DUB','CDG'],date:'2027-01-05',returnDate:'2027-01-08'});
 assert.equal(result.stays.length,2);
});
