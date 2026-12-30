// Independent deterministic checks; no soundtrack is generated or fetched.
const assert=require('assert/strict'),fs=require('fs'),path=require('path'),cp=require('child_process');
const {FPS,DURATION,FRAME_COUNT,PLATES}=require('./config.cjs');
const {analyze}=require('./analyze.cjs');
const {buildTimeline}=require('./timeline.cjs');
const {buildScene}=require('./scene.cjs');
const {plate,ensurePlaceholders}=require('./generate-placeholders.cjs');
const {checkPng}=require('./prepare.cjs');
const {parse}=require('./render.cjs');
for(const f of fs.readdirSync(__dirname).filter(n=>n.endsWith('.cjs'))){
 const r=cp.spawnSync(process.execPath,['--check',path.join(__dirname,f)],{encoding:'utf8',windowsHide:true});assert.equal(r.status,0,r.stderr);
}
const a=analyze(null),t=buildTimeline(a);
assert.equal(a.frames.length,FRAME_COUNT);assert.equal(a.hasAudio,false);assert.equal(a.onsets.length,0);
assert.equal(FRAME_COUNT/FPS,DURATION);assert.equal(t.shots.length,26);
assert.equal(new Set(t.shots.map(s=>s.chapter)).size,10);
assert.equal(t.shots[0].startFrame,0);assert.equal(t.shots.at(-1).endFrame,FRAME_COUNT);
for(let i=1;i<t.shots.length;i++)assert.equal(t.shots[i-1].endFrame,t.shots[i].startFrame);
assert.throws(()=>buildScene(-1,a,t));assert.throws(()=>buildScene(FRAME_COUNT,a,t));assert.throws(()=>buildScene(1.5,a,t));
assert.throws(()=>buildTimeline({...a,frameCount:FRAME_COUNT-1}));
const synthetic={...a,hasAudio:true,onsets:[167,415,700]};const shifted=buildTimeline(synthetic);
assert.equal(shifted.shots[1].startFrame,167);assert.equal(shifted.shots.at(-1).endFrame,FRAME_COUNT);
const kinds=new Set(['r','l','c','d','p','t','i']);let commands=0;
function validateValue(x){if(typeof x==='number')assert(Number.isFinite(x),'Non-finite command property');else if(Array.isArray(x))x.forEach(validateValue);else if(x&&typeof x==='object')Object.values(x).forEach(validateValue)}
for(let f=0;f<FRAME_COUNT;f++){
 const s=buildScene(f,a,t);assert.equal(s.shot,t.shots.find(x=>f>=x.startFrame&&f<x.endFrame).id);
 assert(s.commands.length>0);commands+=s.commands.length;
 for(const q of s.commands){assert(kinds.has(q.k));validateValue(q);if(q.k==='i')assert(PLATES.includes(q.file));if(q.k==='t')assert(typeof q.s==='string')}
 if(f%127===0||t.shots.some(x=>x.startFrame===f||x.endFrame-1===f))assert.deepEqual(s,buildScene(f,a,t));
}
const defaults=ensurePlaceholders();
for(const name of PLATES){const stored=fs.readFileSync(path.join(defaults,name));checkPng(stored);assert(stored.equals(plate(name)),'Placeholder differs from deterministic original generator: '+name)}
for(const args of [['offline','--start','-1','--sample'],['offline','--end','5766','--sample'],['offline','--start','10','--end','9','--sample'],['offline','--end','10'],['remotion','--segment-frames','0'],['remotion','--frames-only'],['offline','--unknown'],['offline','--sample','--frames-only']])assert.throws(()=>parse(args.slice()));
assert.equal(parse(['offline','--start','160','--end','171','--sample']).end,171);
const pkg=JSON.parse(fs.readFileSync(path.join(__dirname,'package.json'),'utf8')),lock=JSON.parse(fs.readFileSync(path.join(__dirname,'package-lock.json'),'utf8'));
assert.equal(lock.lockfileVersion,3);assert.deepEqual(lock.packages[''].dependencies,pkg.dependencies);
for(const [name,version] of Object.entries(pkg.dependencies))assert.equal(lock.packages['node_modules/'+name].version,version);
for(const [name,entry] of Object.entries(lock.packages)){
 if(!name)continue;
 assert(!entry.link,'Linked dependency: '+name);
 assert(typeof entry.resolved==='string','Missing resolved package URL: '+name);
 const url=new URL(entry.resolved);assert.equal(url.protocol,'https:');assert.equal(url.hostname,'registry.npmjs.org');assert(!url.username&&!url.password,'Credential-bearing package URL');assert(typeof entry.integrity==='string'&&/^sha(256|384|512|1)-/.test(entry.integrity),'Missing integrity: '+name)
}
console.log(JSON.stringify({syntax:'pass',frameCount:FRAME_COUNT,duration:DURATION,shots:t.shots.length,chapters:10,commandsValidated:commands,deterministic:true,placeholders:PLATES.length,invalidRangesRejected:true,lockEntries:Object.keys(lock.packages).length,lockPinned:true},null,2));
