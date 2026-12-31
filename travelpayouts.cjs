const fs=require('node:fs');
const path=require('node:path');
const directory=path.join(__dirname,'travelpayouts');
function widgetParts(){
 try{
  const parts=Object.fromEntries(['head','widget','results'].map(name=>[name,fs.readFileSync(path.join(directory,name+'.html'),'utf8').trim()]));
  return Object.values(parts).every(Boolean)?parts:null;
 }catch{return null}
}
function widgetPage(parts){
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Travelpayouts flight search · DoEuropeToday</title><link rel="stylesheet" href="/styles.css">'+parts.head+
 '</head><body><header class="topbar"><a class="brand" href="/">DoEuropeToday</a></header><main class="partner-page"><h1>Partner flight search</h1><p>Travelpayouts manages these results. Check flight times and airport transfers against your trip requirements before booking.</p><section>'+parts.widget+'</section><section>'+parts.results+'</section></main></body></html>';
}
module.exports={widgetParts,widgetPage};
