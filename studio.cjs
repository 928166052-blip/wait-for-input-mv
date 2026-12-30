const {prepare}=require('./prepare.cjs');
const {withLock}=require('./workspace.cjs');
const {remotion}=require('./process.cjs');
const args=process.argv.slice(2);
if(args.some(a=>!['--silent','--placeholders-only'].includes(a)))throw Error('Usage: node studio.cjs [--silent] [--placeholders-only]');
withLock(()=>{
 const p=prepare({silent:args.includes('--silent'),placeholdersOnly:args.includes('--placeholders-only')});
 remotion(['studio','index.tsx','--public-dir='+p.publicDir]);
});
