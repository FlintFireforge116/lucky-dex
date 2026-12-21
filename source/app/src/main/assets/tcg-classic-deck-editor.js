(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;else root.LuckyDexClassicTCGDeckEditor=factory(root);})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const S=root.LuckyDexClassicSetPicker,R=root.LuckyDexClassicTCGRulesets;
let advancedRules=null,challengeSerial=0,challengeResult=null;
function cancelChallenge(){challengeSerial++;challengeResult=null;}
const D=root.LuckyDexClassicTCGBattleData,K=root.LuckyDexClassicTCGDecks,W=root.LuckyDexClassicTCGDeckWorkspace,B=root.LuckyDexClassicTCGDeckBuilder;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const el=id=>root.document.getElementById(id);const btn=(action,label,attrs='')=>`<button type="button" data-classic-deck="${action}" ${attrs}>${label}</button>`;
let host,draft,baseline,rows=[],ownedRows=[],cupRows=[],cupRules=null,filters={owned:true,enabled:true},search='',sort='number',page=0,message='',pendingLeave=null,buildSerial=0,buildTimer=null,buildActive=false,generationReport=null;
const DEFAULT_AUTO_OPTIONS={style:'competitive',types:[],randomType:false,rarityFocus:'any',basicOnly:false,theme:'any',compareCandidates:true,playtestCandidates:false,sets:[...B.SET_IDS]};let autoPage='quick';let autoOptions={...DEFAULT_AUTO_OPTIONS};let autoSetUI={search:'',sort:'release',selectedOnly:false};const randomHistory=new Map(),randomTypeHistory=[];
function clone(deck){return {...deck,cards:(deck?.cards||[]).slice(),energyTypes:K.deckEnergyTypes(deck||{cards:[]}),energyMode:['manual','generated'].includes(deck?.energyMode)?deck.energyMode:'auto'};}
function signature(deck){if(!deck)return'';const types=K.deckEnergyTypes(deck);return JSON.stringify({name:deck.name,cards:deck.cards.slice().sort(),energyMode:deck.energyMode,energyTypes:(types||[]).slice().sort()});}
function isDirty(){return !!host&&signature(draft)!==signature(baseline);}
function requestLeave(callback){if(!host||!isDirty()){callback?.();return true;}cancelBuild();pendingLeave=callback;showSheet('Unsaved deck changes',`<p>Save your changes before leaving this deck?</p><footer>${btn('leave-save','Save')}${btn('leave-discard','Discard')}${btn('leave-cancel','Cancel')}</footer>`);return false;}
let pullSession=null,acquisitionSerial=0,acquisitionOffer=null;
function fresh(deck){acquisitionSerial++;acquisitionOffer=null;pullSession=null;generationReport=null;draft=clone(deck);baseline=clone(draft);pendingLeave=null;}
function cancelBuild(){cancelChallenge();buildSerial++;root.clearTimeout(buildTimer);buildTimer=null;buildActive=false;}
function close(){acquisitionSerial++;acquisitionOffer=null;cancelBuild();pullSession=null;advancedRules=null;generationReport=null;host=null;draft=null;baseline=null;pendingLeave=null;cupRows=[];cupRules=null;}
function refreshRows(){ownedRows=host.owned();rows=W.catalogue(ownedRows);cupRules=host.cupRules?R.normalize(host.cupRules):null;cupRows=cupRules?rows.filter(row=>!R.cardIssues(row.card,cupRules).length):[];}
function permittedBuildSets(){return B.SET_IDS.filter(id=>!cupRules?.allowedSets||cupRules.allowedSets.includes(id));}
function selectedCupRows(){return cupRows.filter(row=>autoOptions.sets.includes(row.card.setId));}
let expansionAllows=null, expansionCategory='global';
const categoryLabels={pokemon:'Pokémon',trainer:'Trainers',energy:'Special Energy'};
function cleanScopes(value){const out={};for(const key of Object.keys(categoryLabels)){const v=value?.[key];if(Array.isArray(v))out[key]=B.SET_IDS.filter(id=>v.includes(id));}return out;}
function selectorSets(){return expansionCategory==='global'?autoOptions.sets:(autoOptions.expansionFilters?.[expansionCategory]??permittedBuildSets());}
function activeScopes(){return Object.keys(autoOptions.expansionFilters||{}).length?autoOptions.expansionFilters:undefined;}
function applyScopes(){setExpansionScope(activeScopes());}

function setExpansionScope(scope){expansionAllows=scope==null?null:root.LuckyDexClassicExpansionFilters.compile(scope);page=0;}
function scopedRows(){const base=cupRules?selectedCupRows():rows;return expansionAllows?base.filter(row=>expansionAllows(row.card)):base;}
function defaultFilters(){return {owned:!!host?.cupRules&&!host.sandbox,enabled:true};}
function editCard(id,delta){
 if(delta>0&&expansionAllows&&!expansionAllows(D.cardById(id)))return {ok:false,cards:draft.cards,error:"Expansion excluded by category filter."};
 if(delta>0&&cupRules){const issues=R.cardIssues(D.cardById(id),cupRules);if(issues.length)return {ok:false,cards:draft.cards,error:'Cup: '+issues.join('; ')};
  if(!autoOptions.sets.includes(D.cardById(id).setId))return {ok:false,cards:draft.cards,error:'Expansion excluded in Build settings.'};
  if(!R.compositionRoom(draft.cards,[id],cupRules))return {ok:false,cards:draft.cards,error:'Cup: composition limit or reserved slots for required cards.'};}
 return W.edit(draft.cards,id,delta,ownedRows);
}
function counts(){return W.counts(draft.cards);}
// Keep each physical V-UNION piece identifiable even if a remote image fails.
// For SWSH promo pieces, try the exact same collector number at a second CDN.
function unionArtworkCandidates(card,primary){
 const match=card?.pokemonVUnion&&/^swshp-SWSH(\d+)$/i.exec(card.id);
 const alternate=match?`https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/SP/SP_${match[1].padStart(3,'0')}_R_EN.png`:null;
 return [...new Set([primary,card?.image,alternate,card?.imageLarge].filter(x=>typeof x==='string'&&x))];
}
function cardArtworkHtml(card,primary){
 if(!card.pokemonVUnion){const url=primary||card.image;return url?`<img src="${esc(url)}" alt="${esc(card.name)}" loading="lazy" onerror="this.hidden=true">`:`<span class="tcgp-editor-fallback">${esc(card.name)}</span>`;}
 const urls=unionArtworkCandidates(card,primary),label=`${card.name} · Piece ${card.vUnionPart}/4 · ${card.number}`;
 const fallback=`<span class="tcgp-editor-fallback" ${urls.length?'hidden':''}>${esc(label)}</span>`;
 return urls.length?`<img src="${esc(urls[0])}" data-art-retries="${esc(JSON.stringify(urls.slice(1)))}" alt="${esc(label)}" loading="lazy" onerror="var a=JSON.parse(this.dataset.artRetries);if(a.length){this.dataset.artRetries=JSON.stringify(a.slice(1));this.src=a[0]}else{this.style.display='none';this.nextElementSibling.hidden=false}">${fallback}`:fallback;
}
function art(card,deck=draft){return cardArtworkHtml(card,host.art(W.selectedPrint(deck,card.id,ownedRows)));}
function tile(card,inDeck=false){const n=counts().get(card.id)||0,row=rows.find(r=>r.gameplayId===card.id),addition=editCard(card.id,1),canAdd=addition.ok,kind=card.kind==='pokemon'?(card.stage||'Pokémon'):card.specialEnergy?'Special Energy':'Trainer';return `<article class="tcgp-editor-card${inDeck?' in-deck':''}">${btn('inspect',art(card),`data-id="${esc(card.id)}" class="tcgp-editor-art" ${card.pokemonVUnion?`data-union-piece="${esc(card.vUnionPart)}/4"`:""} aria-label="Inspect ${esc(card.name)}${card.pokemonVUnion?` · Piece ${esc(card.vUnionPart)} of 4`:""}"`)}<b class="tcgp-editor-card-name">${esc(card.name)}${card.pokemonVUnion?' · '+card.vUnionPart+'/4':''}</b><small>${inDeck?`${esc(kind)} · ×${n}`:`${host.sandbox?'Available':'Owned '+(row?.quantity||0)} · Deck ${n}${card.battleEnabled?'':' · View only'}`}</small><div class="tcgp-editor-stepper">${btn('remove','−',`data-id="${esc(card.id)}" aria-label="Remove ${esc(card.name)}" ${n?'':'disabled'}`)}<b>${n}</b>${btn('add','+',`data-id="${esc(card.id)}" aria-label="Add ${esc(card.name)}" ${canAdd?'':`disabled title="${esc(addition.error)}"`}`)}</div>${cupRules&&!canAdd?`<small class="tcgp-editor-unavailable">${esc(addition.error)}</small>`:''}</article>`;}
function energy(){if(draft.energyMode==='auto')draft.energyTypes=K.analyzeDeck(draft.cards).recommendedEnergyTypes;return draft.energyTypes||[];}
function energyTile(action,type,pressed){
 const url=root.LuckyDexTCGPUIAssets?.energyCardUrl?.(type)||'';
 const picture=url?`<img src="${esc(url)}" alt="" loading="lazy" onerror="this.hidden=true">`:'';
 return btn(action,`${picture}<span>${esc(type)}</span>`,`data-id="${esc(type)}" class="tcgp-editor-energy-option" aria-label="${esc(type)} Energy" aria-pressed="${!!pressed}"`);
}
function selectionReportMatches(report,cards){
 if(!report?.entries)return false;
 const a=new Map();for(const id of cards||[])a.set(id,(a.get(id)||0)+1);
 return a.size===report.entries.length&&report.entries.every(e=>a.get(e.cardId)===e.quantity);
}
function selectionEvidenceHtml(report,currentEnergy){
 const energyChanged=JSON.stringify(report.energyTypes)!==JSON.stringify(currentEnergy);
 return `<p>Generated strategy evidence · ${esc(report.theme)} · Energy: ${esc(report.energyTypes.join(' / '))}</p><p>These are recognised final-deck relationships, not a complete selection trace or a guarantee of activation.</p>${energyChanged?`<p class="tcgp-editor-unavailable">Current Energy Zone differs from the generation plan (${esc(currentEnergy.join(' / '))}). These explanations refer to the original generated Energy.</p>`:''}<p>${report.reviewIds.length} distinct print(s) flagged for review.</p>${report.entries.map(e=>`<details><summary><strong>${esc(e.name)}</strong> · ×${e.quantity} · ${esc(e.cardId)}${report.reviewIds.includes(e.cardId)?' · Review':''}</summary><ul>${e.reasons.map(r=>`<li>${esc(r.detail)}${r.relatedIds.length?` <small>Related: ${esc(r.relatedIds.map(id=>report.entries.find(x=>x.cardId===id)?.name||id).join(', '))}</small>`:''}</li>`).join('')}</ul></details>`).join('')}`;
}
function deckHtml(){const types=energy(),unique=[...counts()].map(([id])=>D.cardById(id)).filter(Boolean),selected=draft.cards.map(D.cardById).filter(Boolean),pokemon=selected.filter(c=>c.kind==='pokemon').length,special=selected.filter(c=>c.specialEnergy).length,trainers=selected.length-pokemon-special;if(generationReport&&!selectionReportMatches(generationReport,draft.cards))generationReport=null;return `<header><h2>MY DECK <span>· ${draft.cards.length} / 30</span></h2><div class="tcgp-editor-deck-actions">${btn('clear-deck','Clear deck',`aria-label="Clear all cards from this deck" ${draft.cards.length?'':'disabled'}`)}${btn('energy',`${types.join(' / ')||'Auto Energy'} ▾`,`aria-label="Configure Energy"`)}</div></header><div class="tcgp-editor-composition">${pokemon} Pokémon · ${trainers} Trainers · ${special} Special Energy · ${draft.energyMode==='generated'?'Generated':draft.energyMode==='manual'?'Manual':'Auto'} Energy Zone${generationReport?' · '+btn('why-deck','Why these cards?','style="min-height:24px;padding:2px 6px;font-size:10px"'):''}</div><div class="tcgp-editor-progress" role="progressbar" aria-label="Deck size" aria-valuenow="${draft.cards.length}" aria-valuemin="0" aria-valuemax="30"><span style="width:${Math.min(100,draft.cards.length/30*100)}%"></span></div><div class="tcgp-editor-deck-grid">${unique.length?unique.map(c=>tile(c,true)).join(''):'<p>Choose a Classic TCG card below to start your deck.</p>'}</div>`;}
function restoreAutoOptions(){
 const stored=host?.state()?.tcgClassicBattle?.autoBuildOptions;
 if(!stored||typeof stored!=='object')return {...DEFAULT_AUTO_OPTIONS,types:[],sets:[...B.SET_IDS]};
 return {...DEFAULT_AUTO_OPTIONS,
  style:stored.style==='random'?'random':'competitive',
  types:Array.isArray(stored.types)?stored.types.filter(x=>B.ARCHETYPE_TYPES.includes(x)):[],
  randomType:stored.randomType===true,
  rarityFocus:B.RARITY_FOCUS.some(x=>x.id===stored.rarityFocus)?stored.rarityFocus:'any',
  basicOnly:stored.basicOnly===true,theme:B.THEMES.some(x=>x.id===stored.theme)?stored.theme:'any',
  compareCandidates:stored.compareCandidates!==false,playtestCandidates:stored.playtestCandidates===true,
  expansionFilters:cleanScopes(stored.expansionFilters),
  sets:Array.isArray(stored.sets)?B.SET_IDS.filter(x=>stored.sets.includes(x)):[...B.SET_IDS]};
}
function rememberAutoOptions(){
 if(host?.cupRules)return; // cup-only preferences must not overwrite normal defaults
 const cfg=K.ensureState(host.state());cfg.autoBuildOptions={...autoOptions,types:autoOptions.types.slice(),sets:autoOptions.sets.slice()};
 host.save();
}
function open(options){cancelBuild();advancedRules=null;host=options;setExpansionScope(options.expansionFilters);const state=K.ensureState(host.state()),old=options.deck||state.decks.find(d=>d.id===state.activeDeckId);fresh(old||{name:'My Classic Deck',cards:[],energyMode:'auto',energyTypes:[]});filters=defaultFilters();search='';sort='number';page=0;message='';autoOptions=restoreAutoOptions();expansionCategory='global';autoOptions.expansionFilters=cleanScopes(options.expansionFilters??(options.cupRules?{}:autoOptions.expansionFilters));applyScopes();autoSetUI={search:'',sort:'release',selectedOnly:false};refreshRows();if(cupRules)autoOptions.sets=permittedBuildSets();mount();if(options.review)setEditorView('deck');if(options.pullFocusId){pullSession={focus:options.pullFocusId,choices:[...new Set([options.pullFocusId,...(options.pullChoices||[])])],failed:false};startPullBuild();}else if(options.cupGenerate)buildCupDeck();else if(options.library)manage();else if(options.configure)autoSheet();else if(options.quick)autoBuild('recommended',autoOptions);}
function setEditorView(view){
 const node=el('classicDeckWorkspace');if(!node)return;
 const review=view==='deck';node.setAttribute('data-editor-view',review?'deck':'cards');
 node.querySelector('[data-classic-deck="view-cards"]')?.setAttribute('aria-pressed',String(!review));
 node.querySelector('[data-classic-deck="view-deck"]')?.setAttribute('aria-pressed',String(review));
}
function mount(){host.container.innerHTML=`<div id="classicDeckWorkspace" class="tcgp-editor format-classic" data-editor-view="cards">${host.sandbox?'<p class="tcgp-editor-mode"><strong>TEST LAB</strong> · All cards · Separate saves</p>':''}${host.cupRules?'<p class="tcgp-editor-mode">CUP RULES · Only compatible battle-ready cards shown. Ownership is required outside Test Lab. Save then use Back to return to the cup.</p>':''}<div class="tcgp-editor-top"><input id="classicDeckNameInput" maxlength="40" value="${esc(draft.name)}" aria-label="Deck name"><nav>${host.cupRules?btn('cup-build','Build compatible deck')+btn('auto','Build settings'):btn('manage','My decks')+btn('auto','Auto build')}${btn('save','Save deck','class="tcgp-editor-primary"')}</nav></div><nav class="tcgp-editor-view-tabs" aria-label="Deck workspace">${btn('view-cards','Browse cards / Edit deck','aria-pressed="true"')}${btn('view-deck','Review deck','aria-pressed="false"')}</nav><section id="classicMyDeck" class="tcgp-editor-mydeck">${deckHtml()}</section><div class="tcgp-editor-tools"><input id="classicDeckSearchInput" type="search" value="${esc(search)}" placeholder="Search Classic cards, attacks, rules…" aria-label="Search cards"><div>${btn('filters',filterLabel())}${btn('clear-filters','Clear filters','hidden')}${btn('sort','Sort ▾')}</div></div><p id="classicEditorMessage" class="tcgp-editor-status" role="status"></p><section id="classicDeckResults"></section><div id="classicEditorModal"></div></div>`;el('classicDeckWorkspace').addEventListener('click',click);el('classicDeckWorkspace').addEventListener('input',e=>{if(e.target.matches('[data-set-search]')){autoSetUI.search=e.target.value;S.refresh(e.target.closest('.tcg-set-selector'),selectorSets(),autoSetUI);}});el('classicDeckWorkspace').addEventListener('change',e=>{if(e.target.matches('[data-set-sort]')){autoSetUI.sort=e.target.value;autoSheet(autoPage);}});el('classicDeckNameInput').addEventListener('input',e=>draft.name=e.target.value);el('classicDeckSearchInput').addEventListener('input',e=>{search=e.target.value;page=0;renderResults();});renderResults();updateMessage();}
function ownedPullChoices(){
 const available=new Set(host.owned().filter(r=>r.quantity>0&&r.battleEnabled&&D.cardById(r.gameplayId)?.kind==='pokemon'&&D.cardById(r.gameplayId)?.deckEligible!==false).map(r=>r.gameplayId));
 return (pullSession?.choices||[]).filter(id=>available.has(id)&&id!==pullSession.focus);
}
function startPullBuild(){setEditorView('deck');autoBuild('card',{cardId:pullSession.focus,style:'competitive',types:[],sets:[...B.SET_IDS],rarityFocus:'any',basicOnly:false,theme:'any',transientPull:true});}
function pullRetrySheet(){
 const choices=ownedPullChoices();
 showSheet('Try another pull',`<p>Choose another Pokémon from the same pack. This replaces only the current unsaved draft; saved decks and collection stay unchanged.</p><div class="classic-pull-retry-grid">${choices.map(id=>{const c=D.cardById(id),set=D.SETS.find(s=>s.id===c.setId);return btn('pull-retry-card',`<span class="pack-pull-art">${art(c)}</span><b>${esc(c.name)}</b><small>${esc(set?.name||c.setId)} #${esc(c.number)}</small>`,`class="classic-pull-retry-card" data-id="${esc(id)}" aria-label="Build around ${esc(c.name)} #${esc(c.number)}"`);}).join('')||'<p>No other eligible Pokémon from this pack are still owned.</p>'}</div>`);
}
function pullMissingSheet(){
 refreshRows();const card=D.cardById(pullSession.focus),have=W.counts(ownedRows.flatMap(r=>r.quantity>0?[r.gameplayId]:[]));
 const eligible=D.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false&&(c.kind==='pokemon'||c.kind==='trainer'));
 const owned=eligible.filter(c=>have.has(c.id));
 const hints=[];
 if(card?.pokemonVUnion){for(const id of card.vUnionParts||[])if(!have.has(id)&&D.cardById(id))hints.push({card:D.cardById(id),reason:'Missing V-UNION piece'});}
 else if(card?.evolvesFrom&&!B.familyLine(card,owned).length){
   const line=B.familyLine(card,eligible);
   for(const c of line.slice(0,-1))if(!have.has(c.id)&&!owned.some(o=>o.name===c.name))hints.push({card:c,reason:'Possible evolution support'});
 }
 if(card&&/next evolution/i.test(pullSession.error||'')){
   const children=eligible.filter(c=>c.kind==='pokemon'&&c.evolvesFrom===card.name&&!owned.some(o=>o.name===c.name));
   const next=children.find(c=>c.setId===card.setId)||children[0];
   if(next&&!hints.some(h=>h.card.id===next.id))hints.push({card:next,reason:'Possible next evolution'});
 }
 // Useful general-purpose examples, not mandatory ingredients or guaranteed listings.
 for(const id of ['base1-91','base1-71','base1-95']){const c=D.cardById(id);if(c&&!owned.some(o=>o.name===c.name))hints.push({card:c,reason:'Optional Trainer support'});}
 const list=hints.slice(0,8).map(({card:c,reason})=>{const set=D.SETS.find(s=>s.id===c.setId);return `<li><b>${esc(c.name)}</b> · ${esc(set?.name||c.setId)} #${esc(c.number)}<br><small>${esc(reason)}</small> ${btn('pull-find-card','View card',`data-id="${esc(c.id)}"`)} ${acquisitionAllowed()?btn('acquire-check','Wishlist / Dust',`data-id="${esc(c.id)}"`):''}</li>`;}).join('');
 showSheet('Find missing cards',`<p>${Math.max(0,30-draft.cards.length)} more card slots to fill. A full deck must also pass the normal battle readiness checks.</p>${list?`<p>Cards to look for in Packs or the Trade Board (availability not guaranteed):</p><ul>${list}</ul>`:'<p>No specific missing print identified. Browse owned cards for compatible Pokémon or Trainer support.</p>'}<p>These are suggestions, not a guaranteed completion recipe.</p>${btn('pull-manual','Browse owned cards')}`);
}
function acquisitionAllowed(){return !!host&&!host.sandbox&&!host.cupRules&&!buildActive&&!!root.LuckyDexDeckAcquisition;}
async function checkAcquisition(id){
 if(!acquisitionAllowed())return;
 const c=D.cardById(id);if(!c?.battleEnabled||c.deckEligible===false)return;
 const currentHost=host,currentDraft=draft;
 showSheet('Find exact card',`<p>Checking ${esc(c.name)} · #${esc(c.number)} against the collection catalogue…</p>${btn('close-sheet','Cancel')}`);
 const serial=acquisitionSerial;
 const result=await root.LuckyDexDeckAcquisition.resolve(id,{data:D,art:root.LuckyDexCardArt,dust:root.LuckyDexDustRedemption,acquisition:root.LuckyDexCardAcquisition,rarity:root.LuckyDexCardRarity,wishlist:root.LuckyDexWishlist});
 if(serial!==acquisitionSerial||host!==currentHost||draft!==currentDraft||!acquisitionAllowed())return;
 if(!result.ok){showSheet('Find exact card',`<p>${esc(c.name)} · #${esc(c.number)}: the exact collection print could not be verified. No wishlist entry or purchase target was created. Browse the collection or try again when card data is available.</p>${btn('acquire-check','Retry',`data-id="${esc(id)}"`)}${btn('close-sheet','Back to deck')}`);return;}
 showAcquisition(result,id);
}
function showAcquisition(result,id){
 const card=result.card,owned=root.LuckyDexWishlist.owned(host.state(),card),wanted=root.LuckyDexWishlist.has(host.state(),card);
 showSheet('Find exact card',`<p><b>${esc(card.name)}</b> · ${esc(card.setName)} #${esc(card.number)}<br>Exact copies owned: ${owned} · In this deck: ${counts().get(id)||0}</p><p>${result.price==null?'Not eligible for Dust redemption; check other acquisition routes.':`${result.price} Dust per copy · Current balance: ${Math.max(0,Number(host.state()?.profile?.dust)||0)} Dust. Final price and availability are checked in the Dust shop.`}</p><p>Wishlist goals track the print, not a reserved quantity. This does not change your deck or spend Dust.</p>${btn('acquire-wish',wanted?'★ On wishlist':'☆ Add to wishlist',wanted?'disabled':'')}${result.price!=null&&root.LuckyDexDustShop?btn('acquire-dust','Find in Dust Shop'):''}${pullSession?.failed?btn('pull-missing','Back to missing cards'):''}${btn('close-sheet','Back to deck')}`);
 acquisitionOffer={result,id,draft,host};
}
function acquisitionAction(action,id){
 if(action==='acquire-check')return checkAcquisition(id);
 const offer=acquisitionOffer;if(!acquisitionAllowed()||!offer||offer.host!==host||offer.draft!==draft)return;
 if(action==='acquire-wish'){root.LuckyDexWishlistUI?.add(offer.result.card);return showAcquisition(offer.result,offer.id);}
 if(action==='acquire-dust'&&offer.result.price!=null){const h=host,d=draft;return root.LuckyDexDustShop?.openFor(offer.result.card,()=>{if(host===h&&draft===d){refreshRows();update();if(acquisitionOffer===offer)showAcquisition(offer.result,offer.id);}});}
}
function updateMessage(){const node=el('classicEditorMessage');if(node)node.innerHTML=`<span>${esc(message)}</span>${buildActive?` <button type="button" data-classic-deck="cancel-auto" aria-label="Cancel deck build">CANCEL BUILD</button>`:pullSession?.failed&&draft&&!draft.id?` <span class="classic-pull-recovery-actions">${btn('pull-manual','Complete manually')}${ownedPullChoices().length?btn('pull-retry','Try another pull'):''}${btn('pull-missing','Find missing cards')}</span>`:''}`;}

function update(){const scroller=el('classicMyDeck')?.querySelector('.tcgp-editor-deck-grid'),top=scroller?.scrollTop||0,left=scroller?.scrollLeft||0;el('classicMyDeck').innerHTML=deckHtml();const next=el('classicMyDeck')?.querySelector('.tcgp-editor-deck-grid');if(next){next.scrollTop=top;next.scrollLeft=left;}renderResults();updateMessage();}
function filterCount(){return Object.entries(filters).reduce((n,[k,v])=>n+((k==='owned'||k==='enabled')?(v!==defaultFilters()[k]?1:0):Array.isArray(v)?(v.length?1:0):(v!==''&&v!=null&&v!==false?1:0)),0);}
function filterLabel(){return filterCount()?`Filter cards · ${filterCount()}`:'Filter cards';}
function renderResults(){const rootNode=el('classicDeckWorkspace');if(!rootNode)return;const filterButton=rootNode.querySelector('[data-classic-deck="filters"]');filterButton.textContent=filterLabel();rootNode.querySelector('[data-classic-deck="clear-filters"]').hidden=!filterCount();const r=W.query(scopedRows(),{search,filters,sort,cards:draft.cards,page,pageSize:48});page=r.page;el('classicDeckResults').innerHTML=`<div class="tcgp-editor-result-bar"><b>${cupRules?'CUP-COMPATIBLE CARDS':'CLASSIC COLLECTION'} · ${r.total}</b><small>${r.total?page*48+1:0}–${Math.min(r.total,(page+1)*48)} of ${r.total}</small></div><div class="tcgp-editor-grid">${r.rows.map(row=>tile(row.card)).join('')||(cupRules?'<p>No matching Cup-compatible cards. Try changing your search, collection filters or Allowed expansions in Build settings; Cup restrictions remain locked.</p>':'<p>No matching cards. Change your filters.</p>')}</div><nav class="tcgp-editor-pages">${btn('previous','‹ Previous',page?'':'disabled')}<span>${page+1} / ${r.pages}</span>${btn('next','Next ›',page+1<r.pages?'':'disabled')}</nav>`;}
function showSheet(title,body){
 acquisitionSerial++;acquisitionOffer=null;
 const old=el('classicEditorModal')?.querySelector('.tcgp-editor-sheet');const same=old?.getAttribute('aria-label')===title;
 const scroll=same?(old?.scrollTop||0):0,openIds=same?[...old.querySelectorAll('details[open][data-set-era]')].map(n=>n.dataset.setEra):[];
 const focused=same?root.document.activeElement:null;
 const focusAction=focused?.dataset?.classicDeck,focusId=focused?.dataset?.id;
 el('classicEditorModal').innerHTML=`<div class="tcgp-editor-shade"><section class="tcgp-editor-sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h2>${esc(title)}</h2>${btn('close-sheet','×','aria-label="Close panel"')}</header>${body}</section></div>`;
 const sheet=el('classicEditorModal').querySelector('.tcgp-editor-sheet');
 if(same){sheet.querySelectorAll('details[data-set-era]').forEach(n=>{n.open=openIds.includes(n.dataset.setEra);});sheet.scrollTop=scroll;
  const target=focusAction?[...sheet.querySelectorAll('[data-classic-deck]')].find(n=>n.dataset.classicDeck===focusAction&&n.dataset.id===focusId):null;
  try{target?.focus({preventScroll:true});}catch(_){};sheet.scrollTop=scroll;
 }else sheet.querySelector('[data-classic-deck="close-sheet"]')?.focus({preventScroll:true});
 S?.refresh(sheet.querySelector('[data-set-selector]'),selectorSets(),autoSetUI);
}
function closeSheet(){acquisitionSerial++;acquisitionOffer=null;const modal=el('classicEditorModal');if(modal)modal.innerHTML='';}
function chips(key,values){return `<div class="tcgp-editor-chips">${values.map(v=>{const value=typeof v==='object'?v.value:v,label=typeof v==='object'?v.label:v,selected=Array.isArray(filters[key])?filters[key].includes(value):String(filters[key])===String(value);return `<button type="button" data-classic-filter="${key}" data-value="${esc(value)}" aria-pressed="${selected}">${esc(label)}</button>`;}).join('')}</div>`;}
function filterSheet(){const filterSets=cupRules?S.rows.filter(r=>autoOptions.sets.includes(r[0])):S.rows;showSheet('Filter cards',`<div class="tcgp-editor-filter-body"><h3>Set</h3><div class="tcg-set-selector tcg-classic-filter-sets"><div class="tcg-set-heading"><b>Filter by expansion</b><small>${esc(filters.set?S.names[filters.set]||filters.set:'All expansions')}</small></div><div class="tcg-set-bulk">${btn('filter-all-sets','All expansions',`aria-pressed="${!filters.set}"`)}</div><div class="tcg-set-eras">${[...new Set(filterSets.map(row=>row[2]))].map(era=>`<details data-set-era="${esc(era)}" ${filters.set&&filterSets.some(r=>r[0]===filters.set&&r[2]===era)?'open':''}><summary>${esc(era)} <small>${filterSets.filter(r=>r[2]===era).length} sets</small></summary><div class="tcg-set-choices">${filterSets.filter(r=>r[2]===era).map(([id,label])=>`<button type="button" data-classic-filter="set" data-value="${esc(id)}" aria-pressed="${filters.set===id}">${esc(label)}</button>`).join('')}</div></details>`).join('')}</div></div><h3>Mechanic / strategy</h3>${chips('theme',B.THEMES.filter(t=>t.id!=='any').map(t=>({value:t.id,label:t.label})))}<h3>Pokémon rarity</h3>${chips('rarity',[{value:'common',label:'Common'},{value:'uncommon',label:'Uncommon'},{value:'rare',label:'Rare / Holo'},{value:'ultra',label:'Ultra Rare'}])}<h3>Card category</h3>${chips('category',['Pokémon','Trainer','Special Energy'])}<h3>Type · select up to two</h3>${chips('types',W.TYPES)}<h3>Evolution</h3>${chips('stage',['Basic','Stage 1','Stage 2'])}<h3>Collection</h3>${chips('owned',[{value:'true',label:'Owned only'}])}${cupRules?'<p>Battle ready and Cup restrictions are locked.</p>':chips('enabled',[{value:'true',label:'Battle ready'}])}<h3>Number owned · minimum</h3>${chips('minOwned',['1','2','3','4'])}<h3>In this deck</h3>${chips('inDeck',[{value:'yes',label:'In deck'},{value:'no',label:'Not in deck'}])}<h3>Retreat cost</h3>${chips('retreat',['0','1','2','3'])}</div><footer>${btn('reset-filters',host.cupRules&&!host.sandbox?'Reset · owned Cup cards':host.sandbox?'Reset · all battle-ready':'Reset · all battle-ready')}${btn('apply-filters','Show cards')}</footer>`);}
function inspect(id){const c=D.cardById(id);if(!c)return;const n=counts().get(c.id)||0,meta=c.kind==='pokemon'?`${W.typesOf(c).join(' / ')} · ${c.stage} · ${c.hp} HP`:c.specialEnergy?'Special Energy':'Trainer';showSheet(c.name,`<div class="tcgp-editor-inspect">${art(c)}<div><p>${esc(meta)}</p>${c.evolvesFrom?`<p>Evolves from ${esc(c.evolvesFrom)}</p>`:''}<div class="tcgp-live-sheet-attacks">${host.rules(c)}${cupRules&&R.cardIssues(c,cupRules).length?`<p class="tcgp-editor-unavailable">Cup: ${esc(R.cardIssues(c,cupRules).join('; '))}</p>`:''}${!c.battleEnabled?`<p class="tcgp-editor-unavailable">Not battle-ready: ${esc((c.support?.reasons||['Incomplete battle effect']).join('; '))}</p>`:''}</div>${n?`<p>In My Deck · ×${n}</p>${btn('reduce-inspected','Reduce quantity',`data-id="${esc(c.id)}"`)}${btn('remove-inspected','Remove all',`data-id="${esc(c.id)}"`)}`:''}${acquisitionAllowed()&&c.battleEnabled&&c.deckEligible!==false?btn('acquire-check','Find copies · Wishlist / Dust',`data-id="${esc(c.id)}"`):''}${btn('focus-card','Build around this card',`data-id="${esc(c.id)}" ${c.battleEnabled&&(!cupRules||!R.cardIssues(c,cupRules).length)?'':'disabled'}`)}</div></div>`);}
function save(){refreshRows();const r=W.saveDraft(host.state(),draft,ownedRows);message=r.ok?(r.readiness.ok?'Deck saved · ready to battle.':'Draft saved · '+(r.readiness.errors[0]||'finish 30 cards to battle.')):(r.errors||[]).join(' ');if(r.ok){const report=generationReport;fresh(r.deck);if(selectionReportMatches(report,draft.cards))generationReport=report;if(host.cupRules){const check=R.validate(draft.cards,host.cupRules,K.deckEnergyTypes(draft));if(!check.ok)message='Saved · not cup compatible: '+check.errors[0];}host.save();host.onSaved?.(r.deck);}updateMessage();return r.ok;}
function manage(){const state=K.ensureState(host.state());showSheet(host.sandbox?'Test Lab decks':'My decks',`<p class="tcgp-editor-library-intro">Select an active deck for battles, or create and edit a deck.</p><div class="tcgp-editor-library-actions">${btn('new','+ New deck','class="tcgp-editor-primary"')}${btn('auto-new','Auto build new')}</div><div class="tcgp-editor-saved">${state.decks.map(d=>{const ready=W.readiness(d,ownedRows),major=[...new Set(d.cards)].map(D.cardById).filter(c=>c?.kind==='pokemon').slice(0,5);return `<article class="${state.activeDeckId===d.id?'active-deck':''}"><h3>${esc(d.name)} ${state.activeDeckId===d.id?'★ Active':''}</h3><div class="tcgp-editor-preview">${major.map(c=>art(c,d)).join('')}</div><p>${major.map(c=>esc(c.name)).join(' · ')||'No Pokémon yet'}</p><small>${d.cards.length}/30 · Energy: ${esc(K.deckEnergyTypes(d).join(' / ')||'None')} · ${ready.ok?'Battle ready':'Draft'}</small>${ready.ok?'':`<p>${esc(ready.errors[0]||'Deck not ready.')}</p>`}<nav>${btn('edit-saved','Edit',`data-id="${esc(d.id)}"`)}${btn('rename','Rename',`data-id="${esc(d.id)}"`)}${btn('activate',state.activeDeckId===d.id?'★ Active':'Use deck',`data-id="${esc(d.id)}"`)}${btn('duplicate','Copy',`data-id="${esc(d.id)}"`)}${btn('delete','Delete',`data-id="${esc(d.id)}"`)}</nav></article>`;}).join('')||(host.sandbox?'<p>No saved Classic Test Lab decks yet.</p>':'<p>No saved Classic decks yet.</p>')}</div>${btn('battle','Battle with active deck')}`);}
// Advanced filters are a session-only auto-build constraint, not a new saved-deck format.
const RULE_NUMBERS=[['minHP','Minimum HP',1,1000],['maxHP','Maximum HP',1,1000],['maxPrizeValue','Maximum Prize value',1,3],...['Pokemon','Trainers','SpecialEnergy'].flatMap(k=>[['min'+k,'Minimum '+k,0,30],['max'+k,'Maximum '+k,0,30]])];
function rulesLists(){return [['pokemonGenerations','Pokémon debut generation',[1,2,3,4,5,6,7,8,9]],['allowedEras','Expansion era',R.ERAS],['allowedRarities','Printed rarity (all card categories)',R.RARITIES],['allowedEnergyTypes','Permitted Energy Zone types',R.ZONE_TYPES],['pokemonTypes','Permitted printed Pokémon types',[...R.ZONE_TYPES,'Dragon','Colorless']],['pokemonStages','Permitted evolution stages',['Basic','Stage 1','Stage 2','Baby','Level-Up','LEGEND','Restored','BREAK','VMAX','VSTAR','V-UNION']],['bannedMechanics','Banned mechanics',R.MECHANICS]];}
function readAdvancedControls(panel){
 const input={};for(const node of panel.querySelectorAll('[data-rule-list]:checked')){const key=node.dataset.ruleList;(input[key]??=[]).push(key==='pokemonGenerations'?Number(node.value):node.value);}
 for(const node of panel.querySelectorAll('[data-rule-number]'))if(node.value.trim()!=='')input[node.dataset.ruleNumber]=Number(node.value);
 return R.normalize(input);
}
function advancedPreview(rules,available,sets){
 const eligible=R.filterRows(available,rules).filter(row=>Number(row.quantity)>0&&sets.includes(D.cardById(row.gameplayId)?.setId));
 return {count:new Set(eligible.map(row=>D.cardById(row.gameplayId).id)).size,issues:R.poolIssues(eligible,rules)};
}
function advancedSheet(reset=false){
 if(!R)return;const current=reset?{}:advancedRules||{};
 const lists=rulesLists().map(([key,label,values])=>`<details><summary>${esc(label)}</summary><p>${key==='bannedMechanics'?'Tick mechanics to exclude.':'Tick permitted values; none selected means unrestricted.'}</p><div class="tcgp-auto-rule-choices">${values.map(v=>`<label><input type="checkbox" data-rule-list="${esc(key)}" value="${esc(v)}" ${current[key]?.includes(v)?'checked':''}> ${esc(v)}</label>`).join('')}</div></details>`).join('');
 const hiddenSets=current.allowedSets?.length?`<p>Preset locks permitted expansions (${current.allowedSets.length}). The expansion picker may narrow this pool. Reset filters to remove the lock.</p>${current.allowedSets.map(id=>`<input type="checkbox" hidden checked data-rule-list="allowedSets" value="${esc(id)}">`).join('')}`:'';
 const hiddenBans=current.bannedCardIds?.length?`<p>${current.bannedCardIds.length} individually banned prints (loaded from preset).</p>${current.bannedCardIds.map(id=>`<input type="checkbox" hidden checked data-rule-list="bannedCardIds" value="${esc(id)}">`).join('')}`:'';
 const nums=RULE_NUMBERS.map(([key,label,min,max])=>`<label class="tcgp-auto-rule-number">${esc(label)} <input type="number" inputmode="numeric" min="${min}" max="${max}" step="1" data-rule-number="${key}" value="${esc(current[key]??'')}" placeholder="Any"></label>`).join('');
 showSheet('Advanced filters',`<p>Strict restrictions for Random, Competitive and Fill / repair. Manual deck legality is unchanged. Applied filters last until the editor closes.</p><div id="classicAdvancedRules">${lists}${hiddenSets}${hiddenBans}<details><summary>HP, Prize value and composition</summary>${nums}<p>Basic Energy comes from the Energy Zone; only Special Energy occupies deck slots.</p></details></div><p id="classicAdvancedPreview" role="status"></p><footer class="tcgp-auto-rule-actions">${btn('advanced-preview','Check eligible pool')}${btn('advanced-reset','Reset filters')}${btn('advanced-apply','Apply filters','class="tcgp-editor-primary"')}${btn('auto','Back without applying')}</footer>`);
 previewAdvanced(false);
}
function previewAdvanced(apply){
 const status=el('classicAdvancedPreview');try{const r=readAdvancedControls(el('classicAdvancedRules')),p=advancedPreview(r,host.owned(),autoOptions.sets);status.textContent=`${p.count} eligible owned gameplay prints (before archetype and strategy filters). ${p.issues.length?p.issues.join(' '):'Pool passes preliminary capacity checks; generation is not guaranteed.'}`;
 if(apply&&(!p.issues.length||Object.keys(r).length===1)){advancedRules=Object.keys(r).length>1?r:null;autoSheet();}
 }catch(e){status.textContent=e.message;}
}
function presetLibrary(){return R.copyPresets(K.ensureState(host.state()).rulePresets);}
function presetSnapshot(){return R.normalize({...advancedRules,allowedSets:autoOptions.sets.filter(id=>!advancedRules?.allowedSets||advancedRules.allowedSets.includes(id))});}
function presetSummary(p){return Object.entries(p.ruleset).filter(([k])=>k!=='schema').map(([k,v])=>k==='allowedSets'?`${v.length} permitted expansion(s)`:k.replace(/([a-z])([A-Z])/g,'$1 $2')+': '+(Array.isArray(v)?v.join(' / '):v)).join(' · ')||'No additional restrictions';}
function presetSheet(note=''){
 const list=presetLibrary();
 const card=(p,builtin)=>`<article class="tcgp-auto-section"><h3>${esc(p.name)}</h3><p>${esc(presetSummary(p))}</p><div class="tcgp-editor-chips">${btn('preset-load','Load',`data-id="${esc(p.id)}"`)}${builtin?'':btn('preset-edit','Edit',`data-id="${esc(p.id)}"`)+btn('preset-delete','Delete',`data-id="${esc(p.id)}"`)}</div></article>`;
 showSheet('Challenge presets',`<p>${host.sandbox?'Test Lab library':'Owned-play library'} · Saved independently of decks. Presets restore and lock the exact saved expansions and advanced filters; the expansion picker can narrow them. Reset advanced filters to remove the lock. Style, type preference and other builder settings stay unchanged. Built-in formats without a set restriction use all supported expansions. No restrictions are enforced during ordinary battles.</p><p id="classicPresetStatus" role="status">${esc(note)}</p>${btn('preset-new','Save current restrictions as preset')}${btn('challenge-open','Roll random challenge')}<h3>Built-in challenges</h3>${R.BUILTIN_PRESETS.map(p=>card(p,true)).join('')}<h3>My presets · ${list.length}/${R.MAX_PRESETS}</h3>${list.map(p=>card(p,false)).join('')||'<p>No saved presets yet.</p>'}<footer>${btn('auto','Back to auto build')}</footer>`);
}
function challengeSheet(note=''){
 const r=challengeResult;
 showSheet('Random challenge',`<p>Roll 2–4 restriction categories within the currently selected expansions (including any preset expansion lock). A successful roll must produce a legal owned deck with your current build style and selected type preferences; random-type mode tests any type. Applying replaces the current advanced filters. Nothing changes until you apply.</p><p role="status">${esc(note)}</p>${r?`<h3>Challenge · seed ${r.seed}</h3><p>${esc(presetSummary({ruleset:r.ruleset}))}</p><p>Tested deck: ${r.witness.counts.Pokemon} Pokémon · ${r.witness.counts.Trainers} Trainers · ${r.witness.counts.SpecialEnergy} Special Energy · ${esc(r.witness.energyTypes.join(' / '))}. Found in ${r.attempts} roll(s).</p><p>One legal deck verified; other seeds, CPU tiers and battle strength are not guaranteed.</p>${btn('challenge-apply','Apply filters only')}${btn('challenge-use','Apply and replace draft with tested deck')}`:''}<div class="tcgp-editor-chips">${[2,3,4].map(n=>btn('challenge-roll',`Roll ${n} restrictions`,`data-id="${n}"`)).join('')}</div><footer>${btn('presets','Back without applying')}</footer>`);
}
function rollChallenge(count){
 cancelBuild();const serial=challengeSerial,owner=host,target=draft;
 const sets=autoOptions.sets.filter(id=>!advancedRules?.allowedSets||advancedRules.allowedSets.includes(id));
 const seed=root.crypto?.getRandomValues?root.crypto.getRandomValues(new Uint32Array(1))[0]:Math.floor(Math.random()*0x100000000);
 const cancelled=()=>challengeSerial!==serial||host!==owner||draft!==target;
 const progress=label=>showSheet('Random challenge',`<p role="status">${esc(label)}</p><p>Current filters and draft are unchanged.</p>${btn('challenge-open','Cancel roll')}`);
 progress('Checking challenge combinations…');
 root.setTimeout(async()=>{if(cancelled())return;try{
  const result=await R.rollChallenge(owner.owned(),{sets,count,seed,options:{...autoOptions,types:autoOptions.randomType?[]:autoOptions.types.slice()},build:async(rows,opts,control)=>{const r=await B.buildDeckAsync(rows,opts,control);return r?.ok&&W.readiness({cards:r.cards,energyTypes:r.energyTypes,energyMode:'generated'},rows).ok?r:null;},isCancelled:cancelled,onProgress:p=>{if(!cancelled())progress(`Checking combination ${p.attempt}/${p.maxAttempts}…`);}});
  if(cancelled())return;challengeResult=result.ok?result:null;challengeSheet(result.ok?'Legal example deck found.':result.errors?.join(' ')||'Roll cancelled.');
 }catch(e){if(!cancelled())challengeSheet(e.message);}},25);
}
function applyChallenge(useDeck){
 const r=challengeResult;if(!r)return challengeSheet('Roll a challenge first.');
 const check=R.challengeWitness(host.owned(),r.ruleset,{ok:true,...r.witness});
 if(!check||!W.readiness({cards:check.cards,energyTypes:check.energyTypes,energyMode:'generated'},host.owned()).ok){cancelChallenge();return challengeSheet('The tested deck is no longer ready or available. Roll again.');}
 cancelBuild();advancedRules=r.ruleset;autoOptions.sets=B.SET_IDS.filter(id=>r.ruleset.allowedSets.includes(id));rememberAutoOptions();
 if(useDeck){draft.cards=check.cards;draft.energyTypes=check.energyTypes;draft.energyMode='generated';generationReport=null;message='Random challenge deck loaded into draft. Save when ready.';closeSheet();update();}else autoSheet();
}
function presetForm(id){
 const p=id?presetLibrary().find(x=>x.id===id):null;if(id&&!p)return presetSheet('Saved preset not found.');
 showSheet(p?'Edit preset':'New preset',`<label>Preset name <input id="classicPresetName" maxlength="40" value="${esc(p?.name||'')}" aria-label="Preset name"></label><p>${p?'Rename without changing the saved restrictions, or explicitly replace them with the currently applied filters and expansion selection.':'Saves currently applied advanced filters and selected expansions, not unapplied controls.'}</p>${p?`<p>Saved: ${esc(presetSummary(p))}</p>`:''}<p>Current: ${esc(presetSummary({ruleset:{...advancedRules,allowedSets:autoOptions.sets}}))}</p><p id="classicPresetStatus" role="status"></p><footer>${p?btn('preset-rename','Rename only',`data-id="${esc(id)}"`):''}${btn('preset-save',p?'Replace with current restrictions':'Save preset',p?`data-id="${esc(id)}"`:'')}${btn('presets','Cancel')}</footer>`);
}
function storePreset(id,renameOnly){
 try{const list=presetLibrary(),old=id?list.find(p=>p.id===id):null;if(id&&!old)throw Error('Saved preset not found.');
  const name=el('classicPresetName').value,rules=renameOnly?old.ruleset:presetSnapshot();
  const next=R.savePreset(list,name,rules,id);K.ensureState(host.state()).rulePresets=next;host.save();presetSheet('Preset saved.');
 }catch(e){el('classicPresetStatus').textContent=e.message;}
}
function loadPreset(id){
 try{const p=[...R.BUILTIN_PRESETS,...presetLibrary()].find(x=>x.id===id);if(!p)throw Error('Preset not found.');
  const {allowedSets,...rest}=R.normalize(p.ruleset),sets=allowedSets?B.SET_IDS.filter(x=>allowedSets.includes(x)):B.SET_IDS.slice();
  if(!sets.length||allowedSets&&sets.length!==allowedSets.length)throw Error('One or more saved expansions are no longer supported.');
  const rules=R.normalize({...rest,allowedSets:sets}),preview=advancedPreview(rules,host.owned(),sets);
  if(preview.issues.length)throw Error(preview.issues.join(' '));
  cancelBuild();autoOptions.sets=sets;advancedRules=Object.keys(rules).length>1?rules:null;rememberAutoOptions();autoSheet();
 }catch(e){presetSheet('Cannot load preset: '+e.message);}
}
function autoSheet(section='quick'){
 autoPage=section;
 const styles=[['competitive','Competitive'],['random','Random']].map(([id,label])=>btn('auto-style',label,`data-id="${id}" aria-pressed="${autoOptions.style===id}"`)).join('');
 const randomType=btn('auto-random-type','🎲 Random type',`aria-pressed="${!!autoOptions.randomType}"`);
 const types=B.ARCHETYPE_TYPES.map(t=>btn('auto-type',esc(t),`data-id="${esc(t)}" aria-pressed="${!autoOptions.randomType&&autoOptions.types.includes(t)}"`)).join('');
 const selected=autoOptions.randomType?'Random type':autoOptions.types.length?autoOptions.types.join(' / '):'Any type';
 const themes=B.THEMES.map(r=>btn('auto-theme',r.label,`data-id="${r.id}" aria-pressed="${autoOptions.theme===r.id}"`)).join('');
 const rarities=B.RARITY_FOCUS.map(r=>btn('auto-rarity',r.label,`data-id="${r.id}" aria-pressed="${autoOptions.rarityFocus===r.id}"`)).join('');
 const basic=btn('auto-basic-only','Basic Pokémon only',`aria-pressed="${autoOptions.basicOnly}"`);

 const optimiserButtons=btn('auto-compare','Compare multiple deck plans',`aria-pressed="${!!autoOptions.compareCandidates}"`)+btn('auto-playtest','Test candidates in 4 matched CPU games (slower)',`aria-pressed="${!!autoOptions.playtestCandidates}"`);
 const back=`<footer class="tcgp-auto-back">${btn('auto','Back to auto build')}</footer>`;
 const link=(action,label,detail)=>btn(action,`<span><strong>${esc(label)}</strong><small>${esc(detail)}</small></span><span aria-hidden="true">›</span>`,'class="tcgp-auto-link"');
 const optimisation=autoOptions.compareCandidates?(autoOptions.playtestCandidates?'Compare + 4 CPU games':'Compare deck plans'):'Single deck plan';
 if(section==='strategy')return showSheet('Strategy and rarity',`<div class="tcgp-auto-section"><h3>Deck strategy</h3><div class="tcgp-editor-chips">${themes}</div><small>Choose a preferred synergy or leave it balanced.</small></div><div class="tcgp-auto-section"><h3>Pokémon rarity focus</h3><div class="tcgp-editor-chips">${rarities}${basic}</div><small>Attacker rarity is a preference; evolution stages and Trainers may differ. Basic-only excludes evolved attackers.</small></div>${back}`);
 if(section==='optimise')return showSheet('Deck optimisation',`<div class="tcgp-auto-section"><h3>Compare candidate decks</h3><div class="tcgp-editor-chips">${optimiserButtons}</div><small>Compare legal decks by consistency and synergy. Optional CPU playtests are slower and do not save battle results.</small></div>${back}`);
 if(section==='expansions')return showSheet('Allowed expansions',`<p>Global sets limit every category. Category selections narrow that pool independently. Existing deck cards are retained. Cup and preset restrictions still apply.</p><div class="tcgp-editor-chips">${[['global','All categories'],...Object.entries(categoryLabels)].map(([id,label])=>btn('expansion-category',label,`data-id="${id}" aria-pressed="${expansionCategory===id}"`)).join('')}</div>${expansionCategory==='global'?'':btn('expansion-unrestricted','Use all globally allowed expansions')}${S.html({ids:permittedBuildSets(),selected:selectorSets(),mode:'auto',title:expansionCategory==='global'?'Global sets':categoryLabels[expansionCategory],state:autoSetUI})}${back}`);
 const any=btn('auto-any-type','Any type',`aria-pressed="${!autoOptions.randomType&&!autoOptions.types.length}"`);
 const effectiveSets=autoOptions.sets.filter(id=>!advancedRules?.allowedSets||advancedRules.allowedSets.includes(id));
 const strategy=B.THEMES.find(r=>r.id===autoOptions.theme)?.label||'Any strategy',rarity=B.RARITY_FOCUS.find(r=>r.id===autoOptions.rarityFocus)?.label||'Any rarity';
 const ruleCount=advancedRules?Object.keys(advancedRules).length-1:0;
 const links=link('build-expansions','Allowed expansions',`${effectiveSets.length}/${permittedBuildSets().length} eligible${activeScopes()?' · Category filters active':''}${cupRules?' · Cup lock':advancedRules?.allowedSets?' · Preset lock':''}`)+link('build-strategy','Strategy and rarity',`${strategy} · ${rarity}${autoOptions.basicOnly?' · Basic only':''}`)+(R&&!host.cupRules?link('advanced-filters',ruleCount?`Advanced filters · ${ruleCount} active`:'Advanced filters',ruleCount?'Strict restrictions applied':'No strict restrictions')+link('presets','Challenge presets','Saved formats and random challenges'):'')+link('build-optimise','Deck optimisation',optimisation);
 showSheet('Auto build',`<div class="tcgp-auto-quick"><p class="tcgp-auto-intro">30 cards · ${host.sandbox?'Test Lab collection':'Your owned cards'}${host.cupRules?' · Cup restrictions locked':''}</p><h3>Build style</h3><div class="tcgp-auto-style">${styles}</div><p class="tcgp-auto-selection">${autoOptions.style==='random'?'Discover different Pokémon and combinations.':'Prioritise strong, consistent combinations.'}</p><h3>Pokémon types</h3><div class="tcgp-auto-type-grid">${any}${randomType}${types}</div><p class="tcgp-auto-selection">${esc(selected)} · Select one or more types.</p><h3>Optional settings</h3><div class="tcgp-auto-links">${links}</div><p class="tcgp-auto-intro">Generate replaces this draft, not your saved deck. Save when ready.</p><footer class="tcgp-auto-generate">${btn('run-auto',autoOptions.style==='random'?'Generate random deck':'Generate competitive deck','class="tcgp-editor-primary"')}${btn('repair','Fill / repair this deck')}</footer></div>`);
 }
 function buildCupDeck(extra={}){return autoBuild('recommended',{types:[],sets:autoOptions.sets.slice(),theme:'any',rarityFocus:'any',basicOnly:false,randomType:false,...extra});}
 function autoBuild(mode,extra={}){
 cancelBuild();
 if(!extra.transientPull){pullSession=null;rememberAutoOptions();}else if(pullSession)pullSession.failed=false;
 const serial=buildSerial,owner=host,target=draft;let ruleset=host.cupRules||advancedRules;
 const style=extra.style||autoOptions.style,isRandom=style==='random';
 const surprise=!extra.cardId&&(extra.randomType==null?autoOptions.randomType:!!extra.randomType);
 const seed=root.crypto?.getRandomValues?root.crypto.getRandomValues(new Uint32Array(1))[0]:Math.floor(Math.random()*0x100000000);
 const chosenType=surprise?root.LuckyDexClassicTCGOpponents.pickType({seed,excludeTypes:randomTypeHistory,includeColorless:true}):null;
 const types=chosenType?[chosenType]:(extra.types||autoOptions.types||[]).slice();
 const sets=(extra.sets??autoOptions.sets??B.SET_IDS).filter(id=>!ruleset?.allowedSets||ruleset.allowedSets.includes(id));
 if(cupRules){
   if(!sets.length){message='Select at least one expansion in Build settings.';updateMessage();return;}
   ruleset=R.normalize({...cupRules,allowedSets:sets});
   if(mode==='existing'&&draft.cards.some(id=>!sets.includes(D.cardById(id)?.setId))){message='Fill / repair cannot keep cards from excluded expansions. Remove them or widen Allowed expansions.';updateMessage();return;}
   if(extra.cardId&&!sets.includes(D.cardById(extra.cardId)?.setId)){message='This card is from an excluded expansion. Change Allowed expansions first.';updateMessage();return;}
 }
 const historyKey=`classic:${style}:${types.join('+')||'any'}:${sets.join('+')}:${extra.rarityFocus||autoOptions.rarityFocus}:${extra.basicOnly??autoOptions.basicOnly}:${extra.theme||autoOptions.theme}${ruleset?':'+JSON.stringify(ruleset):''}`,history=randomHistory.get(historyKey)||[];
 const options={style,types,sets,...(activeScopes()?{expansionFilters:activeScopes()}:{}),...(ruleset?{ruleset}:{}),requireSelectedTypes:!extra.cardId,rarityFocus:extra.rarityFocus||autoOptions.rarityFocus,basicOnly:extra.basicOnly??autoOptions.basicOnly,theme:extra.theme||autoOptions.theme,...(mode==='existing'?{cards:draft.cards.slice()}:{}),...(extra.cardId?{focusCardId:extra.cardId}:{}),...(extra.transientPull?{retainPartialDraft:true}:{}),...(extra.type?{types:[extra.type]}:{}),...{excludeArchetypes:history.slice(),randomSeed:seed}};
 closeSheet();buildActive=true;message=surprise?`Building a ${chosenType} Classic deck…`:'Building candidate Classic decks · 0/4…';updateMessage();
 const cancelled=()=>serial!==buildSerial||host!==owner||draft!==target||!el('classicDeckWorkspace');
 buildTimer=root.setTimeout(async()=>{
   if(cancelled())return;
   try{
     const optimiser=root.LuckyDexDeckOptimizer,compare=mode==='recommended'&&autoOptions.compareCandidates;
     let result=optimiser?.buildClassic?await optimiser.buildClassic({rows:owner.owned(),options,seed,compare,maxCandidates:4,simulate:compare&&!!autoOptions.playtestCandidates,isCancelled:cancelled,build:(rows,opts)=>B.buildDeckAsync(rows,opts,{isCancelled:cancelled}),onProgress:progress=>{if(!cancelled()){message=progress.stage==='matches'?`Testing match ${progress.completed}/${progress.total}…`:`Comparing ${progress.completed}/${progress.total} candidate decks…`;updateMessage();}}}):await B.buildDeckAsync(owner.owned(),options,{isCancelled:cancelled});
     if(surprise&&!result?.ok){
       // A small collection may not support the first random type.
       for(const fallback of B.ARCHETYPE_TYPES.filter(t=>t!==chosenType)){
         if(cancelled())return;
         const trial=await B.buildDeckAsync(owner.owned(),{...options,types:[fallback]},{isCancelled:cancelled});
         if(trial?.ok){result=trial;break;}
       }
     }
     if(!result||cancelled())return;
     if(extra.transientPull&&result.ok&&!result.cards.includes(extra.cardId))result={ok:false,errors:['No complete deck could be built around this Pokémon. Your new draft is still available to edit.']};
     if(result.ok&&ruleset){const check=R.validate(result.cards,ruleset,result.energyTypes);if(!check.ok)result={ok:false,errors:check.errors};}
     buildActive=false;message=result.ok?(result.strategy+(result.optimisation?' · '+result.optimisation.summary:'')+(result.plan&&result.plan.theme!=='any'?' · '+result.plan.summary:'')):(result.errors||[]).join(' ');
     if(extra.transientPull&&pullSession){
       pullSession.failed=!result.ok;pullSession.error=(result.errors||[]).join(' ');
       if(!result.ok&&B.validPullPartial(result.partialDraft,owner.owned(),extra.cardId)){
         target.cards=result.partialDraft.cards.slice();target.energyTypes=result.partialDraft.energyTypes.slice();target.energyMode='generated';generationReport=null;
         message+=` Retained ${target.cards.length}/30 cards in your editable draft.`;
       }else if(!result.ok)message+=' Your selected Pokémon remains in the editable draft.';
     }
     if(result.ok){
       target.cards=result.cards.slice();target.energyTypes=result.energyTypes.slice();target.energyMode='generated';generationReport=result.selectionReport||null;
       if(surprise){const chosen=chosenType||result.energyTypes[0];if(chosen){randomTypeHistory.push(chosen);if(randomTypeHistory.length>=B.ARCHETYPE_TYPES.length)randomTypeHistory.length=0;}}
       if(result.archetypeKey){let seen=(randomHistory.get(historyKey)||[]).slice();if(seen.includes(result.archetypeKey))seen=[];seen.push(result.archetypeKey);randomHistory.set(historyKey,seen.slice(-100));}
     }
     if(result.ok&&host.cupRules){message+=' · Compatible with cup rules. Review and save.';setEditorView('deck');}
     update();
   }catch(error){if(!cancelled()){buildActive=false;if(extra.transientPull&&pullSession)pullSession.failed=true;message='Could not build this Classic deck: '+error.message;updateMessage();}}
 },25);
}
function energySheet(){showSheet('Energy Zone',`<p>Basic Energy is generated separately and does not occupy the 30-card deck. All eight Basic Energy types, including Darkness and Metal, come from the ordered Energy Zone. Double Colorless and Neo Genesis Special Darkness/Metal still occupy deck slots.</p>${btn('energy-auto','Automatic · follow attack costs')}<div class="tcgp-editor-energy-grid">${K.ENERGY_TYPES.map(t=>energyTile('energy-type',t,energy().includes(t))).join('')}</div>`);}
function assignSelectorSets(ids){if(expansionCategory==='global')autoOptions.sets=ids;else{autoOptions.expansionFilters={...autoOptions.expansionFilters,[expansionCategory]:ids};applyScopes();}}
function click(event){
 const selector=event.target.closest('.tcg-set-selector');
 if(selector){
  const choice=event.target.closest('[data-set-choice]');const bulk=event.target.closest('[data-set-bulk]');const only=event.target.closest('[data-set-selected-only]');
  if(choice||bulk||only){event.stopPropagation();
   if(choice){const id=choice.dataset.setChoice,selected=new Set(selectorSets());if(selected.has(id))selected.delete(id);else selected.add(id);assignSelectorSets(permittedBuildSets().filter(v=>selected.has(v)));}
   if(bulk){const old=new Set(selectorSets());assignSelectorSets(bulk.dataset.setBulk==='all'?permittedBuildSets():bulk.dataset.setBulk==='none'?[]:permittedBuildSets().filter(v=>!old.has(v)));}
   if(only)autoSetUI.selectedOnly=!autoSetUI.selectedOnly;
   if((cupRules||expansionCategory!=='global')&&(choice||bulk)){cancelBuild();if(filters.set&&!autoOptions.sets.includes(filters.set))filters.set='';page=0;update();}
   rememberAutoOptions();S.refresh(selector,selectorSets(),autoSetUI);return;
  }
 }
 const autoSetting=event.target.closest('[data-classic-deck^="auto-"]');
 if(autoSetting&&!['auto-new'].includes(autoSetting.dataset.classicDeck))root.setTimeout(()=>{if(host)rememberAutoOptions();},0);
 const filter=event.target.closest('[data-classic-filter]');if(filter){event.stopPropagation();const k=filter.dataset.classicFilter,v=filter.dataset.value;if(k==='types'){const set=new Set(filters.types||[]);if(set.has(v))set.delete(v);else if(set.size<2)set.add(v);filters.types=[...set];}else if(['owned','enabled'].includes(k)){if(!(cupRules&&k==='enabled'))filters[k]=!filters[k];}else filters[k]=String(filters[k])===v?'':v;page=0;filterSheet();return;}const node=event.target.closest('[data-classic-deck]');if(!node)return;event.stopPropagation();const action=node.dataset.classicDeck,id=node.dataset.id;
 if(!['challenge-apply','challenge-use'].includes(action))cancelChallenge();
 if(action==='expansion-category'&&(id==='global'||Object.hasOwn(categoryLabels,id))){expansionCategory=id;autoSetUI={search:'',sort:'release',selectedOnly:false};return autoSheet('expansions');}
 if(action==='expansion-unrestricted'&&expansionCategory!=='global'){cancelBuild();autoOptions.expansionFilters={...autoOptions.expansionFilters};delete autoOptions.expansionFilters[expansionCategory];applyScopes();rememberAutoOptions();update();return autoSheet('expansions');}
 if(action==='challenge-open')return challengeSheet();if(action==='challenge-roll')return rollChallenge(Number(id));if(action==='challenge-apply'||action==='challenge-use')return applyChallenge(action==='challenge-use');
 if(action==='why-deck'){if(selectionReportMatches(generationReport,draft.cards))showSheet('Why these cards?',selectionEvidenceHtml(generationReport,energy()));return;}
 if(action==='cup-build'){if(draft.cards.length&&!root.confirm?.('Replace the current draft with a new compatible deck?'))return;return buildCupDeck();}
 if(action==='view-cards'||action==='view-deck')return setEditorView(action==='view-deck'?'deck':'cards');
 if(action==='cancel-auto'){cancelBuild();if(pullSession)pullSession.failed=true;message='Deck build cancelled; your previous deck is unchanged.';updateMessage();return;}
 if(action.startsWith('acquire-'))return acquisitionAction(action,id);
 if(action.startsWith('pull-')){
   if(!pullSession?.failed||buildActive||draft.id)return;
   if(action==='pull-retry')return pullRetrySheet();
   if(action==='pull-missing')return pullMissingSheet();
   if(action==='pull-retry-card'){
     if(!ownedPullChoices().includes(id))return;
     const choices=pullSession.choices.slice(),card=D.cardById(id);cancelBuild();advancedRules=null;
     fresh({name:(card.name+' Deck').slice(0,40),cards:[id],energyMode:'auto',energyTypes:[]});
     pullSession={focus:id,choices,failed:false};message='';filters=defaultFilters();search='';page=0;refreshRows();mount();return startPullBuild();
   }
   if(action==='pull-manual'||action==='pull-find-card'){
     closeSheet();filters={...defaultFilters(),owned:action==='pull-manual'};search=action==='pull-find-card'?(D.cardById(id)?.name||''):'';page=0;
     el('classicDeckSearchInput').value=search;setEditorView('cards');return update();
   }
   return;
 }
 if(action==='close-sheet'||action==='leave-cancel'){pendingLeave=null;return closeSheet();}
 if(action==='leave-save'||action==='leave-discard'){const next=pendingLeave;if(action==='leave-save'&&!save()){showSheet('Could not save deck',`<p>${esc(message)}</p>${btn('leave-discard','Discard')}${btn('leave-cancel','Cancel')}`);pendingLeave=next;return;}if(action==='leave-discard')draft=clone(baseline);pendingLeave=null;closeSheet();next?.();return;}
 if(action==='inspect')return inspect(id);if(action==='add'||action==='remove'){cancelBuild();const r=editCard(id,action==='add'?1:-1);draft.cards=r.cards;message=r.error||'';return update();}
 if(action==='reduce-inspected'||action==='remove-inspected'){cancelBuild();draft.cards=action==='remove-inspected'?draft.cards.filter(cid=>cid!==id):W.edit(draft.cards,id,-1,ownedRows).cards;update();return inspect(id);}
 if(action==='filters')return filterSheet();if(action==='filter-all-sets'){filters.set='';page=0;return filterSheet();}if(action==='apply-filters'){closeSheet();page=0;return renderResults();}if(action==='reset-filters'){filters=defaultFilters();return filterSheet();}if(action==='clear-filters'){filters=defaultFilters();page=0;return renderResults();}
 if(action==='next'||action==='previous'){page+=action==='next'?1:-1;return renderResults();}if(action==='sort')return showSheet('Sort cards',`<div class="tcgp-editor-options">${[['number','Card number'],['name','Name'],['type','Type'],['hp','HP'],['owned','Number owned'],['stage','Evolution stage']].map(([key,label])=>btn('sort-by',label,`data-id="${key}"`)).join('')}</div>`);if(action==='sort-by'){sort=id;page=0;closeSheet();return renderResults();}
 if(action==='clear-deck'){
  if(!draft.cards.length)return;
  return showSheet('Clear deck?',`<p>Remove all ${draft.cards.length} cards and reset the Energy Zone to automatic? Your collection and other saved decks won't change. This deck is only replaced when you press Save.</p><footer>${btn('confirm-clear-deck','Clear deck','class="tcgp-editor-danger"')}${btn('close-sheet','Cancel')}</footer>`);
 }
 if(action==='confirm-clear-deck'){
  cancelBuild();draft.cards=[];draft.energyMode='auto';draft.energyTypes=[];
  message='Deck cleared. Add cards to start again, then press Save.';
  closeSheet();return update();
 }
 if(action==='save')return save();if(action==='manage')return manage();if(action==='new'||action==='auto-new')return requestLeave(()=>{cancelBuild();fresh({name:'New Classic Deck',cards:[],energyMode:'auto',energyTypes:[]});closeSheet();mount();if(action==='auto-new')autoSheet();});
 if(action==='rename'){const d=K.ensureState(host.state()).decks.find(d=>d.id===id);if(d)showSheet('Rename deck',`<input id="classicSavedRename" maxlength="40" value="${esc(d.name)}" aria-label="New deck name">${btn('confirm-rename','Save name',`data-id="${esc(id)}"`)}`);return;}if(action==='confirm-rename'){const name=el('classicSavedRename').value.trim();if(name&&W.rename(host.state(),id,name)){if(draft.id===id){draft.name=name;baseline.name=name;el('classicDeckNameInput').value=name;}host.save();}return manage();}
 if(action==='duplicate'){W.duplicate(host.state(),id);host.save();return manage();}if(action==='delete')return showSheet('Delete deck?',`<p>Delete this saved Classic deck? Your collection is unchanged.</p>${btn('confirm-delete','Delete saved deck',`data-id="${esc(id)}"`)}`);if(action==='confirm-delete'){W.remove(host.state(),id);if(draft.id===id){delete draft.id;delete baseline.id;}host.save();return manage();}if(action==='activate'){W.activate(host.state(),id);host.save();return manage();}if(action==='edit-saved')return requestLeave(()=>{const d=K.ensureState(host.state()).decks.find(d=>d.id===id);if(d){fresh(d);closeSheet();mount();}});if(action==='battle')return requestLeave(()=>{closeSheet();host.battle();});
 if(action==='presets')return presetSheet();if(action==='preset-new')return presetForm();if(action==='preset-edit')return presetForm(id);if(action==='preset-save')return storePreset(id,false);if(action==='preset-rename')return storePreset(id,true);if(action==='preset-load')return loadPreset(id);
 if(action==='preset-delete'){const p=presetLibrary().find(x=>x.id===id);if(p)return showSheet('Delete preset?',`<p>Delete ${esc(p.name)}? Active filters and decks are unchanged.</p><footer>${btn('preset-confirm-delete','Delete',`data-id="${esc(id)}"`)}${btn('presets','Cancel')}</footer>`);return;}
 if(action==='preset-confirm-delete'){const next=presetLibrary().filter(p=>p.id!==id);K.ensureState(host.state()).rulePresets=next;host.save();return presetSheet('Preset deleted.');}
 if(action==='advanced-filters')return advancedSheet();if(action==='advanced-preview')return previewAdvanced(false);if(action==='advanced-apply')return previewAdvanced(true);if(action==='advanced-reset')return advancedSheet(true);if(action==='auto')return autoSheet();if(action==='build-strategy')return autoSheet('strategy');if(action==='build-optimise')return autoSheet('optimise');if(action==='build-expansions')return autoSheet('expansions');if(action==='auto-any-type'){autoOptions.types=[];autoOptions.randomType=false;return autoSheet();}if(action==='auto-compare'){autoOptions.compareCandidates=!autoOptions.compareCandidates;return autoSheet(autoPage);}if(action==='auto-playtest'){autoOptions.playtestCandidates=!autoOptions.playtestCandidates;if(autoOptions.playtestCandidates)autoOptions.compareCandidates=true;return autoSheet(autoPage);}if(action==='auto-theme'){if(B.THEMES.some(t=>t.id===id))autoOptions.theme=id;return autoSheet(autoPage);}if(action==='auto-rarity'){if(B.RARITY_FOCUS.some(r=>r.id===id))autoOptions.rarityFocus=id;return autoSheet(autoPage);}if(action==='auto-basic-only'){autoOptions.basicOnly=!autoOptions.basicOnly;return autoSheet(autoPage);}if(action==='auto-style'){autoOptions.style=id==='random'?'random':'competitive';return autoSheet(autoPage);}if(action==='auto-random-type'){autoOptions.randomType=!autoOptions.randomType;if(autoOptions.randomType)autoOptions.types=[];return autoSheet(autoPage);}if(action==='auto-set'){return autoSheet(autoPage);}if(action==='auto-type'){const set=new Set(autoOptions.types);if(set.has(id))set.delete(id);else set.add(id);autoOptions.types=[...set];autoOptions.randomType=false;return autoSheet(autoPage);}if(action==='run-auto'&&!host.cupRules&&!autoOptions.sets.length){message='Select at least one expansion to build a deck.';updateMessage();return;}if(action==='repair'&&!host.cupRules&&!autoOptions.sets.length){message='Select at least one expansion first.';updateMessage();return;}if(action==='run-auto')return autoBuild('recommended',{style:autoOptions.style,types:autoOptions.types.slice(),...(host.cupRules?{sets:autoOptions.sets.slice()}: {})});if(action==='repair')return autoBuild('existing',{style:autoOptions.style,types:autoOptions.types.slice(),...(host.cupRules?{sets:autoOptions.sets.slice()}: {})});if(action==='focus-card')return autoBuild('card',{cardId:id,style:'competitive',...(host.cupRules?{sets:autoOptions.sets.slice()}: {})});
 if(action==='energy')return energySheet();if(action==='energy-auto'){draft.energyMode='auto';update();return energySheet();}if(action==='energy-type'){let selected=energy().slice();selected=selected.includes(id)?selected.filter(t=>t!==id):[...selected,id];if(!selected.length||selected.length>8)return;draft.energyMode='manual';draft.energyTypes=selected;update();return energySheet();}
}
return {open,close,requestLeave,isDirty,readAdvancedControls,advancedPreview,selectionReportMatches,selectionEvidenceHtml,unionArtworkCandidates,cardArtworkHtml};
});
