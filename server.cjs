const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {plans,searchPlan,validate}=require('./skyscanner.cjs');
const {searchHotels}=require('./booking.cjs');
const {widgetParts,widgetPage}=require('./travelpayouts.cjs');
const bookingToken=process.env.BOOKING_API_TOKEN||'',bookingAffiliate=process.env.BOOKING_AFFILIATE_ID||'',bookingSandbox=process.env.BOOKING_SANDBOX==='1';
const root=__dirname, key=process.env.SKYSCANNER_API_KEY||'';
const port=Number(process.env.PORT||3000);
const host=process.env.HOST||(process.env.PORT?'0.0.0.0':'127.0.0.1');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'};
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
async function readJson(req){
 let body='';for await(const chunk of req){body+=chunk;if(body.length>16384)throw Error('Request is too large.')}
 try{return JSON.parse(body)}catch{throw Error('Invalid request.')}
}
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/api/status'&&req.method==='GET')return json(res,200,{configured:Boolean(key),bookingConfigured:Boolean(bookingToken&&bookingAffiliate),bookingSandbox,travelpayoutsWidget:Boolean(widgetParts())});
 if(url.pathname==='/travelpayouts'&&req.method==='GET'){
  const parts=widgetParts();
  if(!parts)return json(res,503,{error:'Travelpayouts widget code has not been installed.'});
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(widgetPage(parts));
 }
 if(url.pathname==='/api/hotels/search'&&req.method==='POST'){
  if(!bookingToken||!bookingAffiliate)return json(res,503,{error:'Booking.com partner access has not been configured.'});
  try{
   const query=await readJson(req);
   const result=await searchHotels(query,bookingToken,bookingAffiliate,{sandbox:bookingSandbox});
   return json(res,200,result);
  }catch(error){
   if(error.status===401||error.status===403)return json(res,502,{error:'Booking.com did not accept the configured partner access.'});
   if(error.status===429)return json(res,429,{error:'Booking.com is limiting searches. Please try again later.'});
   if(error.status||error.name==='TimeoutError'||error.name==='TypeError')return json(res,502,{error:'Booking.com could not complete the search. Please try again.'});
   return json(res,400,{error:error.message});
  }
 }
 if(url.pathname==='/api/flights/search'&&req.method==='POST'){
  if(!key)return json(res,503,{error:'Skyscanner partner access has not been configured.'});
  try{
   const {criteria,offset=0}=await readJson(req);
   validate(criteria);
   if(!Number.isSafeInteger(offset)||offset<0||offset>1000000)return json(res,400,{error:'Invalid search position.'});
   const batch=[];let index=0,more=false;
   for(const plan of plans(criteria)){
    if(index++<offset)continue;
    if(batch.length===4){more=true;break}
    batch.push(plan);
   }
   const results=[];
   for(let i=0;i<batch.length;i+=2){
    const group=await Promise.all(batch.slice(i,i+2).map(p=>searchPlan(p,criteria,key)));
    results.push(...group.flat());
   }
   const unique=[...new Map(results.map(r=>[r.key,r])).values()];
   return json(res,200,{results:unique,nextOffset:offset+batch.length,hasMore:more});
  }catch(error){
   const upstream=error.status||(['Skyscanner search is still processing. Please try again.','Skyscanner could not complete this search.'].includes(error.message)?503:0);
   if(upstream===401||upstream===403)return json(res,502,{error:'Skyscanner did not accept the configured partner access. Check that Flights Live Prices is enabled.'});
   if(upstream===429)return json(res,429,{error:'Skyscanner is limiting searches. Please try again later.'});
   if(upstream)return json(res,502,{error:'Skyscanner could not complete the search. Please try again.'});
   if(error.name==='TimeoutError'||error.name==='TypeError')return json(res,502,{error:'Could not reach Skyscanner. Please try again.'});
   return json(res,400,{error:error.message});
  }
 }
 if(req.method!=='GET'&&req.method!=='HEAD')return json(res,405,{error:'Method not allowed.'});
 const name=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));
 const allowed=['index.html','styles.css','app.js','catalog.js','assets.js','travelpayouts-links.js','travelpayouts-ui.js'].includes(name)||/^assets\/[A-Z]{3}\.svg$/.test(name);
 if(!allowed)return json(res,404,{error:'Page not found.'});
 const file=path.join(root,name);
 try{const data=await fs.promises.readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(req.method==='HEAD'?undefined:data)}
 catch{json(res,404,{error:'Page not found.'})}
});
if(require.main===module)server.listen(port,host,()=>console.log('DoEuropeToday is running on '+host+':'+port+(key?' · Skyscanner configured':' · Skyscanner access needed')));
module.exports={server};
