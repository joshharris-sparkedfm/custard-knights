'use strict';
// Where this copy keeps progress, window choices and crash notes. Ordinary play
// uses the player's own folder. --save-folder="D:\Somewhere" moves all of it.
const path=require('node:path');
const FLAG='--save-folder=';
function choose(argv,appData){
 const asked=argv.find(a=>a.startsWith('--save-folder'));
 if(asked===undefined)return path.join(appData,'Custard Knights');
 const folder=asked.startsWith(FLAG)?asked.slice(FLAG.length):'';
 // A slip in this must stop the launch. Falling back would touch the real saves.
 if(!path.isAbsolute(folder)||path.parse(folder).root===path.resolve(folder))throw Error('Give --save-folder= a whole path, such as '+FLAG+'D:\\Games\\Custard');
 return path.resolve(folder);
}
module.exports={choose};
