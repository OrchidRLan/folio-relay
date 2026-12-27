const {chromium,webkit,firefox} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const {pathToFileURL} = require('node:url');

async function check(engine) {
  const browser = await engine.launch(engine===chromium ? {executablePath: process.env.CHROMIUM_PATH} : {});
  try {
    const p = await browser.newPage({offline:engine!==webkit,viewport:{width:1280,height:876},acceptDownloads:true});
    // WebKit's offline switch also disables file and blob URLs.
    await p.route(/^https?:/,route=>route.abort());
    p.setDefaultTimeout(10000);
    const errors=[];
    p.on('pageerror', e=>errors.push(e.message));
    p.on('request', r=>{if (/^https?:/.test(r.url())) errors.push('Network request');});
    await p.goto(pathToFileURL(process.argv[2] || 'index.html').href);
    const download = async selector=>{
      const [d]=await Promise.all([p.waitForEvent('download'),p.click(selector)]);
      return fs.readFile(await d.path(),'utf8');
    };
    if (process.env.CAPTURE && engine===chromium)
      await p.screenshot({path:'examples/preview.png',fullPage:true});
    const studio=require('../pipeline').studio();
    const b=require('../examples/walk.json');
    assert.ok(await p.isDisabled('#approve'));
    await p.waitForFunction(()=>document.querySelector('#board img')?.naturalWidth===1080);
    await p.fill('#claim','999 stops');
    await p.waitForSelector('#checks.hold');
    await p.setInputFiles('#file','examples/walk.json');
    await p.waitForFunction(()=>document.querySelector('#claim').value.startsWith('12'));
    for(const f of ['story.svg','caption.txt','description.txt']) await p.selectOption('#format',f);
    for(const k of ['source','access','layout']) await p.check('#'+k);
    await p.click('#approve');
    const saved=JSON.parse(await download('#receipt'));
    const released=studio.release(b,saved);
    assert.equal(released['description.txt'],await download('#download'));
    await p.selectOption('#format','cover.svg');
    assert.equal(released['cover.svg'],await download('#download'));
    await p.fill('#evidence','Updated source');
    assert.ok(await p.isDisabled('#download'));
    assert.ok(!await p.isChecked('#layout'));
    for(const width of [320,390,800,1280]){
      await p.setViewportSize({width,height:820});
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow at '+width);
    }
    assert.deepEqual(errors,[]);
    console.log(engine.name(), 'OK');
  } finally {await browser.close();}
}
(async()=>{
  for(const engine of (process.env.ALL_ENGINES ? [chromium,webkit,firefox] : [chromium]))
    await check(engine);
})().catch(err=>{console.error(err);process.exitCode=1;});
