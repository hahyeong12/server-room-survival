// Release polish (Issue #11) screenshot helper: starts its own engine + Vite (ports 8801/5201, OS temp saves),
// opens installed Chrome headless with a throw-away profile and captures named scenes through the real UI.
// Usage: node scripts/release-shots.mjs --out=DIR [--scenes=menu,inbox,plan,hall] [--vp=1366x768,1920x1080]
// Only real clicks change the game; window.worldQA is read-only. Nothing here is a PASS/FAIL QA record.
import {chromium} from 'playwright-core';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {startStack,settle,qaLaunch,CHROME} from './qa-lib.mjs';
import * as U from './phase6-ui.mjs';
import {readAllTalk} from './phase5-ui.mjs';

const arg=(k,d)=>process.argv.find(x=>x.startsWith(`--${k}=`))?.slice(k.length+3)??d;
const out=resolve(arg('out','../../docs/3d-world-expansion/qa/release/dev-shots'));
const scenes=arg('scenes','menu,inbox,plan,hall').split(',');
const vps=arg('vp','1366x768').split(',').map(v=>{const [w,h,s]=v.split(/[x@]/).map(Number);return {width:w,height:h,scale:s||1};});
await mkdir(out,{recursive:true});
const stack=await startStack({enginePort:Number(arg('engine',8801)),vitePort:Number(arg('vite',5201))});
const browser=await chromium.launch({...qaLaunch(),executablePath:CHROME,headless:process.env.SRS_SHOTS_HEADED!=='1'});
const errors=[];
try{
  for(const vp of vps){
    const ctx=await browser.newContext({viewport:{width:vp.width,height:vp.height},deviceScaleFactor:vp.scale,reducedMotion:'reduce'});
    await ctx.addInitScript(()=>localStorage.setItem('srs3d.opening.seen.v1','1'));
    const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.goto(stack.url);await page.waitForFunction(()=>window.worldQA);await page.waitForSelector('[data-new=tutorial]');await page.waitForTimeout(500);
    const tag=`${vp.width}x${vp.height}${vp.scale!==1?`@${vp.scale}`:''}`;
    const shot=async name=>{await page.waitForTimeout(350);await page.screenshot({path:join(out,`${name}-${tag}.png`)});
      const m=await page.evaluate(()=>({scrollH:document.scrollingElement.scrollHeight,innerH:innerHeight,menuScroll:(()=>{const e=document.querySelector('#menu:not([hidden])');return e?e.scrollHeight-e.clientHeight:null;})()}));
      console.log(name,tag,JSON.stringify(m));};
    if(scenes.includes('menu'))await shot('menu');
    if(scenes.some(s=>s!=='menu')){
      await U.click(page,'[data-new=free]');await settle(page,600);await readAllTalk(page);
      const g=await U.G(page);const rid=g.requests[0]?.id;
      if(scenes.includes('inbox')){await U.read(page,rid);await shot('inbox');}
      if(scenes.includes('plan')){await U.planTab(page,rid);await U.click(page,'[data-plan-option="performance:1"]').catch(()=>{});await shot('plan');}
      if(scenes.includes('hall')){await U.places(page,'hall');await U.click(page,'#hall-tools [data-camera=aisle]').catch(()=>{});await page.waitForTimeout(1200);await shot('hall');
        const v=await page.evaluate(()=>(()=>{const s=window.worldQA.snapshot();return s.slots??null;})());const sel=(await U.G(page)).requests[0].selection;console.log('slots',JSON.stringify(v),'selection',JSON.stringify(sel?.slices?.map(p=>[p.server,p.gpuSlots])));}
      if(scenes.includes('auto')){
        // Start the chosen plan at its first rack; automatic time should begin on its own (engine clock only).
        await U.startHall(page,rid);const t0=(await U.G(page)).clock.label;await page.waitForTimeout(7000);
        const g1=await U.G(page);console.log('auto',t0,'->',g1.clock.label,'progress',g1.requests[0].progress,'stage',g1.requests[0].stage,'canAdvance',g1.canAdvance,'state',await page.locator('#auto-state').textContent(),'talk',await page.locator('#talk:not([hidden])').count(),'dlg',await page.locator('#screen-dialog[open]').count(),'log',JSON.stringify(await page.evaluate(()=>window.worldQA.snapshot().actions?.slice?.(-3)??null)));
        await shot('auto-hall');await U.places(page,'noc');await shot('auto-desk');
      }
    }
    await ctx.close();
  }
}finally{await browser.close();await stack.stop();await writeFile(join(out,'errors.json'),JSON.stringify(errors,null,1));console.log('errors',errors.length);}
