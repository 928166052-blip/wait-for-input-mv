// Webpack bundling is an independent test, not proof of browser rendering.
const fs=require('fs'),path=require('path');
const {bundle}=require('@remotion/bundler');
const {prepare}=require('./prepare.cjs');
const {CACHE}=require('./workspace.cjs');
const {safeDir}=require('./prepare.cjs');
async function main(){
  // Bundle the neutral silent demo even if private assets exist in local-assets.
  // This script never reads or copies the user's local audio/visual overrides.
  safeDir(CACHE);const lock=path.join(CACHE,'active.lock');
  let fd;try{fd=fs.openSync(lock,'wx')}catch(e){throw Error('Another job is active or a lock remains after interruption.')}
  try{
    const p=prepare({silent:true,placeholdersOnly:true});
    const out=fs.mkdtempSync(path.join(CACHE,'bundle-'));
    await bundle({entryPoint:path.join(__dirname,'index.tsx'),publicDir:p.publicDir,outDir:out,onProgress:n=>{if(Math.round(n)%25===0)console.log('bundle '+Math.round(n)+'%')}});
    console.log('Remotion source bundle succeeded (no browser render).');
  }finally{fs.closeSync(fd);fs.unlinkSync(lock)}
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
