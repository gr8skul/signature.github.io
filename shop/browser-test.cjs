const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const calls=[];
  await page.route('https://api.tavily.com/search',async route=>{
   const body=route.request().postDataJSON();calls.push(body);
   if(body.query.includes('unobtainium'))return route.fulfill({status:429,contentType:'application/json',body:'{"error":{"code":"ip_rate_limit_exceeded"}}'});
   const data=body.include_domains?{results:[{title:'Europe Classic ISBN 9780792292944',url:'https://www.walmart.com/ip/example',content:'ISBN 9780792292944'},{title:'Wrong size map',url:'https://www.target.com/p/example',content:'ISBN 9780792292937'}]}:{answer:'Synthetic test summary',results:[{title:'Synthetic test source',url:'https://example.org/product',content:'Test only'},{title:'Amazon listing',url:'https://amazon.com/dp/1234567890',content:'Test'}]};
   await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
  });
  await page.goto('file://'+process.cwd()+'/shop/index.html');
  const search=q=>page.evaluate(q=>searchProducts(q).map(x=>x.model),q);
  assert.equal(await page.evaluate(()=>CATALOG.length),20);
  assert.deepEqual(await search({term:'battery',brand:'DEWALT',spec:'5 Ah'}),['DCB205']);
  assert.deepEqual(await search({term:'battery',brand:'DEWALT',model:'DCB205-2'}),[]);
  assert.deepEqual(await search({term:'electric guitar tuning machines',brand:'GraphTech',spec:'right-handed'}),['PRL-8721-C0']);
  assert.deepEqual(await search({term:'bass tuning machines',brand:'Graph Tech',spec:'left-handed 6 string'}),[]);
  assert.deepEqual(await search({term:'wall map Europe 48 inches wide'}),['gpw2-euro07']);
  assert.deepEqual(await search({term:'Detailed wall map of Europe close to 48 inches wide at the lowest price'}),['RE00620075','RE00620412','gpw2-euro07']);
  assert.deepEqual(await search({term:'map',model:'9780792292944'}),['RE00620075']);
  assert.deepEqual(await search({term:'map without lamination'}),[]);
  await page.getByRole('button',{name:'48-inch Europe wall map'}).click();
  await page.waitForFunction(()=>!document.getElementById('liveLeads').hidden);
  assert.equal(await page.locator('#catalogGrid .product').count(),3);
  assert.equal(await page.locator('#liveLeadGrid .lead-card').count(),1);
  assert.match(await page.locator('#catalogGrid .product').first().innerText(),/24\.95/);
  assert.equal(calls[0].exclude_domains.includes('amazon.com'),true);
  assert.equal(await page.locator('#catalogGrid .product').first().locator('.retailer-check').count(),4);
  assert.match(await page.locator('#catalogGrid .product').first().innerText(),/No exact listing confirmed yet/);
  await page.locator('#catalogGrid .product').first().getByRole('button',{name:'Check popular retailers'}).click();
  await page.waitForFunction(()=>document.querySelector('#catalogGrid .product').textContent.includes('Exact identifier mentioned'));
  const retail=page.locator('#catalogGrid .product').first().locator('.retailer-check');
  assert.match(await retail.nth(1).innerText(),/Exact identifier mentioned/);
  assert.match(await retail.nth(2).innerText(),/No exact listing found/);
  assert.equal(calls[1].include_domains.includes('amazon.com'),true);
  await page.locator('#term').fill('unobtainium widget');await page.locator('#searchButton').click();
  await page.waitForFunction(()=>document.getElementById('matchSummary').textContent.includes('Free web-search limit reached'));
  assert.match(await page.locator('#emptyTitle').innerText(),/No matching product/);
  assert.equal(await page.locator('#catalogGrid .product').count(),0);
  await page.locator('#researchPanel summary').click();
  const data={products:[
   {brand:'Example',model:'EX1000',name:'Test product',source:'https://example.org/item',specs:['Exact requirement'],evidence:[{requirement:'test',fact:'test',url:'https://example.org/spec'}],offers:[{seller:'Shop',url:'https://example.org/buy',price:20,shipping:4}]},
   {brand:'Fake',model:'X01',name:'Bad URL',source:'javascript:alert(1)',specs:['fake'],evidence:[]}
  ]};
  await page.locator('#importData').fill(JSON.stringify(data));await page.locator('#importButton').click();
  assert.equal(await page.locator('#catalogGrid .product').count(),1);
  assert.match(await page.locator('#catalogGrid').innerText(),/Research result · review cited evidence/);
  assert.match(await page.locator('#catalogGrid').innerText(),/24\.00/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
  assert.deepEqual(errors,[]);
  await page.locator('#clear').click();assert.equal(await page.locator('#catalogGrid .product').count(),20);
  assert.equal(await page.locator('#guides .guide').count(),10);
  assert.equal(await page.evaluate(()=>new URL(productUrl('B000CZ0R42')).searchParams.get('tag')),'findexactly-20');
  console.log('PASS: catalog, natural-language map approximation, strict identities, independent-source search, retailer checks, limit handling, imports, mobile width, affiliate tag and preserved guides.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
