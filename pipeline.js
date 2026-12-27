'use strict';
const Folio=(()=>{
  const fields=['series','title','deck','claim','detail','alt','evidence','excerpt','edition','palette'];
  const colors={
    rose:['#f4a6ac','#202021','#b61535'],
    pond:['#b7dfbf','#122e23','#22604f'],
    citrus:['#ffd55e','#30241d','#903600']
  };
  const lengths=[29,21,70,46,49,400,120,900,12,12];
  function normalize(input){
    if(!input || typeof input!=='object' || Array.isArray(input) ||
      Object.keys(input).some(k=>!fields.includes(k))) throw Error('Unknown brief fields');
    const out={};
    for(const key of fields){
      const value=input[key]??'';
      if(typeof value!=='string' || value.length>2000) throw Error('Invalid field '+key);
      out[key]=value.replace(/\s+/gu,' ').trim();
    }
    return out;
  }
  function escape(s){
    return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  }
  const measure=text=>Array.from(text).reduce((n,c)=>n+(/[^\u0000-\u00ff]/u.test(c)?1:/[WM@]/.test(c)?.94:/[il .,:!]/.test(c)?.30:.63),0);
  const fit=(text,max,size)=>Math.min(size,Math.floor(max/Math.max(.5,measure(text))));
  function contrast(a,b){
    function luma(s){
      const [r,g,b]=s.slice(1).match(/../g).map(v=>{
        const c=parseInt(v,16)/255;
        return c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4;
      });
      return .2126*r+.7152*g+.0722*b;
    }
    const x=luma(a),y=luma(b);
    return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
  }
  const rules=[
    b=>fields.filter(k=>!b[k]).map(k=>'Required · '+k),
    b=>fields.filter((k,i)=>Array.from(b[k]).length>lengths[i]).map(k=>'Too long · '+k),
    b=>b.claim && !b.excerpt.includes(b.claim)?['Claim must appear verbatim in the excerpt']:[],
    b=>Object.hasOwn(colors,b.palette) && contrast(...colors[b.palette])>=4.5 ? [] : ['Review palette contrast'],
    b=>['title','deck','claim','series','detail'].filter(k=>fit(b[k],944,135)<24).map(k=>'Shorten copy · '+k),
    b=>fields.some(k=>/[\u0000-\u0008\u000e-\u001f]/u.test(b[k]))?['Remove control characters']:[]
  ];
  function describe(b){
    return [b.series,b.title,b.deck,b.claim,b.detail,b.alt].join(' · ');
  }
  function poster(b,height){
    const [paper,ink,spot]=Object.hasOwn(colors,b.palette)?colors[b.palette]:colors.rose;
    const center=height*.535;
    const radius=(height-525)/2;
    const out=[`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${height}" viewBox="0 0 1080 ${height}" role="img" aria-labelledby="t d">`,
      `<title id="t">${escape(b.title)}</title><desc id="d">${escape(describe(b))}</desc>`,
      `<rect width="1080" height="${height}" fill="${paper}"/>`];
    const line=(y)=>out.push(`<path d="M54 ${y}H1026" stroke="${ink}" stroke-width="3"/>`);
    function text(value,x,y,size,bold=false,anchor='start',width=944){
      const px=fit(value,width,size);
      out.push(`<text x="${x}" y="${y}" fill="${ink}" text-anchor="${anchor}" font-family="Arial,sans-serif" font-size="${Math.max(px,1)}" font-weight="${bold?'bold':'normal'}">${escape(value)}</text>`);
    }
    text(b.series,54,75,34,true,'start',680);
    text('# '+b.edition,1026,75,33,false,'end',235);
    line(105);
    text(b.title,48,258,148,true);
    text(b.deck,55,322,38);
    out.push(`<g fill="none" stroke="${spot}" stroke-width="4" transform="translate(540 ${center})">`);
    for(let n=0;n<48;n++){
      const a=n/47,rx=(95+350*a).toFixed(1),ry=(radius*(.19+.62*a)).toFixed(1);
      const shift=(Math.sin(a*Math.PI*2)*77).toFixed(2);
      out.push(`<ellipse cx="${shift}" cy="0" rx="${rx}" ry="${ry}" transform="rotate(${(a*28-14).toFixed(2)})"/>`);
    }
    out.push(`</g><circle cx="540" cy="${center}" r="${Math.min(86,radius*.22)}" fill="${ink}"/>`);
    line(height-181);
    text(b.claim,54,height-109,54,true);
    text(b.detail,54,height-49,34);
    out.push('</svg>');
    return out.join('\n');
  }
  const formats={
    'cover.svg':b=>poster(b,1350),
    'story.svg':b=>poster(b,1920),
    'caption.txt':b=>[b.title,b.deck,b.claim,b.detail,'',b.series].join('\n'),
    'description.txt':describe
  };
  function studio(extra={}){
    const outputs={...formats,...extra.formats};
    const checks=[...rules,...(extra.rules||[])];
    const version=extra.version||'core-v1';
    if((extra.rules||extra.formats) && !extra.version) throw Error('Supply an extension version');
    for(const name of Object.keys(outputs)){
      if(!/^[a-z][a-z0-9_-]*\.(svg|txt|md)$/.test(name)) throw Error('Invalid artifact name');
    }
    function draft(input){
      const brief=normalize(input);
      const issues=checks.flatMap(run=>run(Object.freeze(brief)));
      // Evidence stays inside the review desk. Renderers only receive public copy.
      const {evidence,excerpt,...visible}=brief;
      const artifacts=Object.fromEntries(Object.entries(outputs).map(([name,render])=>[name,render(Object.freeze(visible))]));
      if(Object.values(artifacts).some(v=>typeof v!=='string'||!v.trim())) issues.push('Empty output');
      return {brief,issues,artifacts,version};
    }
    function approve(input,decisions){
      const d=draft(input);
      if(d.issues.length || decisions?.source!==true || decisions?.layout!==true || decisions?.access!==true)
        throw Error('Finish checks before approval');
      return {version,brief:d.brief,decisions:{source:true,layout:true,access:true},
        reviewed:d.artifacts};
    }
    function release(input,receipt){
      const current=approve(input,receipt?.decisions);
      if(receipt.version!==version || JSON.stringify(current.brief)!==JSON.stringify(receipt.brief) ||
        JSON.stringify(current.reviewed)!==JSON.stringify(receipt.reviewed)) throw Error('Stale review. Inspect the changed edition.');
      return current.reviewed;
    }
    return {draft,approve,release};
  }
  return {fields,colors,studio,contrast,normalize};
})();
if(typeof module!=='undefined') module.exports=Folio;
