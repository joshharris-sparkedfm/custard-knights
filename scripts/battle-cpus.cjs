'use strict';
// Only the Windows Node workloads on this specific 32-thread topology have
// reproduced the native fault. No settings in the installed game are changed.
function battleMask(platform, cpus, env) {
  if(platform!=='win32' || env.CK_ALL_CORES==='1' || cpus.length!==32 ||
    !/\bi9-14900K\b/.test(cpus[0].model))return null;
  return 0xffff0000;
}
module.exports=battleMask;
