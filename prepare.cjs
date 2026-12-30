const fs=require('fs'),path=require('path');
const {PLATES}=require('./config.cjs');
const {ensurePlaceholders}=require('./generate-placeholders.cjs');
const {analyze}=require('./analyze.cjs');
const {buildTimeline}=require('./timeline.cjs');
const ROOT=__dirname,PUBLIC=path.join(ROOT,'public'),LOCAL=path.join(ROOT,'local-assets');
function regular(f){if(!fs.existsSync(f))return false;const s=fs.lstatSync(f);if(!s.isFile()||s.isSymbolicLink())throw Error('Expected a regular file: '+path.basename(f));return true}
function safeDir(dir){
  if(fs.existsSync(dir)){const s=fs.lstatSync(dir);if(!s.isDirectory()||s.isSymbolicLink())throw Error('Refusing linked/non-directory output: '+path.basename(dir))}
  else fs.mkdirSync(dir,{recursive:true});
}
function atomic(file,bytes){
  const temp=file+'.part';
  if(fs.existsSync(temp))throw Error('Interrupted write: inspect and remove the .part file in the generated directory before retrying.');
  fs.writeFileSync(temp,bytes,{flag:'wx'});fs.renameSync(temp,file);
}
function checkPng(bytes){
  if(bytes.length<33||bytes.length>32*1024*1024||bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||bytes.subarray(12,16).toString()!=='IHDR')throw Error('Expected a PNG, no larger than 32 MiB.');
  const w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20);
  if(w<320||h<180||w>8192||h>8192||Math.abs(w/h-16/9)>.02)throw Error('Plate must be a 16:9 PNG between 320×180 and 8192×8192.');
}
function prepare({silent=false,placeholdersOnly=false}={}){
  const defaults=ensurePlaceholders();safeDir(PUBLIC);
  if(fs.existsSync(LOCAL)){const s=fs.lstatSync(LOCAL);if(!s.isDirectory()||s.isSymbolicLink())throw Error('local-assets must be a regular directory')}
  const marker=path.join(PUBLIC,'.generated-by-wfi');
  if(!regular(marker)){if(fs.readdirSync(PUBLIC).length)throw Error('public already contains unmanaged files. Preserve them and use a clean generated public directory.');fs.writeFileSync(marker,'Generated workspace; do not place originals here.\n',{flag:'wx'})}
  const audioLocal=path.join(LOCAL,'soundtrack.mp3'),hasAudio=!silent&&regular(audioLocal);
  if(hasAudio&&fs.statSync(audioLocal).size>64*1024*1024)throw Error('Local audio exceeds the 64 MiB input limit.');
  const audioBytes=hasAudio?fs.readFileSync(audioLocal):null;
  const analysis=analyze(hasAudio?audioLocal:null);
  if(hasAudio&&(!regular(audioLocal)||!audioBytes.equals(fs.readFileSync(audioLocal))))throw Error('Local audio changed during analysis. Retry with a stable input.');
  const timeline=buildTimeline(analysis);
  for(const name of PLATES){
    const override=path.join(LOCAL,name),source=!placeholdersOnly&&regular(override)?override:path.join(defaults,name);
    if(!regular(source))throw Error('Missing image plate: '+name);
    const bytes=fs.readFileSync(source);checkPng(bytes);
    const dest=path.join(PUBLIC,name);regular(dest);atomic(dest,bytes);
  }
  const audioCopy=path.join(PUBLIC,'soundtrack.mp3');
  // Only manage a disposable generated copy, never the user’s original.
  if(hasAudio){regular(audioCopy);atomic(audioCopy,audioBytes)}
  else if(regular(audioCopy))fs.unlinkSync(audioCopy);
  for(const [name,value] of [['analysis.json',analysis],['timeline.json',timeline]]){const dest=path.join(PUBLIC,name);regular(dest);atomic(dest,JSON.stringify(value,null,2)+'\n')}
  console.log('Prepared '+timeline.shots.length+' shots / '+timeline.frameCount+' frames; '+(hasAudio?'local user audio':'silent demo')+'.');
  return {analysis,timeline,publicDir:PUBLIC,audio:hasAudio?audioCopy:null};
}
module.exports={prepare,safeDir,regular,atomic,checkPng};
if(require.main===module){
 const args=process.argv.slice(2);
 if(args.some(a=>!['--silent','--placeholders-only'].includes(a)))throw Error('Usage: node prepare.cjs [--silent] [--placeholders-only]');
 require('./workspace.cjs').withLock(()=>prepare({silent:args.includes('--silent'),placeholdersOnly:args.includes('--placeholders-only')}));
}
