/* Find Exactly — retailer-independent product evidence evaluator.
   No network access, credentials, tracking, or persistent storage.
   This module compares evidence, not physical authenticity. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.FindExactly=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const clean=v=>String(v??'').trim().replace(/[–—−]/g,'-').replace(/×/g,'x').replace(/\s+/g,' ');
  const key=v=>clean(v).normalize('NFKC').toLowerCase();
  const brands={'graphtech':'graph tech','graph tech':'graph tech','hewlett packard':'hp','hp':'hp'};
  const brand=v=>brands[key(v)]||key(v);
  const positive=(v,units='')=>{const m=key(v).match(new RegExp('^(\\d+(?:\\.\\d+)?)\\s*(?:'+(units||'')+')?$','i'));return m&&Number.isFinite(+m[1])&&+m[1]>0?+m[1]:null};
  function resolution(v){
    const k=key(v);
    const aliases={'4k':'3840x2160','4k uhd':'3840x2160','uhd':'3840x2160','2160p':'3840x2160','1080p':'1920x1080','full hd':'1920x1080','fhd':'1920x1080','720p':'1280x720','1440p':'2560x1440','qhd':'2560x1440'};
    if(aliases[k])return aliases[k];
    let m=k.match(/^(\d{3,5})\s*x\s*(\d{3,5})(?:\s*(?:pixels|px))?$/);return m?m[1]+'x'+m[2]:null;
  }
  function capacity(v){
    const m=key(v).match(/^(\d+(?:\.\d+)?)\s*(tb|gb|mb)$/);return m&&+m[1]>0?+m[1]*({tb:1000,gb:1,mb:.001}[m[2]]):null;
  }
  function ratio(v){let m=key(v).match(/^(\d+)\s*[:/]\s*(\d+)$/);if(!m||+m[1]===0||+m[2]===0)return null;return Math.max(+m[1],+m[2])/Math.min(+m[1],+m[2]);}
  function hand(v){const k=key(v);if(/^(left|left-handed|left handed|lh)$/.test(k))return 'left';if(/^(right|right-handed|right handed|rh)$/.test(k))return 'right';return null;}
  const text=v=>key(v)||null;
  const field=(label,normalize,aliases,placeholder,format)=>({label,normalize,aliases,placeholder,format:format||String});
  const common={
    brand:field('Brand',brand,['brand'],'e.g. Milwaukee'),
    manufacturer:field('Manufacturer',brand,['manufacturer','made by'],'e.g. MilwaukEE'),
    model:field('Exact model / part number',text,['model','model number','part number','mpn'],'e.g. M18-5X'),
    category:field('Product type',text,['category','product type','type'],'')
  };
  const specs={
    nativeResolution:field('Native resolution',resolution,['native resolution','native video resolution','true capture resolution','native capture resolution','native panel resolution','panel resolution'],'e.g. 3840 × 2160',v=>v.replace('x',' × ')),
    outputResolution:field('Output / supported resolution',resolution,['output resolution','supported resolution','upscaled resolution','maximum output resolution','max output resolution'],'e.g. 4K',v=>v.replace('x',' × ')),
    fps:field('Frame rate at native resolution',v=>positive(v,'fps'),['native frame rate','frame rate at native resolution','native fps'],'e.g. 30',v=>v+' fps'),
    sensorResolution:field('Sensor resolution',resolution,['sensor resolution'],'e.g. 4K',v=>v.replace('x',' × ')),
    generalFps:field('Unqualified frame rate',v=>positive(v,'fps'),['frame rate','fps'],'e.g. 30',v=>v+' fps'),
    platform:field('Battery platform',text,['platform','battery platform','compatible platform'],'e.g. M18'),
    voltage:field('Nominal voltage',v=>positive(v,'v|volts?'),['nominal voltage','voltage'],'e.g. 18',v=>v+' V'),
    ah:field('Battery capacity',v=>positive(v,'ah|amp[- ]?hours?'),['capacity','battery capacity','amp hours'],'e.g. 5',v=>v+' Ah'),
    storage:field('Actual capacity',capacity,['actual capacity','storage capacity','capacity','drive capacity'],'e.g. 2 TB',v=>v>=1000?(v/1000)+' TB':v+' GB'),
    interface:field('Interface',text,['interface','connector','connection'],'e.g. USB 3.2'),
    continuous:field('Continuous / RMS power',v=>positive(v,'w|watts?'),['continuous power','continuous watts','rms power','rms watts','rated continuous output'],'e.g. 100',v=>v+' W'),
    peak:field('Peak power',v=>positive(v,'w|watts?'),['peak power','max power','maximum power'],'e.g. 200',v=>v+' W'),
    strings:field('String count',v=>{const n=positive(v,'strings?');return Number.isInteger(n)?n:null},['strings','string count','number of strings'],'e.g. 6'),
    handedness:field('Handedness',hand,['handedness','orientation','hand'],'left or right'),
    ratio:field('Gear ratio',ratio,['gear ratio','tuning ratio','ratio'],'e.g. 1:61',v=>'1:'+v),
    drive:field('Drive / chuck type',text,['drive','drive type','chuck','chuck type'],'e.g. 1/2 inch chuck'),
    instrument:field('Instrument type',text,['instrument','instrument type'],'bass or guitar')
  };
  const categories={
    webcam:{label:'Webcam',aliases:['webcam','web camera','usb webcam'],fields:['nativeResolution','fps'],info:['outputResolution','sensorResolution','generalFps']},
    battery:{label:'Power tool battery',aliases:['battery','power tool battery','tool battery','replacement battery','cordless battery'],fields:['platform','voltage','ah'],info:[]},
    television:{label:'Television',aliases:['television','tv','smart tv'],fields:['nativeResolution'],info:['outputResolution']},
    storage:{label:'Storage drive',aliases:['storage drive','hard drive','ssd','solid state drive','external drive'],fields:['storage','interface'],info:[]},
    amplifier:{label:'Amplifier',aliases:['amplifier','amp','power amplifier'],fields:['continuous'],info:['peak']},
    tuner:{label:'Instrument tuning machine',aliases:['instrument tuning machine','tuner','tuning machine','tuning machines','bass tuners','guitar tuners'],fields:['instrument','strings','handedness','ratio'],info:[]},
    drill:{label:'Cordless drill',aliases:['drill','cordless drill','drill driver'],fields:['platform','voltage','drive'],info:[]},
    other:{label:'Other / exact model',aliases:[],fields:[],info:[]}
  };
  const types={...common,...specs};
  const categoryOf=v=>{const k=key(v);for(const [id,c] of Object.entries(categories))if(id===k||c.aliases.includes(k))return id;return k||null};
  const normalize=(id,v)=>/^(?:unknown|n\/a|not stated|not specified|not available|none|-)$/i.test(clean(v))?null:id==='category'?categoryOf(v):types[id]?.normalize(v)??null;
  const display=(id,v)=>v==null?'Not stated':id==='category'?(categories[v]?.label||v):types[id]?.format(v)||String(v);
  const definitions=cat=>['category','brand','model',...(categories[cat]?.fields||[])];
  const supported=cat=>[...definitions(cat),'manufacturer',...(categories[cat]?.info||[])];
  const evidence=(field,value,source='listing',quote='',method='structured')=>({field,value,source,quote,method});
  function parseListing(raw,cat,source='listing'){
    const input=String(raw??'').slice(0,18000);
    const allowed=supported(cat);
    const facts=[],warnings=[],unparsed=[];
    const labels=new Map();
    for(const id of allowed)for(const label of types[id]?.aliases||[])labels.set(label,id);
    const add=(id,value,quote,method='label')=>{if(!allowed.includes(id))return;const normalized=normalize(id,value);if(normalized!==null&&normalized!=='')facts.push(evidence(id,value,source,quote,method));else{unparsed.push(quote);}};
    for(const line of input.split(/\n|;/).map(x=>x.trim()).filter(Boolean)){
      const match=line.match(/^\s*([^:]{1,55}):\s*(.+)$/);
      const id=match&&labels.get(key(match[1]));
      if(id){add(id,match[2],line);continue;}
      let found=false;
      // Positive phrase recognition is conservative: marketing-only headline terms are never evidence.
      const patterns={
        nativeResolution:/\b(?:native(?:\s+(?:capture|panel|video))?(?:\s+resolution)?)\s*(?:is|=|of)?\s*(\d{3,5}\s*[x×]\s*\d{3,5}|(?:2160|1080|720|1440)p|4k(?:\s+uhd)?|full hd|fhd|qhd|uhd)\b/gi,
        outputResolution:/\b(?:upscaled(?:\s+to)?|interpolated(?:\s+to)?|supports?|output(?:\s+resolution)?)\s*(?:is|=|of)?\s*(\d{3,5}\s*[x×]\s*\d{3,5}|(?:2160|1080|720|1440)p|4k(?:\s+uhd)?|full hd|fhd|qhd|uhd)\b/gi,
        continuous:/\b(\d+(?:\.\d+)?)\s*(?:w|watts?)\s*(?:rms|continuous)\b/gi,
        peak:/\b(\d+(?:\.\d+)?)\s*(?:w|watts?)\s*(?:peak|max(?:imum)?)\b/gi,
        platform:/\b(?:compatible with|fits|replacement for|for)\s+(?:milwaukee\s+)?(m12|m18)\b/gi
      };
      // Negated or qualified phrases must be reviewed rather than accepted.
      if(!/\b(?:not|no|non[- ]native|fake|false|never|without|may|up to|claimed|advertised|simulated)\b/i.test(line))
        for(const [id,regex] of Object.entries(patterns))if(allowed.includes(id))for(const m of line.matchAll(regex)){add(id,m[1],m[0],'explicit phrase');found=true;}
      if(!found)unparsed.push(line);
    }
    const warning=(test,message)=>{if(test.test(input))warnings.push(message)};
    warning(/\b(?:compatible with|replacement for|fits|aftermarket|works with|for\s+(?:milwaukee|dewalt|makita|ryobi))\b/i,'Compatibility is not proof of brand or original manufacture.');
    warning(/\b(?:upscal\w*|interpolat\w*|4k ready|4k support|supports? 4k|4k output|4k compatible)\b/i,'Output or upscaling is not native capture or panel resolution.');
    warning(/\b(?:peak|max(?:imum)? power|PMPO)\b/i,'Peak or maximum power is not continuous power.');
    warning(/\b(?:up to|equivalent|simulated|virtual|approx\.?|claimed|advertised)\b/i,'Qualified marketing language alone cannot establish an exact specification.');
    warning(/\b(?:style|inspired by|unbranded|generic|third.party)\b/i,'Brand association or style does not establish manufacturer identity.');
    return {facts,warnings,unparsed};
  }
  function dedupe(facts,id){
    const map=new Map();
    for(const f of facts){if(f.field!==id)continue;const v=normalize(id,f.value);if(v==null||v==='')continue;const k=JSON.stringify(v);if(!map.has(k))map.set(k,{value:v,evidence:[]});map.get(k).evidence.push(f);}
    return [...map.values()];
  }
  function normalizeRequirements(input){
    if(!categories[input?.category])throw Error('Choose a supported product type.');
    const out={category:input.category};
    for(const id of definitions(input.category).slice(1)){
      if(clean(input[id])==='')continue;
      const n=normalize(id,input[id]);
      if(n==null||n==='')throw Error('Enter a valid '+types[id].label.toLowerCase()+'.');
      out[id]=n;
    }
    if(Object.keys(out).length<2)throw Error('Enter at least one required brand, model or specification.');
    return out;
  }
  // A reference must belong to the same exact brand and model, and category.
  // A matching identity does not authenticate the physical product or seller.
  function referenceIdentity(listing,reference){
    if(!reference.length)return {linked:false,reason:'No independent reference supplied.'};
    for(const id of ['brand','model','category']){
      const a=dedupe(listing,id),b=dedupe(reference,id);
      if(a.length!==1||b.length!==1||a[0].value!==b[0].value)return {linked:false,reason:'Reference not used: exact '+types[id].label.toLowerCase()+' does not uniquely match the listing.'};
    }
    return {linked:true,reason:'Reference linked by exact brand, model and product type.'};
  }
  function identityKey(facts){
    const parts=['category','brand','model'].map(id=>dedupe(facts,id));
    if(parts.some(x=>x.length!==1))return null;
    return JSON.stringify(parts.map(x=>x[0].value));
  }
  function createReferenceIndex(records){
    const index=new Map();
    for(const record of records){
      const facts=(record.facts||[]).filter(f=>f.source==='reference'),k=identityKey(facts);
      if(k===null)continue;
      const list=index.get(k)||[];
      list.push({facts,text:String(record.text||'')});index.set(k,list);
    }
    return index;
  }
  function lookupReference(index,listing){
    const k=identityKey(listing);
    const matches=k===null?[]:index.get(k)||[];
    return {facts:matches.flatMap(m=>m.facts),text:[...new Set(matches.map(m=>m.text))].join('\n---\n')};
  }
  function evaluate(candidate,requirements){
    const req=normalizeRequirements(requirements);
    const listing=Array.isArray(candidate.listing)?candidate.listing.filter(f=>f.source==='listing'):[];
    const reference=Array.isArray(candidate.reference)?candidate.reference.filter(f=>f.source==='reference'):[];
    const link=referenceIdentity(listing,reference);
    const usable=link.linked?reference:[];
    const checks=Object.entries(req).map(([id,required])=>{
      const l=dedupe(listing,id),r=dedupe(usable,id),lv=l.map(x=>x.value),rv=r.map(x=>x.value);
      let status,reason;
      if(r.length===1&&rv[0]!==required){status='fail';reason='Reference contradicts the requested value.';}
      else if(r.length>1||l.length>1||(r.length&&l.length&&rv[0]!==lv[0])){status='conflict';reason='Evidence disagrees; do not treat this requirement as satisfied.';}
      else if(r.length===1){status='reference';reason=l.length?'Listing and linked reference agree.':'Linked reference supplies the missing value.';}
      else if(l.length===1&&lv[0]!==required){status='fail';reason='Listing states a different value.';}
      else if(l.length===1){status='listing';reason='Listing claims a match; not independently established.';}
      else{status='unknown';reason='No explicit usable evidence for this requirement.';}
      return {field:id,label:types[id].label,required:display(id,required),listing:l.map(x=>display(id,x.value)),reference:r.map(x=>display(id,x.value)),status,reason,evidence:[...l,...r].flatMap(x=>x.evidence)};
    });
    const status=checks.some(x=>x.status==='fail')?'rejected':checks.some(x=>['unknown','conflict'].includes(x.status))?'uncertain':checks.every(x=>x.status==='reference')?'reference':'listing';
    const details=supported(req.category).filter(id=>!Object.hasOwn(req,id)).flatMap(id=>{const l=dedupe(listing,id),r=dedupe(usable,id);return l.length||r.length?[{label:types[id].label,listing:l.map(x=>display(id,x.value)),reference:r.map(x=>display(id,x.value))}]:[]});
    return {id:candidate.id,title:candidate.title,status,checks,details,link,warnings:candidate.warnings||[],unparsed:candidate.unparsed||[],referenceLabel:candidate.referenceLabel||'',listingLabel:candidate.listingLabel||'Listing'};
  }
  return {schemaVersion:1,categories,types,definitions,supported,normalize,display,evidence,parseListing,normalizeRequirements,referenceIdentity,createReferenceIndex,lookupReference,evaluate};
});
