// Find Exactly — Supabase Edge Function, current Creators API v3.1/3.2/3.3.
// No keys, Amazon products, or personal information are stored here.
// Never enable before testing approved credentials and applying quota.sql.
const MARKET = 'www.amazon.com';
const PARTNER = 'findexactly-20';
const PAGE_SIZE = 5;
const MAX_PAGE = 10;
const ORIGINS = new Set(['https://gr8skul.com','https://www.gr8skul.com']);
const TOKENS = {'3.1':'https://api.amazon.com/auth/o2/token','3.2':'https://api.amazon.co.uk/auth/o2/token','3.3':'https://api.amazon.co.jp/auth/o2/token'};
const RESOURCES = ['browseNodeInfo.browseNodes','images.primary.medium','itemInfo.title','itemInfo.byLineInfo','itemInfo.manufactureInfo','itemInfo.externalIds','itemInfo.classifications','itemInfo.productInfo','itemInfo.technicalInfo','offersV2.listings.price','offersV2.listings.availability','offersV2.listings.condition','offersV2.listings.isBuyBoxWinner','offersV2.listings.merchantInfo'];
const text = (v) => typeof v === 'string' ? v.trim() : '';
const norm = v => text(v).toLowerCase().normalize('NFKC').replace(/[–—−]/g,'-').replace(/×/g,'x').replace(/\s+/g,' ');
const brandKey = v => norm(v).replace(/[’']/g,'').replace(/\s+/g,'');
const modelKey = v => norm(v);
const singular = {batteries:'battery',strings:'string',cartridges:'cartridge',filters:'filter',chargers:'charger',tuners:'tuner',machines:'machine',heads:'head',tools:'tool',microphones:'microphone',ports:'port',cables:'cable',packs:'pack',inches:'inch'};
function words(v){
 let s=norm(v).replace(/\b(\d+)\.0+(?=\s|[a-z]|$)/g,'$1')
 .replace(/\d+(?:\.\d+)?(?:\s*x\s*\d+(?:\.\d+)?){1,2}/g,m=>m.replace(/\s/g,''))
 .replace(/(\d+(?:\.\d+)?)\s*(ah|volts?|v|watts?|w)\b/g,(_,n,u)=>n+({volt:'v',volts:'v',watt:'w',watts:'w'}[u]||u));
 return (s.match(/[a-z0-9]+(?:[./-][a-z0-9]+)*/g)||[]).flatMap(t => t.includes('-')&&!/\d/.test(t)?t.split('-'):[t]).map(t=>singular[t]||t);
}
function hasWords(facts, wanted){
 if (!wanted) return true;
 const q=words(wanted), have=new Set(words(facts));
 return q.length>0 && q.every(w=>have.has(w));
}
// Specifications are separate required phrases, not fuzzy token substitutions.
function hasPhrase(facts, wanted){
 const terms=words(wanted), have=words(facts);
 return terms.length>0 && have.some((_,i)=>terms.every((w,j)=>have[i+j]===w));
}
function val(attribute){return text(attribute?.displayValue)}
function values(obj){
 if (!obj || typeof obj !== 'object') return [];
 return Object.values(obj).flatMap(v=>v&&typeof v==='object'?[val(v),...(Array.isArray(v.displayValues)?v.displayValues.filter(x=>typeof x==='string'):[])].filter(Boolean):[]);
}
function httpsURL(value, hosts){
 try{const u=new URL(text(value));return u.protocol==='https:'&&!u.username&&!u.password&&hosts.includes(u.hostname)&&!u.port?u:null}catch{return null}
}
function parseQuery(body){
 if(!body||typeof body!=='object'||Array.isArray(body))throw Error('bad query');
 const q={term:'',brand:'',model:'',spec:'',page:1};
 for(const [key,limit] of Object.entries({term:180,brand:80,model:80,spec:160})){
   if(body[key]!==undefined&&typeof body[key]!=='string')throw Error('bad field');
   q[key]=text(body[key]).replace(/\s+/g,' ');
   if(q[key].length>limit||/[\u0000-\u001f\u007f]/.test(q[key])||(q[key]&&!words(q[key]).length))throw Error('bad field');
 }
 if(![q.term,q.brand,q.model,q.spec].some(Boolean))throw Error('empty query');
 if(body.page!==undefined){if(!Number.isInteger(body.page)||body.page<1||body.page>MAX_PAGE)throw Error('bad page');q.page=body.page}
 return q;
}
function typeConflict(item,title,term){
 const t=norm(term), name=norm(title);
 const nodes=(Array.isArray(item.browseNodeInfo?.browseNodes)?item.browseNodeInfo.browseNodes:[]).flatMap(n=>[text(n?.displayName),text(n?.contextFreeName)]).join(' ').toLowerCase();
 // High-frequency category confusions, backed by listing title/browse nodes.
 // Unknown categories still require the requested words; never infer brand from accessory compatibility.
 if(/\bbatter(?:y|ies)\b/.test(t)&&!/\bcharger\b/.test(t)){
  if(/\bbattery charger|charger (?:for|compatible)\b/.test(name)&&!/\bbattery (?:pack|set)\b/.test(name))return true;
  if(/chargers?/.test(nodes)&&!/battery packs?|batteries|battery sets?/.test(nodes))return true;
 }
 if(/\b(?:ink cartridge|toner cartridge|printer ink)\b/.test(t)&&!/\bprinter\b.*\b(?:machine|device)\b/.test(t)){
  if(/\bprinters?\b/.test(nodes)&&!/cartridges?|ink|toner/.test(nodes))return true;
  if(/\b(?:printer with ink|printer including ink|printer bundle)\b/.test(name))return true;
 }
 if(/\b(?:tuning machines?|machine heads?)\b/.test(t)&&/\b(?:clip.on|electronic|chromatic)\b/.test(name))return true;
 if(/\b(?:guitar|bass)\b.*\bstrings?\b|\bstrings?\b.*\b(?:guitar|bass)\b/.test(t)&&!/\b(?:winder|cutter|cleaner|tool)\b/.test(t)&&/\b(?:string winder|string cutter|string cleaner)\b/.test(name))return true;
 if(/\bmicrophone\b/.test(t)&&!/\b(?:stand|mount|clip|cable|case|holder)\b/.test(t)&&/\bmicrophone (?:stand|mount|clip|cable|case|holder)\b/.test(name))return true;
 return false;
}
function normalizeItem(item,q,asOf){
 const asin=text(item?.asin);
 const link=httpsURL(item?.detailPageURL,['www.amazon.com','amazon.com']);
 // Preserve Amazon's returned tracking URL. Only accept a link to the same item and store.
 if(!/^[A-Z0-9]{10}$/.test(asin)||!link||link.searchParams.get('tag')!==PARTNER||!new RegExp('/dp/'+asin+'(?:/|$)').test(link.pathname))return {reject:'listing'};
 const info=item.itemInfo||{}, title=val(info.title), brand=val(info.byLineInfo?.brand);
 const ids=[val(info.manufactureInfo?.itemPartNumber),val(info.manufactureInfo?.model),...values(info.externalIds),asin].filter(Boolean);
 if(!title)return {reject:'listing'};
 if(q.brand&&(!brand||brandKey(brand)!==brandKey(q.brand)))return {reject:'brand'};
 if(q.model&&!ids.some(id=>modelKey(id)===modelKey(q.model)))return {reject:'model'};
 // Use title for product-type keywords; don't count accessory/compatibility text in descriptions.
 // Reject an explicit excluded/negative claim rather than assuming it proves a fit.
 if(q.term&&(!hasWords(title+' '+brand+' '+ids.join(' '),q.term)||typeConflict(item,title,q.term)))return {reject:'type'};
 const specFacts=[title,...values(info.productInfo),...values(info.technicalInfo)].filter(Boolean);
 const requirements=q.spec.split(/[,;]+/).map(text).filter(Boolean);
 if(requirements.length&&requirements.some(req=>!specFacts.some(f=>hasPhrase(f,req)&&!(/\b(?:not|without|except|incompatible)\b/i.test(f)))))return {reject:'spec'};
 const listing=Array.isArray(item.offersV2?.listings)?item.offersV2.listings.find(o=>o?.isBuyBoxWinner===true):null;
 const money=listing?.price?.money;
 const price=listing?.violatesMAP!==true&&money?.currency==='USD'&&Number.isFinite(money.amount)&&money.amount>=0?text(money.displayAmount):'';
 const image=httpsURL(item.images?.primary?.medium?.url,['m.media-amazon.com','images-na.ssl-images-amazon.com','images.amazon.com']);
 return {product:{asin,detailUrl:link.href,name:title,brand,model:val(info.manufactureInfo?.itemPartNumber)||val(info.manufactureInfo?.model),category:val(info.classifications?.productGroup),specs:[val(info.productInfo?.size),val(info.productInfo?.color)].filter(Boolean),matchedRequirements:requirements,imageUrl:image?.href||'',price,availability:text(listing?.availability?.message)||text(listing?.availability?.type),condition:text(listing?.condition?.value),seller:text(listing?.merchantInfo?.name),asOf}};
}
function mapResponse(body,q,asOf){
 const r=body?.searchResult;
 if(!r)throw Error('catalog response incomplete');
 if(r.totalResultCount===0&&!Array.isArray(r.items))r.items=[];
 if(!Array.isArray(r.items))throw Error('catalog response incomplete');
 const rejected={brand:0,model:0,type:0,spec:0,listing:0};
 const items=[];const seen=new Set();
 for(const item of r.items.slice(0,PAGE_SIZE)){
  const parsed=normalizeItem(item,q,asOf);
  if(parsed.reject)rejected[parsed.reject]++;
  else if(!seen.has(parsed.product.asin)){items.push(parsed.product);seen.add(parsed.product.asin)}
 }
 const total=Number.isInteger(r.totalResultCount)&&r.totalResultCount>=0?r.totalResultCount:null;
 const next=q.page<MAX_PAGE&&r.items.length===PAGE_SIZE&&(total===null||q.page*PAGE_SIZE<total)?q.page+1:null;
 return {mode:'live',items,checked:Math.min(r.items.length,PAGE_SIZE),rejected,page:q.page,nextPage:next,totalCandidates:total,asOf,partial:Array.isArray(body.errors)&&body.errors.length>0};
}
const env = name => Deno.env.get(name)||'';
const configured = () => env('FIND_EXACTLY_LIVE')==='true'&&!!env('FIND_EXACTLY_CLIENT_ID')&&!!env('FIND_EXACTLY_CLIENT_SECRET')&&!!TOKENS[env('FIND_EXACTLY_CREDENTIAL_VERSION')]&&/^[1-9]\d{0,3}$/.test(env('FIND_EXACTLY_DAILY_LIMIT'))&&!!env('SUPABASE_URL')&&!!env('SUPABASE_SERVICE_ROLE_KEY');
let token=null, tokenJob=null;
async function requestJSON(url,opts,timeout=10000){
 const resp=await fetch(url,{...opts,redirect:'error',signal:AbortSignal.timeout(timeout)});
 const json=await resp.json().catch(()=>null);
 return {status:resp.status,ok:resp.ok,json};
}
async function accessToken(){
 if(token&&token.until>Date.now()+60000)return token.value;
 if(!tokenJob)tokenJob=(async()=>{
   const response=await requestJSON(TOKENS[env('FIND_EXACTLY_CREDENTIAL_VERSION')],{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({grant_type:'client_credentials',client_id:env('FIND_EXACTLY_CLIENT_ID'),client_secret:env('FIND_EXACTLY_CLIENT_SECRET'),scope:'creatorsapi::default'})});
   const v=text(response.json?.access_token), expires=Number(response.json?.expires_in);
   if(!response.ok||!v||!Number.isFinite(expires)||expires<=0)throw Error('credential unavailable');
   token={value:v,until:Date.now()+Math.min(expires,3600)*1000};return v;
 })().finally(()=>{tokenJob=null});
 return tokenJob;
}
// A mandatory server-side atomic reservation; without it live lookup fails closed.
async function reserve(){
 const url=new URL('/rest/v1/rpc/findexactly_reserve',env('SUPABASE_URL'));
 const key=env('SUPABASE_SERVICE_ROLE_KEY');
 const r=await requestJSON(url.href,{method:'POST',headers:{'Content-Type':'application/json',apikey:key,Authorization:'Bearer '+key},body:JSON.stringify({daily_limit:Number(env('FIND_EXACTLY_DAILY_LIMIT')),min_interval_ms:1000})},4000);
 if(!r.ok||typeof r.json!=='boolean')throw Error('quota unavailable');
 return r.json;
}
function payload(q){
 return {marketplace:MARKET,partnerTag:PARTNER,searchIndex:'All',keywords:[q.term,q.model,q.spec].filter(Boolean).join(' ')||q.brand,...(q.brand?{brand:q.brand}:{}),itemCount:PAGE_SIZE,itemPage:q.page,resources:RESOURCES};
}
async function readBody(req){
 const reader=req.body?.getReader();if(!reader)throw Error('invalid');
 const chunks=[];let bytes=0;
 try{while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>4096)throw Error('too large');chunks.push(value)}}finally{await reader.cancel().catch(()=>{})}
 const data=new Uint8Array(bytes);let offset=0;for(const c of chunks){data.set(c,offset);offset+=c.length}
 return JSON.parse(new TextDecoder().decode(data));
}
function respond(status,body,origin){
 return new Response(body===null?null:JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin','Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type','X-Content-Type-Options':'nosniff'}});
}
async function handle(req){
 const origin=req.headers.get('origin')||'';
 if(!ORIGINS.has(origin))return respond(403,{error:'origin_denied'},'null');
 if(req.method==='OPTIONS')return respond(204,null,origin);
 if(req.method!=='POST')return respond(405,{error:'method'},origin);
 if(!configured())return respond(503,{error:'not_connected'},origin);
 if(!req.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return respond(415,{error:'content_type'},origin);
 let q;try{q=parseQuery(await readBody(req))}catch{return respond(400,{error:'invalid_search'},origin)}
 try{
  if(!await reserve())return respond(429,{error:'search_budget'},origin);
  const bearer=await accessToken();
  const result=await requestJSON('https://creatorsapi.amazon/catalog/v1/searchItems',{method:'POST',headers:{Authorization:'Bearer '+bearer,'Content-Type':'application/json','x-marketplace':MARKET},body:JSON.stringify(payload(q))});
  if(result.status===401){token=null;return respond(503,{error:'catalog_access'},origin)}
  if(result.status===403)return respond(503,{error:'catalog_access'},origin);
  if(result.status===429)return respond(429,{error:'catalog_throttled'},origin);
  if(!result.ok)return respond(502,{error:'catalog_unavailable'},origin);
  return respond(200,mapResponse(result.json,q,new Date().toISOString()),origin);
 }catch{return respond(503,{error:'catalog_unavailable'},origin)}
}
Deno.serve(handle);
