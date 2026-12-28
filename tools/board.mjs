/** Short, independent Markdown records. No index file, shared cursor, daemon or dependencies. */
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const topics=['geography','gameplay','performance','assets','campaign','qa'];
const states=['decision','question','blocker','ready','change','resolved'];
const root=path.resolve(import.meta.dirname,'../docs/boards');
const validID=/^\d{17}-[0-9a-f]{12}$/;
const usage='node tools/board.mjs read [all|'+topics.join('|')+'] [--after ID] [--limit N]\n'+
 'node tools/board.mjs post TOPIC AGENT '+states.join('|')+' "short message"';
function check(value,reason=usage){if(!value)throw Error(reason)}
export function post(board,topic,agent,state,message){
 check(topics.includes(topic)&&states.includes(state));
 check(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,39}$/.test(agent),'Use a short agent name with letters, numbers, - or _.');
 const body=message.trim().replace(/\s+/g,' ');
 check(body.length>0&&body.length<=560,'Keep the message between 1 and 560 characters.');
 const at=new Date().toISOString(),id=at.replace(/\D/g,'')+'-'+randomUUID().slice(-12);
 const dir=path.join(board,topic),file=path.join(dir,id+'-'+agent+'.md');
 fs.mkdirSync(dir,{recursive:true});
 const tmp=file+'.tmp';
 fs.writeFileSync(tmp,'### '+agent+' · '+state+' · '+at+'\n\n'+body+'\n',{flag:'wx'});
 try{fs.renameSync(tmp,file)}finally{fs.rmSync(tmp,{force:true})}
 return file
}

export function read(board,topic='all',after='',limit=6){
 check(topic==='all'||topics.includes(topic));
 check(Number.isInteger(limit)&&limit>0&&limit<=100);
 check(!after||validID.test(after),'Supply the ID printed at the start of a board row.');
 const files=[];
 for(const t of topic==='all'?topics:[topic]){
  const dir=path.join(board,t);
  if(!fs.existsSync(dir))continue;
  for(const name of fs.readdirSync(dir)){
   const id=name.slice(0,30);
   if(validID.test(id)&&name.endsWith('.md')&&id>after)files.push({id,t,file:path.join(dir,name)})
  }
 }
 files.sort((a,b)=>a.id.localeCompare(b.id));
 // Initial read is a recent digest. Cursor reads go forward without skipping a page.
 const page=after?files.slice(0,limit):files.slice(-limit);
 const rows=page.map(({id,t,file})=>{
  const [head,...rest]=fs.readFileSync(file,'utf8').trim().split(/\r?\n/);
  return id+' '+t+' '+head.replace(/^### /,'').split(' · ').slice(0,2).join('/')+'  '+rest.join(' ').trim()
 });
 if(files.length>limit)rows.push(after?'More updates. Repeat with --after '+page.at(-1).id:'Showing latest '+limit+' of '+files.length+'. Use --limit N to look further back.');
 return rows.join('\n')||'No updates.'
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const [cmd='read',topic='all',...args]=process.argv.slice(2);
  if(cmd==='post'){
   check(args.length>=3);
   const file=post(root,topic,args[0],args[1],args.slice(2).join(' '));
   console.log(path.relative(process.cwd(),file))
  }else if(cmd==='read'){
   let after='',limit=6;
   for(let i=0;i<args.length;i+=2){
    check(i+1<args.length);
    if(args[i]==='--after')after=args[i+1];
    else if(args[i]==='--limit')limit=Number(args[i+1]);
    else check(false)
   }
   console.log(read(root,topic,after,limit))
  }else check(false)
 }catch(e){console.error(e.message);process.exitCode=1}
}
