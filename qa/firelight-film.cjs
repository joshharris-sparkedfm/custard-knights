// Assemble complete, unretouched frames from two private test builds.
// Keep the version and chapter titles outside the stage. Use a single
// score from the game over both shots, without claiming room audio.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const final=process.argv.includes('--embers'),version=final?83:80;
const parent='build/chapel',dir=parent+'/projection'+(final?'83':'');
fs.mkdirSync(dir,{recursive:true});
const cuts=[
 ['hall','The Great Hall','Main menu'],
 ['courtyard','Castle Courtyard','Free-for-all'],
 ['frost','Frosty Keep','Red vs Blue'],
 ['roof','Rooftop Rumble','Pie Heist'],
 ['bog','Custard Bog','Chicken Racing'],
 ['factory','Pie Factory','King of the Pie'],
 ['dungeon','Dragon’s Larder','Hot Pie'],
 ['siege','Faction Front','Siege    /    50 vs 50'],
 ['watch5','Oven Watch','Wave 5    /    Sergeant Peck'],
 ['watch10','Oven Watch','Wave 10    /    The Siege Coop'],
 ['watch15','Oven Watch','Wave 15    /    Motherclukka']
];
function ff(...args){
 const p=spawnSync('ffmpeg',['-loglevel','error','-y','-filter_complex_threads','4',...args],{stdio:'inherit'});
 if(p.status!==0)throw Error('ffmpeg '+p.status);
}
const face=(word,size,x,y,col,style='tahomabd',when='1')=>
 "drawtext=fontfile='C\\:/Windows/Fonts/"+style+".ttf':text='"+word+"':fontsize="+size+":fontcolor=0x"+col+":x="+x+":y="+y+":enable='"+when+"'";
const just=process.argv.slice(2).filter(a=>a!=='--embers');
for(const [k,name,mode] of cuts){
 if(just.length&&!just.includes(k))continue;
 const watch=k.startsWith('watch'),part=watch||k==='siege'||k==='hall'||k==='factory'?'f':'g';
 const num=watch?120:180;
 const file=(v,i)=>parent+'/tour'+v+(v===83?'f':part)+'/'+k+'-'+i+'.jpg';
 const args=[];
 for(const v of watch?[version]:[65,version]){
  const len=v===65?93:num;
  for(let i=0;i<len;i++)if(!fs.existsSync(file(v,String(i).padStart(3,'0'))))throw Error('Missing '+k+' '+v+' '+i);
  args.push('-framerate','30','-i',file(v,'%03d'));
 }
 const colour='f4bc66',paper='fff1cf';
 const src='scale=1280:720:flags=lanczos,setsar=1,format=yuv444p,settb=1/30';
 const join='[0:v]'+src;
 const transition=watch?join:'[0:v]'+src+'[past];[1:v]'+src+',trim=start_frame=66,setpts=PTS-STARTPTS[now];[past][now]xfade=transition=wipeleft:duration=0.7:offset=2.2';
 const labels=[
  'pad=1344:864:32:72:color=0x160f20',
  'drawbox=x=29:y=69:w=1286:h=726:t=2:color=0xaf7341',
  face('Custard Knights',32,32,23,paper,'georgiab'),
  face(name,26,32,816,colour,'georgiab'),
  face(mode,22,'w-tw-32',818,paper)
 ];
 if(!watch)labels.push(face('BEFORE     /     BETA 65',20,'w-tw-32',27,'dfbcab','tahomabd','lt(t,2.55)'));
 labels.push(face((watch?'HORDE':'AFTER')+'     /     BETA '+version,20,'w-tw-32',27,colour,'tahomabd',watch?'1':'gte(t,2.55)'));
 ff(...args,'-filter_complex',transition+','+labels.join(',')+',format=yuv420p[v]','-map','[v]','-c:v','libx264','-preset','veryfast','-threads','5','-crf','16','-frames:v',String(num),dir+'/'+k+'.mp4');
 console.log(k,num);
}
if(!just.length){
 const files=dir+'/scenes.txt';
 fs.writeFileSync(files,cuts.map(([k])=>'file '+k+'.mp4').join('\n'));
 const out='build/Steam-chapel/'+(final?'Embers':'Firelight')+'-Tour.mp4';
 ff('-f','concat','-safe','0','-i',files,'-i','audio/02-a-very-noble-food-fight.wav','-map','0:v','-map','1:a','-t','60','-c:v','copy','-af','afade=t=in:d=0.25,afade=t=out:st=58.2:d=1.8,volume=0.76','-c:a','aac','-b:a','192k','-movflags','+faststart',out);
 console.log(out);
}
