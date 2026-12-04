// Issue #12: serialize affected browser suites so GPU load and engine restarts cannot contaminate each other.
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {ROOT,python} from './qa-lib.mjs';

const tag=process.argv.find(x=>x.startsWith('--tag='))?.slice(6);
if(!tag||!/^[a-zA-Z0-9_-]+$/.test(tag))throw new Error('Provide a unique --tag=NAME');
const out=resolve('../../docs/3d-world-expansion/qa/submission-ux',tag);
await mkdir(out); // Existing evidence is never overwritten.
const report={tag,startedAt:new Date().toISOString(),checks:[]};
async function run(name,command,args,expected,file){
  console.log(`START ${name}`);let log='';const started=Date.now();
  const child=spawn(command,args,{cwd:ROOT,windowsHide:true,env:{...process.env,SRS_QA_HEADLESS:'1',PYTHONIOENCODING:'utf-8'}});
  for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log+=data;process.stdout.write(data);});
  const code=await new Promise((ok,bad)=>{child.once('error',bad);child.once('exit',ok);});
  await writeFile(join(out,`${name}.log`),log);
  let checks=null,errors=[];
  if(file){const data=JSON.parse(await readFile(join(out,name,file),'utf8'));checks=data.checks;
    errors=[...(data.errors??[]),...(data.consoleErrors??[])];if(data.failure)errors.push(data.failure);}
  const pass=code===0&&(!file||(checks?.length===expected&&checks.every(c=>c.pass)&&errors.length===0));
  report.checks.push({name,code,pass,ms:Date.now()-started,total:checks?.length,errors});
  await writeFile(join(out,'results.json'),JSON.stringify(report,null,2));
  if(!pass)throw new Error(`${name} failed; inspect ${out}`);
}
try{
  for(const [name,script,extra,expected,file] of [
    ['release','release-qa',[],7,'release-qa.json'],
    ['linux-practice','phase8-qa',['--practice-only'],10,'phase8-qa.json'],
    ['story','phase5-qa',[],9,'phase5-qa.json'],
    ['phase10','phase10-qa',[],6,'phase10-qa.json']]){
    const dest=join(out,name);await mkdir(dest);
    await run(name,process.execPath,[`scripts/${script}.mjs`,`--out=${dest}`,...extra],expected,file);
  }
  await run('adapter',python(),['-X','utf8','-m','unittest','discover','-s','engine/tests','-t','.','-q']);
  await run('javascript',process.execPath,['--test','tests/*.test.mjs']);
  await run('build',process.execPath,['node_modules/vite/bin/vite.js','build']);
}catch(error){report.failure=error.stack;process.exitCode=1;}
finally{
  report.finishedAt=new Date().toISOString();report.summary={pass:report.checks.filter(x=>x.pass).length,total:report.checks.length};
  await writeFile(join(out,'results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report.summary));
}
