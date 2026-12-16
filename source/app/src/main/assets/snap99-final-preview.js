/* Read-only Pokémon Island album. Ownership comes from the live collection only. */
(function(root){'use strict';
if(typeof document==='undefined')return;
const api=root.LuckyDexSnap99Collection;if(!api)return;
const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x;};
let dialog=null;
function open(){
 if(dialog?.open)return;
 dialog=el('dialog','snap99-final-preview');dialog.setAttribute('aria-label','Pokémon Island card album');
 const header=el('div','snap99-final-head');const title=el('div');title.append(el('h2','','Pokémon Island'),el('p','','120 final prints · collection album'));const close=el('button','secondary','CLOSE');close.type='button';header.append(title,close);
 const filters=el('div','snap99-final-filters');const area=el('select');area.setAttribute('aria-label','Filter by area');for(const name of ['All areas',...new Set(api.CARDS.map(c=>c.area))]){const opt=el('option','',name);opt.value=name;area.append(opt);}const search=el('input');search.type='search';search.placeholder='Search name or number';search.setAttribute('aria-label','Search cards');const ownership=el('select');ownership.setAttribute('aria-label','Filter by ownership');for(const [value,name] of [['all','All prints'],['owned','Owned'],['missing','Missing'],['duplicates','Duplicates']]){const opt=el('option','',name);opt.value=value;ownership.append(opt);}filters.append(area,search,ownership);
 const list=el('div','snap99-final-list');const detail=el('div','snap99-final-detail');detail.hidden=true;
 const pack=el('div','snap99-final-pack');const pi=el('img');pi.src=api.SET.boosterImage;pi.alt='Pokémon Island booster';pack.append(pi,el('div','','Offline catalogue · booster acquisition coming in a later update.'));
 const status=el('p','snap99-final-status');status.setAttribute('aria-live','polite');
 const progress=el('p','snap99-final-progress');
 const current=()=>api.snapshot(root.state?.cards||{});
 function back(){detail.hidden=true;detail.replaceChildren();filters.hidden=false;list.hidden=false;pack.hidden=false;status.hidden=false;}
 function show(c){filters.hidden=true;list.hidden=true;pack.hidden=true;status.hidden=true;detail.hidden=false;detail.replaceChildren();const b=el('button','secondary','‹ BACK TO CARDS');b.type='button';b.onclick=back;const im=el('img');im.src=c.image;im.alt=c.name;detail.append(b,el('p','',String(c.number).padStart(3,'0')+' · '+c.name+' · '+c.rarity+' · '+(c.count?'Owned ×'+c.count:'Not collected')),im);}
 function render(){const snap=current(),shown=api.filter(snap.rows,{area:area.value,query:search.value,ownership:ownership.value});progress.textContent=`${snap.unique} / ${snap.total} collected · Main ${snap.main}/114 · Cosmic ${snap.cosmic}/6 · ${snap.copies} copies`;status.textContent=shown.length+' / '+api.CARDS.length+' prints shown';const fragment=document.createDocumentFragment();for(const c of shown){const b=el('button','snap99-final-tile'+(c.count?'':' snap99-missing'));b.type='button';const im=el('img');im.src=c.image;im.alt=c.name;im.loading='lazy';im.decoding='async';im.width=1000;im.height=1396;b.append(im,el('span','',String(c.number).padStart(3,'0')+' · '+c.name),el('span','snap99-ownership',c.count?'Owned ×'+c.count:'Not collected'));b.onclick=()=>show(c);fragment.append(b);}list.replaceChildren(fragment);}

 close.onclick=()=>dialog.close();area.onchange=render;search.oninput=render;ownership.onchange=render;dialog.addEventListener('close',()=>{dialog.remove();dialog=null;},{once:true});dialog.append(header,pack,progress,filters,status,list,detail);document.body.append(dialog);render();dialog.showModal();
}
document.addEventListener('click',e=>{if(e.target?.closest?.('#snap99FinalPreviewBtn, #snap99BinderAlbumBtn'))open();});
})(typeof globalThis!=='undefined'?globalThis:this);
