/* Browser UI for the pure verification engine; inputs never leave the browser. */
(function(){
'use strict';
const E=window.FindExactly,S=window.FindExactlySamples,$=id=>document.getElementById(id);
const statuses={
  reference:{label:'Reference match',short:'Reference match',description:'Every requirement matches the linked reference.',tone:'reference'},
  listing:{label:'Listing claim only',short:'Claim only',description:'All values match, but at least one lacks independent reference evidence.',tone:'listing'},
  uncertain:{label:'Uncertain',short:'Uncertain',description:'Missing or conflicting evidence; not recommended as a match.',tone:'uncertain'},
  rejected:{label:'Excluded',short:'Excluded',description:'At least one explicit specification contradicts your request.',tone:'rejected'}
};
const checkTone={reference:'reference',listing:'listing',unknown:'uncertain',conflict:'uncertain',fail:'rejected'};
const checkLabel={reference:'Reference match',listing:'Claim only',unknown:'Not established',conflict:'Conflict',fail:'Mismatch'};
// Separate reference index: every demo document is indexed by product identity,
// never linked to a listing merely because it sits in the same input row.
const referenceIndex=E.createReferenceIndex(Object.entries(S).flatMap(([cat,scenario])=>scenario.rows.flatMap(([, , text])=>text?[{text,facts:E.parseListing(text,cat,'reference').facts}]:[])));
let mode='samples' ,results=[],filter='all',lastContext='',lastMode=mode,selectedPreset='webcam';
function make(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
function append(p,...cs){p.append(...cs);return p}
function button(txt,cls,onClick){const b=make('button',cls,txt);b.type='button';b.addEventListener('click',onClick);return b}
function setDirty(){if(results.length||lastContext)$('dirty').hidden=false;}
function renderSpecs(values={}){
  const cat=$('category').value;
  const frag=document.createDocumentFragment();
  for(const id of E.categories[cat].fields){
    const f=E.types[id],wrap=make('div','field'),label=make('label','',f.label+' (optional)'),input=make('input');
    input.id='spec-'+id;label.htmlFor=input.id;input.placeholder=f.placeholder;input.maxLength=100;input.value=values[id]||'';input.autocomplete='off';
    if(id==='handedness'||id==='instrument'){
      const select=make('select');select.id=input.id;for(const [v,t] of [['','Any'],...(id==='handedness'?[['left','Left-handed'],['right','Right-handed']]:[['bass','Bass'],['guitar','Guitar']])]){const opt=make('option','',t);opt.value=v;select.append(opt)}
      select.value=values[id]||'';wrap.append(label,select);
    }else wrap.append(label,input);
    frag.append(wrap);
  }
  $('specFields').replaceChildren(frag);
}
function getQuery(){const category=$('category').value;const q={category,brand:$('brand').value,model:$('model').value};for(const id of E.categories[category].fields)q[id]=$('spec-'+id).value;return q}
function syncPresets(){for(const b of $('presets').children)b.setAttribute('aria-pressed',String(b.dataset.id===selectedPreset))}
function loadPreset(cat,run=true){
  selectedPreset=cat;$('category').value=cat;const q=S[cat].query;$('brand').value=q.brand||'';$('model').value=q.model||'';renderSpecs(q);syncPresets();$('fieldError').hidden=true;
  if(mode==='paste'){setDirty();return}
  if(run)runCheck();
}
function changeMode(next){mode=next;$('sampleMode').setAttribute('aria-pressed',String(next==='samples'));$('pasteMode').setAttribute('aria-pressed',String(next==='paste'));$('customArea').hidden=next!=='paste';$('modeHint').textContent=next==='samples'?'The catalog contains invented listings and simulated reference sheets, not real offers. See exactly why each result is accepted or withheld.':'Paste a seller listing and optionally a same-model reference sheet. No text is sent to a server.';$('fieldError').hidden=true;setDirty();if(next==='samples')runCheck();else if($('listing').value.trim())runCheck();else $('listing').focus();}
function makeCandidate(title,raw,ref,index,demo){
  const cat=$('category').value,l=E.parseListing(raw,cat,'listing');
  if(demo)ref=E.lookupReference(referenceIndex,l.facts).text;
  const r=E.parseListing(ref,cat,'reference');
  return {id:String(index),title,listing:l.facts,reference:r.facts,warnings:[...new Set([...l.warnings,...r.warnings])],unparsed:[...l.unparsed.map(t=>'Listing: '+t),...r.unparsed.map(t=>'Reference: '+t)],referenceLabel:demo?'Simulated manufacturer reference':'User-supplied reference (not authenticated)',listingLabel:demo?'Simulated listing':'Pasted listing',raw,ref};
}
function runCheck(){
  const query=getQuery();let req;
  try{req=E.normalizeRequirements(query);if(mode==='paste'&&!$('listing').value.trim())throw Error('Paste product listing text first.');}
  catch(e){$('fieldError').textContent=e.message;$('fieldError').hidden=false;return}
  $('fieldError').hidden=true;
  const source=mode==='samples'?(S[query.category]?.rows||[]):[[($('listing').value.split(/\n/).find(x=>x.trim())||'Pasted listing').trim().slice(0,140),$('listing').value,$('reference').value]];
  results=source.map(([title,raw,ref],i)=>{let candidate=makeCandidate(title,raw,ref,i,mode==='samples');return {...E.evaluate(candidate,query),raw:candidate.raw,ref:candidate.ref}});
  const rank={reference:0,listing:1,uncertain:2,rejected:3};results.sort((a,b)=>rank[a.status]-rank[b.status]);
  lastMode=mode;lastContext=Object.entries(req).map(([id,v])=>E.display(id,v)).join(' · ');
  filter='all';$('dirty').hidden=true;render();
}
function statusChip(s,txt){return make('span','pill '+s,txt)}
function render(){
  $('resultContext').textContent=lastContext;$('resultScope').textContent=results.length+' '+(lastMode==='samples'?'sample':'pasted')+' '+(results.length===1?'listing':'listings')+' checked';
  const counts=Object.fromEntries(Object.keys(statuses).map(s=>[s,results.filter(r=>r.status===s).length]));
  $('stats').replaceChildren(...Object.entries(statuses).map(([k,m])=>append(make('div','stat '+k),make('strong','',String(counts[k])),make('span','',m.label))));
  $('tabs').replaceChildren(...[['all','All ('+results.length+')'],...Object.entries(statuses).map(([k,m])=>[k,m.short+' ('+counts[k]+')'])].map(([id,label])=>{let b=button(label,'tab',()=>{filter=id;renderTabs();renderCards();});b.dataset.filter=id;b.setAttribute('aria-pressed',String(id===filter));return b}));
  renderCards();
}
function renderTabs(){for(const b of $('tabs').children)b.setAttribute('aria-pressed',String(b.dataset.filter===filter))}
function renderCards(){
  const visible=results.filter(r=>filter==='all'||r.status===filter);
  if(!visible.length){$('cards').replaceChildren(append(make('div','empty'),make('h3','','No results in this view'),make('p','',results.length?'Choose another result filter.':'No sample catalog for this product type. Switch to Paste a listing to test your own data.')));return}
  $('cards').replaceChildren(...visible.map(renderCard));
}
function renderCard(r){
  const meta=statuses[r.status],article=make('article','result'),top=make('div','result-top'),body=make('div'),chips=make('div','checks-summary');
  append(body,make('h3','',r.title),make('p','',meta.description));
  const blockers=r.checks.filter(x=>['fail','unknown','conflict'].includes(x.status));
  for(const c of (blockers.length?blockers:r.checks))chips.append(make('span','check-chip '+checkTone[c.status],c.label+': '+(c.status==='fail'?(c.reference.join(' / ')||c.listing.join(' / ')||'Mismatch'):c.status==='unknown'?'not established':c.status==='conflict'?'conflicting':c.required)));
  append(body,chips);append(top,body,statusChip(r.status,meta.label));article.append(top);
  const details=make('details','evidence');details.append(make('summary','','Why this result? Check evidence'));
  details.append(make('p','',r.link.reason+(r.link.linked?' '+r.referenceLabel+'.':'')));
  if(r.status==='reference')details.append(make('p','','A reference match compares specifications; it does not certify the seller or physical item.'));
  const checks=make('div','checks');
  for(const c of r.checks){
    const box=make('div','check'),head=append(make('div','check-head'),make('strong','',c.label),statusChip(checkTone[c.status],checkLabel[c.status]));
    const vals=make('div','check-values');for(const [label,value] of [['Required',c.required],['Listing',c.listing.join(' / ')||'Not stated'],['Linked reference',c.reference.join(' / ')||'Not established']])vals.append(append(make('div'),make('small','',label),make('b','',value)));
    append(box,head,vals,make('div','reason',c.reason));
    if(c.evidence.length){const ul=make('ul','quotes');for(const e of c.evidence)ul.append(make('li','',(e.source==='listing'?'Listing: ':'Reference: ')+(e.quote||String(e.value))));box.append(ul)}
    checks.append(box);
  }
  details.append(checks);
  if(r.details.length){details.append(make('p','','Other explicit specifications (not required)'));const extras=make('div','details');for(const x of r.details)extras.append(append(make('div'),make('strong','',x.label),make('p','','Listing: '+(x.listing.join(' / ')||'Not stated')+' • Reference: '+(x.reference.join(' / ')||'Not established'))));details.append(extras)}
  if(r.warnings.length){const w=append(make('div','warnings'),make('strong','','Marketing / ambiguity flags'));const ul=make('ul');for(const msg of r.warnings)ul.append(make('li','',msg));w.append(ul);details.append(w)}
  if(r.unparsed.length){const raw=append(make('details','raw'),make('summary','','Unparsed text (not used as evidence)'),make('pre','',r.unparsed.join('\n')));details.append(raw)}
  const input=append(make('details','raw'),make('summary','','Original input text'),make('pre','','Listing:\n'+r.raw+(r.ref?'\n\nReference:\n'+r.ref:'')));details.append(input);
  article.append(details);return article;
}
for(const [id,s] of Object.entries(S)){let b=button(s.title,'',()=>loadPreset(id));b.dataset.id=id;$('presets').append(b)}
for(const [id,c] of Object.entries(E.categories)){let o=make('option','',c.label);o.value=id;$('category').append(o)}
$('sampleMode').addEventListener('click',()=>changeMode('samples'));$('pasteMode').addEventListener('click',()=>changeMode('paste'));
$('category').addEventListener('change',()=>{selectedPreset='';syncPresets();renderSpecs();setDirty()});
$('requirements').addEventListener('input',setDirty);$('requirements').addEventListener('submit',e=>{e.preventDefault();runCheck()});
$('loadPasteExample').addEventListener('click',()=>{const cat=$('category').value,s=S[cat]||S.webcam; if(!S[cat])loadPreset('webcam',false); const row=s.rows[1];$('listing').value=row[0]+'\n'+row[1];$('reference').value=row[2];setDirty();runCheck()});
$('clearPaste').addEventListener('click',()=>{$('listing').value='';$('reference').value='';setDirty();$('listing').focus()});
loadPreset('webcam');
})();
