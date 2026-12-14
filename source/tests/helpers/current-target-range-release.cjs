const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=function(){
  const root=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
  // The recovery-test package has its own version, independent of the Android app.
  const pkg=JSON.parse(read('package.json')),lock=JSON.parse(read('package-lock.json')),gradle=read('app/build.gradle');
  assert.equal(lock.version,pkg.version);assert.equal(lock.packages[''].version,pkg.version);
  const version=gradle.match(/\bversionName\s+['"](\d+\.\d+\.\d+)['"]/)?.[1];assert.ok(version,'Android versionName missing');
  assert.equal(Number(gradle.match(/\bversionCode\s+(\d+)/)?.[1]),7000+Number(version.split('.')[2]));
  const js=read('app/src/main/assets/app-v0167.js'),html=read('app/src/main/assets/index.html'),patch=js.match(/__LUCKYDEX_PATCH='([a-z]{2})'/)?.[1];
  assert.ok(js.includes("__LUCKYDEX_BUILD='"+version+"'"));
  assert.ok(html.includes('id="titleBuildVersion">v'+version+'</span>'));
  assert.ok(html.includes('id="appBuildVersion">LUCKY DEX · v'+version));
  if(patch){assert.ok(html.includes('id="titleBuildVersion">v'+version+'</span>'+patch+'</span>'));assert.ok(html.includes('id="appBuildVersion">LUCKY DEX · v'+version+patch));}
};
