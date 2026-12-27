// Dependency-free UI harness for machines without a browser binary.
// For real layout/interaction tests use browser-test.cjs with Playwright + Chromium.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const dir=__dirname,nodes=new Map();
class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.handlers={};this.dataset={};this.value='';this.hidden=false;this.type='';this._text=''}
 set id(v){this._id=v;nodes.set(v,this)}
 get id(){return this._id}
 set textContent(v){this._text=String(v);this.children=[]}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('')}
 append(...cs){for(const c of cs){if(c.tagName==='#fragment')this.append(...c.children);else this.children.push(c)}}
 replaceChildren(...cs){this._text='';this.children=[];this.append(...cs)}
 addEventListener(t,f){this.handlers[t]=f}
 setAttribute(k,v){this.attrs[k]=v}
 focus(){this.focused=true}
 click(){this.handlers.click?.({preventDefault(){}})}
}
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
for(const m of html.matchAll(/<([a-z]+)[^>]+id="([^"]+)"/g)){let e=new Element(m[1]);e.id=m[2]}
const doc={createElement:t=>new Element(t),createDocumentFragment:()=>new Element('#fragment'),getElementById:id=>nodes.get(id)};
const c=vm.createContext({document:doc,console});c.window=c;
for(const f of ['engine.js','samples.js','lab.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),c);
const n=id=>nodes.get(id),stats=()=>n('stats').children.map(x=>x.children[0].textContent);
assert.deepEqual(stats(),['1','1','3','1']);assert.equal(n('cards').children.length,6);
n('tabs').children.find(b=>b.dataset.filter==='rejected').click();assert.equal(n('cards').children.length,1);assert.match(n('cards').textContent,/1920 × 1080/);
n('presets').children.find(b=>b.dataset.id==='battery').click();assert.deepEqual(stats(),['1','1','1','3']);
n('pasteMode').click();assert.equal(n('customArea').hidden,false);n('loadPasteExample').click();assert.equal(n('cards').children.length,1);assert.match(n('cards').textContent,/Excluded/);
const submit=()=>n('requirements').handlers.submit({preventDefault(){}});
n('listing').value='Category: Battery\nBrand: Milwaukee\nModel: TEST-A\nPlatform: M18\nVoltage: 18V\nCapacity: 5Ah\n<script>alert(1)</script>';
n('reference').value='Category: Battery\nBrand: Milwaukee\nModel: TEST-A\nPlatform: M18\nVoltage: 18V\nCapacity: 5Ah';submit();assert.deepEqual(stats(),['1','0','0','0']);
n('reference').value=n('reference').value.replace('TEST-A','TEST-B');submit();assert.deepEqual(stats(),['0','1','0','0']);
n('spec-ah').value='nonsense';submit();assert.equal(n('fieldError').hidden,false);
n('sampleMode').click();n('presets').children.find(b=>b.dataset.id==='webcam').click();assert.deepEqual(stats(),['1','1','3','1']);
console.log('PASS: UI initialization, presets, result filters, pasted data, mismatch handling, edits and error states (DOM harness).');
