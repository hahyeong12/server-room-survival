// README images (Issue #11): real game screens captured through the real UI with installed Chrome and a throw-away
// profile, own ports (8805/5205) and an OS temp save folder. Stills are JPEG; GIF frames are PNG and are assembled by
// scripts/make_gifs.py (Pillow). Only real clicks/keys change the game; window.worldQA is read-only.
// Usage: node scripts/readme-shots.mjs [--out=../../docs/images/readme] [--frames=<temp dir>]
import {chromium} from 'playwright-core';
import {mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {startStack,settle,qaLaunch} from './qa-lib.mjs';
import * as U from './phase6-ui.mjs';
import * as I from './phase7-ui.mjs';
import {readAllTalk} from './phase5-ui.mjs';

const arg=(k,d)=>process.argv.find(x=>x.startsWith(`--${k}=`))?.slice(k.length+3)??d;
const out=resolve(arg('out','../../docs/images/readme'));const frames=resolve(arg('frames',join(tmpdir(),'srs-readme-frames')));
await mkdir(out,{recursive:true});await mkdir(frames,{recursive:true});
const stack=await startStack({enginePort:8805,vitePort:5205});
const browser=await chromium.launch({...qaLaunch(),headless:process.env.SRS_SHOTS_HEADED!=='1'});
const W=1600,H=900;let ctx,page;
// Let the real UI dismiss its transient message; never hide or edit game content for a capture.
const clearToast=()=>page.waitForFunction(()=>document.getElementById('toast')?.hidden!==false,null,{timeout:10000});
const still=async name=>{await clearToast();await page.waitForTimeout(500);await page.screenshot({path:join(out,name),type:'jpeg',quality:82});console.log('still',name);};
const frame=async(set,i)=>{await page.screenshot({path:join(frames,`${set}-${String(i).padStart(3,'0')}.png`)});};
async function open(motion='no-preference'){await ctx?.close().catch(()=>{});ctx=await browser.newContext({viewport:{width:W,height:H},reducedMotion:motion});
  await ctx.addInitScript(()=>{(localStorage.setItem('srs3d.opening.seen.v1','1'),localStorage.setItem('srs3d.qa.skip-opening','1'));localStorage.setItem('srs3d.autotime.v1','off');});
  page=await ctx.newPage();page.on('pageerror',e=>console.log('pageerror',e.message));await page.goto(stack.url);await page.waitForFunction(()=>window.worldQA);await page.waitForTimeout(600);}
async function menu(){if(!await page.locator('#menu:not([hidden])').count())await U.click(page,'#menu-open');await page.waitForSelector('#menu:not([hidden])');}
const G=()=>U.G(page);
try{
  // 01 mode select (fresh profile: no saves)
  await open();await menu();await page.locator('[data-mode-card="free"]').first().hover().catch(()=>{});await still('01-mode-select.jpg');
  // 02 monitor, 03 route map, 04 plan, 05 hall (free operation)
  await U.click(page,'[data-new=free]');await settle(page,700);await readAllTalk(page);
  const rid=(await G()).requests[0].id;await U.read(page,rid);await still('02-monitor.jpg');
  await U.click(page,`[data-route-map="${rid}"]`);await page.waitForSelector('#route-dialog[open]');await page.waitForTimeout(400);await still('03-route-map.jpg');
  for(let i=0;i<14;i++){await frame('route',i);await page.waitForTimeout(100);}
  await page.keyboard.press('Escape');
  await U.planTab(page,rid);await page.waitForSelector('[data-plan-option="performance:0"]');
  let n=0;for(const opt of ['performance:0','performance:1','performance:2']){if(!await page.locator(`[data-plan-option="${opt}"]`).count())continue;await U.click(page,`[data-plan-option="${opt}"]`);await clearToast();await page.waitForTimeout(250);for(let k=0;k<4;k++){await frame('allocation',n++);await page.waitForTimeout(180);}}
  await U.click(page,'[data-plan-option="performance:1"]');await still('04-gpu-plan.jpg');
  await U.startHall(page,rid);await U.click(page,'#focus-rack').catch(()=>{});await page.waitForTimeout(1800);await still('05-server-hall.jpg');
  // 06 recovery (ToR uplink re-route) + recovery GIF, 07 cooling plant (engine facilities, standby pump)
  await open();await menu();await page.selectOption('[data-incident-practice]','tor_uplink');await U.click(page,'[data-new=incident_practice]');await page.waitForTimeout(700);
  await I.talkThrough(page);let r=(await G()).requests[0].id;await I.startJob(page,r,'performance');
  await I.until(page,g=>g.incident.records[0].state!=='armed');let id=(await I.incs(page))[0].id;
  await I.ack(page,id);await I.observe(page,id,'tor_port');await I.hypothesis(page,id,'tor_uplink');await I.act(page,id,'reroute_uplink');
  await I.incidentTab(page,id);await page.locator(`.inc-card[data-incident="${id}"] [data-recovery]`).scrollIntoViewIfNeeded();await still('06-recovery.jpg');
  let f=0;for(let k=0;k<6;k++){await frame('recovery',f++);await page.waitForTimeout(200);}
  for(let s=0;s<2;s++){await I.advance(page,10);await I.incidentTab(page,id);await page.locator(`.inc-card[data-incident="${id}"] [data-recovery]`).scrollIntoViewIfNeeded().catch(()=>{});await clearToast();for(let k=0;k<6;k++){await frame('recovery',f++);await page.waitForTimeout(200);}}
  await open();await menu();await page.selectOption('[data-incident-practice]','cooling');await U.click(page,'[data-new=incident_practice]');await page.waitForTimeout(700);
  await I.talkThrough(page);r=(await G()).requests[0].id;await I.startJob(page,r,'performance');
  await I.until(page,g=>g.incident.records[0].state!=='armed');id=(await I.incs(page))[0].id;
  await I.ack(page,id);await I.observe(page,id,'cooling');await I.hypothesis(page,id,'cooling');await I.act(page,id,'escalate_facility');
  await I.until(page,g=>Object.values(g.incident.records[0].escalations).every(e=>e.ready),6);await I.act(page,id,'standby_pump');
  await U.places(page,'campus');await U.click(page,'[data-facility="COOLING"]');await U.click(page,'#enter-building');await page.waitForTimeout(2200);await still('07-cooling-plant.jpg');
  // 08 Linux practice: one typed command and its output
  await open();await menu();await page.selectOption('[data-linux-practice]','tor_uplink');await U.click(page,'[data-new=linux_practice]');await I.talkThrough(page);
  r=(await G()).requests[0].id;await I.startJob(page,r,'performance');
  for(let i=0;i<15;i++){const g=await G();if(g.incident.records[0].state==='alert')break;await I.advance(page,10);}
  id=(await G()).incident.records[0].id;await I.ack(page,id);await U.tab(page,'linux');
  if(await page.locator('[data-linux-incident]').count())await page.selectOption('[data-linux-incident]',id);
  const input=page.locator('[data-linux-input]');await input.fill('');await input.pressSequentially('ping -c 3 10.20.0.15',{delay:15});await input.press('Enter');await settle(page,500);
  await page.waitForFunction(()=>document.getElementById('toast')?.hidden!==false,null,{timeout:10000}).catch(()=>{});await still('08-linux.jpg');
}finally{await ctx?.close().catch(()=>{});await browser.close();await stack.stop();console.log('frames',frames);}
