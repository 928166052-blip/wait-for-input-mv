import React from 'react';
import {AbsoluteFill,Audio,Composition,registerRoot,staticFile,useCurrentFrame} from 'remotion';
import analysis from './public/analysis.json';
import timeline from './public/timeline.json';
const {buildScene}=require('./scene.cjs');
const {WIDTH,HEIGHT,FPS,FRAME_COUNT}=require('./config.cjs');
const Primitive=({q}:{q:any})=>{
 if(q.k==='r')return <rect x={q.x} y={q.y} width={q.w} height={q.h} fill={q.c} opacity={q.a}/>;
 if(q.k==='l')return <line x1={q.x1} y1={q.y1} x2={q.x2} y2={q.y2} stroke={q.c} strokeWidth={q.w} opacity={q.a}/>;
 if(q.k==='c')return <circle cx={q.x} cy={q.y} r={q.r} stroke={q.c} strokeWidth={q.w} opacity={q.a} fill="none"/>;
 if(q.k==='d')return <circle cx={q.x} cy={q.y} r={q.r} fill={q.c} opacity={q.a}/>;
 if(q.k==='p')return <polyline points={q.pts.map((v:number[])=>v.join(',')).join(' ')} fill="none" stroke={q.c} strokeWidth={q.w} opacity={q.a}/>;
 if(q.k==='t')return <text x={q.x} y={q.y-q.size*.08} fontSize={q.size} fontFamily={q.mono?'Consolas, monospace':'Arial, sans-serif'} fontWeight={q.bold?700:400} fill={q.c} opacity={q.a} textAnchor={q.align==='center'?'middle':q.align==='right'?'end':'start'}>{q.s}</text>;
 if(q.k==='i')return <image href={staticFile(q.file)} x={q.x} y={q.y} width={q.w} height={q.h} preserveAspectRatio="none"/>;
 return null;
};
const Film=()=>{const frame=useCurrentFrame();const s=buildScene(frame,analysis,timeline);return <AbsoluteFill style={{background:'#171918'}}><svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>{s.commands.map((q:any,i:number)=><Primitive q={q} key={i}/>)}</svg></AbsoluteFill>};
// The production composition is deliberately silent for seamless segment muxing.
const Preview=()=> <AbsoluteFill><Film/>{analysis.hasAudio?<Audio src={staticFile('soundtrack.mp3')}/>:null}</AbsoluteFill>;
registerRoot(()=> <>
 <Composition id="WaitForInputFull" component={Film} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={FRAME_COUNT}/>
 <Composition id="WaitForInputFullPreview" component={Preview} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={FRAME_COUNT}/>
</>);
