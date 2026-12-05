// Issue #11 (release polish) browser QA. Headless by default (--headed to watch); installed Chrome with a throw-away
// profile, its own ports (8803/5203) and an OS temp save folder. Only real clicks/keys change games; window.worldQA
// and SQLite (read-only) are checks. User Chrome profiles and user saves are never touched.
//   1 rejected alternative -> original plan still selectable, start in the hall, 3D GPU slots = engine allocation
//   2 expired request -> failure review card from the engine (beginner level), visible in the result tab
//   3 allocation plans differ: plan cards, rack preview slots and the selection agree with the engine options
//   4 automatic time: starts with a job, holds while the menu / route map are open, resumes, stops on a new request,
//     reload leaves it off and the clock equals the engine; double-click on start books resources once
//   5 route modal: lit route + segments, Esc closes, no engine action and no clock change
//   6 recovery schematic progress equals engine minutes (cooling practice) and shows no 100% before verification
//   7 layouts: menu and monitor without page scroll at 1920x1080, 1366x768, 1280x720@1.5
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {startStack,settle,qaLaunch} from './qa-lib.mjs';
import * as U from './phase6-ui.mjs';
import * as I from './phase7-ui.mjs';
import {readAllTalk} from './phase5-ui.mjs';

const out=resolve(process.argv.find(x=>x.startsWith('--out='))?.slice(6)??'../../docs/3d-world-expansion/qa/release/qa-1');
const headed=process.argv.includes('--headed');
await mkdir(out,{recursive:true});
const report={kind:'release',headless:!headed,checks:[],consoleErrors:[],layouts:[],notes:[],startedAt:new Date().toISOString()};
const stack=await startStack({enginePort:8803,vitePort:5203});
const browser=await chromium.launch({...qaLaunch(),headless:!headed});
let ctx,page;
const shot=async name=>page.screenshot({path:join(out,name)});
const only=process.argv.find(x=>x.startsWith('--only='))?.slice(7).split(',');
async function check(name,fn){if(only&&!only.includes(name.split(' ')[0]))return;const t=Date.now();try{await fn();report.checks.push({name,pass:true,ms:Date.now()-t});console.log(`PASS ${name}`);}
  catch(e){await shot(`FAIL-${report.checks.length}.png`).catch(()=>{});report.checks.push({name,pass:false,ms:Date.now()-t,error:String(e?.stack||e).slice(0,1500)});console.log(`FAIL ${name}\n${e?.stack||e}`);}}
async function open({auto=true,viewport={width:1920,height:1080},scale=1}={}){
  await ctx?.close().catch(()=>{});
  ctx=await browser.newContext({viewport,deviceScaleFactor:scale,reducedMotion:'reduce'});
  await ctx.addInitScript(a=>{(localStorage.setItem('srs3d.opening.seen.v1','1'),localStorage.setItem('srs3d.qa.skip-opening','1'));if(!a)localStorage.setItem('srs3d.autotime.v1','off');},auto);
  page=await ctx.newPage();
  page.on('pageerror',e=>report.consoleErrors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
  await page.goto(stack.url);await page.waitForFunction(()=>window.worldQA);await page.waitForTimeout(400);
  return page;
}
async function menu(){if(!await page.locator('#menu:not([hidden])').count())await U.click(page,'#menu-open');await page.waitForSelector('#menu:not([hidden])');}
async function begin(sel){await menu();await page.waitForSelector(sel);await U.click(page,sel);await settle(page,700);await readAllTalk(page);}
const G=()=>U.G(page);
const clock=async()=>(await G()).clock.minute;
const autoState=()=>page.locator('#auto-state').getAttribute('data-state');

try{
  await check('1 rejected alternative keeps the original plan selectable and startable; 3D slots = engine allocation',async()=>{
    await open({auto:false});await begin('[data-practice="2"]');
    const r=(await G()).requests.find(x=>x.company==='Sakura Robotics');assert.ok(r,'Sakura request present');
    const p=await U.negotiate(page,r.id);assert.equal(p.status,'rejected','customer rejected the alternative');
    await U.planTab(page,r.id);await page.waitForSelector('[data-plan-option="performance:0"]');
    assert.equal(await page.locator('[data-plan-option^="economy:"]:not([disabled])').count(),0,'rejected alternative never offered as startable');
    const sel=await U.choose(page,r.id,'performance',0);assert.equal(sel.mode,'performance');
    await shot('01-after-rejection-plan.png');
    await U.startHall(page,r.id);const g=await G(),run=g.requests.find(x=>x.id===r.id);
    assert.equal(run.stage,'running');assert.equal(run.plan,'performance');
    const slots=(await page.evaluate(()=>window.worldQA.snapshot().slots));
    // 3D rack plates (scene.slotVisual: rack -> per-slot state) light exactly the engine's GPU slots of this job.
    for(const part of run.allocation){const sv=slots?.[part.rack];assert.ok(Array.isArray(sv),`3D plates for ${part.rack}`);
      const lit=sv.map((st,i)=>['mine','other'].includes(st)?i:null).filter(i=>i!==null);
      report.notes.push({check:1,server:part.server,rack:part.rack,gpuSlots:part.gpuSlots,visual:sv});
      for(const i of part.gpuSlots)assert.ok(['mine','other'].includes(sv[i]),`3D slot ${part.rack}#${i} lit (${sv[i]})`);
      assert.equal(lit.length,g.servers.find(s=>s.key===part.server).slots.filter(Boolean).length,`3D lit count = ledger on ${part.rack}`);}
    const mine=g.servers.flatMap(s=>(s.slots||[]).map((o,i)=>o===run.id?`${s.key}${i}`:null).filter(Boolean)).sort();
    const want=run.allocation.flatMap(p=>p.gpuSlots.map(i=>`${p.server}${i}`)).sort();
    assert.deepEqual(mine,want,'server ledger slots = allocation');
    await shot('01-started-hall.png');
  });
  await check('2 expired request shows the engine failure review (beginner level) in the result tab',async()=>{
    await open({auto:false});await begin('[data-practice="2"]');
    const r=(await G()).requests.find(x=>x.company==='Sakura Robotics');
    for(let i=0;i<30;i++){const x=(await G()).requests.find(q=>q.id===r.id);if(x.stage==='rejected'||x.stage==='failed')break;await I.advance(page,10);await U.drainJobs(page).catch(()=>{});}
    const x=(await G()).requests.find(q=>q.id===r.id);assert.ok(x.review,'review attached to the finished request');assert.equal(x.review.kind,'expired');assert.equal(x.review.level,'full');
    if(await page.locator('#screen-dialog[open] [data-review]').count()){await shot('02-review-screen.png');}
    await page.keyboard.press('Escape').catch(()=>{});if(await page.locator('#screen-dialog[open]').count())await page.evaluate(()=>document.querySelector('#screen-dialog')?.close());
    await U.selectRow(page,r.id).catch(()=>{});await U.tab(page,'result');
    const review=page.locator(`#workstation [data-pane="result"] [data-review="expired"][data-rid="${r.id}"]`);await review.waitFor();
    const text=await review.textContent();
    assert.match(text,/최종 접수/);await shot('02-review-result-tab.png');
  });
  await check('3 plan options differ and the rack preview / selection match the engine option',async()=>{
    await open({auto:false});await begin('[data-new=free]');const rid=(await G()).requests[0].id;
    await U.read(page,rid);await U.planTab(page,rid);await page.waitForSelector('[data-plan-option="performance:0"]');
    const n=await page.locator('[data-plan-option^="performance:"]').count();assert.ok(n>=2,`at least two performance plans (${n})`);
    const seen=new Set();
    for(let i=0;i<n;i++){await U.click(page,`[data-plan-option="performance:${i}"]`);const s=(await U.req(page,rid)).selection;
      const key=JSON.stringify(s.slices.map(p=>[p.server,p.gpuSlots]));assert.ok(!seen.has(key),'plans are distinct');seen.add(key);
      const planned=(await page.locator('[data-rack-preview] [data-slot-state="planned"]').evaluateAll(els=>els.map(e=>e.dataset.slot))).sort();
      const want=s.slices.flatMap(p=>p.gpuSlots.map(k=>`${p.server}${k}`)).sort();
      assert.deepEqual(planned,want,`preview slots = engine plan ${i}`);report.notes.push({check:3,plan:i,slots:want});}
    await shot('03-plan-preview.png');
  });
  await check('4 automatic time: start, hold on menu/route map, stop on a new request, reload off, double-click books once',async()=>{
    await open({auto:true});await begin('[data-new=free]');const rid=(await G()).requests[0].id;
    await U.read(page,rid);await U.choose(page,rid,'performance',0);
    // Double-click on the rack start: the engine books the job once.
    const before=(await G()).datacenter;await U.places(page,'hall');await U.click(page,'[data-camera=overview]');await page.waitForTimeout(1200);
    const sel=(await U.req(page,rid)).selection;const rack=sel.slices[0].rack;
    if((await U.S(page)).state.facility.selectedId!==rack){await page.selectOption('#equipment-select',rack);await settle(page);}
    const btn=page.locator(`[data-start-job="${rack}"]`).first();await btn.dblclick();await settle(page,600);
    const g1=await G(),run=g1.requests.find(x=>x.id===rid);assert.equal(run.stage,'running');
    assert.equal(g1.datacenter.gpuUsed,(before?.gpuUsed??0)+run.gpu,'GPU booked once');
    assert.equal(await autoState(),'run','automatic time started with the job');
    const c0=await clock();await page.waitForTimeout(6800);const c1=await clock();assert.ok(c1>c0,`clock advanced by the engine (${c0}->${c1})`);
    // Hold while the menu is open
    await U.click(page,'#menu-open');await page.waitForTimeout(700);const h0=await clock();await page.waitForTimeout(4000);assert.equal(await clock(),h0,'no time while the menu is open');
    assert.equal(await autoState(),'hold');await U.click(page,'#menu-close');
    // Hold while the route map is open
    await U.places(page,'noc');await U.selectRow(page,rid);await U.tab(page,'inbox');await U.click(page,`[data-route-map="${rid}"]`);
    await page.waitForSelector('#route-dialog[open]');const m0=await clock();await page.waitForTimeout(4000);assert.equal(await clock(),m0,'no time while the route map is open');
    await page.keyboard.press('Escape');await page.waitForTimeout(300);assert.equal(await page.locator('#route-dialog[open]').count(),0);
    // Stops by itself when the engine reports a new request (or the job ends)
    for(let i=0;i<40&&await autoState()!=='off';i++)await page.waitForTimeout(500);
    assert.equal(await autoState(),'off','automatic time stopped on its own');
    const why=await page.locator('#auto-state').textContent();report.notes.push({check:4,stopped:why});
    // Reload: automatic play is off and the screen clock equals the engine clock
    const eng=(await clock());await page.reload();await page.waitForFunction(()=>window.worldQA?.snapshot().game);await settle(page,600);
    assert.equal(await clock(),eng,'clock unchanged by reload');assert.notEqual(await autoState(),'run','automatic play is not resumed by a reload');
    const shown=await page.locator('#clock-time').textContent();assert.equal(shown.trim(),(await G()).clock.label);
  });
  await check('5 route modal is read-only: lit segments, Esc closes, no action and no clock change',async()=>{
    await open({auto:false});await begin('[data-new=free]');const rid=(await G()).requests[0].id;await U.selectRow(page,rid);
    const before=await page.evaluate(()=>({c:window.worldQA.snapshot().game.clock.minute,n:window.worldQA.snapshot().game.journey?.log?.length??null}));
    await U.click(page,`[data-route-map="${rid}"]`);await page.waitForSelector('#route-dialog[open]');
    const segs=await page.locator('#route-dialog [data-segment]').evaluateAll(els=>els.map(e=>e.dataset.segment));
    assert.deepEqual(segs.slice(-3),['landing','backbone','aidc']);assert.ok(await page.locator('#route-dialog .rm-flow').count()>0,'route lit');
    await shot('05-route-modal.png');await page.keyboard.press('Escape');await page.waitForTimeout(300);
    assert.equal(await page.locator('#route-dialog[open]').count(),0);
    const after=await page.evaluate(()=>({c:window.worldQA.snapshot().game.clock.minute,n:window.worldQA.snapshot().game.journey?.log?.length??null}));
    assert.deepEqual(after,before,'no engine change');
  });
  await check('6 recovery schematic follows engine minutes (cooling practice) and shows no 100% before verification',async()=>{
    await open({auto:false});await menu();await page.selectOption('[data-incident-practice]','cooling');await U.click(page,'[data-new=incident_practice]');await page.waitForTimeout(700);
    await I.talkThrough(page);const rid=(await G()).requests[0].id;await I.startJob(page,rid,'performance');
    await I.until(page,g=>g.incident.records[0].state!=='armed');const id=(await I.incs(page))[0].id;
    await I.incidentTab(page,id);assert.equal(await page.locator(`.inc-card[data-incident="${id}"] [data-recovery]`).count(),0,'nothing drawn before a diagnosed cause');
    await I.ack(page,id);await I.observe(page,id,'cooling');await I.hypothesis(page,id,'cooling');
    await I.act(page,id,'escalate_facility');await I.until(page,g=>Object.values(g.incident.records[0].escalations).every(e=>e.ready),6);
    await I.act(page,id,'standby_pump');
    for(let k=0;k<3;k++){const rec=await I.inc(page,id);await I.incidentTab(page,id);
      if(rec.state==='recovering'){const pct=Number(await page.locator(`.inc-card[data-incident="${id}"] [data-recovery-progress]`).getAttribute('data-recovery-progress'));
        assert.equal(pct,Math.round((1-rec.recoveryLeft/rec.recoveryTotal)*100),'gauge = engine minutes');assert.ok(pct<100);report.notes.push({check:6,left:rec.recoveryLeft,total:rec.recoveryTotal,pct});}
      if(k===0)await shot('06-recovery-cooling.png');
      await I.advance(page,10);}
    const rec=await I.inc(page,id);assert.equal(rec.state,'monitoring');await I.incidentTab(page,id);
    const card=page.locator(`.inc-card[data-incident="${id}"] [data-recovery]`);assert.equal(await card.getAttribute('data-recovery-phase'),'check');
    assert.equal(await card.locator('[data-recovery-progress]').count(),0,'no progress bar (no 100%) before verification');
  });
  await check('7 layouts: no page scroll for the menu and the monitor (with saves listed)',async()=>{
    // Make saves first so the cards list resume entries (a real player's menu).
    await open({auto:false});for(const sel of ['[data-new=free]','[data-practice="2"]','[data-practice="3"]','[data-new=tutorial]'])await begin(sel);
    for(const [w,h,s] of [[1920,1080,1],[1366,768,1],[1280,720,1.5]]){
      await open({auto:false,viewport:{width:w,height:h},scale:s});await menu();
      const m=await page.evaluate(()=>({page:document.scrollingElement.scrollHeight-innerHeight,menu:(e=>e.scrollHeight-e.clientHeight)(document.querySelector('#menu'))}));
      await shot(`07-menu-${w}x${h}${s!==1?'@'+s:''}.png`);
      await begin('[data-new=free]');const rid=(await G()).requests[0].id;await U.read(page,rid);
      const d=await page.evaluate(()=>{const ws=document.querySelector('#workstation');const b=ws.getBoundingClientRect();return {page:document.scrollingElement.scrollHeight-innerHeight,inView:b.top>=0&&b.bottom<=innerHeight+1&&b.left>=0&&b.right<=innerWidth+1};});
      await shot(`07-monitor-${w}x${h}${s!==1?'@'+s:''}.png`);
      report.layouts.push({w,h,s,menu:m,monitor:d});
      assert.equal(m.page,0,`menu page scroll ${w}x${h}`);assert.equal(d.page,0,`monitor page scroll ${w}x${h}`);assert.ok(d.inView,`monitor inside the viewport ${w}x${h}`);
      if(s===1)assert.equal(m.menu,0,`menu needs no inner scroll ${w}x${h}`);
    }
  });
}finally{
  await ctx?.close().catch(()=>{});await browser.close();await stack.stop();
  report.finishedAt=new Date().toISOString();report.passed=report.checks.filter(c=>c.pass).length;report.total=report.checks.length;
  await writeFile(join(out,'release-qa.json'),JSON.stringify(report,null,1));
  console.log(`release QA ${report.passed}/${report.total} · console errors ${report.consoleErrors.length}`);
  if(report.passed!==report.total)process.exitCode=1;
}
