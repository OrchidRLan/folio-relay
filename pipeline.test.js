'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const {studio,normalize,contrast,colors}=require('./pipeline');
const b=require('./examples/walk.json');
const d={source:true,layout:true,access:true};
const core=studio();

test('four public outputs cannot see the private source notes',()=>{
  const result=core.draft(b);
  assert.equal(Object.keys(result.artifacts).length,4);
  assert.deepEqual(result.issues,[]);
  assert.doesNotMatch(JSON.stringify(result.artifacts),/route card|Bring headphones/);
  assert.match(result.artifacts['story.svg'],/height="1920"/);
  assert.match(result.artifacts['cover.svg'],/height="1350"/);
  assert.ok(fs.readFileSync('app.js','utf8').includes(JSON.stringify(b)));
});
test('an ungrounded claim and unchecked decisions hold the edition',()=>{
  assert.throws(()=>core.approve({...b,claim:'33 stops'},d));
  for(const k of Object.keys(d)) assert.throws(()=>core.approve(b,{...d,[k]:false}));
});
test('review goes stale on copy, source, style or version changes',()=>{
  const saved=core.approve(b,d);
  for(const patch of [{title:'New'},{evidence:'Another source'},{palette:'pond'}])
    assert.throws(()=>core.release({...b,...patch},saved),/Stale/);
  assert.throws(()=>studio({version:'v3'}).release(b,saved),/Stale/);
  saved.reviewed['caption.txt']='late edit';
  assert.throws(()=>core.release(b,saved),/Stale/);
});
test('extensions can add constraints and output targets',()=>{
  const other=studio({version:'print-v1',rules:[q=>q.title.length>12?['Cut']:[]],
    formats:{'label.txt':q=>q.title+' '+String(q.excerpt)}});
  assert.equal(other.draft(b).artifacts['label.txt'],'River Echoes undefined');
  assert.throws(()=>other.approve({...b,title:'A longer version'},d));
  assert.throws(()=>studio({formats:{}}));
  assert.throws(()=>studio({version:'a',formats:{'a/b.txt':()=>''}}));
});
test('SVG text is escaped and all palettes support dark text',()=>{
  const r=core.draft({...b,title:'<wind> & water'});
  assert.match(r.artifacts['cover.svg'],/&lt;wind&gt; &amp; water/);
  for(const pair of Object.values(colors)) assert.ok(contrast(...pair)>=4.5);
  assert.throws(()=>normalize({other:'unused'}));
  assert.throws(()=>core.approve({...b,palette:'absent'},d));
});
test('CLI only creates a fresh, reviewed release directory',t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'edition-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const review=path.join(root,'review.json'), out=path.join(root,'public');
  fs.writeFileSync(review,JSON.stringify(core.approve(b,d)));
  const run=()=>spawnSync(process.execPath,['cli.js','release','examples/walk.json',review,out]);
  assert.equal(run().status,0);
  assert.equal(fs.readdirSync(out).length,4);
  assert.equal(run().status,2);
});
