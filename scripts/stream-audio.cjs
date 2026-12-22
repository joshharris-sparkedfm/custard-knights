'use strict';
// Rebuild the compressed web soundtrack from the original files. Needs ffmpeg.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.join(root,'audio','stream');
fs.mkdirSync(out,{recursive:true});
for(const file of ['menu-theme.mp3',...fs.readdirSync(path.join(root,'audio')).filter(f=>f.endsWith('.wav')).map(f=>'audio/'+f)]){
 const target=path.join(out,path.basename(file).replace(/\.\w+$/,'.m4a'));
 execFileSync('ffmpeg',['-y','-loglevel','error','-i',path.join(root,file),'-vn','-map_metadata','-1','-c:a','aac','-b:a','128k','-movflags','+faststart',target]);
 console.log(path.basename(target)+'  '+(fs.statSync(target).size/1048576).toFixed(1)+' MB');
}
