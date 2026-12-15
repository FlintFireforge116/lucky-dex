#!/usr/bin/env node
'use strict';
// Cheap source-only check before catalogue generation or Gradle audits.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
function verify(root=path.resolve(__dirname,'..')) {
  const read=f=>fs.readFileSync(path.join(root,f),'utf8');
  const gradle=read('app/build.gradle'),html=read('app/src/main/assets/index.html'),js=read('app/src/main/assets/app-v0167.js');
  function one(text,pattern,label){const hits=[...text.matchAll(pattern)];assert.equal(hits.length,1,`Expected exactly one ${label}`);return hits[0][1];}
  const version=one(gradle,/^\s*versionName\s+['"](\d+\.\d+\.\d+)['"]\s*$/gm,'Android versionName');
  const code=one(gradle,/^\s*versionCode\s+(\d+)\s*$/gm,'Android versionCode');
  const build=one(js,/^window\.__LUCKYDEX_BUILD='(\d+\.\d+\.\d+)';\s*$/gm,'runtime build');
  const patch=one(js,/^window\.__LUCKYDEX_PATCH='([a-z]{2})';\s*$/gm,'runtime patch suffix');
  const title=one(html,/id="titleBuildVersion">v(\d+\.\d+\.\d+<\/span>[a-z]{2})<\/span>/g,'title version');
  const app=one(html,/id="appBuildVersion">LUCKY DEX · v(\d+\.\d+\.\d+[a-z]{2})<\/div>/g,'main UI version');
  assert.equal(Number(code),7000+Number(version.split('.')[2]),'Android versionCode mismatch');
  assert.equal(build,version,'Runtime numeric version mismatch');
  assert.equal(title,version+'</span>'+patch,'Title patch version mismatch');
  assert.equal(app,version+patch,'Main UI patch version mismatch');
  return version+patch;
}
if(require.main===module){console.log('Patch version PASS: '+verify());}
module.exports={verify};
