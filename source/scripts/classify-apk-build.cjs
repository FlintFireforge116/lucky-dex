'use strict';
// Only a known, successful predecessor (verified by CI) may use this classifier.
// Any unexpected path, changes outside the Ball Drop markup, or failed git operation => full.
const {execFileSync}=require('node:child_process');
const A='source/app/src/main/assets/';
const BOOTSTRAP_BASE='adddb43d0db680213719ab14cf0a531e6954e888';
const bootstrap=new Set(['.github/workflows/build-apk.yml','source/app/build.gradle','source/scripts/classify-apk-build.cjs','source/tests/v08214he-apk-build-mode.test.cjs','source/docs/APK_BUILD_MODES_1214he.md']);
function normalizeApp(s){return s.replace(/(__LUCKYDEX_PATCH=')[a-z]{2}(')/g,'$1PATCH$2');}
function normalizeHtml(s){
  const start=s.indexOf('        <div id="ballDropGame"'),end=s.indexOf('        <div id="unownGame"',start);
  if(start<0||end<start)throw Error('Missing Ball Drop boundaries');
  return (s.slice(0,start)+'<!-- BALL DROP -->\n'+s.slice(end))
    .replace(/^  <link rel="stylesheet" href="arcade-ball-drop-layout\.css" \/>\r?\n/m,'')
    .replace(/(id="titleBuildVersion">v0\.69\.1214<\/span>)[a-z]{2}(<\/span>)/g,'$1PATCH$2')
    .replace(/(id="appBuildVersion">LUCKY DEX · v0\.69\.1214)[a-z]{2}/g,'$1PATCH');
}
function classify({base,changes,read}){
  if(!Array.isArray(changes)||!changes.length)return 'full';
  try{
    for(const {path,status} of changes){
      if(!['A','M'].includes(status))return 'full'; // deletions, renames and unexpected types never scoped
      if(path===A+'index.html'||path===A+'app-v0167.js'){
        if(status!=='M')return 'full';
        const normalize=path.endsWith('index.html')?normalizeHtml:normalizeApp;
        if(normalize(read('base',path))!==normalize(read('head',path)))return 'full';
      }else if(path===A+'arcade-ball-drop-layout.css'||path===A+'arcade-ball-drop.js'||/^source\/tests\/(?:v\d+[a-z]*-)?ball-drop-[a-z0-9-]+\.test\.cjs$/.test(path)){
        // Tests must already be registered; newly added test files force full except bootstrap layout regression.
        if(path.startsWith('source/tests/')&&status==='A'&&!(base===BOOTSTRAP_BASE&&path==='source/tests/v08214he-ball-drop-layout.test.cjs'))return 'full';
      }else if(!(base===BOOTSTRAP_BASE&&bootstrap.has(path)))return 'full';
    }
    return 'ball-drop';
  }catch{return 'full';}
}
function fromGit(base,head,run=(args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024})){
  if(!/^[0-9a-f]{40}$/.test(base)||!/^[0-9a-f]{40}$/.test(head))return 'full';
  try{
    run(['merge-base','--is-ancestor',base,head]);
    const fields=run(['diff','--name-status','--no-renames','-z',base,head]).split('\0');fields.pop();
    if(fields.length%2)return 'full';
    const changes=[];for(let i=0;i<fields.length;i+=2)changes.push({status:fields[i],path:fields[i+1]});
    return classify({base,changes,read:(side,p)=>run(['show',`${side==='base'?base:head}:${p}`])});
  }catch{return 'full';}
}
module.exports={classify,fromGit,normalizeApp,normalizeHtml,BOOTSTRAP_BASE};
if(require.main===module)console.log(fromGit(process.argv[2]||'',process.argv[3]||''));
