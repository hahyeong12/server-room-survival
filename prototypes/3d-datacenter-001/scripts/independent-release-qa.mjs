// Supplemental independent release audit: real UI actions, temporary saves and Chrome profile.
// Complements release-qa.mjs with two actually started allocations, a short story demo and a new fault on auto time.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {startStack,settle,qaLaunch} from './qa-lib.mjs';
import * as U from './phase6-ui.mjs';
import {readAllTalk} from './phase5-ui.mjs';

const out=resolve(process.argv.find(x=>x.startsWith('--out='))?.slice(6)??'../../docs/3d-world-expansion/qa/release/codex-independent');
await mkdir(out,{recursive:true});
const stack=await startStack({enginePort:8807,vitePort:5207});
const browser=await chromium.launch({...qaLaunch(),headless:true});
const report={checks:[],errors:[],notes:[],startedAt:new Date().toISOString()};
let ctx,page;
async function open(mode,auto=false){
  await ctx?.close();ctx=await browser.newContext({viewport:{width:1600,height:900}});
  await ctx.addInitScript(a=>{(localStorage.setItem('srs3d.opening.seen.v1','1'),localStorage.setItem('srs3d.qa.skip-opening','1'));if(!a)localStorage.setItem('srs3d.autotime.v1','off');},auto);
  page=await ctx.newPage();page.on('pageerror',e=>report.errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
  await page.goto(stack.url);await page.waitForFunction(()=>window.worldQA);
  await U.click(page,`[data-new=${mode}]`);await settle(page,600);
  if(mode==='tutorial'||mode==='story'){
    while(await page.locator('#talk:not([hidden]) #talk-next').count())await U.click(page,'#talk-next');
    await U.click(page,'#coach-start');
  }else await readAllTalk(page);
}
const G=()=>U.G(page);
async function start(index=0){
  const rid=(await G()).requests[0].id;
  if((await U.req(page,rid)).unread)await U.read(page,rid);
  await readAllTalk(page);
  await U.choose(page,rid,'performance',index);
  const selected=(await U.req(page,rid)).selection.slices;
  await readAllTalk(page);
  await U.startHall(page,rid);
  const run=await U.req(page,rid),s=await U.S(page);
  assert.equal(run.stage,'running');
  assert.deepEqual(run.allocation.map(p=>[p.server,p.gpuSlots,p.power]),selected.map(p=>[p.server,p.gpuSlots,p.power]));
  for(const p of run.allocation)for(const slot of p.gpuSlots){
    assert.equal(s.game.servers.find(x=>x.key===p.server).slots[slot],rid);
    assert.equal(s.slots[p.rack][slot],'mine');
  }
  return {rid,selected};
}
async function check(name,fn){const t=Date.now();try{await fn();report.checks.push({name,pass:true,ms:Date.now()-t});console.log('PASS',name);}
  catch(e){report.checks.push({name,pass:false,error:e.stack});console.log('FAIL',name,e.stack);await page?.screenshot({path:join(out,`independent-fail-${report.checks.length}.png`)});}}
try{
  await check('A and B each start their exact engine allocation and light those actual 3D slots',async()=>{
    const plans=[];
    for(const index of [0,1]){await open('free');const x=await start(index);plans.push(x.selected);
      await page.screenshot({path:join(out,`allocation-${index}.png`)});}
    assert.notDeepEqual(plans[0],plans[1]);report.notes.push({allocations:plans});
  });
  await check('short story demo: route -> GPU selection -> actual start -> automatic engine progress -> result',async()=>{
    const began=Date.now();await open('story',true);
    const rid=(await G()).requests[0].id;
    await U.read(page,rid);await U.click(page,`[data-route-map="${rid}"]`);
    await page.waitForSelector('#route-dialog[open]');assert.ok(await page.locator('#route-dialog .rm-flow').count());
    await page.screenshot({path:join(out,'first-play-route.png')});await page.keyboard.press('Escape');
    await start(1);const initial=(await U.req(page,rid)).progress;
    assert.equal(await page.locator('#auto-state').getAttribute('data-state'),'run');
    await page.waitForFunction(id=>window.worldQA.snapshot().game.requests.find(r=>r.id===id).stage==='done',rid,{timeout:60000});
    const g=await G(),r=g.requests.find(x=>x.id===rid);
    assert.equal(r.progress,100);assert.ok(r.progress>initial);assert.equal(g.datacenter.gpuUsed,0);
    const actions=await page.evaluate(()=>window.worldQA.actions());
    assert.ok(actions.some(e=>e.ok&&e.action.type==='advance_time'&&e.action.via==='auto'));
    await page.screenshot({path:join(out,'first-play-result.png')});
    report.notes.push({firstJobMs:Date.now()-began,clock:g.clock.label,progress:r.progress,
      limit:'Scripted clicks do not establish human reading time or enjoyment.'});
  });
  await check('new tutorial hardware fault stops automatic time and freezes progress until a response',async()=>{
    await open('tutorial',true);const {rid}=await start(0);
    await page.waitForFunction(id=>window.worldQA.snapshot().game.requests.find(r=>r.id===id).stage==='hw_fault',rid,{timeout:15000});
    assert.equal(await page.locator('#auto-state').getAttribute('data-state'),'off');
    const before=await G();assert.equal(before.requests[0].progress,0);
    await page.waitForTimeout(4000);const after=await G();
    assert.equal(after.clock.minute,before.clock.minute);assert.equal(after.requests[0].progress,0);
    await page.screenshot({path:join(out,'auto-fault-stopped.png')});
    report.notes.push({fault:after.journey.fault,clock:after.clock.label});
  });
}finally{
  await ctx?.close();await browser.close();await stack.stop();
  report.finishedAt=new Date().toISOString();report.pass=report.checks.every(c=>c.pass)&&report.errors.length===0;
  await writeFile(join(out,'independent-browser.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({pass:report.pass,checks:report.checks.length,errors:report.errors}));
  if(!report.pass)process.exitCode=1;
}
