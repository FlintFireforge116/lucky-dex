#!/usr/bin/env node
'use strict';
// One locally packaged classic script, built from the same ordered imports as
// the HTTP worker. The WebView does not have to load file:// worker imports.
const fs=require('node:fs'),path=require('node:path');
const assetDir=path.resolve(__dirname,'../app/src/main/assets');
function buildBundle(dir=assetDir){
 const boot=fs.readFileSync(path.join(dir,'tcgp-battle-planning-worker.js'),'utf8');
 const match=boot.match(/^\s*\/\*[\s\S]*?\*\/\s*'use strict';\s*importScripts\(\s*([\s\S]+?)\s*\);\s*$/);
 if(!match)throw Error('Unexpected tactical worker bootstrap');
 const files=match[1].split(',').map(s=>{const m=s.trim().match(/^'([a-zA-Z0-9_/-]+\.js)'$/);if(!m)throw Error('Invalid tactical worker import');return m[1];});
 if(new Set(files).size!==files.length||files.at(-1)!=='tcgp-battle-planning.js')throw Error('Unexpected tactical worker import order');
 const parts=['/* Generated local tactical worker. Do not edit. */\n'];
 for(const f of files){
  const source=fs.readFileSync(path.join(dir,f),'utf8');
  // Current imports are self-contained IIFEs. Fail on new script shapes
  // rather than silently change top-level scope or directive semantics.
  const start=source.replace(/^(?:\s|\/\*[\s\S]*?\*\/|\/\/[^\n]*\n)+/,'');
  if(!start.startsWith('(function'))throw Error('Non-IIFE worker dependency: '+f);
  parts.push('\n;/* '+f+' */\n',source,'\n;\n');
 }
 return parts.join('');
}
if(require.main===module){const out=process.argv[2];if(!out)throw Error('Output file required');const bundle=buildBundle();fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});fs.writeFileSync(out,bundle);console.log('Generated local tactical worker: '+Buffer.byteLength(bundle)+' bytes');}
module.exports={buildBundle};
