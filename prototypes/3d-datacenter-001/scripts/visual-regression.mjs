// Serialize all affected modes; never edit engine/UI sources while this runner is active.
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {ROOT,python} from './qa-lib.mjs';

const tag=process.argv.find(x=>x.startsWith('--tag='))?.slice(6);
if(!tag||!/^[a-zA-Z0-9_-]+$/.test(tag))throw new Error('Provide a unique --tag=NAME');
const out=resolve('../../docs/3d-world-expansion/qa/visual-polish',tag);await mkdir(out);
const report={tag,startedAt:new Date().toISOString(),checks:[]};
async function run(name,command,args,{expected,file,cwd=ROOT}={}){
  console.log('START '+name);const start=Date.now();let log='';
  const p=spawn(command,args,{cwd,windowsHide:true,env:{...process.env,SRS_QA_HEADLESS:'1',PYTHONIOENCODING:'utf-8'}});
  for(const stream of [p.stdout,p.stderr])stream.on('data',d=>{log+=d;process.stdout.write(d);});
  const code=await new Promise((ok,bad)=>{p.once('error',bad);p.once('exit',ok);});await writeFile(join(out,name+'.log'),log);
  let checks,errors=[];
  if(file){const d=JSON.parse(await readFile(file,'utf8'));checks=d.checks;errors=[...(d.errors??[]),...(d.consoleErrors??[])];if(d.failure)errors.push(d.failure);}
  const pass=code===0&&(!file||(checks?.length===expected&&checks.every(c=>c.pass)&&errors.length===0));
  report.checks.push({name,pass,code,ms:Date.now()-start,total:checks?.length,errors});await writeFile(join(out,'results.json'),JSON.stringify(report,null,2));
  if(!pass)throw new Error(name+' failed');
}
try{
  const uxTag=tag+'-tutorial';
  await run('submission-ux',process.execPath,['scripts/submission-ux-qa.mjs','--tag='+uxTag],{expected:4,file:resolve('../../docs/3d-world-expansion/qa/submission-ux',uxTag,'report.json')});
  for(const [name,script,expected,file,extra]of[
    ['release','release-qa',7,'release-qa.json',[]],
    ['linux','phase8-qa',10,'phase8-qa.json',['--practice-only']],
    ['story','phase5-qa',9,'phase5-qa.json',[]],
    ['phase10','phase10-qa',6,'phase10-qa.json',[]],
    ['global-senior','phase9-qa',9,'phase9-qa.json',[]],
  ]){
    const dest=join(out,name);await mkdir(dest);
    await run(name,process.execPath,[`scripts/${script}.mjs`,'--out='+dest,...extra],{expected,file:join(dest,file)});
  }
  await run('python-headless',python(),['-X','utf8','-m','tests.run_headless'],{cwd:resolve(ROOT,'../..')});
  await run('adapter',python(),['-X','utf8','-m','unittest','discover','-s','engine/tests','-t','.','-q']);
  await run('javascript',process.execPath,['--test','tests/*.test.mjs']);
  await run('build',process.execPath,['node_modules/vite/bin/vite.js','build']);
}catch(e){report.failure=e.stack;console.error(e.stack);process.exitCode=1;}
finally{report.finishedAt=new Date().toISOString();report.summary={pass:report.checks.filter(c=>c.pass).length,total:report.checks.length};await writeFile(join(out,'results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report.summary));}
