// The legacy lab shares scene.js: exercise its real mouse/keyboard/fault cycles on an isolated stack as well.
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {startStack,ROOT} from './qa-lib.mjs';

const tag=process.argv.find(x=>x.startsWith('--tag='))?.slice(6)||'lab-final';
const out=resolve('../../docs/3d-world-expansion/qa/visual-polish',tag);await mkdir(out);
let stack,log='';
try{
  stack=await startStack({enginePort:8816,vitePort:5216});
  const p=spawn(process.execPath,['scripts/browser-qa.mjs','--url='+stack.url+'lab.html','--output='+out,'--headless'],{cwd:ROOT,windowsHide:true,env:{...process.env,SRS_QA_HEADLESS:'1'}});
  for(const stream of [p.stdout,p.stderr])stream.on('data',d=>{log+=d;process.stdout.write(d);});
  const code=await new Promise((ok,bad)=>{p.once('error',bad);p.once('exit',ok);});
  const r=JSON.parse(await readFile(join(out,'browser-qa.json'),'utf8'));
  if(code!==0||r.failure||r.checks.some(c=>!c.pass)||r.errors.length||r.consoleErrors.length)throw new Error('Legacy lab regression failed');
  console.log(`Legacy lab ${r.checks.length}/${r.checks.length}`);
}catch(e){console.error(e.stack);process.exitCode=1;}
finally{await writeFile(join(out,'run.log'),log);await stack?.stop();}
