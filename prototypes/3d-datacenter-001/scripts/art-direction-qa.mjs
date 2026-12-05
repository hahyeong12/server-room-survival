// Real Chrome, real UI actions, isolated temporary saves. Both captures use this identical route.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdir,writeFile,access} from 'node:fs/promises';
import {resolve} from 'node:path';
import {startStack,settle,snap,CHROME,GPU_ARGS} from './qa-lib.mjs';
import {click,places,canvasClick,readRequest,choosePlan,tab,advance,readAllTalk} from './phase5-ui.mjs';

const tag=process.argv.find(a=>a.startsWith('--tag='))?.slice(6)||'pass1';
if(!/^[a-zA-Z0-9_-]+$/.test(tag))throw new Error('Provide a unique safe tag');
const out=resolve(`../../docs/3d-world-expansion/qa/art-direction/${tag}`);
try{await access(resolve(out,'report.json'));throw new Error('Existing evidence is read-only: choose a new tag');}catch(e){if(e.code!=='ENOENT')throw e;}
await mkdir(resolve(out,'..'),{recursive:true});await mkdir(out);
const report={tag,checks:[],screenshots:[],performance:[],errors:[],slots:[],actions:[]};
let stack,browser,page;
const S=()=>snap(page);
async function shot(name){await settle(page,450);await page.screenshot({path:resolve(out,`${name}.png`)});report.screenshots.push(`${name}.png`);}
async function measure(name){await page.waitForTimeout(3500);const s=await S();report.performance.push({name,stats:s.stats,renderer:s.renderer,heap:s.heap});}
async function check(name,fn){await fn();report.checks.push({name,pass:true});console.log(`PASS ${name}`);}
async function visible(sel){assert.ok(await page.locator(sel).first().evaluate(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),`${sel} visible and clickable`);}
async function slots(){
  const snapshot=await S(),before=snapshot.game,r=before.requests[0],lighting=snapshot.renderer.illumination;
  for(const p of r.selection.slices){
    await click(page,`[data-preview-rack="${p.rack}"]`);
    const v=await page.locator('.rp-scene').evaluate(c=>({rack:c.dataset.focusRack,slots:JSON.parse(c.dataset.previewSlots)}));
    assert.equal(v.rack,p.rack);assert.deepEqual(v.slots[p.rack].flatMap((s,i)=>s==='planned'?[i]:[]),p.gpuSlots);
    report.slots.push({rack:p.rack,expected:p.gpuSlots,actual:v.slots[p.rack]});
  }
  assert.deepEqual((await S()).game,before,'preview is read-only');
  assert.deepEqual((await S()).renderer.illumination,lighting,'preview restores the active room lighting');
}
try{
  stack=await startStack({enginePort:8816,vitePort:5216});browser=await chromium.launch({executablePath:CHROME,headless:true,args:GPU_ARGS});
  const ctx=await browser.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1});
  await ctx.addInitScript(()=>{(localStorage.setItem('srs3d.opening.seen.v1','1'),localStorage.setItem('srs3d.qa.skip-opening','1'));localStorage.setItem('srs3d.autotime.v1','off');});
  page=await ctx.newPage();page.on('pageerror',e=>report.errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.goto(stack.url);await page.waitForFunction(()=>!!window.worldQA);await shot('01-modes');
  await click(page,'[data-new=tutorial]');await page.waitForTimeout(600);
  while(await page.locator('#talk-next').count())await click(page,'#talk-next');await click(page,'#coach-start');
  await check('world, campus and facility interiors',async()=>{
    await places(page,'world');await shot('02-world');await measure('world');await canvasClick(page,'world','SG');
    await places(page,'campus');await shot('03-campus');await measure('campus');
    for(const room of ['COOLING','NETWORK','POWER','UPS']){await canvasClick(page,'world',room,{dbl:true});await page.waitForTimeout(1200);await shot(`08-${room.toLowerCase()}`);await measure(room);await click(page,'#back');await page.waitForTimeout(1200);}
    await places(page,'noc');await click(page,'#noc-tools [data-noc-view=overview]');await page.waitForTimeout(1200);await shot('04-noc');await measure('noc');
    const beforeCamera=await S(),rect=await page.locator('#viewport canvas').first().boundingBox();
    await page.mouse.move(rect.x+rect.width*.65,rect.y+rect.height*.65);await page.mouse.down();
    await page.mouse.move(rect.x+rect.width*.65+90,rect.y+rect.height*.65+20,{steps:15});await page.mouse.up();await settle(page,600);
    assert.notDeepEqual((await S()).renderer.camera,beforeCamera.renderer.camera);assert.deepEqual((await S()).game,beforeCamera.game);
    await shot('04-noc-orbit');await click(page,'#noc-tools [data-noc-view=overview]');await page.waitForTimeout(1200);
    await click(page,'#noc-tools [data-noc-view=desk]');await page.waitForTimeout(1200);await shot('05-desk');
  });
  await check('plans A/B, shared 3D preview and exact engine slots',async()=>{
    await readRequest(page,1);await choosePlan(page,1,'performance',0);await shot('06-plan-a');await slots();
    await click(page,'[data-plan-option="performance:1"]');await shot('06-plan-b');await slots();await visible('[data-go-plan]');
    if(!['before','pass1','final'].includes(tag)){
      const height=await page.locator('.rp-scene').evaluate(c=>c.getBoundingClientRect().height);assert.ok(height>=180,`preview height ${height} >= 180px`);
      for(const p of (await S()).game.requests[0].selection.slices)await visible(`[data-preview-rack="${p.rack}"]`);
    }
    await page.setViewportSize({width:1920,height:1080});await shot('06-plan-1920');
    await page.setViewportSize({width:1280,height:720});await shot('06-plan-zoom150-equivalent');await visible('[data-go-plan]');
    report.zoom={physical:[1920,1080],cssViewport:[1280,720],note:'150% zoom layout equivalent (CSS viewport); no claim of changing Chrome zoom setting'};
    await page.setViewportSize({width:1366,height:768});await settle(page,500);
    await click(page,'[data-go-plan]');await page.waitForTimeout(1200);const s=await S();
    assert.equal(s.state.facility.selectedId,s.game.requests[0].selection.slices[0].rack);await shot('07-selected-rack');await visible('[data-start-job]');
    await click(page,'[data-start-job]');await shot('07-gpu-running');await measure('rack');
    const r=(await S()).game.requests[0];assert.equal((await S()).game.datacenter.gpuUsed,7);
    for(const p of r.allocation){const v=(await S()).slots[p.rack];assert.ok(v);report.slots.push({running:p.rack,slots:v});}
    await click(page,'[data-camera=aisle]');await page.waitForTimeout(1200);await shot('07-aisle');
    const beforeWalk=await S();await page.locator('#viewport canvas').first().focus();
    await page.keyboard.down('KeyW');await page.waitForTimeout(300);await page.keyboard.up('KeyW');await settle(page,500);
    assert.notDeepEqual((await S()).renderer.camera,beforeWalk.renderer.camera);assert.deepEqual((await S()).game,beforeWalk.game);
    await shot('07-aisle-walk');
    await click(page,'[data-camera=overview]');await page.waitForTimeout(1200);await click(page,'#ceiling-toggle');await shot('07-hall-ceiling');await measure('hall');
  });
  await check('actual fault, repair, new observation and tutorial result',async()=>{
    await advance(page);const fault=(await S()).game.journey.fault;assert.ok(fault);
    await places(page,'hall');await page.selectOption('#equipment-select',fault.rack);await click(page,'#focus-rack');await page.waitForTimeout(1200);await shot('09-fault');
    await tab(page,'diagnosis');await page.waitForSelector('[data-responses]');await shot('09-diagnosis');await click(page,`[data-repair=${fault.server}]`);
    await advance(page);await advance(page);await places(page,'hall');await page.selectOption('#equipment-select',fault.rack);await settle(page);await click(page,`[data-verify="${fault.rack}"]`);await shot('09-recovered');
    for(let i=0;i<10&&(await S()).game.requests[0].stage!=='done';i++)await advance(page);
    await tab(page,'result');await click(page,'[data-report]');assert.ok((await S()).game.journey.completed);await shot('10-success');
  });
  assert.deepEqual(report.errors,[]);report.actions=await page.evaluate(()=>worldQA.actions());
}catch(e){report.failure=e.stack;process.exitCode=1;console.error(e.stack);if(page)try{await shot('FAIL');}catch{}}
finally{await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser?.close();await stack?.stop();}
