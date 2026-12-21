// Assemble unretouched gameplay excerpts from qa/two-bakers.cjs --bakers-film.
const fs=require('node:fs'),{spawnSync}=require('node:child_process');
const dir='build/chapel/workshop83',out='build/Steam-chapel/Two-Bakers.mp4';
const game=JSON.parse(fs.readFileSync(dir+'/party.json'));
if(game.errors.length||game.rows.at(-1).phase!=='won')throw Error('Missing a clean final wave');
const clips=[
 ['build1','Wave 1','Two players share the wood',120],
 ['attack5','Wave 5','Sergeant Peck',210],
 ['build6','Wave 6','The first recipe',120],
 ['attack10','Wave 10','The Siege Coop',210],
 ['build11','Wave 11','Repair the lines',120],
 ['attack15','Wave 15','Motherclukka',210],
 ['finish','Supper','The oven stands',90]
];
const filters=[],paths=[];
const face=(word,size,x,y,col,style='tahomabd')=>
 "drawtext=fontfile='C\\:/Windows/Fonts/"+style+".ttf':text='"+word+"':fontsize="+size+":fontcolor=0x"+col+":x="+x+":y="+y;
for(const [index,[file,title,detail,n]] of clips.entries()){
 const end=file==='finish';
 if(!end&&!fs.existsSync(dir+'/'+file+'-'+String(n-1).padStart(3,'0')+'.jpg'))throw Error('Short clip '+file);
 paths.push(...(end?['-loop','1']:[]),'-framerate','30','-i',dir+'/'+file+(end?'.png':'-%03d.jpg'));
 filters.push([
  '['+index+':v]trim=end_frame='+n,'setpts=PTS-STARTPTS','scale=1280:720:flags=lanczos,setsar=1,format=yuv444p',
  'pad=1344:864:32:72:color=0x160f20','drawbox=x=29:y=69:w=1286:h=726:t=2:color=0xaf7341',
  face('Oven Watch',32,32,23,'fff1cf','georgiab'),face('LOCAL CO-OP     /     BETA 83',20,'w-tw-32',27,'f4bc66'),
  face(title,26,32,816,'f4bc66','georgiab'),face(detail,22,'w-tw-32',818,'fff1cf'),
  'format=yuv420p[c'+index+']'
 ].join(','));
}
filters.push(clips.map((x,i)=>'[c'+i+']').join('')+'concat=n='+clips.length+':v=1:a=0[film]');
const cmd=['-loglevel','error','-n','-filter_complex_threads','4',...paths,'-i','audio/08-run-little-chicken-run.wav','-filter_complex',filters.join(';'),'-map','[film]','-map','7:a','-t','36','-c:v','libx264','-threads','5','-preset','veryfast','-crf','16','-af','afade=t=in:d=0.35,afade=t=out:st=33.4:d=2.6,volume=0.76','-c:a','aac','-b:a','192k','-movflags','+faststart',out];
const p=spawnSync('ffmpeg',cmd,{stdio:'inherit'});
if(p.status!==0)throw Error('Video encode failed');
console.log(out);
