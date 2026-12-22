'use strict';
// Electron installs a default menu when an app sets none. It is hidden here,
// but its shortcuts stay live: Ctrl+W closes the window, Ctrl+R reloads it and
// Ctrl+M minimises it. Left Ctrl sits under Left Shift (Dash) and W is Up, so a
// slip of one finger could end a match without any error being recorded.
function template(platform){
 if(platform!=='darwin')return null;
 // A Mac app needs its menu bar for Quit, Hide, copying a room code and full
 // screen. Leave out Close, Reload and Zoom for the same reason as above.
 return [
  {label:'Custard Knights',submenu:[{role:'about'},{type:'separator'},{role:'hide'},{role:'hideOthers'},{role:'unhide'},{type:'separator'},{role:'quit'}]},
  {label:'Edit',submenu:[{role:'undo'},{role:'redo'},{type:'separator'},{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]},
  {label:'Window',submenu:[{role:'minimize'},{role:'togglefullscreen'}]}
 ];
}
function install(Menu,platform=process.platform){
 const items=template(platform);
 Menu.setApplicationMenu(items?Menu.buildFromTemplate(items):null);
}
module.exports={template,install};
