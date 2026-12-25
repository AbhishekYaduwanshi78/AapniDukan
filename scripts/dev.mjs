import { spawn, spawnSync } from 'node:child_process';
const npm=process.env.npm_execpath;
if(!npm)throw new Error('Start using npm run dev');
const build=spawnSync(process.execPath,[npm,'run','build','--workspace=shared'],{stdio:'inherit'});
if(build.status!==0)process.exit(build.status??1);
const children=['backend','frontend'].map(workspace=>spawn(process.execPath,[npm,'run','dev','--workspace='+workspace],{stdio:'inherit',shell:false}));
let stopped=false;
function stop(code=0){if(stopped)return;stopped=true;for(const child of children)if(!child.killed)child.kill();process.exitCode=code;}
for(const child of children){child.on('exit',code=>stop(code??0));child.on('error',()=>stop(1));}
process.on('SIGINT',()=>stop());process.on('SIGTERM',()=>stop());
