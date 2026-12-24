const path = require('node:path');
const {pathToFileURL} = require('node:url');
const fs = require('node:fs');

// Keep the renderer on the same origin across builds, and expose runtime assets only.
function resolveAsset(root, request) {
  if (!['GET', 'HEAD'].includes(request.method || 'GET')) return {status: 405};
  let url, pathname;
  try { url = new URL(request.url); pathname = decodeURIComponent(url.pathname); }
  catch { return {status: 400}; }
  if (url.protocol !== 'custard:' || url.host !== 'game' || url.username || url.password) return {status: 403};
  if (/[\\\0:]/.test(pathname)) return {status: 403};
  const file = path.resolve(root, '.' + pathname);
  const relative = path.relative(root, file);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) return {status: 403};
  const asset = relative.split(path.sep).join('/');
  if (!['index.html', 'art/keyart/home.webp', 'art/app/icon-192.png', 'art/app/icon-180.png', 'app.webmanifest'].includes(asset) &&
      !/^(sprites|vendor|game|audio)\/[^.][^\0]*\.(js|css|woff2|mp3|ogg|wav|webp|png|json|txt)$/.test(asset) &&
      !/^audio\/stream\/[a-z0-9-]+\.m4a$/.test(asset)) return {status: 403};
  try {
    if (!fs.statSync(file).isFile()) return {status: 404};
    // Development checkouts must not expose symlink targets outside the app either.
    const actual = path.relative(fs.realpathSync(root), fs.realpathSync(file));
    if (actual.startsWith('..') || path.isAbsolute(actual)) return {status: 403};
  } catch { return {status: 404}; }
  return {file};
}

// A tune that loops goes back to its start, and a page can only do that with a
// file that answers for a part of itself.
async function music(file, range) {
  const bytes = await fs.promises.readFile(file), size = bytes.length;
  const headers = {'Content-Type': 'audio/mp4', 'Accept-Ranges': 'bytes'};
  const [, from, to] = /^bytes=(\d*)-(\d*)$/.exec(range || '') || [];
  if (!from && !to) return new Response(bytes, {headers: {...headers, 'Content-Length': String(size)}});
  const start = from ? +from : Math.max(0, size - +to), end = from && to ? Math.min(+to, size - 1) : size - 1;
  if (start > end) return new Response(null, {status: 416, headers: {...headers, 'Content-Range': `bytes */${size}`}});
  return new Response(bytes.subarray(start, end + 1), {status: 206,
    headers: {...headers, 'Content-Length': String(end - start + 1), 'Content-Range': `bytes ${start}-${end}/${size}`}});
}

function createAssetHandler(root, net, log = () => {}) {
  const missed = new Set();
  return async request => {
    // Ephemeral WebRTC credentials belong to the launch environment, never a save or bundle.
    if (request.url === 'custard://game/rtc' && request.method === 'GET') {
      const {CK_TURN_URL:url, CK_TURN_USER:username, CK_TURN_CREDENTIAL:credential, CK_RELAY_ONLY:only}=process.env;
      const ice = url && username && credential ? {url,username,credential} : null;
      return new Response(JSON.stringify({ice,required:only==='1'}),{headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
    }
    const asset = resolveAsset(root, request);
    if (asset.status === 404 && /^custard:\/\/game\/audio\//.test(request.url) && !missed.has(request.url)) {
      missed.add(request.url);log('music', 'Missing from the game: ' + request.url.slice(15));
    }
    if (asset.status) return new Response('Asset unavailable', {status: asset.status});
    try { if (asset.file.endsWith('.m4a')) return await music(asset.file, request.headers?.get('range')); }
    catch (error) { log('music', error); return new Response('Asset unavailable', {status: 404}); }
    try { return await net.fetch(pathToFileURL(asset.file).href); }
    catch { return new Response('Asset unavailable', {status: 404}); }
  };
}
module.exports = {resolveAsset, createAssetHandler};
