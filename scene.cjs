// Shared, deterministic art direction. The React/Remotion renderer and offline
// renderer consume the same primitive scene commands at each frame.
const C={ink:'#171918',paper:'#eee9db',red:'#db4738',sage:'#98a59a'};
const W=1920,H=1080,TAU=Math.PI*2;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const rnd=(n)=>{const s=Math.sin(n*127.1+311.7)*43758.5453123;return s-Math.floor(s)};
function buildScene(frame,analysis,timeline){
 if(!Number.isInteger(frame)||frame<0||frame>=5766||analysis.frameCount!==5766||timeline.frameCount!==5766)throw Error('Invalid frame or timeline format');
 const sh=timeline.shots.find(s=>frame>=s.startFrame&&frame<s.endFrame);
 if(!sh)throw Error('Timeline gap at frame '+frame);
 const t=(frame-sh.startFrame)/30,d=(sh.endFrame-sh.startFrame)/30,p=clamp(t/d),a=analysis.frames[frame]||{rms:0,bass:0,mid:0,high:0,hit:0};
 const dark=sh.palette==='ink',bg=dark?C.ink:C.paper,fg=dark?C.paper:C.ink,op=ease(t*2.2);
 const o=[];const rect=(x,y,w,h,c,a=1)=>o.push({k:'r',x,y,w,h,c,a});
 const line=(x1,y1,x2,y2,c,w=1,a=1)=>o.push({k:'l',x1,y1,x2,y2,c,w,a});
 const ring=(x,y,r,c,w=1,a=1)=>o.push({k:'c',x,y,r,c,w,a});
 const dot=(x,y,r,c,a=1)=>o.push({k:'d',x,y,r,c,a});
 const poly=(pts,c,w=1,a=1,closed=false)=>o.push({k:'p',pts,c,w,a,closed});
 const text=(s,x,y,size,c=fg,bold=false,mono=false,align='left',a=1)=>o.push({k:'t',s,x,y,size,c,bold,mono,align,a});
 const img=(file,x,y,w,h)=>o.push({k:'i',file,x,y,w,h});
 const grid=(opacity=.08)=>{for(let x=0;x<=W;x+=120)line(x,0,x,H,fg,1,opacity);for(let y=0;y<=H;y+=120)line(0,y,W,y,fg,1,opacity)};
 const cross=(x,y,c=C.red)=>{line(x-14,y,x+14,y,c,2,.75);line(x,y-14,x,y+14,c,2,.75);ring(x,y,25,c,1,.4)};
 const orbit=(cx,cy,r,phase,count=12,opacity=.45)=>{for(let i=0;i<count;i++){const ang=i*TAU/count+phase;dot(cx+Math.cos(ang)*r,cy+Math.sin(ang)*r,3+(i%5===0?3:0),i%5===0?C.red:fg,opacity)}};
 const spectrum=(x,y,n=24,w=8)=>{for(let i=0;i<n;i++){const j=Math.max(0,frame-i*2);const v=analysis.frames[j]?.mid||0,h=12+v*63;rect(x+i*(w+5),y-h,w,h,i%6===0?C.red:C.sage,.75)}};
 const motif=(x,y,align='left',c=fg)=>text(sh.motif,x,y,24,c,false,true,align,.85*op);
 const title=(x,y,align='left',scale=1,c=fg)=>{const lines=sh.title.split('|').filter(Boolean);lines.forEach((s,i)=>{let f=Math.min(112*scale,Math.max(55*scale,880*scale/(Math.max(6,s.length)*.55)));text(s,x,y+i*(f*1.10),f,c,true,false,align,op)});};
 const corner=()=>{let top=fg;if(sh.kind==='plate'){top=sh.asset==='geometry-awakening.png'?C.paper:C.ink;rect(64,34,600,61,sh.asset==='geometry-awakening.png'?C.ink:C.paper,.78);rect(1520,34,335,61,sh.asset==='geometry-awakening.png'?C.ink:C.paper,.78)}text(sh.chapter,80,64,19,top,false,true,'left',.9);text((frame/30).toFixed(2).padStart(6,'0')+' / 192.20',1840,64,19,sh.kind==='split'?C.ink:top,false,true,'right',.9);if(sh.kind==='split'){line(82,112,960,112,C.paper,1,.25);line(960,112,1838,112,C.ink,1,.25)}else line(82,112,1838,112,top,1,.25)};
 rect(0,0,W,H,bg);
 switch(sh.kind){
 case 'plate':{
   const isRight=sh.placement==='right',file=sh.asset,zoom=1.01+.035*ease(p),xx=(W-W*zoom)*(isRight?.25:.69),yy=(H-H*zoom)*.45;
   img(file,xx,yy,W*zoom,H*zoom);
   const lc=file==='geometry-awakening.png'?C.paper:C.ink;
   // Independent foreground graph layer: 2.5D parallax, not a 3D reconstruction.
   const focus=file==='geometry-awakening.png'?[1380,417]:file==='geometry-observer.png'?[989,485]:file==='geometry-bridge.png'?[1494,252]:file==='geometry-choice.png'?[1440,560]:[1117,495];
   const fx=focus[0]*zoom+xx,fy=focus[1]*zoom+yy;
   ring(fx,fy,40+32*a.hit,C.red,2,.72);ring(fx,fy,73+45*a.bass,C.red,1,.36);cross(fx,fy,C.red);
   const tx=isRight?1825:102,ty=file==='geometry-bridge.png'?500:file==='geometry-dawn.png'?290:file==='geometry-choice.png'?210:295;
   const panelX=isRight?980:80,panelY=ty-90;
   // A short translucent paper/ink plate is deliberately confined to negative space.
   rect(panelX,panelY,isRight?875:770,350,file==='geometry-awakening.png'?C.ink:C.paper,file==='geometry-awakening.png'?.60:.74);
   title(tx,ty,isRight?'right':'left',.86,lc);
   motif(tx,ty+238,isRight?'right':'left',lc);
   const endX=isRight?1510:390,endY=ty+280;line(fx,fy,endX,fy,C.red,1.5,.5);line(endX,fy,endX,endY,C.red,1.5,.5);
   spectrum(isRight?1460:108,ty+350,16,6);
   break;}
 case 'signal':{
   grid(.1);let cx=1290,cy=538;const born=ease(t*.6);
   for(let i=0;i<12;i++)ring(cx,cy,(42+i*34)*born+16*a.bass,C.sage,1,.15+i*.025);
   orbit(cx,cy,440*born,t*.20,28,.5);dot(cx,cy,8+30*a.hit,C.red,op);cross(cx,cy);
   rect(90,265,6,370*ease(t*.9),C.red);title(130,280,'left',1.07);motif(134,580);rect(134,660,600*p,3,C.red);
   break;}
 case 'stars':{
   grid(.07);let cx=1300,cy=510;
   const pts=Array.from({length:38},(_,i)=>{let x=820+rnd(i+88)*960,y=146+rnd(i+327)*754;return [x,y]});
   for(let i=1;i<pts.length;i++){if(i/pts.length<ease(p*1.8)){let j=Math.floor(rnd(i+10)*i);line(...pts[i],...pts[j],i%7===0?C.red:fg,1,.25+.27*a.mid);dot(...pts[i],i%7===0?6:3,i%7===0?C.red:fg,.78)}}
   ring(cx,cy,250+20*a.bass,C.sage,1,.22);cross(cx,cy);title(100,328);motif(103,610);spectrum(103,745);
   break;}
 case 'doors':{
   grid(.065);
   for(let i=0;i<11;i++){let k=(i+1)/11;let x=1090+(i-5)*49,y=260+i*22,w=520-i*35,h=660-i*45;let vis=ease(p*2.1-k*.8);line(x,y,x+w,y,fg,2,.6*vis);line(x,y,x,y+h,fg,2,.6*vis);line(x+w,y,x+w,y+h,fg,2,.6*vis);line(x,y+h,x+w,y+h,fg,2,.6*vis);dot(x+w*.84,y+h*.56,5+a.hit*5,i===10?C.red:C.sage,vis)}
   title(102,314);motif(102,608);text('01 → 02 → ∞',102,748,36,C.red,false,true);
   break;}
 case 'branch':case 'cascade':{
   const cx=1240,cy=530,n=sh.kind==='cascade'?76:50,exp=ease(p*1.8);
   grid(.08);for(let r=80;r<530;r+=75)ring(cx,cy,r+12*a.bass,fg,1,.13);
   for(let i=0;i<n;i++){const an=i*TAU/n+t*.025;const rad=90+(390+rnd(i)*98)*exp;const x=cx+Math.cos(an)*rad,y=cy+Math.sin(an)*rad;const bend=an+.30*Math.sin(i+t*1.5);const mx=cx+Math.cos(bend)*rad*.59,my=cy+Math.sin(bend)*rad*.59;poly([[cx+Math.cos(an)*26,cy+Math.sin(an)*26],[mx,my],[x,y]],i%9===0?C.red:fg,i%9===0?2.6:1,.28+.58*exp);dot(x,y,i%9===0?5:2.8,i%9===0?C.red:C.sage,.85*exp)}
   dot(cx,cy,15+20*a.hit,C.red);cross(cx,cy);rect(75,275,720,360,bg,.94);title(100,310,'left',.94);motif(103,610);text(Math.round(2**(4+Math.min(14,p*14))).toString().padStart(6,'0'),105,746,53,C.red,true,true);spectrum(105,865);
   break;}
 case 'type':{
   grid(.07);let pulse=1+a.hit*.12;for(let i=0;i<12;i++){let r=(60+i*46)*pulse;ring(960,530,r,i%4===0?C.red:C.sage,1.5,.16)}
   for(let i=0;i<22;i++)line(0,140+i*36,1920,140+i*36,fg,1,.06);
   rect(338,269,1244,450,C.ink,.88);title(960,305,'center',1.32);motif(960,650,'center');dot(960,776,10+20*a.hit,C.red);line(245,835,1675,835,C.red,2,.68);
   break;}
 case 'compass':{
   grid(.07);const cx=1320,cy=520;for(let i=0;i<4;i++)ring(cx,cy,150+i*94,fg,2,.30);for(let i=0;i<36;i++){let an=i*TAU/36;line(cx+Math.cos(an)*438,cy+Math.sin(an)*438,cx+Math.cos(an)*455,cy+Math.sin(an)*455,fg,2,.55)}let an=-1.9+p*2.4;line(cx,cy,cx+Math.cos(an)*(345+30*a.bass),cy+Math.sin(an)*(345+30*a.bass),C.red,5,.9);dot(cx,cy,14,C.red);title(102,338);motif(102,615);text('DIRECTION  /  ?',102,742,34,C.red,false,true);
   break;}
 case 'quiet':{
   grid(.04);let pts=[];for(let i=0;i<160;i++){const v=analysis.frames[Math.max(0,frame-160+i)]?.rms||0;pts.push([100+i*10.75,540+Math.sin(i*.45+t)*v*130])}poly(pts,C.sage,2,.67);dot(960,540,6+9*a.bass,C.red,.9);text(sh.motif,960,716,24,C.sage,false,true,'center',.8*op);
   break;}
 case 'spiral':{
   grid(.07);let cx=1300,cy=540,pts=[];for(let i=0;i<120;i++){let r=(i/120)*(455+30*a.bass),an=i*.19+t*.28;pts.push([cx+Math.cos(an)*r,cy+Math.sin(an)*r]);if(i%8===0)dot(...pts.at(-1),4,i%16===0?C.red:fg,.6)}
   poly(pts,fg,2,.55);ring(cx,cy,490,C.sage,1,.25);title(100,340);motif(100,610);spectrum(100,750);
   break;}
 case 'towers':{
   for(let i=0;i<18;i++){let x=620+i*67,base=830+(i%4)*12,h=80+(rnd(i+953)*540)*(ease(p*1.4)+.1*a.bass);rect(x,base-h,38,h,fg,.13+.65*rnd(i+33));line(x,base-h,x+38,base-h,C.red,2,.5)}
   line(575,900,1840,900,fg,2,.38);ring(1440,245,110+20*a.bass,C.red,2,.42);dot(1440,245,8,C.red);
   rect(70,232,800,435,bg,.91);title(100,315);motif(100,610);text('PROGRESS  ≠  CARE',100,740,30,C.red,false,true);
   break;}
 case 'split':{
   rect(0,0,960,H,C.ink);rect(960,0,960,H,C.paper);
   let d=230+200*ease(p);for(let j=0;j<7;j++){ring(960-d,540,40+j*43,C.sage,1,.25);ring(960+d,540,40+j*43,C.ink,1,.23)}
   line(960-d,540,960+d,540,C.red,2,.56);dot(960-d,540,18+20*a.hit,C.red);dot(960+d,540,18+20*a.hit,C.red);
   rect(420,190,1080,545,C.ink,.94);title(960,330,'center',1.18,C.paper);motif(960,655,'center',C.paper);
   break;}
 case 'equation':{
   grid(.06);const symbols=['x','y','∑','?','→','∞','λ','∂'];
   for(let i=0;i<35;i++){let x=900+(i%7)*130,y=175+Math.floor(i/7)*145;let vis=clamp(1-p*1.2+rnd(i)*.55);text(symbols[i%8],x,y,43,i%5===0?C.red:fg,false,true,'center',vis*.65)}
   rect(75,285,760,350,bg,.9);title(103,330);motif(103,610);text('∴  NOT EVERYTHING IS A NUMBER.',103,750,25,C.red,false,true);
   break;}
 case 'narrow':{
   grid(.08);const cx=1400,cy=540;
   for(let i=0;i<18;i++){let y=120+i*48;let q=ease(p*1.6);poly([[740,y],[1050,cy+(y-cy)*(1-q)],[cx,cy]],i%7===0?C.red:fg,1.5,.24+.3*(1-q));}
   dot(cx,cy,10+22*a.hit,C.red);ring(cx,cy,90+25*a.bass,C.red,2,.6);title(100,330);motif(100,610);spectrum(100,755);
   break;}
 case 'release':{
   grid(.055);let x=900+720*ease(p),y=540-275*ease(p);poly([[885,550],[1100,520],[1320,390],[x,y]],C.sage,2,.55);for(let i=0;i<5;i++)ring(x,y,26+i*28+18*a.bass,C.red,1,.30);dot(x,y,10+a.hit*15,C.red);title(100,315);motif(100,610);break;}
 case 'orbit':{
   grid(.045);let cx=1300,cy=540;for(let i=0;i<4;i++)ring(cx,cy,140+i*95,C.sage,1,.23);orbit(cx,cy,420,t*.12,19,.28);dot(cx,cy,7+12*a.bass,C.red);title(102,335,'left',.94);motif(103,610);break;}
 case 'outro':{
   grid(.035);let r=115-68*ease(p);ring(960,475,r,C.paper,1,.45);dot(960,475,7+8*a.hit,C.red,.88);text('AWAITING INPUT',960,620,52,C.paper,false,true,'center',.95*op);text('_',1150,620,52,C.red,false,true,'left',Math.floor(t*2)%2===0?1:.12);text('WAIT_FOR_INPUT;',960,705,21,C.sage,false,true,'center',.9);break;}
 }
 corner();
 if(sh.kind!=='outro'&&sh.kind!=='plate'){line(82,972,1838,972,fg,1,.18);text('POSSIBILITY ≠ PURPOSE',82,991,18,fg,false,true,'left',.8)}
 const flash=(1-clamp(t/.10))*.22;if(frame>0&&flash>0)rect(0,0,W,H,C.red,flash);
 return {shot:sh.id,commands:o};
}
module.exports={buildScene,C};
