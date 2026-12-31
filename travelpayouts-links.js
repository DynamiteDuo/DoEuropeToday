function travelpayoutsBase(value) {
 const url=new URL(value);
 if(url.protocol!=='https:'||url.username||url.password)throw Error('Enter a public HTTPS White Label address.');
 url.search='';url.hash='';
 return url.href;
}
function travelpayoutsDate(value) {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error('Choose a valid date.');
 const date=new Date(value+'T12:00:00Z');
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)throw Error('Choose a valid date.');
 return value.slice(8,10)+value.slice(5,7);
}
function travelpayoutsUrl(base,from,to,departure,returnDate,adults) {
 if(!/^[A-Z]{3}$/.test(from)||!/^[A-Z]{3}$/.test(to)||from===to)throw Error('Choose two different airports.');
 if(!Number.isInteger(adults)||adults<1||adults>9)throw Error('Choose between 1 and 9 travellers.');
 const outward=travelpayoutsDate(departure);
 if(returnDate&&returnDate<departure)throw Error('Return date must follow departure.');
 const back=returnDate?travelpayoutsDate(returnDate):'';
 const url=new URL(travelpayoutsBase(base));
 url.searchParams.set('flightSearch',from+outward+to+back+adults);
 return url.href;
}
if(typeof module!=='undefined'&&module.exports)module.exports={travelpayoutsBase,travelpayoutsDate,travelpayoutsUrl};
