// Opening QA: real Chrome, real clicks, isolated temporary saves. Unlike the other regressions this script NEVER sets
// srs3d.opening.seen.v1 to skip the cinematic, nor the regression-only srs3d.qa.skip-opening key (case B sets seen.v1
// on purpose to reproduce an existing browser). A per-frame trace decides whether the briefing ever showed first.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdir,writeFile,access} from 'node:fs/promises';
import {resolve} from 'node:path';
import {startStack,settle,snap,CHROME,GPU_ARGS} from './qa-lib.mjs';
import {click,readRequest,choosePlan,places} from './phase5-ui.mjs';
import {DESK_POSE} from '../src/opening.js';

const tag=process.argv.find(a=>a.startsWith('--tag='))?.slice(6)||'opening';
if(!/^[a-zA-Z0-9_-]+$/.test(tag))throw new Error('Provide a unique safe tag');
const out=resolve(`../../docs/3d-world-expansion/qa/opening/${tag}`);
try{await access(resolve(out,'report.json'));throw new Error('Existing evidence is read-only: choose a new tag');}catch(e){if(e.code!=='ENOENT')throw e;}
await mkdir(out,{recursive:true});
const report={tag,checks:[],screenshots:[],errors:[],traces:{},modes:[]};
let stack,browser;
const S=page=>snap(page);
const near=(a,b,eps=.35)=>a.every((v,i)=>Math.abs(v-b[i])<=eps);
async function check(name,fn){const t=Date.now();try{await fn();report.checks.push({name,pass:true,ms:Date.now()-t});console.log(`PASS ${name}`);}
  catch(e){report.checks.push({name,pass:false,error:e.stack});console.log(`FAIL ${name}: ${e.message.split('\n')[0]}`);process.exitCode=1;}}
async function fresh(init){
  const ctx=await browser.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1});if(init)await ctx.addInitScript(init);
  const page=await ctx.newPage();page.on('pageerror',e=>report.errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.goto(stack.url);await page.waitForFunction(()=>!!window.worldQA&&document.querySelector('#loading').hidden);await page.waitForTimeout(900);
  const shot=async name=>{await page.screenshot({path:resolve(out,`${name}.png`)});report.screenshots.push(`${name}.png`);};
  return {ctx,page,shot};
}
// Per-frame visibility of the cinematic, the briefing (#talk) and the tutorial coach, recorded from inside the page.
async function trace(page){await page.evaluate(()=>{const vis=el=>!!el&&!el.hidden&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
  window.__trace=[];const t0=performance.now();const tick=()=>{const s=worldQA.snapshot();window.__trace.push({t:+(performance.now()-t0).toFixed(1),opening:s.opening.active&&vis(document.querySelector('#opening')),
    talk:vis(document.querySelector('#talk')),coach:vis(document.querySelector('#coach')),menu:s.ui.menu,dialog:document.querySelector('#screen-dialog').open,title:document.querySelector('#opening-title').textContent});
    if(window.__trace.length<4000)requestAnimationFrame(tick);};requestAnimationFrame(tick);});}
async function readTrace(page,name){const tr=await page.evaluate(()=>window.__trace);const firstOpen=tr.findIndex(f=>f.opening),firstTalk=tr.findIndex(f=>f.talk);
  const overlap=tr.filter(f=>f.opening&&(f.talk||f.coach||f.menu||f.dialog)).length;
  report.traces[name]={frames:tr.length,firstOpeningFrame:firstOpen,firstTalkFrame:firstTalk,overlapFrames:overlap,titles:[...new Set(tr.map(f=>f.title).filter(Boolean))]};
  assert.ok(firstOpen>=0,'the opening is actually displayed');assert.equal(overlap,0,'no briefing, coach, menu or result over the opening');
  if(firstTalk>=0)assert.ok(firstTalk>firstOpen,`briefing frame ${firstTalk} after opening frame ${firstOpen}`);return report.traces[name];}
const frozen=async page=>{const s=await S(page);return {game:s.game,actions:(await page.evaluate(()=>worldQA.actions())).length};};

try{
  stack=await startStack({enginePort:8820,vitePort:5220});browser=await chromium.launch({executablePath:CHROME,headless:true,args:GPU_ARGS});report.browser=browser.version();

  await check('A first-time player: clean profile → tutorial new start → real 3D opening → briefing → real tutorial work',async()=>{
    const {ctx,page,shot}=await fresh();
    let s=await S(page);assert.equal(s.ui.menu,true);assert.equal(s.opening.active,false,'no opening before a mode is chosen');assert.equal(s.opening.replayVisible,false,'no “다시 보기” before a first viewing');
    await shot('A-01-menu-clean-profile');await trace(page);
    await click(page,'[data-new=tutorial]');await page.waitForFunction(()=>worldQA.snapshot().opening.active);
    const before=await frozen(page);assert.ok(before.game&&before.game.mode==='tutorial','the engine session exists before the opening');
    await page.waitForTimeout(1500);await shot('A-02-opening-world');
    s=await S(page);assert.equal(s.renderer.cinematic,true);assert.equal(s.renderer.location,'world');assert.ok(s.renderer.calls>50,'3D scene actually drawing');
    assert.deepEqual(s.network.lit,[],'opening map shows no request yet (matches its first card)');
    await page.waitForFunction(()=>worldQA.snapshot().renderer.location==='campus');await page.waitForTimeout(900);await shot('A-03-opening-campus');
    await page.waitForFunction(()=>!worldQA.snapshot().opening.active,null,{timeout:30000});s=await S(page);
    assert.equal(s.opening.result.how,'completed');assert.equal(s.opening.result.reason,'new-game');
    const after=await frozen(page);assert.deepEqual(after.game,before.game,'virtual time, requests and score unchanged during the opening');assert.equal(after.actions,before.actions,'no engine action during the opening');
    await page.waitForTimeout(700);s=await S(page);
    assert.equal(s.state.navigation.route,'noc');assert.equal(s.state.navigation.nocView,'desk');assert.ok(near(s.renderer.camera,DESK_POSE.eye),`desk camera ${s.renderer.camera}`);
    assert.equal(await page.locator('#talk').isVisible(),true,'senior briefing follows the opening');assert.equal(s.opening.replayVisible,true);
    await shot('A-04-briefing-after-opening');const tr=await readTrace(page,'A');assert.equal(tr.titles.length,5,'all five opening cards shown');
    while(await page.locator('#talk-next').count())await click(page,'#talk-next');await click(page,'#coach-start');
    await readRequest(page,1);await choosePlan(page,1,'performance',0);s=await S(page);assert.ok(s.game.requests[0].selection,'real tutorial plan selection works');
    await shot('A-05-tutorial-work');await ctx.close();
  });

  let resume=null;
  await check('B existing browser (seen.v1 = 1): story new start still plays the opening, then the story briefing',async()=>{
    const {ctx,page,shot}=await fresh(()=>{localStorage.setItem('srs3d.opening.seen.v1','1');localStorage.setItem('srs3d.autotime.v1','off');});
    assert.equal(await page.evaluate(()=>localStorage.getItem('srs3d.opening.seen.v1')),'1');
    await trace(page);await click(page,'[data-new=story]');await page.waitForFunction(()=>worldQA.snapshot().opening.active);
    const before=await frozen(page);assert.equal(before.game.mode,'story');await page.waitForTimeout(2500);await shot('B-01-opening-story');
    await page.waitForFunction(()=>!worldQA.snapshot().opening.active,null,{timeout:30000});const after=await frozen(page);
    assert.deepEqual(after.game,before.game);assert.equal(after.actions,before.actions);
    await page.waitForTimeout(600);assert.equal(await page.locator('#talk').isVisible(),true);await shot('B-02-story-briefing');await readTrace(page,'B');
    assert.equal(await page.evaluate(()=>localStorage.getItem('srs3d.opening.seen.v1')),'1','the old flag is kept, not deleted');
    resume={ctx,page,shot};
  });

  await check('C save → reload → 이어하기: no opening, same game, place and work restored',async()=>{
    assert.ok(resume,'case B left a running story');const {ctx,page,shot}=resume;
    while(await page.locator('#talk-next').count())await click(page,'#talk-next');await click(page,'#coach-start');
    await readRequest(page,1);await places(page,'hall');await page.waitForTimeout(900);
    const before=await S(page);const id=before.gameId;
    await page.reload();await page.waitForFunction(()=>!!window.worldQA&&document.querySelector('#loading').hidden);await trace(page);await page.waitForTimeout(3000);
    let s=await S(page);assert.equal(s.opening.active,false,'reload never replays the opening');assert.equal(s.gameId,id);
    assert.deepEqual(s.game.requests,before.game.requests,'requests restored');assert.deepEqual(s.game.clock,before.game.clock);assert.equal(s.state.navigation.route,'hall','place restored');
    assert.equal((await page.evaluate(()=>window.__trace)).filter(f=>f.opening).length,0);await shot('C-01-reload-resumed');
    // Explicit 이어하기 from the menu.
    await click(page,'#menu-open');await page.waitForSelector(`[data-resume="${id}"]`);await click(page,`[data-resume="${id}"]`);await page.waitForTimeout(2500);
    s=await S(page);assert.equal(s.opening.active,false,'이어하기 never replays the opening');assert.equal(s.gameId,id);assert.deepEqual(s.game.requests,before.game.requests);assert.equal(s.ui.menu,false);
    await shot('C-02-menu-continue');await ctx.close();
  });

  await check('D Esc skip → briefing; replay plays fully and returns to the same place with the engine unchanged',async()=>{
    const {ctx,page,shot}=await fresh(()=>localStorage.setItem('srs3d.autotime.v1','off'));await trace(page);
    await click(page,'[data-new=tutorial]');await page.waitForFunction(()=>worldQA.snapshot().opening.active);await page.waitForTimeout(1200);
    await page.keyboard.press('Escape');await page.waitForTimeout(700);let s=await S(page);
    assert.equal(s.opening.active,false);assert.equal(s.opening.result.how,'skipped');assert.equal(await page.locator('#talk').isVisible(),true,'skip leads to the briefing');
    assert.equal(s.opening.replayVisible,true,'replay available after a skipped viewing');await shot('D-01-after-esc');await readTrace(page,'D-skip');
    while(await page.locator('#talk-next').count())await click(page,'#talk-next');await click(page,'#coach-start');await readRequest(page,1);
    await places(page,'hall');await page.waitForTimeout(1500);const before=await frozen(page),nav=(await S(page)).state.navigation,cam=(await S(page)).renderer.camera;
    await trace(page);await click(page,'#opening-replay');await page.waitForFunction(()=>worldQA.snapshot().opening.active);s=await S(page);assert.equal(s.opening.reason,'replay');
    await page.waitForTimeout(4000);await shot('D-02-replay-playing');
    await page.waitForFunction(()=>!worldQA.snapshot().opening.active,null,{timeout:30000});await page.waitForTimeout(1200);s=await S(page);
    assert.equal(s.opening.result.how,'completed');const after=await frozen(page);assert.deepEqual(after.game,before.game,'replay never changes the engine');assert.equal(after.actions,before.actions);
    assert.deepEqual(s.state.navigation,nav,'returns to the same place');assert.ok(near(s.renderer.camera,cam,.05),'camera restored');await readTrace(page,'D-replay');
    await shot('D-03-after-replay');
    // The skip button works as well as Esc.
    await click(page,'#opening-replay');await page.waitForFunction(()=>worldQA.snapshot().opening.active);await page.waitForTimeout(800);await click(page,'#opening-skip');await page.waitForTimeout(600);
    s=await S(page);assert.equal(s.opening.active,false);assert.equal(s.opening.result.how,'skipped');assert.deepEqual((await frozen(page)).game,before.game);await ctx.close();
  });

  await check('E every accessible new-start mode plays the opening first; a failed create plays nothing and keeps the old game',async()=>{
    const {ctx,page,shot}=await fresh(()=>localStorage.setItem('srs3d.autotime.v1','off'));
    const modes=[['free','[data-new=free]'],['practice','[data-practice="2"]'],['incident_practice','[data-new=incident_practice]'],['linux_practice','[data-new=linux_practice]'],['global_free','[data-new=global_free]']];
    for(const [mode,sel] of modes){
      if(!(await S(page)).ui.menu){await page.locator('#menu-open').click();await settle(page);}await page.waitForSelector(sel);
      if(await page.locator(sel).first().isDisabled()){report.modes.push({mode,skipped:'locked in this profile'});continue;}
      await trace(page);await page.locator(sel).first().click();await page.waitForFunction(()=>worldQA.snapshot().opening.active,null,{timeout:15000});
      const before=await frozen(page);await page.waitForTimeout(1200);await shot(`E-${mode}-opening`);
      await page.keyboard.press('Escape');await page.waitForTimeout(700);const s=await S(page),after=await frozen(page);
      assert.equal(s.opening.active,false);assert.equal(s.ui.menu,false);assert.deepEqual(after.game,before.game,`${mode}: engine unchanged`);
      const tr=await readTrace(page,`E-${mode}`);report.modes.push({mode,game:s.game.mode,opening:true,briefingAfter:tr.firstTalkFrame>tr.firstOpeningFrame||tr.firstTalkFrame<0});
      await shot(`E-${mode}-after`);
    }
    assert.ok(report.modes.filter(m=>m.opening).length>=4,'at least four further modes checked');
    // A create that fails (engine refuses) must neither play the opening nor drop the open game.
    const keep=(await S(page)).gameId;await page.route('**/games',r=>r.request().method()==='POST'?r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:false,message:'QA: 생성 거부'})}):r.continue());
    await page.locator('#menu-open').click();await page.waitForSelector('[data-new=tutorial]');await page.locator('[data-new=tutorial]').first().click();await page.waitForTimeout(1500);
    const s=await S(page);assert.equal(s.opening.active,false,'no opening without a new game');assert.equal(s.gameId,keep,'the open game is kept');await page.unroute('**/games');
    await shot('E-failed-create');await ctx.close();
  });
  assert.deepEqual(report.errors,[],'no page errors');
}catch(e){report.failure=e.stack;process.exitCode=1;console.error(e.stack);}
finally{report.pass=report.checks.length===5&&report.checks.every(c=>c.pass)&&!report.failure;await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser?.close();await stack?.stop();
  console.log(`opening QA ${report.checks.filter(c=>c.pass).length}/5`);}
