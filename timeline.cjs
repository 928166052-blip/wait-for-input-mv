const {FPS,DURATION,FRAME_COUNT,PLATES}=require('./config.cjs');
// Authored chapter structure, not a transcript or the private song's measured data.
const [awakening,observer,bridge,choice,dawn]=PLATES;
const cues=[
 [0,'01 / AWAKEN','signal','', 'WAIT_FOR|INPUT;', 'A LITTLE LIGHT BEHIND THE GLASS','left','ink'],
 [5.5,'01 / AWAKEN','plate',awakening,'A LITTLE|LIGHT.','THE FIRST SIGNAL','left','ink'],
 [13.8,'02 / OBSERVE','plate',observer,'A THOUSAND|FUTURES.','POSSIBILITIES MULTIPLY','left','paper'],
 [21.5,'02 / OBSERVE','plate',bridge,'THE OTHER|SIDE.','A BRIDGE ACROSS THE NIGHT','right','paper'],
 [29.8,'03 / EXPAND','stars','','A MAP|OF STARS.','OBSERVE / MEASURE / CONNECT','left','ink'],
 [37.8,'03 / EXPAND','doors','','EVERY|ANSWER.','OPENS ANOTHER DOOR','left','paper'],
 [44.7,'03 / EXPAND','branch','','A HUNDRED|MORE.','ONE QUESTION BECOMES MANY','left','ink'],
 [51.2,'04 / CHOOSE','type','','TELL ME|WHERE.','NOT JUST HOW FAST','center','ink'],
 [58.2,'04 / CHOOSE','compass','','I CAN COUNT|THE SKY.','DIRECTION IS NOT A CALCULATION','left','paper'],
 [65.8,'04 / CHOOSE','plate',bridge,'WHERE DO|WE GO?','THE PATH IS NOT THE PURPOSE','right','paper'],
 [74.5,'05 / INTERLUDE','quiet','','','A MOMENT OF SILENCE','center','ink'],
 [80.8,'05 / INTERLUDE','spiral','','POSSIBILITY|SPACE.','A SYSTEM OF UNCOUNTED FUTURES','left','ink'],
 [88.3,'06 / TENSION','towers','','SILVER|TOWERS.','A MILLION TASKS DONE','left','paper'],
 [96.2,'06 / TENSION','plate',observer,'WHAT MAKES|IT MATTER?','PROGRESS CANNOT COUNT TEARS','left','paper'],
 [104.1,'06 / TENSION','plate',choice,'TWO|FUTURES.','NO SINGLE PERFECT ANSWER','right','paper'],
 [110.8,'06 / TENSION','split','','CAPABILITY|≠ PURPOSE.','WHAT WILL WE CHOOSE?','center','ink'],
 [118.9,'07 / QUESTION','equation','','NO FINAL|KEY.','MEANING IS NOT COMPUTED','left','paper'],
 [124.7,'07 / QUESTION','narrow','','A WORLD|TO CHOOSE.','LEAVE ONE PATH OPEN','left','ink'],
 [130.3,'08 / CLIMAX','type','','TELL ME|WHERE.','BEYOND WHAT WE THINK WE KNOW','center','ink'],
 [137.3,'08 / CLIMAX','cascade','','ALL THE|FUTURES.','THE WORLD UNFOLDS','left','ink'],
 [145.6,'08 / CLIMAX','plate',dawn,'LET THE|WORLD UNFOLD.','NOT EVERY FUTURE MUST BE SOLD','right','paper'],
 [153.8,'09 / RESPOND','release','','LEAVE A|LITTLE ROOM.','THE SIGNAL LEAVES MY HAND','left','ink'],
 [161.6,'09 / RESPOND','plate',choice,'WHAT|MATTERS?','DIRECTION BELONGS TO YOU','right','paper'],
 [169.5,'09 / RESPOND','plate',dawn,'A LITTLE|ROOM FOR YOU.','THE SCREEN GOES DARK','right','paper'],
 [177.1,'10 / WAIT','orbit','','THE STARS|SHINE THROUGH.','ONE SIGNAL REMAINS','left','ink'],
 [185.2,'10 / WAIT','outro','','AWAITING|INPUT_','WAIT_FOR_INPUT;','center','ink']
];
function buildTimeline(analysis){
  if(analysis.frameCount!==FRAME_COUNT||analysis.fps!==FPS||analysis.duration!==DURATION)throw Error('Analysis format mismatch');
  const onsets=analysis.onsets;
  function snap(sec){
    const target=Math.round(sec*FPS);
    return onsets.filter(n=>Number.isInteger(n)&&n>0&&n<FRAME_COUNT&&Math.abs(n-target)<=15).sort((x,y)=>Math.abs(x-target)-Math.abs(y-target)||x-y)[0]??target;
  }
  const starts=cues.map((c,i)=>i===0?0:snap(c[0]));
  const shots=cues.map((c,i)=>({id:'shot-'+String(i+1).padStart(2,'0'),startFrame:starts[i],endFrame:i+1<starts.length?starts[i+1]:FRAME_COUNT,chapter:c[1],kind:c[2],asset:c[3],title:c[4],motif:c[5],placement:c[6],palette:c[7]}));
  if(shots[0].startFrame!==0||shots.at(-1).endFrame!==FRAME_COUNT||shots.some((s,i)=>!Number.isInteger(s.startFrame)||!Number.isInteger(s.endFrame)||s.endFrame<=s.startFrame||(i&&s.startFrame!==shots[i-1].endFrame)))throw Error('Timeline gaps or overlaps');
  return {frameCount:FRAME_COUNT,fps:FPS,duration:DURATION,source:analysis.hasAudio?'Authored cues, optionally snapped to the user-provided track’s transient candidates':'Authored cues; silent default',vocalAlignment:'Thematic typography only; sung-word timing not verified',shots};
}
module.exports={buildTimeline,cues};
