'use strict';
const {spawn}=require('node:child_process');
const os=require('node:os');
function launch(mode,argv,local,cwd){
const tests=mode==='test', simulation=mode==='balance';
const entry=tests?['--test','--test-concurrency=1',...(argv.length?argv:['tests/*.test.cjs'])]:
  mode==='formation'?['qa/formation-balance.cjs',...argv]:
  simulation?['qa/lantern-balance.cjs',...argv]:['server/mass-battle-server.cjs',...argv];
// The development i9 has intermittent native access violations in long Node
// workloads. Limit only this process tree on that machine. Never change
// Windows settings or the affinity of the packaged game.

if(local)console.error('[battle] Windows i9-14900K compatibility mode, Node CPUs 16–31');
entry[0]=tests?entry[0]:require('node:path').resolve(__dirname,'..',entry[0]);
const args=local?['-NoLogo','-NoProfile','-NonInteractive','-Command',
  '$ErrorActionPreference="Stop"; $process=[Diagnostics.Process]::GetCurrentProcess(); $mask=([long]$env:CK_BATTLE_MASK -band $process.ProcessorAffinity.ToInt64()); if($mask -eq 0){throw "No compatible CPU in parent affinity. Use CK_ALL_CORES=1 for diagnostics."}; $process.ProcessorAffinity=[intptr]$mask; $paramsList=ConvertFrom-Json $env:CK_NODE_ARGS; & $env:CK_NODE_EXE @paramsList; exit $LASTEXITCODE']:entry;
const child=spawn(local?'powershell.exe':process.execPath,args,{stdio:'inherit',cwd,
  env:local?{...process.env,CK_BATTLE_CHILD:'1',CK_BATTLE_MASK:String(local),CK_NODE_EXE:process.execPath,CK_NODE_ARGS:JSON.stringify(entry)}:process.env});
child.once('error',error=>{console.error(error);process.exitCode=1});
child.once('exit',(code,signal)=>{if(signal)console.error('Stopped by '+signal);process.exitCode=code??1});
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{if(!child.killed)child.kill(signal)});

}
function mask(){
 return require('./battle-cpus.cjs')(process.platform,os.cpus(),process.env);
}
// Direct CLI invocations must keep the caller's relative output paths.
exports.relaunchIfNeeded=function(mode){
 const cpuMask=mask();
 if(!cpuMask||process.env.CK_BATTLE_CHILD==='1')return false;
 launch(mode,process.argv.slice(2),cpuMask,process.cwd());
 return true;
};
if(require.main===module)launch(process.argv[2],process.argv.slice(3),mask(),require('node:path').resolve(__dirname,'..'));
