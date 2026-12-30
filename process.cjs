const fs=require('fs'),path=require('path'),cp=require('child_process');
function run(bin,args,{capture=false,timeout=0,cwd=__dirname}={}){
  const result=cp.spawnSync(bin,args,{cwd,windowsHide:true,shell:false,stdio:capture?['ignore','pipe','pipe']:'inherit',encoding:capture?'utf8':undefined,maxBuffer:16*1024*1024,...(timeout?{timeout}: {})});
  if(result.error||result.status!==0){const detail=capture?(result.stderr||'').trim():'';throw Error(path.basename(bin)+' failed'+(result.error?': '+result.error.message:' (exit '+result.status+')')+(detail?'\n'+detail:''))}
  return result.stdout;
}
function findPackage(name){
  // Resolve installed dependencies using Node's normal module resolution.
  try{return require.resolve(name+'/package.json')}catch{}
  let dir=path.dirname(require.resolve(name));for(;;){
    const p=path.join(dir,'package.json');
    if(fs.existsSync(p)&&JSON.parse(fs.readFileSync(p,'utf8')).name===name)return p;
    const parent=path.dirname(dir);if(parent===dir)break;dir=parent;
  }
  throw Error('Cannot locate package metadata: '+name+'. Run npm ci.');
}
function remotion(args){
  const pkg=findPackage('@remotion/cli'),meta=JSON.parse(fs.readFileSync(pkg,'utf8'));
  const bin=typeof meta.bin==='string'?meta.bin:meta.bin.remotion;
  if(!bin)throw Error('Remotion CLI entry point missing.');
  const root=path.dirname(pkg),file=path.resolve(root,bin);
  if(!file.startsWith(root+path.sep))throw Error('Invalid package executable path.');
  return run(process.execPath,[file,...args]);
}
module.exports={run,findPackage,remotion};
