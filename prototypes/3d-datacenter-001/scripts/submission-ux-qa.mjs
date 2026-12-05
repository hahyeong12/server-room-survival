// Issue #12. Installed Chrome, actual clicks only; snapshots and API responses are read-only evidence.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {startStack,settle,snap,CHROME,GPU_ARGS} from './qa-lib.mjs';
import {click,places,canvasClick,readRequest,choosePlan,startInHall,tab,advance,readAllTalk,drainScreens,advanceUntil,screenOpen,toastText} from './phase5-ui.mjs';

const tag=process.argv.find(x=>x.startsWith('--tag='))?.slice(6)||'before';
const out=resolve(`../../docs/3d-world-expansion/qa/submission-ux/${tag}`);await mkdir(out,{recursive:true});
const report={tag,viewport:{width:1366,height:768,dpr:1},checks:[],steps:[],responses:[],errors:[],screenshots:[]};
let stack,browser,page;
const S=()=>snap(page),step=async()=>(await S()).game?.journey?.current?.id;
async function shot(name){await page.waitForTimeout(300);await page.screenshot({path:resolve(out,`${name}.png`)});report.screenshots.push(`${name}.png`);}
async function largeShot(name){
  await page.setViewportSize({width:1920,height:1080});await settle(page,500);await shot(`${name}-1920`);
  await page.setViewportSize({width:1366,height:768});await settle(page,500);
}
async function previewReadOnly(){
  const before=await S(),responses=report.responses.length;
  for(const rack of before.game.requests.find(r=>r.id===before.game.focus).selection.slices.map(p=>p.rack)){
    await page.locator(`[data-preview-rack="${rack}"]`).click();await settle(page,150);
    assert.equal(await page.locator('.rp-scene').getAttribute('data-focus-rack'),rack);
  }
  const after=await S();assert.deepEqual(after.game,before.game,'preview camera is read-only');
  assert.equal(report.responses.length,responses,'preview camera sends no engine actions');
  await page.locator('.rp-scene').screenshot({path:resolve(out,'preview-detail.png')});report.screenshots.push('preview-detail.png');
}
async function log(name){const s=await S();report.steps.push({name,journey:s.game.journey,route:s.state.navigation,coach:s.coach,requests:s.game.requests,clock:s.game.clock});}
async function visible(sel){const ok=await page.locator(sel).first().evaluate(e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&e.contains(document.elementFromPoint(x,y));});assert.ok(ok,`${sel} visible and clickable without scrolling`);}
async function goPlan(rid){
  const before=(await S()).game.requests.find(r=>r.id===rid).selection;await visible('[data-go-plan]');
  const preview=await page.locator('.rp-scene').evaluate(c=>({slots:JSON.parse(c.dataset.previewSlots),racks:JSON.parse(c.dataset.previewRacks)}));
  assert.deepEqual(preview.racks,before.slices.map(p=>p.rack));
  for(const p of before.slices)assert.deepEqual(preview.slots[p.rack].map((s,i)=>s==='planned'?i:-1).filter(i=>i>=0),p.gpuSlots);
  await click(page,'[data-go-plan]');await page.waitForTimeout(1400);
  const s=await S();assert.equal(s.state.navigation.route,'hall');assert.equal(s.state.facility.selectedId,before.slices[0].rack);
  assert.deepEqual(s.game.requests.find(r=>r.id===rid).selection,before);await visible('[data-start-job]');
  report.steps.push({name:'direct hall transfer',selection:before,camera:await page.evaluate(()=>worldQA.cameraState()),rack:s.state.facility.selectedId});
}
async function check(name,fn){try{await fn();report.checks.push({name,pass:true});console.log(`PASS ${name}`);}catch(e){report.checks.push({name,pass:false,error:e.stack});await shot(`FAIL-${report.checks.length}`);await log(name);console.log(`FAIL ${name}: ${e.message}`);throw e;}}
async function open(mode){
  const ctx=await browser.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1});
  await ctx.addInitScript(()=>{(localStorage.setItem('srs3d.opening.seen.v1','1'),localStorage.setItem('srs3d.qa.skip-opening','1'));localStorage.setItem('srs3d.autotime.v1','off');});
  page=await ctx.newPage();page.on('pageerror',e=>report.errors.push(e.message));page.on('dialog',d=>d.accept());
  page.on('response',async r=>{if(r.url().includes('/actions'))try{const b=await r.json();report.responses.push({action:r.request().postDataJSON(),ok:b.ok,current:b.game?.journey?.current?.id,stages:b.game?.requests?.map(x=>x.stage)});}catch{}});
  await page.goto(stack.url);await page.waitForFunction(()=>!!window.worldQA);await click(page,`[data-new=${mode}]`);await page.waitForTimeout(600);
  while(await page.locator('#talk-next').count())await click(page,'#talk-next');await click(page,'#coach-start');
  return ctx;
}
async function explore(){await places(page,'campus');await canvasClick(page,'world','COOLING');await canvasClick(page,'world','COOLING',{dbl:true});await page.waitForTimeout(900);await click(page,'#back');await page.waitForTimeout(900);}
async function repairAndFinish(){
  await advance(page);const fault=(await S()).game.journey.fault;assert.ok(fault);
  await tab(page,'diagnosis');await page.waitForSelector('[data-responses]');await click(page,`[data-repair=${fault.server}]`);
  await advance(page);await advance(page);
  await places(page,'hall');await page.selectOption('#equipment-select',fault.rack);await settle(page);await click(page,`[data-verify="${fault.rack}"]`);
  for(let i=0;i<10&&(await S()).game.requests[0].stage!=='done';i++)await advance(page);
  assert.equal((await S()).game.requests[0].stage,'done');assert.equal((await S()).game.datacenter.gpuUsed,0);
}
async function tutorial(){
  await explore();
  const handlers={
    world:()=>places(page,'world'),origin:()=>canvasClick(page,'world','SG'),read:()=>readRequest(page,1),
    compare:()=>click(page,'[data-open-plan]'),choose:async()=>{await page.waitForSelector('[data-plan-option="performance:1"]');await click(page,'[data-plan-option="performance:1"]');},
    hall:()=>goPlan(1),rack:async()=>{const r=(await S()).game.requests[0];await canvasClick(page,'rack',r.selection.slices[0].rack);},
    start:()=>click(page,'[data-start-job]'),time:()=>advance(page),diagnose:()=>tab(page,'diagnosis'),
    respond:async()=>click(page,`[data-repair=${(await S()).game.journey.fault.server}]`),
    recover:async()=>{await advance(page);await advance(page);},
    verify:async()=>{await places(page,'hall');await click(page,'[data-camera=overview]');await page.waitForTimeout(1300);const f=(await S()).game.journey.fault;await canvasClick(page,'rack',f.rack);await click(page,`[data-verify="${f.rack}"]`);},
    finish:()=>advance(page),report:async()=>{await tab(page,'result');await click(page,'[data-report]');}
  };
  for(let i=0;i<30;i++){
    const id=await step();if(!id)break;assert.ok(handlers[id],id);
    await log(`before-${id}`);await shot(`tutorial-${id}`);
    assert.ok(await page.locator('.coach-spot').count()<=1,'only one highlighted DOM target');
    const s=await S();assert.ok(s.coach.spot||s.coach.ring,`${id}: actionable coach target`);
    await handlers[id]();await settle(page,350);assert.notEqual(await step(),id,`${id} advances`);
    if(id==='choose'){
      await visible('[data-go-plan]');await shot('tutorial-selected-plan');await previewReadOnly();await largeShot('tutorial-selected-plan');
      const before=(await S()).game;await stack.restartEngine();await page.reload();await page.waitForFunction(()=>window.worldQA?.snapshot().gameId);await settle(page,800);
      const after=(await S()).game;assert.equal(after.id,before.id);assert.deepEqual(after.requests,before.requests);assert.deepEqual(after.journey.current,before.journey.current);
      await tab(page,'plan');await visible('[data-go-plan]');await shot('tutorial-resumed-plan');
    }
    if(id==='hall')await shot('tutorial-focused-rack');
    if(id==='start'){assert.equal((await S()).game.datacenter.gpuUsed,7);await shot('tutorial-gpu-assigned');}
  }
  const g=(await S()).game;assert.ok(g.journey.completed);assert.equal(g.requests[0].stage,'done');assert.equal(g.datacenter.gpuUsed,0);assert.equal((await S()).coach.active,false);
  await visible('[data-next=story]');await shot('tutorial-complete');
}
async function storyJob(rid,mode='performance'){
  await drainScreens(page);await readAllTalk(page);await readRequest(page,rid);await choosePlan(page,rid,mode,0);await shot(`story-${rid}-plan`);
  await goPlan(rid);await shot(`story-${rid}-rack`);await click(page,'[data-start-job]');
}
async function resultVisible(){
  const rows=page.locator('#screen-dialog[open] .screen-actions button');for(let i=0;i<await rows.count();i++)await visible(`#screen-dialog[open] .screen-actions button:nth-child(${i+1})`);
  assert.equal(await page.locator('#screen-dialog[open]').evaluate(e=>e.scrollTop),0);
}
try{
  stack=await startStack({enginePort:8812,vitePort:5212});browser=await chromium.launch({executablePath:CHROME,headless:true,args:GPU_ARGS});report.browser=browser.version();
  await check('out-of-order UI: finish work before visiting request origin',async()=>{
    await open('tutorial');await explore();assert.equal(await step(),'world');
    await readRequest(page,1);await choosePlan(page,1,'performance',1);await shot('01-plan');await startInHall(page,1);await shot('02-start');await repairAndFinish();
    if(tag==='before'){await places(page,'world');await canvasClick(page,'world','SG');await tab(page,'plan');await shot('03-completed-job-plan');assert.equal(await step(),'compare');return;}
    // The creator's real save: job #1 done (100 points, resources back) and the customer reply read, origin never looked up.
    let g=(await S()).game;assert.equal(g.requests[0].stage,'done');assert.equal(g.datacenter.gpuUsed,0);assert.equal(g.story.result?.score??100,100);
    await tab(page,'result');await click(page,'[data-report]');await shot('02b-reported-before-origin');
    assert.equal(await step(),'world');assert.match(await page.locator('#goal-hint').innerText(),/이미 정상 완료/,'the world step does not announce a new request');
    await places(page,'world');await page.waitForTimeout(900);
    // The path is dark (no fake lighting) yet the screen alone says which country to click.
    g=(await S()).game;let s=await S();assert.equal(await step(),'origin');assert.deepEqual(g.world.paths,[],'a finished request is not re-lit');
    const hint=await page.locator('#goal-hint').innerText();assert.match(hint,/싱가포르\(SG\)/);assert.doesNotMatch(hint,/빛나는 경로/);
    assert.equal(s.coach.ring?.id,'SG','3D ring on the real origin country');assert.match(s.coach.spotSelector||'',/data-country=SG/,'the clickable [SG] button is marked too');
    const progress=await page.locator('#goal-progress').innerText();assert.match(progress,/고객 업무 · 요청 #1 정상 완료/);assert.match(progress,/남은 튜토리얼 실습 1개: 요청 출처 찾기/);
    assert.match(await page.locator('#context-card').innerText(),/출발 국가는 싱가포르\(SG\)/);
    await visible('#goal-progress');await visible('[data-country=SG]');await log('origin-guide-dark-path');await shot('03-origin-guide-dark-path');await largeShot('03-origin-guide-dark-path');
    const misclicks=g.journey.misclicks;await canvasClick(page,'world','SG');await settle(page,300);
    assert.match(await toastText(page),/요청 #1 .*출발 국가입니다/,'a correct look-up is confirmed, not called a misclick');assert.doesNotMatch(await toastText(page),/도착한 요청이 없습니다/);
    g=(await S()).game;assert.equal(g.journey.misclicks,misclicks,'the real origin is not counted as a misclick');assert.ok(g.journey.completed,'earlier real work is kept: nothing else is asked');
    assert.equal(g.requests[0].stage,'done');assert.equal(g.datacenter.gpuUsed,0);
    await visible('[data-next=story]');assert.match(await page.locator('#screen-dialog[open]').innerText(),/튜토리얼 실습을 모두 마쳤습니다/);await shot('out-of-order-complete');
  });
  if(tag!=='before'){
    await check('normal tutorial: actual UI, exact slots, gold targets, recovery and final report',async()=>{await open('tutorial');await tutorial();});
    await check('story chapters 1 and 2: requests → decisions → direct hall → engine results',async()=>{
      await open('story');await shot('story-request');
      for(let i=0;i<3;i++){const rid=(await S()).game.requests.find(r=>r.stage==='incoming').id;await storyJob(rid);await advanceUntil(page,s=>s.game.requests.find(r=>r.id===rid).stage==='done');if(i<2)await drainScreens(page);}
      assert.equal(await screenOpen(page),'chapter-clear');await resultVisible();await shot('chapter1-clear');
      await click(page,'[data-next=next-chapter]');await readAllTalk(page);
      const [jp,us]=(await S()).game.story.chapter2.requestIds;await readRequest(page,jp);await readRequest(page,us);await readAllTalk(page);
      await storyJob(jp);await storyJob(us,'economy');await advanceUntil(page,s=>s.game.story.done,{onEach:()=>drainScreens(page)});
      assert.equal(await screenOpen(page),'chapter-clear');assert.equal((await S()).game.story.chapter.state,'cleared');await resultVisible();await shot('chapter2-clear');
      const id=(await S()).gameId;report.campaign=id;
      await click(page,'[data-next=menu]');await page.waitForSelector('[data-chapter-save]');await page.selectOption('[data-chapter-save]',id);await page.waitForSelector(`[data-checkpoint="${id}:2"]`);
    });
    await check('chapter 2 failure and retry: accurate review folded, actions visible',async()=>{
      const id=report.campaign;
      // The menu exposes the real chapter-start checkpoint; no API or database changes prepare the failure.
      const candidates=await page.locator('[data-checkpoint]').evaluateAll(es=>es.map(e=>({v:e.dataset.checkpoint,t:e.textContent})));
      report.checkpoints=candidates;
      await click(page,`[data-checkpoint="${id}:2"]`);await settle(page);await readAllTalk(page);
      const [jp,us]=(await S()).game.story.chapter2.requestIds;await readRequest(page,jp);await readRequest(page,us);
      await storyJob(jp);await advanceUntil(page,s=>s.game.requests.find(r=>r.id===jp).stage==='done',{onEach:()=>drainScreens(page)});await drainScreens(page);
      await storyJob(us);await advanceUntil(page,s=>!!s.game.story.chapter2.failure,{onEach:async()=>{if(await screenOpen(page)==='job-done')await drainScreens(page);}});
      assert.equal(await screenOpen(page),'chapter2-failure');await resultVisible();await shot('chapter2-failed');await largeShot('chapter2-failed');
      await click(page,'.result-details summary');await resultVisible();await shot('chapter2-failed-details');
      const old=(await S()).gameId;await click(page,'[data-next=retry]');await settle(page,700);assert.notEqual((await S()).gameId,old);assert.equal((await S()).game.story.uiStep,'c2_briefing');await shot('chapter2-retry');
    });
  }
}catch(e){process.exitCode=1;}
finally{await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser?.close();await stack?.stop();}
