// Run only against a clean source release before publishing. Never upload here.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict');
const {PLATES}=require('./config.cjs');
const {plate}=require('./generate-placeholders.cjs');
const ROOT=__dirname,manifest='SHA256SUMS.txt';
const files=['.gitignore','ASSET_POLICY.md','LICENSE','README.md','THIRD_PARTY.md','RELEASE_CHECKS.md','package.json','package-lock.json','config.cjs','analyze.cjs','timeline.cjs','scene.cjs','generate-placeholders.cjs','prepare.cjs','workspace.cjs','process.cjs','render.cjs','verify.cjs','studio.cjs','bundle-check.cjs','test.cjs','index.tsx','NativeRenderer.cs','release-check.cjs',...PLATES.map(n=>'assets/placeholders/'+n)].sort();
function walk(dir,rel=''){
 const out=[];
 for(const e of fs.readdirSync(dir,{withFileTypes:true})){
  const name=rel?rel+'/'+e.name:e.name,full=path.join(dir,e.name);
  if(e.isSymbolicLink())throw Error('Links are not permitted in the clean release: '+name);
  if(e.isDirectory()){assert(['assets','assets/placeholders'].includes(name),'Unexpected directory: '+name);out.push(...walk(full,name))}
  else{assert(e.isFile(),'Nonregular file: '+name);out.push(name)}
 }
 return out.sort();
}
const mode=process.argv.slice(2);
if(mode.length&&!(mode.length===1&&mode[0]==='--write-manifest'))throw Error('Usage: node release-check.cjs [--write-manifest]');
const actual=walk(ROOT).filter(n=>n!==manifest);assert.deepEqual(actual,files,'Release file list differs from allowlist');
const patterns=[
 /(?:^|[\s"'(])(?:[a-zA-Z]:[\\/]|\/Users\/|\/home\/|\/mnt\/data\/)[^\s"']+/m,
 /-----BEGIN (?:RSA |OPENSSH |EC |DSA )?PRIVATE KEY-----/,
 /(?:sk-|ghp_|gho_|github_pat_|xox[baprs]-|AIza)[A-Za-z0-9_-]{20,}/,
 /(?:api[_-]?key|access[_-]?token|password|client[_-]?secret)\s*[:=]\s*["'][A-Za-z0-9_+\/-]{16,}["']/i,
 /\bsession\s+(?:id\s*[:=]?\s*)?[a-f0-9]{32,}\b/i
];
const lines=[];
for(const n of files){
 const data=fs.readFileSync(path.join(ROOT,n));
 if(n.startsWith('assets/placeholders/'))assert(data.equals(plate(path.basename(n))),'Unrecognized media content: '+n);
 else for(const pattern of patterns)assert(!pattern.test(data.toString('utf8')),'Potential private path or credential in '+n);
 const digest=crypto.createHash('sha256').update(data).digest('hex');lines.push(digest+'  '+n);
}
const contents=lines.join('\n')+'\n',m=path.join(ROOT,manifest);
if(mode[0]==='--write-manifest'){if(fs.existsSync(m))throw Error('Manifest already exists; inspect before replacing it.');fs.writeFileSync(m,contents,{flag:'wx'})}
else assert.equal(fs.readFileSync(m,'utf8'),contents,'Release hash manifest mismatch');
console.log('Release allowlist, privacy-pattern scan and generated asset checks passed: '+files.length+' files (+ SHA256SUMS.txt).');
console.log('No original media, dependencies, or generated render outputs are in this release.');
