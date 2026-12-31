const test=require('node:test');
const assert=require('node:assert/strict');
const {plans,validate,normalize,applyCriteria,amount,queryFor,liveSearch,addDays,localDate}=require('./skyscanner.cjs');
const now=Date.parse('2027-01-01T12:00:00Z');
const criteria={type:'day',origin:'BRS',returnAirports:['CWL'],destination:'DUB',cityIds:[],anywhere:true,people:2,minHours:5,dateMode:'exact',date:'2027-01-05',returnDate:'2027-01-05',minNights:0,maxNights:0};
function fixture(returnHour=20){
 const dt=(hour,minute=0)=>({year:2027,month:1,day:5,hour,minute});
 return {results:{
  places:{brs:{iata:'BRS'},dub:{iata:'DUB'},cwl:{iata:'CWL'}},
  carriers:{a:{name:'Example Out'},b:{name:'Example Return'}},
  agents:{x:{name:'Example Agent'}},
  legs:{
   l1:{originPlaceId:'brs',destinationPlaceId:'dub',departureDateTime:dt(8),arrivalDateTime:dt(9,10),marketingCarrierIds:['a'],stopCount:0},
   l2:{originPlaceId:'dub',destinationPlaceId:'cwl',departureDateTime:dt(returnHour),arrivalDateTime:dt(returnHour+1,10),marketingCarrierIds:['b'],stopCount:0}
  },
  itineraries:{i:{legIds:['l1','l2'],pricingOptions:[{price:{amount:'12345',unit:'PRICE_UNIT_CENTI'},transferType:'TRANSFER_TYPE_MANAGED',items:[{agentId:'x',deepLink:'https://example.com/book'}]}]}}
 }};
}
test('builds the selected open-jaw route and respects dates',()=>{
 const p=[...plans(criteria,now)];assert.equal(p.length,2);assert.deepEqual(p[1].queryLegs,[{from:'BRS',to:'DUB',date:'2027-01-05'},{from:'DUB',to:'CWL',date:'2027-01-05'}]);
 assert.equal(queryFor(p[1].queryLegs,2).adults,2);
});
test('normalizes actual times, carrier, price and booking link, then filters city time',()=>{
 const p=[...plans(criteria,now)][1],offers=normalize(fixture(),p);assert.equal(offers.length,1);
 const result=applyCriteria(offers[0],p,criteria,now);assert.ok(result);assert.equal(result.price,123.45);assert.equal(result.returnAirline,'Example Return');assert.equal(result.end,'CWL');assert.ok(result.firstMinutes>=300);
 const short=normalize(fixture(13),p);assert.equal(applyCriteria(short[0],p,criteria,now),null);
});
test('rejects mismatched routes, missing prices and self-transfer offers',()=>{
 const p=[...plans(criteria,now)][0];assert.equal(normalize(fixture(),p).length,0);
 const q=[...plans(criteria,now)][1],f=fixture();f.results.itineraries.i.pricingOptions[0].transferType='TRANSFER_TYPE_SELF_TRANSFER';assert.equal(normalize(f,q).length,0);
 assert.ok(Number.isNaN(amount({amount:'123',unit:'UNKNOWN'})));
});
test('multi-leg honours required cities and night bounds',()=>{
 const c={...criteria,type:'multi',cityIds:['DUB','CDG','AMS'],anywhere:false,dateMode:'exact',date:'2027-01-05',returnDate:'2027-01-08'};
 const p=[...plans(c,now)];assert.ok(p.length);assert.deepEqual([...p[0].stops].sort(),['AMS','CDG','DUB']);assert.equal(p[0].nights,3);
 assert.throws(()=>validate({...c,returnDate:'2027-01-06'},now));
 assert.throws(()=>validate({...criteria,returnDate:'2027-02-01'},now));
});
test('polls until complete and merges partial response data',async()=>{
 let n=0;
 const fake=async()=>({ok:true,json:async()=>++n===1?{sessionToken:'test',status:'RESULT_STATUS_INCOMPLETE',content:{results:{legs:{a:{}}}}}:{status:'RESULT_STATUS_COMPLETE',content:{results:{legs:{b:{}}}}}});
 const result=await liveSearch({},'test',fake);assert.deepEqual(Object.keys(result.results.legs).sort(),['a','b']);
});
