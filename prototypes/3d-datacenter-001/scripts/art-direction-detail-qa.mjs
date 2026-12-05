// Extra visual-only contracts: character dialogue, closing the desk, resource reuse and steady-state samples.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {startStack,settle,snap,CHROME,GPU_ARGS} from './qa-lib.mjs';
import {click,places,readRequest,choosePlan} from './phase5-ui.mjs';

const tag=process.argv.find(x=>x.startsWith('--tag='))?.slice(6)||'detail';
if(!/^[a-zA-Z0-9_-]+$/.test(tag))throw new Error('Provide a unique safe tag');
const out=resolve('../../docs/3d-world-expansion/qa/art-direction',tag);await mkdir(out); // no overwrites
const report={checks:[],errors:[],performance:[],started:new Date().toISOString()};
let stack,browser,page;
async function shot(name){await settle(page,400);await page.screenshot({path:join(out,name+'.png')});}
async function check(name,fn){await fn();report.checks.push({name,pass:true});console.log('PASS '+name);}
async function measure(name){
  await page.waitForTimeout(9000); // existing GPU timer holds 60 samples: let previous space/warm-up leave the window
  const actual=await page.evaluate(()=>new Promise(ok=>{
    const wallStart=performance.now(),samples=[];let last=wallStart;
    function frame(){const now=performance.now();samples.push(now-last);last=now;if(now-wallStart<2500)requestAnimationFrame(frame);
      else{samples.sort((a,b)=>a-b);ok({wallMs:now-wallStart,frames:samples.length,fps:samples.length*1000/(now-wallStart),p95Ms:samples[Math.floor(samples.length*.95)]});}}
    requestAnimationFrame(frame);
  }));
  const s=await snap(page);report.performance.push({name,actual,stats:s.stats,renderer:s.renderer,heap:s.heap});
}
try{
  stack=await startStack({enginePort:8817,vitePort:5217});browser=await chromium.launch({executablePath:CHROME,headless:true,args:GPU_ARGS});
  const ctx=await browser.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1});
  await ctx.addInitScript(()=>{(localStorage.setItem('srs3d.opening.seen.v1','1'),localStorage.setItem('srs3d.qa.skip-opening','1'));localStorage.setItem('srs3d.autotime.v1','off');});
  page=await ctx.newPage();page.on('pageerror',e=>report.errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.goto(stack.url);await page.waitForFunction(()=>!!window.worldQA);
  await check('original portrait and unchanged first-shift briefing',async()=>{
    await click(page,'[data-new=story]');await page.waitForSelector('#talk:not([hidden]) svg');await shot('arrival-dialogue');
    while(await page.locator('#talk-next').count())await click(page,'#talk-next');await click(page,'#coach-start');
  });
  await check('monitor close and return preserve the engine and selected tab',async()=>{
    const before=(await snap(page)).game;await click(page,'[data-leave-desk]');await page.waitForTimeout(1200);
    assert.equal(await page.locator('#workstation').isVisible(),false);assert.equal((await snap(page)).state.navigation.nocView,'overview');
    assert.deepEqual((await snap(page)).game,before);await shot('closed-monitor');
    await click(page,'#noc-tools [data-noc-view=desk]');await page.waitForTimeout(1200);assert.deepEqual((await snap(page)).game,before);
  });
  await check('repeated preview switches reuse GPU resources and never send an engine action',async()=>{
    await readRequest(page,1);await choosePlan(page,1,'performance',1);
    const parts=(await snap(page)).game.requests[0].selection.slices;
    for(const p of parts)await click(page,`[data-preview-rack="${p.rack}"]`);
    // Three registers culled meshes lazily on their first rendered view. Warm the complete set before checking reuse.
    for(let i=0;i<30;i++)await click(page,`[data-preview-rack="${parts[i%parts.length].rack}"]`);
    await page.waitForTimeout(1000);
    const before=await snap(page),actions=await page.evaluate(()=>worldQA.actions().length);
    for(let i=0;i<30;i++)await click(page,`[data-preview-rack="${parts[i%parts.length].rack}"]`);
    const after=await snap(page);report.reuse={warmupSwitches:30,switches:30,before:before.renderer,after:after.renderer};
    assert.deepEqual(after.game,before.game);assert.deepEqual(after.renderer.illumination,before.renderer.illumination);assert.equal(await page.evaluate(()=>worldQA.actions().length),actions);
    assert.equal(after.renderer.geometries,before.renderer.geometries);assert.equal(after.renderer.textures,before.renderer.textures);
    await shot('preview-resource-reuse');
  });
  await check('steady-state performance and requested display layouts',async()=>{
    await places(page,'world');await measure('world-warm');
    await places(page,'hall');await measure('hall-warm');
    await page.selectOption('#equipment-select','A-01');await click(page,'#focus-rack');await page.waitForTimeout(1300);await measure('rack-warm');
    await page.setViewportSize({width:1920,height:1080});await shot('rack-1920');
    await places(page,'noc');await page.setViewportSize({width:1280,height:720});await shot('zoom150-layout');
    assert.ok(await page.locator('[data-advance="10"]').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.right<=innerWidth;}));
    await page.setViewportSize({width:1920,height:1080});await shot('desk-1920');
    await click(page,'[data-leave-desk]');await page.waitForTimeout(1300);await shot('noc-1920');
  });
  assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack;console.error(e.stack);process.exitCode=1;if(page)try{await shot('FAIL');}catch{}}
finally{report.finished=new Date().toISOString();await writeFile(join(out,'report.json'),JSON.stringify(report,null,2));await browser?.close();await stack?.stop();}
