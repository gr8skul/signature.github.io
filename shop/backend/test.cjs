const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('shop/backend/index.ts','utf8');
const env={};let handler,requests=[],allowBudget=true,upstreamStatus=200;
const tagged=asin=>'https://www.amazon.com/dp/'+asin+'?tag=findexactly-20&linkCode=osi';
function item(asin,title,brand,model,extra={}){
 return {asin,detailPageURL:tagged(asin),itemInfo:{title:{displayValue:title},byLineInfo:{brand:{displayValue:brand}},manufactureInfo:{itemPartNumber:{displayValue:model}},productInfo:{size:{displayValue:'5 Ah'}}},images:{primary:{medium:{url:'https://m.media-amazon.com/images/I/fixture.jpg'}}},offersV2:{listings:[{isBuyBoxWinner:true,condition:{value:'New'},price:{money:{currency:'USD',displayAmount:'$10.00',amount:10}},availability:{type:'IN_STOCK'},merchantInfo:{name:'Test seller'}}]},...extra};
}
const candidates=[
 item('TEST000001','Acme 20V 5 Ah tool battery pack','Acme','ABC-123'),
 item('TEST000002','Third party tool battery for Acme 20V 5 Ah','Other','ABC-123'),
 item('TEST000003','Acme 20V 5 Ah tool battery charger','Acme','ABC-123'),
 item('TEST000004','Acme 20V 5 Ah tool battery pack','Acme','ABC-123-2'),
 item('TEST000005','Acme 20V 2 Ah tool battery pack','Acme','ABC-123',{itemInfo:{title:{displayValue:'Acme 20V 2 Ah tool battery pack'},byLineInfo:{brand:{displayValue:'Acme'}},manufactureInfo:{itemPartNumber:{displayValue:'ABC-123'}}}})
];
const ctx=vm.createContext({URL,Response,Request,AbortSignal,TextDecoder,Uint8Array,console,Deno:{env:{get:k=>env[k]},serve:h=>{handler=h}},fetch:async(url,options)=>{
 requests.push({url,options});if(url.includes('findexactly_reserve'))return Response.json(allowBudget);
 if(url.includes('/auth/o2/token'))return Response.json({access_token:'simulated-server-token',expires_in:3600});
 if(url.includes('/catalog/v1/searchItems'))return Response.json({searchResult:{items:candidates,totalResultCount:20}},{status:upstreamStatus});
 throw Error('unexpected network call')
}});
vm.runInContext(source,ctx);
const request=(body,origin='https://gr8skul.com')=>new Request('https://project.example/functions/v1/findexactly-search',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
(async()=>{
 const q={term:'tool battery',brand:'Acme',model:'ABC-123',spec:'5 Ah, 20V',page:1};
 let r=await handler(request(q));
 assert.equal(r.status,503);assert.equal(requests.length,0);
 assert.equal((await handler(request(q,'https://unknown.example'))).status,403);
 Object.assign(env,{FIND_EXACTLY_LIVE:'true',FIND_EXACTLY_CLIENT_ID:'test-id',FIND_EXACTLY_CLIENT_SECRET:'test-secret',FIND_EXACTLY_CREDENTIAL_VERSION:'3.1',FIND_EXACTLY_DAILY_LIMIT:'25',SUPABASE_URL:'https://project.example',SUPABASE_SERVICE_ROLE_KEY:'test-role'});
 assert.equal((await handler(request({...q,page:11}))).status,400);
 assert.equal((await handler(request({...q,model:10}))).status,400);
 allowBudget=false;assert.equal((await handler(request(q))).status,429);assert.equal(requests.length,1);
 allowBudget=true;r=await handler(request(q));assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');const result=await r.json();
 assert.equal(result.items.length,1);assert.equal(result.items[0].asin,'TEST000001');assert.equal(result.items[0].price,'$10.00');assert.equal(result.items[0].availability,'IN_STOCK');assert.equal(result.checked,5);
 assert.deepEqual(result.rejected,{brand:1,model:1,type:1,spec:1,listing:0});assert.equal(result.nextPage,2);
 assert.equal(requests.filter(x=>x.url.includes('/auth/o2/token')).length,1);
 assert.equal(JSON.parse(requests.find(x=>x.url.includes('/catalog/')).options.body).brand,'Acme');
 assert.equal(JSON.parse(requests.find(x=>x.url.includes('/catalog/')).options.body).partnerTag,'findexactly-20');
 assert(!JSON.stringify(result).includes('test-secret'));
 await handler(request({...q,page:2}));assert.equal(requests.filter(x=>x.url.includes('/auth/o2/token')).length,1);
 upstreamStatus=403;assert.equal((await handler(request(q))).status,503);
 upstreamStatus=429;assert.equal((await handler(request(q))).status,429);
 ctx.fixture=item('TEST000006','Acme tool battery pack 5 Ah 20V','Acme','ABC-123',{detailPageURL:'https://evil.example/dp/TEST000006?tag=findexactly-20'});
 ctx.query=q;assert.equal(vm.runInContext('normalizeItem(fixture,query,new Date().toISOString()).reject',ctx),'listing');
 ctx.fixture=item('TEST000007','Acme tool battery pack 5 Ah 20V','Acme','ABC-123',{offersV2:{listings:[{isBuyBoxWinner:true,violatesMAP:true,price:{money:{currency:'USD',displayAmount:'$10.00',amount:10}}}]}});
 assert.equal(vm.runInContext('normalizeItem(fixture,query,new Date().toISOString()).product.price',ctx),'');
 console.log('PASS: disabled gate, origin and input validation, hard budget gate, OAuth token reuse, request schema, wrong brand/type/model/spec rejection, affiliate URL allowlist, MAP suppression, pagination, and upstream failures.');
})().catch(e=>{console.error(e);process.exitCode=1});
