const test=require('node:test');
const assert=require('node:assert/strict');
const {travelpayoutsBase,travelpayoutsDate,travelpayoutsUrl}=require('./travelpayouts-links.js');
const {widgetPage}=require('./travelpayouts.cjs');
test('creates documented return and one-way search links',()=>{
 const result=new URL(travelpayoutsUrl('https://example.com/?old=1#test','BRS','DUB','2027-01-05','2027-01-07',2));
 assert.equal(result.searchParams.get('flightSearch'),'BRS0501DUB07012');
 assert.equal(result.searchParams.has('old'),false);
 assert.equal(new URL(travelpayoutsUrl('https://example.com/','DUB','CWL','2027-01-07',null,1)).searchParams.get('flightSearch'),'DUB0701CWL1');
});
test('rejects invalid input',()=>{
 assert.throws(()=>travelpayoutsBase('javascript:alert(1)'));
 assert.throws(()=>travelpayoutsBase('http://example.com/'));
 assert.throws(()=>travelpayoutsDate('2027-02-30'));
 assert.throws(()=>travelpayoutsUrl('https://example.com','BRS','BRS','2027-01-05',null,1));
 assert.throws(()=>travelpayoutsUrl('https://example.com','BRS','DUB','2027-01-05','2027-01-04',1));
});
test('widget page includes the supplied partner snippets and warning',()=>{
 const page=widgetPage({head:'HEAD_CODE',widget:'WIDGET_CODE',results:'RESULTS_CODE'});
 for(const snippet of ['HEAD_CODE','WIDGET_CODE','RESULTS_CODE','Check flight times'])assert.ok(page.includes(snippet));
});
