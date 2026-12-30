// Original neutral geometric plates, drawn without external assets or dependencies.
const fs=require('fs'),path=require('path'),zlib=require('zlib');
const {PLATES}=require('./config.cjs');
const W=1280,H=720,S=2/3;
const rgb=h=>[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];
const ink=rgb('202322'),paper=rgb('eee9db'),red=rgb('db4738'),sage=rgb('98a59a');
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function chunk(type,data){const name=Buffer.from(type),body=Buffer.concat([name,data]);let c=0xffffffff;for(const b of body)c=crcTable[(c^b)&255]^(c>>>8);const head=Buffer.alloc(4),tail=Buffer.alloc(4);head.writeUInt32BE(data.length);tail.writeUInt32BE((c^0xffffffff)>>>0);return Buffer.concat([head,body,tail])}
function plate(name){
  const dark=name===PLATES[0],bg=dark?ink:paper,fg=dark?paper:ink,buf=Buffer.alloc(W*H*3);
  for(let i=0;i<buf.length;i+=3){buf[i]=bg[0];buf[i+1]=bg[1];buf[i+2]=bg[2]}
  function px(x,y,c,a){x=Math.round(x);y=Math.round(y);if(x<0||x>=W||y<0||y>=H)return;let k=(y*W+x)*3;for(let j=0;j<3;j++)buf[k+j]=Math.round(buf[k+j]*(1-a)+c[j]*a)}
  function disk(x,y,r,c,a=1){x*=S;y*=S;r*=S;for(let j=Math.floor(y-r);j<=Math.ceil(y+r);j++)for(let i=Math.floor(x-r);i<=Math.ceil(x+r);i++)if((i-x)**2+(j-y)**2<=r*r)px(i,j,c,a)}
  function line(x1,y1,x2,y2,c,w=2,a=.35){x1*=S;y1*=S;x2*=S;y2*=S;let n=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)));for(let k=0;k<=n;k++){let x=x1+(x2-x1)*k/n,y=y1+(y2-y1)*k/n,r=Math.max(.5,w*S/2);for(let dy=-Math.ceil(r);dy<=r;dy++)for(let dx=-Math.ceil(r);dx<=r;dx++)if(dx*dx+dy*dy<=r*r+.5)px(x+dx,y+dy,c,a)}}
  function ring(x,y,r,c,w=2,a=.6){const n=Math.max(40,Math.ceil(r/3));for(let k=0;k<n;k++){let a0=k*2*Math.PI/n,a1=(k+1)*2*Math.PI/n;line(x+r*Math.cos(a0),y+r*Math.sin(a0),x+r*Math.cos(a1),y+r*Math.sin(a1),c,w,a)}}
  function polygon(points,c,w=4,a=.6){for(let i=0;i<points.length;i++){let j=(i+1)%points.length;line(...points[i],...points[j],c,w,a)}}
  for(let x=0;x<=1920;x+=120)line(x,0,x,1080,fg,1,.13);
  for(let y=0;y<=1080;y+=120)line(0,y,1920,y,fg,1,.13);
  const f=[ [1380,417],[989,485],[1494,252],[1440,560],[1117,495] ][PLATES.indexOf(name)];
  if(name===PLATES[0]){
    for(let r=80;r<480;r+=66)ring(...f,r,sage,3,.45);
    polygon([[1040,160],[1710,160],[1800,860],[1040,860]],fg,3,.55);
  }else if(name===PLATES[1]){
    for(let i=0;i<6;i++)ring(1450-i*80,540,100+i*45,sage,3,.4);
    polygon([[1160,190],[1740,540],[1160,890]],fg,4,.5);
  }else if(name===PLATES[2]){
    for(let i=0;i<7;i++)line(0,1080-i*58,...f,fg,3,.35);
    for(let i=0;i<5;i++)ring(f[0],f[1],90+i*85,sage,2,.4);
    polygon([[240,875],[500,160],[760,875]],fg,5,.76);
  }else if(name===PLATES[3]){
    for(let i=0;i<6;i++){ring(530,500,90+i*65,sage,3,.5);ring(...f,80+i*62,fg,2,.3)}
    disk(530,500,25,red,.9);line(530,500,...f,red,3,.65);
  }else{
    for(let r=120;r<500;r+=70)ring(530,550,r,sage,3,.45);
    polygon([[160,840],[530,180],[900,840]],fg,4,.5);
    line(530,550,...f,red,3,.55);
  }
  disk(...f,12,red);ring(...f,48,red,2,.9);
  const raw=Buffer.alloc((W*3+1)*H);
  for(let y=0;y<H;y++)buf.copy(raw,y*(W*3+1)+1,y*W*3,(y+1)*W*3);
  const hdr=Buffer.alloc(13);hdr.writeUInt32BE(W,0);hdr.writeUInt32BE(H,4);hdr[8]=8;hdr[9]=2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
function ensurePlaceholders(){
  const dir=path.join(__dirname,'assets','placeholders');fs.mkdirSync(dir,{recursive:true});
  for(const name of PLATES){const f=path.join(dir,name);if(!fs.existsSync(f))fs.writeFileSync(f,plate(name),{flag:'wx'})}
  return dir;
}
if(require.main===module){ensurePlaceholders();console.log('Five neutral geometric PNG plates ready.');}
module.exports={ensurePlaceholders,plate};
