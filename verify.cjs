const fs=require('fs'),path=require('path');
const {run}=require('./process.cjs');
const {FPS,WIDTH,HEIGHT,FRAME_COUNT}=require('./config.cjs');
function probe(file){return JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file],{capture:true,timeout:60000}))}
function inspect(file,frames=FRAME_COUNT,wantAudio=true,decode=true){
  const p=probe(file),v=p.streams.filter(s=>s.codec_type==='video'),a=p.streams.filter(s=>s.codec_type==='audio');
  const duration=frames/FPS,tol=1/FPS+.005;
  if(v.length!==1||v[0].codec_name!=='h264'||v[0].width!==WIDTH||v[0].height!==HEIGHT||v[0].r_frame_rate!==FPS+'/1'||Number(v[0].nb_frames)!==frames||Math.abs(Number(v[0].duration)-duration)>tol||!Number.isFinite(Number(v[0].duration)))throw Error('Unexpected video stream properties (H.264 / dimensions / FPS / frame count / duration).');
  if(wantAudio&&(a.length!==1||a[0].codec_name!=='aac'||a[0].channels!==2||!Number.isFinite(Number(a[0].duration))||Math.abs(Number(a[0].duration)-duration)>tol))throw Error('Unexpected audio stream properties.');
  if(!wantAudio&&a.length!==0)throw Error('A visual-only segment contains unexpected audio.');
  if(!Number.isFinite(Number(p.format.duration))||Math.abs(Number(p.format.duration)-duration)>tol)throw Error('Unexpected container duration.');
  if(decode){
    const out=run('ffmpeg',['-hide_banner','-v','error','-xerror','-threads','2','-i',file,'-map','0:v:0',...(wantAudio?['-map','0:a:0']:[]),'-progress','pipe:1','-nostats','-f','null','-'],{capture:true,timeout:600000});
    const actual=Number([...out.matchAll(/^frame=(\d+)/gm)].at(-1)?.[1]);if(actual!==frames)throw Error('Decoded video frame count mismatch: '+actual+' / '+frames);
  }
  return {file:path.basename(file),bytes:fs.statSync(file).size,width:WIDTH,height:HEIGHT,fps:FPS,frames,duration:Number(p.format.duration),audio:wantAudio?'AAC stereo':'none',decodePassed:decode};
}
if(require.main===module){
  const [file,n]=process.argv.slice(2);
  if(!file)throw Error('Usage: node verify.cjs <local video.mp4> [expected frames]');
  const frames=n===undefined?FRAME_COUNT:Number(n);
  if(!Number.isInteger(frames)||frames<1||frames>FRAME_COUNT)throw Error('Invalid expected frame count');
  console.log(JSON.stringify(inspect(path.resolve(file),frames,true,true),null,2));
}
module.exports={inspect,probe};
