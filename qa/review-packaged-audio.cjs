const asar=require('@electron/asar'),fs=require('fs'),crypto=require('crypto'),{spawnSync}=require('node:child_process'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]);
const bundle=path.join(root,'extracted','Custard Knights-win32-x64','resources','app.asar');
const extract=name=>asar.extractFile(bundle,name);
const catalog=JSON.parse(extract('audio/soundtrack.js').toString().split('window.CK_SOUNDTRACK=')[1].split(';')[0]);
const output=[];
for(const [key,name] of Object.entries(catalog)){
 const buf=extract(name);
 const read=spawnSync('ffmpeg',['-v','info','-xerror','-nostats','-i','pipe:0','-progress','pipe:1','-af','volumedetect','-f','null','-'],{input:buf,windowsHide:true,encoding:'utf8',timeout:30000});
 assert.equal(read.status,0,key+': '+read.stderr.slice(-240));
 const seconds=Number([...read.stdout.matchAll(/out_time_us=(\d+)/g)].at(-1)[1])/1e6;
 const mean=Number(read.stderr.match(/mean_volume: ([\d.-]+)/)[1]),peak=Number(read.stderr.match(/max_volume: ([\d.-]+)/)[1]);
 assert.ok(seconds>0&&mean>-65,key);
 output.push({key,name,seconds,mean,peak,sha256:crypto.createHash('sha256').update(buf).digest('hex')});
}
assert.equal(output.length,23);assert.equal(new Set(output.map(t=>t.sha256)).size,23);
fs.writeFileSync(path.join(root,'soundtrack-check.json'),JSON.stringify(output,null,2));
console.log(output.length,output.reduce((a,b)=>a+b.seconds,0),Math.min(...output.map(t=>t.mean)),Math.max(...output.map(t=>t.mean)),Math.max(...output.map(t=>t.peak)));
