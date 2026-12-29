import './lib/manual-only.mjs';
import {execFileSync} from 'node:child_process';
import {mkdirSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';

// Export just the current tracked tree. No worktree changes, remote writes,
// credentials, commit history, voice samples or third-party recordings.
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:8<<20});
const sha=git('rev-parse','HEAD').trim(),name='dist/source-'+sha.slice(0,9)+'.zip';
mkdirSync('dist',{recursive:true});
assert(!existsSync(name),'This source snapshot already exists');
const omit=['assets/music','assets/voice','docs/missions/ref','src/audio/recordings.js'];
const paths=git('ls-tree','-r','--name-only',sha).trim().split('\n');
for(const path of paths){
 if(omit.some(o=>path===o||path.startsWith(o+'/')))continue;
 assert(!/\.(?:mp3|m4a|wav|ogg|webm|mp4|flac|pem|key|pfx|zip|7z)$/i.test(path)&&!/(^|\/)\.env(\.|$)/.test(path),path)
}
git('archive','--format=zip','--output='+name,
 '--add-virtual-file=assets/voice/index.json:{}',
 '--add-virtual-file=src/audio/recordings.js:export const broadcastSource=null;',
 '--add-virtual-file=SOURCE-NOTES.md:This snapshot omits audio recordings and reference photography. Dialogue runs with subtitles. The bunker broadcast uses its silent cue timeline. See the game credits for source attribution.',
 sha,'--','.',...omit.map(o=>':(exclude)'+o));
console.log(name);
