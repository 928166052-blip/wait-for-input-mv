// Explicit rendering paths: real Remotion, or native GDI+ + FFmpeg (Windows).
// No downloads except the normal Remotion browser ensure command in Remotion mode.
const fs=require('fs'),path=require('path');
const {FPS,FRAME_COUNT}=require('./config.cjs');
const {prepare,safeDir,regular,atomic}=require('./prepare.cjs');
const {ROOT,OUTPUT,withLock,fingerprint}=require('./workspace.cjs');
const {run,remotion}=require('./process.cjs');
const {buildScene}=require('./scene.cjs');
const {inspect}=require('./verify.cjs');
function parse(argv){
  const mode=argv.shift();
  if(!['offline','remotion'].includes(mode))throw Error('Usage: node render.cjs offline|remotion [--silent] [--placeholders-only] [--start N --end N --sample|--frames-only] [--segment-frames N] [--force]');
  const options={mode,start:0,end:FRAME_COUNT-1,segmentFrames:600,silent:false,placeholdersOnly:false,sample:false,framesOnly:false,force:false};
  const bool={'--silent':'silent','--placeholders-only':'placeholdersOnly','--sample':'sample','--frames-only':'framesOnly','--force':'force'};
  const num={'--start':'start','--end':'end','--segment-frames':'segmentFrames'};
  const seen=new Set();
  while(argv.length){
    const a=argv.shift();if(seen.has(a))throw Error('Duplicate flag: '+a);seen.add(a);
    if(bool[a])options[bool[a]]=true;
    else if(num[a]){const s=argv.shift();if(!/^(0|[1-9]\d*)$/.test(s||''))throw Error('Expected integer for '+a);options[num[a]]=Number(s)}
    else throw Error('Unknown option: '+a);
  }
  const {start,end,segmentFrames,sample,framesOnly}=options;
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end<start||end>=FRAME_COUNT)throw Error('Frame range must be 0..5765 inclusive.');
  if(!Number.isSafeInteger(segmentFrames)||segmentFrames<1||segmentFrames>1800)throw Error('Segment frame count must be 1..1800.');
  if(sample&&framesOnly)throw Error('Choose either --sample or --frames-only.');
  if(mode==='remotion'&&framesOnly)throw Error('--frames-only applies to offline mode only.');
  if(mode==='offline'&&seen.has('--segment-frames'))throw Error('--segment-frames applies to Remotion only.');
  if((start!==0||end!==FRAME_COUNT-1)&&!sample&&!framesOnly)throw Error('A partial range requires --sample or --frames-only; it will never replace the full output.');
  return options;
}
function exportCommands(dir,analysis,timeline){
  const file=path.join(dir,'scene-commands.ndjson'),tmp=file+'.part';
  if(fs.existsSync(tmp))throw Error('Interrupted command export; inspect the dedicated cache and remove only its .part file.');
  const fd=fs.openSync(tmp,'wx');
  try{for(let f=0;f<FRAME_COUNT;f++)fs.writeSync(fd,JSON.stringify({frame:f,...buildScene(f,analysis,timeline)})+'\n')}finally{fs.closeSync(fd)}
  regular(file);fs.renameSync(tmp,file);return file;
}
function compile(dir){
  if(process.platform!=='win32')throw Error('The GDI+ offline backend requires Windows and .NET Framework 4.x. Use Remotion on other platforms.');
  const windir=process.env.SystemRoot||process.env.WINDIR;
  if(!windir)throw Error('Windows system directory not found.');
  const compiler=['Framework64','Framework'].map(f=>path.join(windir,'Microsoft.NET',f,'v4.0.30319','csc.exe')).find(fs.existsSync);
  if(!compiler)throw Error('Windows .NET Framework C# compiler not found.');
  const exe=path.join(dir,'NativeRenderer.exe');regular(exe);
  run(compiler,['/nologo','/optimize+','/target:exe','/out:'+exe,'/reference:System.Drawing.dll','/reference:System.Web.Extensions.dll',path.join(ROOT,'NativeRenderer.cs')]);
  return exe;
}
function offlineInput(o,p,cache){
  const commands=exportCommands(cache.dir,p.analysis,p.timeline);
  const frames=path.join(cache.dir,'frames');safeDir(frames);
  for(let i=o.start;i<=o.end;i++){const f=path.join(frames,'frame_'+String(i).padStart(6,'0')+'.jpg');regular(f);regular(f+'.part')}
  const exe=compile(cache.dir);
  run(exe,[commands,p.publicDir,frames,String(o.start),String(o.end)]);
  for(let i=o.start;i<=o.end;i++){const f=path.join(frames,'frame_'+String(i).padStart(6,'0')+'.jpg');if(!regular(f)||fs.statSync(f).size<1000)throw Error('Incomplete frame sequence: '+i)}
  return ['-framerate',String(FPS),'-start_number',String(o.start),'-i',path.join(frames,'frame_%06d.jpg')];
}
function remotionInput(o,p,cache){
  // Default compatible browser only. Failure is a genuine Remotion blocker.
  remotion(['browser','ensure']);
  const list=[];
  for(let i=o.start;i<=o.end;i+=o.segmentFrames){
    const end=Math.min(o.end,i+o.segmentFrames-1);
    const name='segment_'+String(i).padStart(6,'0')+'_'+String(end).padStart(6,'0')+'.mp4',file=path.join(cache.dir,name);
    let good=false;
    if(regular(file)){try{inspect(file,end-i+1,false,true);good=true}catch{console.log('Cached segment is invalid; it will be regenerated.')}}
    if(!good){
      const tmp=file+'.part.mp4';if(regular(tmp))fs.unlinkSync(tmp); // managed incomplete segment only
      remotion(['render',path.join(ROOT,'index.tsx'),'WaitForInputFull',tmp,'--public-dir='+p.publicDir,'--frames='+i+'-'+end,'--concurrency=1','--timeout=120000','--codec=h264','--crf=18','--muted']);
      inspect(tmp,end-i+1,false,true);fs.renameSync(tmp,file);
    }
    list.push("file '"+name+"'");
  }
  const file=path.join(cache.dir,'concat.txt');regular(file);atomic(file,list.join('\n')+'\n');
  return ['-f','concat','-safe','1','-i',file];
}
function main(o){
  safeDir(OUTPUT);
  const suffix=o.sample?'-sample-'+o.start+'-'+o.end:'-full';
  const output=path.join(OUTPUT,'wait-for-input-'+o.mode+suffix+'.mp4');
  if(!o.framesOnly&&regular(output)&&!o.force)throw Error('Output exists. Preserve it, rename it, or explicitly pass --force to replace this output only.');
  const p=prepare(o),cache=fingerprint(o.mode,p,o.segmentFrames);
  console.log('Cache identity: '+cache.key);
  const video=o.mode==='offline'?offlineInput(o,p,cache):remotionInput(o,p,cache);
  if(o.framesOnly){console.log('Frame range prepared. Resume with the same inputs and full range.');return}
  const n=o.end-o.start+1,duration=n/FPS;
  const audio=p.audio?['-ss',String(o.start/FPS),'-i',p.audio]:['-f','lavfi','-i','anullsrc=r=48000:cl=stereo'];
  const videoCodec=o.mode==='offline'?['-c:v','libx264','-preset','veryfast','-crf','18','-threads','2','-pix_fmt','yuv420p']:['-c:v','copy'];
  const tmp=path.join(cache.dir,'mux-'+o.start+'-'+o.end+'.part.mp4');
  if(regular(tmp))fs.unlinkSync(tmp); // only a managed incomplete mux
  run('ffmpeg',['-hide_banner','-loglevel','warning','-stats','-n',...video,...audio,'-map','0:v:0','-map','1:a:0',...videoCodec,'-c:a','aac','-b:a','320k','-ar','48000','-ac','2','-af','apad','-t',String(duration),'-movflags','+faststart',tmp]);
  const report=inspect(tmp,n,true,true);
  if(regular(output)&&!o.force)throw Error('Output appeared during render; preserving both files.');
  fs.renameSync(tmp,output);console.log(JSON.stringify({...report,file:path.basename(output),renderMethod:o.mode==='offline'?'Native GDI+ / FFmpeg (not Remotion)':'Remotion browser / FFmpeg mux'},null,2));
}
if(require.main===module)withLock(()=>main(parse(process.argv.slice(2))));
module.exports={parse};
