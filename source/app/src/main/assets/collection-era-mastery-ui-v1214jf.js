(function(root){
  'use strict';
  const $=id=>document.getElementById(id),core=root.LuckyDexEraMastery,setCore=root.LuckyDexCollectionMastery;
  let request=0,controller=null,prepared=null,busy=false;
  const message=text=>$('eraMasteryContent').textContent=text;
  function render(){
    const selected=prepared,p=core.progress(state,selected);if(!p)return;
    $('eraMasteryContent').innerHTML=`<div><b>${escapeHtml(p.era.name)}</b><p>${fmt(p.owned)} / ${fmt(p.total)} unique booster prints · ${p.rows.length} expansions</p></div>`+p.goals.map(m=>`<div class="set-mastery-row-je"><header><b>${m.name} · ${m.percent}% per set</b><span>+${fmt(m.coins)} coins</span></header><div class="set-mastery-track-je"><i style="width:${Math.floor(m.completed/m.needed*100)}%"></i></div><small>${m.completed} / ${m.needed} expansions at ${m.percent}% or higher</small><button type="button" class="${m.complete&&!m.claimed?'primary':'secondary'}" data-era-claim="${m.percent}" ${m.claimed||!m.complete?'disabled':''}>${m.claimed?'CLAIMED':m.complete?'CLAIM COINS':'KEEP COLLECTING'}</button></div>`).join('')+`<details class="era-mastery-sets-jf"><summary>Expansion progress · ${p.rows.length} sets</summary>${p.rows.map(s=>`<div class="era-mastery-set-jf"><header><b>${escapeHtml(s.name)}</b><small>${fmt(s.owned)} / ${fmt(s.total)} · ${Math.floor(s.owned/s.total*100)}%</small></header><div class="set-mastery-track-je"><i style="width:${Math.floor(s.owned/s.total*100)}%"></i></div></div>`).join('')}</details>`;
    $('eraMasteryContent').querySelectorAll('[data-era-claim]').forEach(btn=>btn.onclick=()=>{
      if(busy||!prepared||prepared!==selected||!$('eraMasteryDialog').open)return;busy=true;
      try{const result=core.claim(state,prepared,Number(btn.dataset.eraClaim),()=>save());render();showToast(result.ok?`Era mastery · +${fmt(result.coins)} Lucky Coins`:result.reason==='save'?'Reward could not be saved. No coins added.':'Reward no longer available.');}finally{busy=false;}
    });
  }
  function cancel(){request++;controller?.abort();controller=null;prepared=null;}
  async function load(){
    cancel();const token=request,eraId=$('eraMasteryEra').value;controller=typeof AbortController==='function'?new AbortController():null;const signal=controller?.signal;
    const current=()=>token===request&&$('eraMasteryDialog').open;
    message('Checking historical expansion catalogue…');
    try{
      const catalog=await root.LuckyDexCardArt.catalog();if(!current())return;
      const plan=core.plan(eraId,catalog,root.LuckyDexCardAcquisition,root.LuckyDexDustRedemption);if(!plan||plan.missing.length)throw Error('Incomplete expansion list');
      const sets=[];
      for(const stub of plan.sets){
        if(!current())return;message(`Checking ${sets.length+1} / ${plan.sets.length} · ${stub.name}…`);
        const full=await root.LuckyDexCardArt.prepareSet(stub,signal);if(!current())return;
        const verified=setCore.prepare(stub,full,'tcg',root.LuckyDexCardAcquisition,root.LuckyDexDustRedemption,catalog);if(!verified)throw Error('Incomplete print data');sets.push(verified);
      }
      if(!current())return;prepared=core.prepare(eraId,sets);if(!prepared)throw Error('Incomplete era');render();
    }catch(_){if(current()){prepared=null;message('Complete era data unavailable. Rewards are locked until every required expansion can be verified.');}}
  }
  $('eraMasteryOpen')?.addEventListener('click',()=>{
    const dialog=$('eraMasteryDialog');if(dialog.open)return;
    const picker=$('eraMasteryEra'),previous=picker.value;picker.innerHTML=core.eras.map(e=>`<option value="${escapeHtml(e.id)}">${escapeHtml(e.name)} · ${e.keys.length} sets</option>`).join('');if(core.eras.some(e=>e.id===previous))picker.value=previous;
    dialog.showModal();return load();
  });
  $('eraMasteryEra')?.addEventListener('change',load);
  $('eraMasteryReload')?.addEventListener('click',load);
  $('eraMasteryClose')?.addEventListener('click',()=>$('eraMasteryDialog').close());
  $('eraMasteryDialog')?.addEventListener('close',cancel);
})(window);
