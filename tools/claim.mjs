import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const root=path.join(execFileSync('git',['rev-parse','--path-format=absolute','--git-common-dir'],{encoding:'utf8'}).trim(),'ww-claims');
fs.mkdirSync(root,{recursive:true});
const [op='list',area,owner,...scope]=process.argv.slice(2);
if(op==='list'){
 for(const f of fs.readdirSync(root))console.log(fs.readFileSync(path.join(root,f),'utf8').trim());
}else{
 if(!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(area||'')||!owner||!['take','drop'].includes(op))throw Error('take|drop area owner [scope]');
 const file=path.join(root,area+'.json');
 if(op==='take')fs.writeFileSync(file,JSON.stringify({area,owner,scope:scope.join(' '),cwd:process.cwd(),since:new Date().toISOString()})+'\n',{flag:'wx'});
 else if(JSON.parse(fs.readFileSync(file)).owner===owner)fs.unlinkSync(file);
 else throw Error('Different owner');
}
