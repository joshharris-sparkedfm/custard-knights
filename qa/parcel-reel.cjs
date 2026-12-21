// Restage a private screening from the actual scene browser capture.
// Preview score uses the same installed masters. This is not loopback audio.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {spawnSync}=require('node:child_process');
const root=path.join(__dirname,'..'),folder=path.resolve(process.argv[2]);
const {rect,fps,frames,errors}=JSON.parse(fs.readFileSync(path.join(folder,'film.json')));
const n=fs.readdirSync(folder).filter(f=>/^\d{4}\.jpg$/.test(f)).length;
if(errors.length||n!==35*fps||!frames.length||frames.some(q=>q.fault))throw Error('Incomplete stage');
const window={};
vm.runInNewContext(fs.readFileSync(path.join(root,'audio/soundtrack.js'),'utf8'),{window});
const sections=frames.filter((row,i)=>!i||row.cue!==frames[i-1].cue);
if(sections.map(q=>q.cue).join('/')!=='bakery/half-bun//bakery/credits')throw Error('Cue order');
const out=path.join(root,'build/Steam-chapel/The-Seventh-Place.mp4');
const args=['-v','error','-y','-framerate',String(fps),'-i',path.join(folder,'%04d.jpg')];
const filters=[],inputs=[];
for(let i=0;i<sections.length;i++){
 const row=sections[i];
 if(!row.cue)continue;
 const end=sections[i+1]?.t??35,duration=end-row.t,fade=end===35?1.05:.32;
 args.push('-i',path.join(root,window.CK_SOUNDTRACK[row.cue]));
 filters.push('['+(inputs.length+1)+':a]atrim=duration='+duration+',asetpts=PTS-STARTPTS,volume=0.55,afade=t=in:d=0.55,afade=t=out:st='+(duration-fade)+':d='+fade+',adelay='+(1000*row.t)+':all=1[c'+i+']');
 inputs.push('[c'+i+']');
}
filters.push(inputs.join('')+'amix=inputs='+inputs.length+':normalize=0,aresample=48000[score]');
const h=rect.height,w=Math.round(h*1000/560/2)*2;
const crop=[w,h,Math.round(rect.x+(rect.width-w)/2),rect.y].join(':');
args.push('-filter_complex',filters.join(';'),'-vf','crop='+crop+',scale=1280:720:flags=lanczos,setsar=1','-map','0:v','-map','[score]','-c:v','libx264','-threads','6','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',out);
const run=spawnSync('ffmpeg',args,{stdio:'inherit'});
if(run.status!==0)throw Error('Encoding failed');
console.log({n,crop,sections,out});
