(function(root){
  'use strict';
  const $=id=>document.getElementById(id),core=root.LuckyDexCollectionMastery;
  let request=0,source='tcg',sets=[],catalog=[],prepared=null,busy=false;
  const acq=()=>root.LuckyDexCardAcquisition,dust=()=>root.LuckyDexDustRedemption;
  function message(text){$('setMasteryContent').textContent=text;}
  function render(){
    const selected=prepared,p=core.progress(state,selected);if(!p)return;
    $('setMasteryContent').innerHTML=`<div><b>${escapeHtml(prepared.name)}</b><p>${fmt(p.owned)} / ${fmt(p.total)} unique booster prints · ${Math.floor(p.owned/p.total*100)}%</p></div>`+p.milestones.map(m=>`<div class="set-mastery-row-je"><header><b>${m.percent}% Set Mastery</b><span>+${fmt(m.dust)} Dust</span></header><div class="set-mastery-track-je"><i style="width:${Math.min(100,Math.floor(p.owned/m.needed*100))}%"></i></div><small>${Math.min(p.owned,m.needed)} / ${m.needed} required prints</small><button type="button" class="${m.complete&&!m.claimed?'primary':'secondary'}" data-mastery-claim="${m.percent}" ${m.claimed||!m.complete?'disabled':''}>${m.claimed?'CLAIMED':m.complete?'CLAIM DUST':'KEEP COLLECTING'}</button></div>`).join('');
    $('setMasteryContent').querySelectorAll('[data-mastery-claim]').forEach(btn=>btn.onclick=()=>{
      if(busy||!prepared||prepared!==selected||!$('setMasteryDialog').open)return;busy=true;
      try{const result=core.claim(state,prepared,Number(btn.dataset.masteryClaim),()=>save());render();showToast(result.ok?`Set mastery · +${fmt(result.dust)} Card Dust`:result.reason==='save'?'Reward could not be saved. No Dust added.':'Reward no longer available.');}finally{busy=false;}
    });
  }
  async function loadSet(){
    const token=++request,chosen=sets.find(s=>s.id===$('setMasterySet').value);prepared=null;message('Checking exact print catalogue…');
    if(!chosen){message('Choose an eligible expansion.');return;}
    try{
      const full=source==='tcg'?await root.LuckyDexCardArt.prepareSet(chosen):await root.LuckyDexPocket.setDetail(chosen.id);
      if(token!==request||!$('setMasteryDialog').open)return;
      prepared=core.prepare(chosen,full,source,acq(),dust(),catalog);if(!prepared)throw Error('Incomplete or unsupported data');render();
    }catch(_){if(token===request){prepared=null;message('Complete print data unavailable. Rewards are locked until the catalogue can be verified.');}}
  }
  async function loadCatalog(preferred=''){
    const token=++request;prepared=null;sets=[];catalog=[];$('setMasterySet').innerHTML='<option value="">Loading expansions…</option>';message('Loading expansion catalogue…');
    try{
      const result=source==='tcg'?await root.LuckyDexCardArt.catalog():await root.LuckyDexPocket.catalog();
      if(token!==request||!$('setMasteryDialog').open)return;
      catalog=result||[];sets=catalog.filter(s=>core.eligibleSet(s,source,acq(),dust())).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
      $('setMasterySet').innerHTML=sets.map(s=>`<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
      if(!sets.length)throw Error('No sets');let chosen=sets.find(s=>core.key(s.id)===core.key(preferred));
      if(!chosen&&preferred){const old=Object.values(state.cards||{}).find(c=>core.key(c?.setId||c?.set?.id)===core.key(preferred)&&c.source===source),hits=sets.filter(s=>s.name===old?.setName);if(hits.length===1)chosen=hits[0];}
      if(chosen)$('setMasterySet').value=chosen.id;await loadSet();
    }catch(_){if(token===request)message('Expansion catalogue unavailable. Refresh when connected.');}
  }
  $('setMasteryOpen')?.addEventListener('click',()=>{
    const dialog=$('setMasteryDialog');if(dialog.open)return;
    const browser=state.ui?.collectionBrowser;source=browser?.source==='tcgp'?'tcgp':'tcg';const group=browser?.bySource?.[source]?.group||'';dialog.showModal();return loadCatalog(group.startsWith('set:')?group.slice(4):'');
  });
  $('setMasterySet')?.addEventListener('change',loadSet);
  $('setMasteryReload')?.addEventListener('click',()=>loadCatalog($('setMasterySet').value));
  $('setMasteryClose')?.addEventListener('click',()=>$('setMasteryDialog').close());
  $('setMasteryDialog')?.addEventListener('close',()=>{request++;prepared=null;sets=[];catalog=[];});
})(window);
