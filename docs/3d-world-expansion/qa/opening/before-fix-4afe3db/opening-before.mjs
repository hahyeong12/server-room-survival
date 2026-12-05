// Reproduces the opening bug on the pre-fix commit (run from a temporary worktree). Read-only evidence: real Chrome, temp saves.
import {chromium} from 'playwright-core';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {startStack,snap,CHROME,GPU_ARGS} from './qa-lib.mjs';
const out=process.argv[2];await mkdir(out,{recursive:true});
const report={commit:process.argv[3],observations:[]};let stack,browser;
const vis=page=>page.evaluate(()=>({opening:!document.querySelector('#opening').hidden,talk:!document.querySelector('#talk').hidden,menu:!document.querySelector('#menu').hidden,
  replay:!document.querySelector('#opening-replay').hidden&&document.querySelector('#opening-replay').getClientRects().length>0}));
try{
  stack=await startStack({enginePort:8822,vitePort:5222});browser=await chromium.launch({executablePath:CHROME,headless:true,args:GPU_ARGS});
  // 1. Clean profile: the cinematic starts on page load, before any mode is chosen; the new tutorial then starts with the briefing only.
  let ctx=await browser.newContext({viewport:{width:1366,height:768}});let page=await ctx.newPage();
  await page.goto(stack.url);await page.waitForFunction(()=>!!window.worldQA&&document.querySelector('#loading').hidden);await page.waitForTimeout(1500);
  let v=await vis(page),s=await snap(page);report.observations.push({case:'clean profile, page load',gameId:s.gameId,...v});
  await page.screenshot({path:resolve(out,'before-1-clean-load-opening-without-game.png')});
  await page.keyboard.press('Escape');await page.waitForTimeout(700);await page.locator('[data-new=tutorial]').click();await page.waitForTimeout(2500);
  v=await vis(page);s=await snap(page);report.observations.push({case:'clean profile, after Esc → tutorial 새로 시작',mode:s.game?.mode,cinematic:s.renderer.cinematic,...v});
  await page.screenshot({path:resolve(out,'before-2-clean-new-tutorial-no-opening.png')});await ctx.close();
  // 2. Existing browser (seen.v1 = 1): menu first, the replay button is shown though nothing was seen, story 새로 시작 → briefing directly.
  ctx=await browser.newContext({viewport:{width:1366,height:768}});await ctx.addInitScript(()=>localStorage.setItem('srs3d.opening.seen.v1','1'));page=await ctx.newPage();
  await page.goto(stack.url);await page.waitForFunction(()=>!!window.worldQA&&document.querySelector('#loading').hidden);await page.waitForTimeout(1200);
  v=await vis(page);report.observations.push({case:'seen.v1=1, page load',...v});
  await page.locator('[data-new=story]').click();await page.waitForTimeout(2500);v=await vis(page);s=await snap(page);
  report.observations.push({case:'seen.v1=1, story 새로 시작',mode:s.game?.mode,cinematic:s.renderer.cinematic,...v});
  await page.screenshot({path:resolve(out,'before-3-seen-story-briefing-without-opening.png')});await ctx.close();
}catch(e){report.failure=e.stack;process.exitCode=1;console.error(e);}
finally{await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser?.close();await stack?.stop();console.log(JSON.stringify(report.observations,null,1));}
