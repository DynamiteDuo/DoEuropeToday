const test=require('node:test');
const assert=require('node:assert/strict');
const {validate,searchBody,normalize,searchHotels}=require('./booking.cjs');
const now=Date.parse('2027-01-01T12:00:00Z');
const query={city:'AMS',checkin:'2027-01-05',checkout:'2027-01-07',adults:2,rooms:1};
const search={data:[{id:123,currency:{booker:'GBP'},price:{display:{booker_currency:120},total:{booker_currency:130}},url:'https://www.booking.com/hotel/example.html?aid=123'}],metadata:{next_page:'next'}};
const details={data:[{id:123,name:{'en-gb':'Example Hotel'},location:{address:{'en-gb':'Canal 1'}},rating:{review_score:8.5}}]};
test('validates dates, location and occupancy',()=>{
 assert.doesNotThrow(()=>validate(query,now));
 assert.throws(()=>validate({...query,checkout:'2027-01-04'},now));
 assert.throws(()=>validate({...query,rooms:3},now));
 assert.throws(()=>validate({...query,city:'XXX'},now));
 assert.equal(searchBody(query).coordinates.radius,5);
});
test('normalizes GBP prices, property details and booking links',()=>{
 const [hotel]=normalize(search,details);
 assert.equal(hotel.name,'Example Hotel');assert.equal(hotel.price,120);assert.equal(hotel.total,130);assert.equal(hotel.rating,8.5);
 assert.equal(normalize({data:[{...search.data[0],currency:{booker:'EUR'}}]},details).length,0);
 assert.equal(normalize({data:[{...search.data[0],url:'https://example.com'}]},details).length,0);
});
test('searches and retrieves matching property details',async()=>{
 const calls=[];
 const fetcher=async(url,opts)=>{calls.push({url,body:JSON.parse(opts.body)});return {ok:true,json:async()=>url.endsWith('/search')?search:details}};
 const result=await searchHotels(query,'test-token','123',{sandbox:true,fetcher,now});
 assert.equal(result.hotels.length,1);assert.equal(result.nextPage,'next');assert.equal(result.sandbox,true);
 assert.ok(calls[0].url.includes('demandapi-sandbox.booking.com/3.2'));assert.deepEqual(calls[1].body.accommodations,[123]);
});
