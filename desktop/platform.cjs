'use strict';
// One door between the game and whatever shop it came from. The page never
// learns which one it is. It is OFF: this build holds no shop's library, so every
// call is a harmless no, with or without steam.json.
//
// To switch it on later, a Steam package gets steam.json beside the archive,
// {"appId":123}, with the real number and a library to go with it. Then open()
// answers with an object of the same shape as NONE.
const fs=require('node:fs'),path=require('node:path');
const NONE=Object.freeze({name:'none',live:false,unlock:()=>false,stat:()=>false,presence:()=>false,keyboard:()=>false,userId:()=>null,pump(){},close(){}});
const BORROWED=480; // Valve's own sample game. Never ours, not even to try things out.
function open({resources,log=()=>{}}){
 let appId=0;
 try{appId=Number(JSON.parse(fs.readFileSync(path.join(resources,'steam.json'),'utf8')).appId)||0;}
 catch(error){if(error.code!=='ENOENT'&&error.code!=='ENOTDIR')log('shop',error);}
 if(!appId)return {...NONE,why:'not a Steam package'};
 const why=appId===BORROWED?'that number belongs to another game':'this build has no Steam library';
 log('shop','steam.json names '+appId+', but '+why+'. Carrying on without it.');
 return {...NONE,why};
}
// Each person who shares a PC through a shop keeps their own progress.
const saveFolder=platform=>/^\d{5,25}$/.test(platform.userId()||'')?platform.userId():'local';
module.exports={open,saveFolder,NONE};
