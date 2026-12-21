// Local QA only. Keep this optional TURN fixture out of the shipping dependency tree.
const path=require('node:path'),{spawn}=require('node:child_process'),crypto=require('node:crypto');
const packaged=process.argv.includes('--packaged'),remote=process.argv.includes('--remote');
const env={...process.env,CK_RELAY_ONLY:'1'};delete env.ELECTRON_RUN_AS_NODE;
let server;
if(!remote){
 const Turn=require('../build/ember/turnlab/node_modules/node-turn');
 const user='guest',key=crypto.randomBytes(24).toString('hex'),port=35487;
 server=new Turn({listeningIps:['127.0.0.1'],relayIps:['127.0.0.1'],listeningPort:port,authMech:'long-term',credentials:{[user]:key},debug:()=>{}});
 server.start();
 Object.assign(env,{CK_TURN_URL:'turn:127.0.0.1:'+port+'?transport=udp',CK_TURN_USER:user,CK_TURN_CREDENTIAL:key});
}else if(!env.CK_TURN_URL||!env.CK_TURN_USER||!env.CK_TURN_CREDENTIAL)throw Error('Missing remote relay configuration');
console.log(remote?'Configured relay, two local clients':'Loopback TURN fixture, two local clients');
const child=spawn(packaged?path.resolve('dist/Custard Knights-win32-x64/Custard Knights.exe'):require('electron'),[...(packaged?[]:['.']),'--online-smoke'],{env,stdio:'inherit',windowsHide:true});
const timer=setTimeout(()=>child.kill(),80000);
child.on('exit',code=>{server?.stop();clearTimeout(timer);process.exit(code??1);});
