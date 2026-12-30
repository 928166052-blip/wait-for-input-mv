const {spawnSync}=require('child_process');
const {FPS,DURATION,FRAME_COUNT}=require('./config.cjs');
const RATE=22050,HOP=RATE/FPS;
function analyze(audioPath){
  if(!audioPath)return {fps:FPS,duration:DURATION,frameCount:FRAME_COUNT,hasAudio:false,source:'silence',frames:Array.from({length:FRAME_COUNT},()=>({rms:0,bass:0,mid:0,high:0,hit:0})),onsets:[]};
  const r=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-i',audioPath,'-map','0:a:0','-vn','-ac','1','-ar',String(RATE),'-f','f32le','pipe:1'],{maxBuffer:32*1024*1024,windowsHide:true,timeout:120000});
  if(r.error||r.status!==0)throw Error('Audio decode failed. Ensure FFmpeg is installed and the MP3 is valid.');
  if(r.stdout.length%4!==0)throw Error('Invalid PCM data');
  const count=r.stdout.length/4, expected=FRAME_COUNT*HOP;
  if(Math.abs(count-expected)>HOP)throw Error('Audio must decode to 192.2 seconds (± one frame). Got '+(count/RATE).toFixed(3)+' s.');
  const raw=[];let lp=0,mp=0,prev=0;
  for(let f=0;f<FRAME_COUNT;f++){
    let sum=0,l=0,m=0,h=0,trans=0;
    for(let j=0;j<HOP;j++){
      const k=f*HOP+j,q=k<count?r.stdout.readFloatLE(k*4):0;
      if(!Number.isFinite(q))throw Error('Invalid audio sample');
      lp+=.047*(q-lp);mp+=.25*(q-mp);
      sum+=q*q;l+=lp*lp;m+=(mp-lp)**2;h+=(q-mp)**2;trans+=(q-prev)**2;prev=q;
    }
    raw.push({rms:Math.sqrt(sum/HOP),bass:Math.sqrt(l/HOP),mid:Math.sqrt(m/HOP),high:Math.sqrt(h/HOP),trans:Math.sqrt(trans/HOP)});
  }
  const quant=(a,q)=>[...a].sort((a,b)=>a-b)[Math.floor((a.length-1)*q)]||.001;
  const norm={};for(const k of ['rms','bass','mid','high','trans'])norm[k]=Math.max(.001,quant(raw.map(x=>x[k]),.96));
  const clamp=x=>Math.max(0,Math.min(1,x));
  const frames=raw.map((r,i)=>{
    const out={};for(const k of ['rms','bass','mid','high'])out[k]=clamp(r[k]/norm[k]);
    const n=Math.min(i,6);let base=0;for(let k=i-n;k<i;k++)base+=raw[k].rms;base/=Math.max(1,n);
    out.hit=clamp((r.rms-base)/(norm.rms*.25));return out;
  });
  const onsets=[];
  for(let i=3;i<FRAME_COUNT-3;i++)if(frames[i].hit>.36&&frames[i].hit>=Math.max(frames[i-2].hit,frames[i-1].hit,frames[i+1].hit,frames[i+2].hit)&&(!onsets.length||i-onsets.at(-1)>4))onsets.push(i);
  return {fps:FPS,duration:DURATION,frameCount:FRAME_COUNT,hasAudio:true,source:'user-provided local audio',decodedSeconds:count/RATE,frames,onsets};
}
module.exports={analyze};
