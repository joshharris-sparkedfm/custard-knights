/* The desktop game plays the original WAV files from disk. A browser would have
   to download about 34 MB for each of them, so the web page uses the same tracks
   in a compressed form. iPhones also ignore the volume of a media element, so
   there the music goes through a gain node that the sliders can control. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKStream=api;})(globalThis,()=>{
 'use strict';
 const overNetwork=place=>/^https?:$/.test(place?.protocol||'');
 function source(file,place=globalThis.location){
  if(!file||!overNetwork(place))return file;
  return 'audio/stream/'+file.split('/').pop().replace(/\.\w+$/,'')+'.m4a';
 }
 function create(element,place=globalThis.location){
  let gain=null,level=1;
  // A missing or unplayable copy must not cost the player their music.
  let original=null;
  element.addEventListener?.('error',()=>{
   if(!original||element.getAttribute('src')===original)return;
   element.src=original;original=null;element.play?.()?.catch?.(()=>{});
  });
  return {
   use(file){original=file;return source(file,place);},
   set(value){
    level=value;
    if(gain)gain.gain.value=value;else element.volume=value;
   },
   // Needs the audio context a first tap creates. Does nothing on devices
   // that already obey the element, which includes the desktop game.
   connect(context){
    if(gain||!context)return !!gain;
    const before=element.volume;element.volume=before>.5?.25:.75;
    const obeys=Math.abs(element.volume-before)>.01;element.volume=before;
    if(obeys)return false;
    try{
     const input=context.createMediaElementSource(element);
     gain=context.createGain();gain.gain.value=level;input.connect(gain);gain.connect(context.destination);
    }catch(_){gain=null;}
    return !!gain;
   }
  };
 }
 return {source,create};
});
