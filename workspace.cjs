// The working directories are local, ignored by git, and never published.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {safeDir,regular,atomic}=require('./prepare.cjs');
const ROOT=__dirname,CACHE=path.join(ROOT,'.render-cache'),OUTPUT=path.join(ROOT,'outputs');
function withLock(fn){
  safeDir(CACHE);
  const lock=path.join(CACHE,'active.lock');
  let fd;
  try{fd=fs.openSync(lock,'wx')}catch(e){if(e.code==='EEXIST')throw Error('Another job is active, or a previous job was interrupted. Inspect the lock; remove only active.lock after confirming no job is running.');throw e}
  try{fs.writeFileSync(fd,String(process.pid)+'\n');return fn()}finally{fs.closeSync(fd);fs.unlinkSync(lock)}
}
function hash(bytes){return crypto.createHash('sha256').update(bytes).digest('hex')}
function fingerprint(mode,prepared,segmentFrames){
  const source=['config.cjs','scene.cjs','timeline.cjs','analyze.cjs','generate-placeholders.cjs','prepare.cjs','workspace.cjs','process.cjs','render.cjs','verify.cjs','NativeRenderer.cs','index.tsx','package.json','package-lock.json'];
  const pub=['analysis.json','timeline.json',...require('./config.cjs').PLATES];
  if(prepared.audio)pub.push('soundtrack.mp3');
  const inputHashes={};
  for(const f of source){const full=path.join(ROOT,f);if(!regular(full))throw Error('Missing release file: '+f);inputHashes[f]=hash(fs.readFileSync(full))}
  for(const f of pub){const full=path.join(prepared.publicDir,f);if(!regular(full))throw Error('Missing generated file: '+f);inputHashes['public/'+f]=hash(fs.readFileSync(full))}
  const identity={schema:1,mode,segmentFrames:mode==='remotion'?segmentFrames:null,platform:process.platform,arch:process.arch,node:process.version,inputHashes};
  const serialized=JSON.stringify(identity,null,2)+'\n',key=hash(serialized);
  const dir=path.join(CACHE,mode+'-'+key);safeDir(dir);
  const marker=path.join(dir,'identity.json');
  if(regular(marker)){if(fs.readFileSync(marker,'utf8')!==serialized)throw Error('Cache identity mismatch; refusing to reuse stale frames.')}
  else{if(fs.readdirSync(dir).length)throw Error('Unmanaged cache directory; refusing to reuse it.');atomic(marker,serialized)}
  return {dir,key,identity};
}
module.exports={ROOT,CACHE,OUTPUT,withLock,fingerprint,hash};
