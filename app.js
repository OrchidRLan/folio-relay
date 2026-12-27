'use strict';
const seed={"series":"Open Ear Society","title":"River Echoes","deck":"A listening walk along the old canal.","claim":"12 stops along the water","detail":"Saturday  /  16:00    ·    North Pier","alt":"Coral ripples surround a dark circle like sound spreading over water.","evidence":"Field guide, route card 07","excerpt":"River Echoes includes 12 stops along the water. Bring headphones.","edition":"07","palette":"rose"};
(() => {
  const studio=Folio.studio();
  const $=id=>document.getElementById(id);
  const captions={series:'Series',edition:'Edition',title:'Headline',deck:'Introduction',claim:'Claim to verify',detail:'Event details',alt:'Description of the artwork'};
  for(const [name,label] of Object.entries(captions)){
    const field=document.createElement('label');
    field.textContent=label;
    const control=document.createElement(['alt','deck'].includes(name)?'textarea':'input');
    control.id=name;control.maxLength=2000;
    field.append(control);$('inputs').append(field);
  }
  let draft, receipt, url;
  const visited=new Set(), decisions=['source','layout','access'];
  const read=()=>Object.fromEntries(Folio.fields.map(k=>[k,$(k).value]));
  const choice=()=>$('format').value;
  const verdict=()=>Object.fromEntries(decisions.map(k=>[k,$(k).checked]));
  const names=Object.keys(studio.draft(seed).artifacts);
  for(const name of names) $('format').add(new Option(name,name));
  function state(){
    const ok=!draft.issues.length && names.every(k=>visited.has(k)) && Object.values(verdict()).every(Boolean);
    $('approve').disabled=!ok || !!receipt;
    $('download').disabled=$('receipt').disabled=!receipt;
    $('status').textContent=receipt?'Approved · Save one artifact or use the review with the CLI.':
      ok?'Ready for approval':'Draft · '+visited.size+' of '+names.length+' formats inspected';
  }
  function show(){
    const name=choice(), data=draft.artifacts[name];
    visited.add(name);
    if(url)URL.revokeObjectURL(url);
    const art=document.createElement(name.endsWith('.svg')?'img':'pre');
    if(name.endsWith('.svg')){
      url=URL.createObjectURL(new Blob([data],{type:'image/svg+xml'}));
      art.alt=draft.brief.alt;art.src=url;
    }else art.textContent=data;
    $('board').replaceChildren(art);
    $('artifacts').replaceChildren(...names.map(k=>{
      const b=document.createElement('button');b.textContent=(visited.has(k)?'✓ ':'○ ')+k;
      b.setAttribute('aria-current',String(name===k));
      b.onclick=()=>{$('format').value=k;show();$('artifacts').children[names.indexOf(k)].focus();};
      return b;
    }));
    const palette=Folio.colors[draft.brief.palette]||Folio.colors.rose;
    $('dimensions').textContent=name.endsWith('.svg')?'1080 × '+(name==='cover.svg'?1350:1920):'UTF-8';
    $('ratio').textContent=Folio.contrast(...palette).toFixed(1)+' : 1 contrast';
    state();
  }
  function update(){
    receipt=null;visited.clear();
    for(const key of decisions) $(key).checked=false;
    draft=studio.draft(read());
    $('checks').classList.toggle('hold',!!draft.issues.length);
    $('checks').textContent=draft.issues.join('\n')||'✓  Automated checks passed';
    show();
  }
  function open(input){
    const brief=Folio.normalize(input);
    if(!Object.hasOwn(Folio.colors,brief.palette)) throw Error();
    for(const key of Folio.fields) $(key).value=brief[key];
    update();
  }
  function save(name,value){
    const data=typeof value==='string'?value:JSON.stringify(value,null,2);
    const a=document.createElement('a');a.download=name;
    a.href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  $('format').onchange=show;
  for(const k of Folio.fields) { $(k).maxLength=2000;$(k).oninput=update; }
  for(const k of decisions) $(k).onchange=()=>{receipt=null;state();};
  $('load').onclick=()=>$('file').click();
  $('file').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file)return;
    try{if(file.size>65536) throw Error();open(JSON.parse(await file.text()));}
    catch{$('status').textContent='Unsupported brief. Open a JSON file under 64 KiB.';}
  };
  $('save').onclick=()=>save('brief.json',draft.brief);
  $('approve').onclick=()=>{receipt=studio.approve(read(),verdict());state();};
  $('receipt').onclick=()=>save('review.json',receipt);
  $('download').onclick=()=>save(choice(),studio.release(read(),receipt)[choice()]);
  open(seed);
})();
