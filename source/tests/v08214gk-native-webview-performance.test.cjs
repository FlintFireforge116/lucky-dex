'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawnSync}=require('node:child_process');
const java=path.resolve(__dirname,'../app/src/main/java/com/example/luckydex');
const activity=fs.readFileSync(path.join(java,'MainActivity.java'),'utf8');
const jdk=spawnSync('javac',['-version'],{encoding:'utf8'}).status===0&&spawnSync('java',['-version'],{encoding:'utf8'}).status===0;
test('native metadata index executes on the JVM with exact legacy parity, invalidation and bounded reuse',{skip:!jdk&&'JDK required for native harness (Android CI has Java 17)'},()=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'luckydex-native-index-'));
  try{
    const compile=spawnSync('javac',['--release','17','-d',tmp,path.join(java,'NativeCardArtIndex.java'),path.join(__dirname,'NativeCardArtIndexTest.java')],{encoding:'utf8',timeout:30000});
    assert.equal(compile.status,0,compile.stderr||String(compile.error||''));
    const run=spawnSync('java',['-cp',tmp,'com.example.luckydex.NativeCardArtIndexTest',tmp],{encoding:'utf8',timeout:30000});
    assert.equal(run.status,0,run.stderr||String(run.error||''));
    assert.equal((run.stdout.match(/^PASS /gm)||[]).length,5,run.stdout);
  }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
test('native lookup uses the index but verifies the selected physical artwork still exists',()=>{
  const lookup=activity.split('public String lookupCardArt(')[1].split('@JavascriptInterface')[0];
  assert.match(lookup,/synchronized \(nativeCardArtIndex\)/);
  assert.match(lookup,/nativeCardArtIndex\.get\(setKey,/);
  assert.match(lookup,/index\.lookup\(canonicalId, number, name\)/);
  assert.match(lookup,/rel\.contains\("\.\."\).*?!new File\(setDir, rel\)\.isFile\(\)/s);
  assert.doesNotMatch(lookup,/new JSONObject|for \(int i = 0/);
});
test('installation and removal invalidate the cache under the same lock',()=>{
  assert.match(activity,/synchronized \(nativeCardArtIndex\) \{\s*nativeCardArtIndex\.invalidate\(requestedSetKey\);[\s\S]*?unpack\.renameTo\(destination\)/);
  assert.match(activity,/public boolean removeCardArtSet[\s\S]*?synchronized \(nativeCardArtIndex\) \{\s*nativeCardArtIndex\.invalidate\(setKey\);[\s\S]*?deleteRecursive\(dir\)/);
});
test('unchanged native insets no longer request a new WebView layout',()=>{
  assert.match(activity,/if \(lp\.leftMargin != left \|\| lp\.topMargin != top \|\| lp\.rightMargin != right \|\| lp\.bottomMargin != bottom\) \{\s*lp\.setMargins\(left, top, right, bottom\);\s*webView\.setLayoutParams\(lp\);\s*\}/);
});
test('save origin, WebView cache policy and lifecycle remain intact',()=>{
  for(const text of ['s.setDomStorageEnabled(true)','s.setCacheMode(WebSettings.LOAD_NO_CACHE)','webView.clearCache(true)','webView.loadUrl("file:///android_asset/index.html")','webView.onPause()','webView.onResume()','webView.destroy()'])assert.ok(activity.includes(text),text);
});
