const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('shop/index.html','utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const nodes={};
function node(tag){return {tag,children:[],handlers:{},attrs:{},hidden:false,value:'',textContent:'',append(...c){this.children.push(...c)},replaceChildren(...c){this.children=c},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this[k]},addEventListener(k,fn){this.handlers[k]=fn},reset(){for(const id of ['term','brand','model','spec'])nodes[id].value=''},scrollIntoView(){},focus(){},select(){}}}
const get=id=>nodes[id]??=node(id);
const fixture={asin:'TEST000001',detailUrl:'https://www.amazon.com/dp/TEST000001?tag=findexactly-20',brand:'Acme',name:'Acme tool battery pack',model:'ABC-123',specs:['5 Ah'],imageUrl:'https://m.media-amazon.com/images/I/fixture.jpg',price:'$10.00',availability:'IN_STOCK',condition:'New',seller:'Test seller',asOf:new Date().toISOString()};
let requests=[],fail=false;
const context=vm.createContext({URL,console,AbortController,setTimeout,clearTimeout,window:{addEventListener(){},setInterval(){}},document:{getElementById:get,createElement:node,querySelectorAll:()=>[]},fetch:async(url,opts)=>{const q=JSON.parse(opts.body);requests.push(q);if(fail)return {ok:false,status:429,json:async()=>({error:'search_budget'})};return {ok:true,json:async()=>({mode:'live',items:[fixture,...(q.page===2?[{...fixture,asin:'TEST000002',detailUrl:'https://www.amazon.com/dp/TEST000002?tag=findexactly-20'}]:[])],checked:5,rejected:{brand:4},page:q.page,nextPage:q.page===1?2:null})}}});
(async()=>{
 vm.runInContext(script.replace("const LIVE_SEARCH_ENDPOINT='';","const LIVE_SEARCH_ENDPOINT='https://mock.example/functions/v1/findexactly-search';"),context);
 for(const id of ['term','brand','model','spec'])get(id);
 assert.equal(requests.length,0);assert.equal(get('catalogGrid').children.length,17);
 get('term').value='tool battery';get('brand').value='Acme';get('model').value='ABC-123';
 get('searchForm').handlers.submit({preventDefault(){}});
 await new Promise(r=>setTimeout(r,10));
 assert.equal(requests.length,1);assert.equal(requests[0].model,'ABC-123');
 assert.equal(get('catalogGrid').children.length,1);assert.equal(get('nextPageWrap').hidden,false);
 assert.equal(get('catalogCount').textContent,'1 matching listing');
 assert.equal(get('amazonContentNotice').hidden,false);assert(get('matchSummary').textContent.includes('4 excluded'));
 get('nextPage').handlers.click();await new Promise(r=>setTimeout(r,10));assert.equal(get('catalogGrid').children.length,2);assert.equal(get('nextPageWrap').hidden,true);
 fail=true;get('searchForm').handlers.submit({preventDefault(){}});await new Promise(r=>setTimeout(r,10));assert.equal(get('emptyTitle').textContent,'Live search unavailable');assert(get('emptyText').textContent.includes('Search limit'));assert.equal(get('catalogGrid').children.length,0);
 get('clear').handlers.click();assert.equal(get('catalogGrid').children.length,17);
 assert.equal(vm.runInContext("liveLink('https://evil.example/dp/TEST000001?tag=findexactly-20','TEST000001')",context),'');
 console.log('PASS: live provider request (mock only), pagination/deduplication, listing display, count, rate-limit error, clear, no automatic lookup, URL checks.');
})().catch(e=>{console.error(e);process.exitCode=1});
