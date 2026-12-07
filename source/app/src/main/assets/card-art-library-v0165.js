/* LuckyDex v0.16.5 deterministic physical-card artwork library.
   Primary authority: card-art-index.json generated from the validated metadata
   source. A card only resolves when its exact canonical ID or its set + number
   + normalized name agree. Installed set ZIPs remain an optional offline layer. */
(function(){
  'use strict';

  const DEFAULT_REPO='FlintFireforge116/lucky-dex';
  const DEFAULT_TAG='luckydex-card-art-v1';
  const DEFAULT_INDEX=`https://raw.githubusercontent.com/${DEFAULT_REPO}/main/card-art-index.json`;
  const ENDPOINT_KEY='luckyDexCardArtEndpointV165';
  const DB_NAME='LuckyDexCardArtIndexV165';
  const DB_STORE='library';
  const DB_KEY='card-art-index';
  const pending=new Map();
  let indexCache=null;
  let indexPromise=null;

  function normalizeName(value=''){
    return String(value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/pok[eé]mon/g,'pokemon').replace(/[^a-z0-9]+/g,' ').trim();
  }
  function normalizeNumber(value=''){
    let raw=String(value??'').trim().toUpperCase();
    if(/^0*\d+$/.test(raw))return String(Number(raw));
    return raw.replace(/[^A-Z0-9]/g,'');
  }
  function endpoint(){
    let custom={};
    try{custom=JSON.parse(localStorage.getItem(ENDPOINT_KEY)||'{}')||{};}catch(_){ }
    const repo=custom.repo||DEFAULT_REPO,tag=custom.tag||DEFAULT_TAG;
    const assetBase=(custom.assetBase||`https://github.com/${repo}/releases/download/${encodeURIComponent(tag)}`).replace(/\/$/,'');
    return {repo,tag,assetBase,indexUrl:custom.indexUrl||DEFAULT_INDEX};
  }
  function openDb(){
    return new Promise((resolve,reject)=>{
      try{
        const req=indexedDB.open(DB_NAME,1);
        req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(DB_STORE))db.createObjectStore(DB_STORE);};
        req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
      }catch(error){reject(error);}
    });
  }
  async function dbGet(){
    try{const db=await openDb();return await new Promise((resolve,reject)=>{const tx=db.transaction(DB_STORE,'readonly'),req=tx.objectStore(DB_STORE).get(DB_KEY);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error);});}catch(_){return null;}
  }
  async function dbPut(value){
    try{const db=await openDb();await new Promise((resolve,reject)=>{const tx=db.transaction(DB_STORE,'readwrite');tx.objectStore(DB_STORE).put(value,DB_KEY);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}catch(_){ }
  }
  const MEP_OVERLAY_ROWS=[["mebsp-055","055","Treecko","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_055_R_EN.png"],["mebsp-056","056","Torchic","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_056_R_EN.png"],["mebsp-057","057","Mudkip","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_057_R_EN.png"],["mebsp-058","058","Chespin","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_058_R_EN.png"],["mebsp-059","059","Fennekin","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_059_R_EN.png"],["mebsp-060","060","Froakie","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_060_R_EN.png"],["mebsp-061","061","Sprigatito","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_061_R_EN.png"],["mebsp-062","062","Fuecoco","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_062_R_EN.png"],["mebsp-063","063","Quaxly","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_063_R_EN.png"],["mebsp-093","093","Pikachu","Promo","https://tcgpromos.com/media/20261016-gen34/pikachu-mep-093-wc-owner-v1.webp"],["mebsp-094","094","Alolan Exeggutor","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_094_R_EN.png"],["mebsp-095","095","Lucario","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_095_R_EN.png"],["mebsp-096","096","Moltres","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_096_R_EN.png"],["mebsp-097","097","Articuno","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_097_R_EN.png"],["mebsp-098","098","Zapdos","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_098_R_EN.png"],["mebsp-099","099","Greninja ex","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_099_R_EN.png"],["mebsp-100","100","Sylveon ex","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_100_R_EN.png"],["mebsp-101","101","Nidorina","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_101_R_EN.png"],["mebsp-102","102","Victini","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_102_R_EN.png"],["mebsp-103","103","Zeraora","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_103_R_EN.png"],["mebsp-104","104","Mewtwo","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_104_R_EN.png"],["mebsp-105","105","Mew","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_105_R_EN.png"],["mebsp-106","106","Ditto","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_106_R_EN.png"],["mebsp-107","107","Pikachu ex","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_107_R_EN.png"],["mebsp-108","108","Espeon ex","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_108_R_EN.png"],["mebsp-109","109","Pikachu ex","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_109_R_EN.png"],["mebsp-110","110","Umbreon ex","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_110_R_EN.png"],["mebsp-111","111","Masquerain","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_111_R_EN.png"],["mebsp-112","112","Magmortar","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_112_R_EN.png"],["mebsp-113","113","Enamorus","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_113_R_EN.png"],["mebsp-114","114","Kommo-o","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_114_R_EN.png"],["mebsp-115","115","Spritzee","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_115_R_EN.png"],["mebsp-116","116","Seel","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_116_R_EN.png"],["mebsp-117","117","Kyogre","Promo","https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_117_R_EN.png"]];
  const TOT22_SET_ROW={"k":"tot2022","n":"Trick or Trade 2022","s":"Sword & Shield","d":"2022-09-01","c":[["tot2022-swsh2-15","015/192","Trevenant","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh2-15.png"],["tot2022-swsh2-31","031/192","Litwick","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh2-31.png"],["tot2022-swsh2-32","032/192","Lampent","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh2-32.png"],["tot2022-swsh2-33","033/192","Chandelure","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh2-33.png"],["tot2022-swsh3-81","081/189","Mimikyu","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh3-81.png"],["tot2022-swsh3-82","082/189","Sinistea","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh3-82.png"],["tot2022-swsh3-83","083/189","Polteageist","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh3-83.png"],["tot2022-swsh3-102","102/189","Spinarak","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh3-102.png"],["tot2022-swsh3-103","103/189","Ariados","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh3-103.png"],["tot2022-swsh3-105","105/189","Darkrai","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh3-105.png"],["tot2022-swsh35-18","018/073","Hatenna","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh35-18.png"],["tot2022-swsh5-69","069/163","Cubone","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh5-69.png"],["tot2022-swsh5-89","089/163","Zubat","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh5-89.png"],["tot2022-swsh5-93","093/163","Murkrow","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh5-93.png"],["tot2022-swsh6-55","055/198","Gastly","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh6-55.png"],["tot2022-swsh6-56","056/198","Haunter","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh6-56.png"],["tot2022-swsh6-57","057/198","Gengar","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh6-57.png"],["tot2022-swsh6-72","072/198","Hattrem","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh6-72.png"],["tot2022-swsh6-73","073/198","Hatterene","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh6-73.png"],["tot2022-swsh7-49","049/203","Pikachu","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh7-49.png"],["tot2022-swsh7-76","076/203","Pumpkaboo","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh7-76.png"],["tot2022-swsh7-77","077/203","Gourgeist","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh7-77.png"],["tot2022-swsh8-16","016/264","Phantump","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh8-16.png"],["tot2022-swsh9-56","056/172","Mewtwo","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh9-56.png"],["tot2022-swsh9-60","060/172","Duskull","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh9-60.png"],["tot2022-swsh9-61","061/172","Dusclops","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh9-61.png"],["tot2022-swsh9-62","062/172","Dusknoir","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh9-62.png"],["tot2022-swsh10-58","058/189","Misdreavus","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh10-58.png"],["tot2022-swsh10-59","059/189","Mismagius","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh10-59.png"],["tot2022-swsh10-103","103/189","Nickit","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2022/tot2022-swsh10-103.png"]]};
  const TOT_LATER_SET_ROWS=[{"k":"tot2023","n":"Trick or Trade 2023","s":"Scarlet & Violet","d":"2023-09-01","c":[["tot2023-swsh1-89","089/202","Sinistea","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh1-89.png"],["tot2023-swsh1-90","090/202","Polteageist","Rare","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh1-90.png"],["tot2023-swsh2-102","102/192","Galarian Runerigus","Rare","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh2-102.png"],["tot2023-swsh4-19","019/185","Dhelmise","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh4-19.png"],["tot2023-swsh4-69","069/185","Duskull","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh4-69.png"],["tot2023-swsh4-70","070/185","Dusclops","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh4-70.png"],["tot2023-swsh4-71","071/185","Dusknoir","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh4-71.png"],["tot2023-swsh4-95","095/185","Lycanroc","Rare","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh4-95.png"],["tot2023-swsh7-80","080/203","Marshadow","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh7-80.png"],["tot2023-swsh11-16","016/196","Phantump","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh11-16.png"],["tot2023-swsh11-17","017/196","Trevenant","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh11-17.png"],["tot2023-swsh11-24","024/196","Litwick","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh11-24.png"],["tot2023-swsh11-25","025/196","Lampent","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh11-25.png"],["tot2023-swsh11-26","026/196","Chandelure","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh11-26.png"],["tot2023-swsh11-64","064/196","Gastly","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh11-64.png"],["tot2023-swsh11-65","065/196","Haunter","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh11-65.png"],["tot2023-swsh11-66","066/196","Gengar","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh11-66.png"],["tot2023-swsh11-73","073/196","Banette","Rare","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh11-73.png"],["tot2023-swsh11-81","081/196","Spectrier","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh11-81.png"],["tot2023-swsh12-103","103/195","Zubat","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-swsh12-103.png"],["tot2023-sv1-34","034/198","Houndoom","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-sv1-34.png"],["tot2023-sv1-87","087/198","Shuppet","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-sv1-87.png"],["tot2023-sv1-89","089/198","Drifloon","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-sv1-89.png"],["tot2023-sv1-90","090/198","Drifblim","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-sv1-90.png"],["tot2023-sv1-104","104/198","Greavard","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-sv1-104.png"],["tot2023-sv1-106","106/198","Houndstone","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-sv1-106.png"],["tot2023-sv2-62","062/193","Pikachu","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-sv2-62.png"],["tot2023-sv2-88","088/193","Mismagius","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-sv2-88.png"],["tot2023-sv2-97","097/193","Mimikyu","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-sv2-97.png"],["tot2023-sv2-131","131/193","Murkrow","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2023/tot2023-sv2-131.png"]]},{"k":"tot2024","n":"Trick or Trade 2024","s":"Scarlet & Violet","d":"2024-08-30","c":[["tot2024-sv2-12","012/193","Sprigatito","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv2-12.png"],["tot2024-sv2-50","050/193","Quaxly","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv2-50.png"],["tot2024-sv3-130","130/197","Umbreon","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv3-130.png"],["tot2024-sv3-131","131/197","Houndour","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv3-131.png"],["tot2024-sv3-133","133/197","Houndoom","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv3-133.png"],["tot2024-sv3-136","136/197","Darkrai","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv3-136.png"],["tot2024-sv4-23","023/182","Fuecoco","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv4-23.png"],["tot2024-sv4-77","077/182","Pumpkaboo","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv4-77.png"],["tot2024-sv4-78","078/182","Gourgeist","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv4-78.png"],["tot2024-sv4pt5-18","018/091","Pikachu","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv4pt5-18.png"],["tot2024-sv4pt5-37","037/091","Mimikyu","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv4pt5-37.png"],["tot2024-sv4pt5-42","042/091","Greavard","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv4pt5-42.png"],["tot2024-sv4pt5-43","043/091","Houndstone","Rare","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv4pt5-43.png"],["tot2024-sv4pt5-57","057/091","Gengar","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv4pt5-57.png"],["tot2024-sv5-77","077/162","Scream Tail","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv5-77.png"],["tot2024-sv5-78","078/162","Flutter Mane","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv5-78.png"],["tot2024-sv5-102","102/162","Gastly","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv5-102.png"],["tot2024-sv5-103","103/162","Haunter","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv5-103.png"],["tot2024-sv5-139","139/162","Iron Jugulis","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv5-139.png"],["tot2024-sv6-12","012/167","Phantump","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv6-12.png"],["tot2024-sv6-13","013/167","Trevenant","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv6-13.png"],["tot2024-sv6-21","021/167","Poltchageist","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv6-21.png"],["tot2024-sv6-22","022/167","Sinistcha","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv6-22.png"],["tot2024-sv6-24","024/167","Teal Mask Ogerpon","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv6-24.png"],["tot2024-sv6-36","036/167","Litwick","Common","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv6-36.png"],["tot2024-sv6-37","037/167","Lampent","Uncommon","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv6-37.png"],["tot2024-sv6-38","038/167","Chandelure","Rare","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv6-38.png"],["tot2024-sv6-95","095/167","Munkidori","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv6-95.png"],["tot2024-sv6-96","096/167","Fezandipiti","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv6-96.png"],["tot2024-sv6-111","111/167","Okidogi","Rare Holo","https://pub-2cc1ac3ef3b34e2792dd1d0d9eeaf590.r2.dev/cards/v1/low/trick-or-trade/tot2024/tot2024-sv6-111.png"]]}];
  const POP1_SET_ROW={"k":"pop1","n":"POP Series 1","s":"POP","d":"2004-09-01","c":[["pop1-1","1","Blaziken","Rare","https://images.pokemontcg.io/pop1/1.png"],["pop1-2","2","Metagross","Rare","https://images.pokemontcg.io/pop1/2.png"],["pop1-3","3","Rayquaza","Rare","https://images.pokemontcg.io/pop1/3.png"],["pop1-4","4","Sceptile","Rare","https://images.pokemontcg.io/pop1/4.png"],["pop1-5","5","Swampert","Rare","https://images.pokemontcg.io/pop1/5.png"],["pop1-6","6","Beautifly","Uncommon","https://images.pokemontcg.io/pop1/6.png"],["pop1-7","7","Masquerain","Uncommon","https://images.pokemontcg.io/pop1/7.png"],["pop1-8","8","Murkrow","Uncommon","https://images.pokemontcg.io/pop1/8.png"],["pop1-9","9","Pupitar","Uncommon","https://images.pokemontcg.io/pop1/9.png"],["pop1-10","10","Torkoal","Uncommon","https://images.pokemontcg.io/pop1/10.png"],["pop1-11","11","Larvitar","Common","https://images.pokemontcg.io/pop1/11.png"],["pop1-12","12","Minun","Common","https://images.pokemontcg.io/pop1/12.png"],["pop1-13","13","Plusle","Common","https://images.pokemontcg.io/pop1/13.png"],["pop1-14","14","Surskit","Common","https://images.pokemontcg.io/pop1/14.png"],["pop1-15","15","Swellow","Common","https://images.pokemontcg.io/pop1/15.png"],["pop1-16","16","Armaldo ex","Rare","https://images.pokemontcg.io/pop1/16.png"],["pop1-17","17","Tyranitar ex","Rare","https://images.pokemontcg.io/pop1/17.png"]]};
  const POP2_SET_ROW={"k":"pop2","n":"POP Series 2","s":"POP","d":"2005-08-01","c":[["pop2-1","1","Entei","Rare","https://images.pokemontcg.io/pop2/1.png"],["pop2-2","2","Pidgeot","Rare","https://images.pokemontcg.io/pop2/2.png"],["pop2-3","3","Raikou","Rare","https://images.pokemontcg.io/pop2/3.png"],["pop2-4","4","Suicune","Rare","https://images.pokemontcg.io/pop2/4.png"],["pop2-5","5","Tauros","Rare","https://images.pokemontcg.io/pop2/5.png"],["pop2-6","6","Venusaur","Rare","https://images.pokemontcg.io/pop2/6.png"],["pop2-7","7","Ivysaur","Uncommon","https://images.pokemontcg.io/pop2/7.png"],["pop2-8","8","Mr. Briney's Compassion","Uncommon","https://images.pokemontcg.io/pop2/8.png"],["pop2-9","9","Multi Technical Machine 01","Uncommon","https://images.pokemontcg.io/pop2/9.png"],["pop2-10","10","Pokémon Park","Uncommon","https://images.pokemontcg.io/pop2/10.png"],["pop2-11","11","TV Reporter","Uncommon","https://images.pokemontcg.io/pop2/11.png"],["pop2-12","12","Bulbasaur","Common","https://images.pokemontcg.io/pop2/12.png"],["pop2-13","13","Cacnea","Common","https://images.pokemontcg.io/pop2/13.png"],["pop2-14","14","Luvdisc","Common","https://images.pokemontcg.io/pop2/14.png"],["pop2-15","15","Phanpy","Common","https://images.pokemontcg.io/pop2/15.png"],["pop2-16","16","Pikachu","Common","https://images.pokemontcg.io/pop2/16.png"],["pop2-17","17","Celebi ex","Rare","https://images.pokemontcg.io/pop2/17.png"]]};
  const POP3_SET_ROW={"k":"pop3","n":"POP Series 3","s":"POP","d":"2006-04-01","c":[["pop3-1","1","Blastoise","Rare","https://images.pokemontcg.io/pop3/1.png"],["pop3-2","2","Flareon","Rare","https://images.pokemontcg.io/pop3/2.png"],["pop3-3","3","Jolteon","Rare","https://images.pokemontcg.io/pop3/3.png"],["pop3-4","4","Minun","Rare","https://images.pokemontcg.io/pop3/4.png"],["pop3-5","5","Plusle","Rare","https://images.pokemontcg.io/pop3/5.png"],["pop3-6","6","Vaporeon","Rare","https://images.pokemontcg.io/pop3/6.png"],["pop3-7","7","Combusken","Uncommon","https://images.pokemontcg.io/pop3/7.png"],["pop3-8","8","Donphan","Uncommon","https://images.pokemontcg.io/pop3/8.png"],["pop3-9","9","Forretress","Uncommon","https://images.pokemontcg.io/pop3/9.png"],["pop3-10","10","High Pressure System","Uncommon","https://images.pokemontcg.io/pop3/10.png"],["pop3-11","11","Low Pressure System","Uncommon","https://images.pokemontcg.io/pop3/11.png"],["pop3-12","12","Ditto","Common","https://images.pokemontcg.io/pop3/12.png"],["pop3-13","13","Eevee","Common","https://images.pokemontcg.io/pop3/13.png"],["pop3-14","14","Ivysaur","Common","https://images.pokemontcg.io/pop3/14.png"],["pop3-15","15","Marshtomp","Common","https://images.pokemontcg.io/pop3/15.png"],["pop3-16","16","Pichu Bros.","Common","https://images.pokemontcg.io/pop3/16.png"],["pop3-17","17","Ho-Oh ex","Rare","https://images.pokemontcg.io/pop3/17.png"]]};
  const POP4_SET_ROW={"k":"pop4","n":"POP Series 4","s":"POP","d":"2006-08-01","c":[["pop4-1","1","Chimecho δ","Rare","https://images.pokemontcg.io/pop4/1.png"],["pop4-2","2","Deoxys δ","Rare","https://images.pokemontcg.io/pop4/2.png"],["pop4-3","3","Flygon","Rare","https://images.pokemontcg.io/pop4/3.png"],["pop4-4","4","Mew","Rare","https://images.pokemontcg.io/pop4/4.png"],["pop4-5","5","Sceptile","Rare","https://images.pokemontcg.io/pop4/5.png"],["pop4-6","6","Combusken","Uncommon","https://images.pokemontcg.io/pop4/6.png"],["pop4-7","7","Grovyle","Uncommon","https://images.pokemontcg.io/pop4/7.png"],["pop4-8","8","Heal Energy","Uncommon","https://images.pokemontcg.io/pop4/8.png"],["pop4-9","9","Pokémon Fan Club","Uncommon","https://images.pokemontcg.io/pop4/9.png"],["pop4-10","10","Scramble Energy","Uncommon","https://images.pokemontcg.io/pop4/10.png"],["pop4-11","11","Mudkip","Common","https://images.pokemontcg.io/pop4/11.png"],["pop4-12","12","Pidgey","Common","https://images.pokemontcg.io/pop4/12.png"],["pop4-13","13","Pikachu","Common","https://images.pokemontcg.io/pop4/13.png"],["pop4-14","14","Squirtle","Common","https://images.pokemontcg.io/pop4/14.png"],["pop4-15","15","Treecko δ","Common","https://images.pokemontcg.io/pop4/15.png"],["pop4-16","16","Wobbuffet","Common","https://images.pokemontcg.io/pop4/16.png"],["pop4-17","17","Deoxys ex","Rare","https://images.pokemontcg.io/pop4/17.png"]]};
  const POP5_SET_ROW={"k":"pop5","n":"POP Series 5","s":"POP","d":"2007-03-01","c":[["pop5-1","1","Ho-Oh","Rare","https://images.pokemontcg.io/pop5/1.png"],["pop5-2","2","Lugia","Rare","https://images.pokemontcg.io/pop5/2.png"],["pop5-3","3","Mew δ","Rare","https://images.pokemontcg.io/pop5/3.png"],["pop5-4","4","Double Rainbow Energy","Rare","https://images.pokemontcg.io/pop5/4.png"],["pop5-5","5","Charmeleon δ","Uncommon","https://images.pokemontcg.io/pop5/5.png"],["pop5-6","6","Bill's Maintenance","Uncommon","https://images.pokemontcg.io/pop5/6.png"],["pop5-7","7","Rare Candy","Uncommon","https://images.pokemontcg.io/pop5/7.png"],["pop5-8","8","Boost Energy","Uncommon","https://images.pokemontcg.io/pop5/8.png"],["pop5-9","9","δ Rainbow Energy","Uncommon","https://images.pokemontcg.io/pop5/9.png"],["pop5-10","10","Charmander δ","Common","https://images.pokemontcg.io/pop5/10.png"],["pop5-11","11","Meowth δ","Common","https://images.pokemontcg.io/pop5/11.png"],["pop5-12","12","Pikachu","Common","https://images.pokemontcg.io/pop5/12.png"],["pop5-13","13","Pikachu δ","Common","https://images.pokemontcg.io/pop5/13.png"],["pop5-14","14","Pelipper δ","Common","https://images.pokemontcg.io/pop5/14.png"],["pop5-15","15","Zangoose δ","Common","https://images.pokemontcg.io/pop5/15.png"],["pop5-16","16","Espeon ★","Rare","https://images.pokemontcg.io/pop5/16.png"],["pop5-17","17","Umbreon ★","Rare","https://images.pokemontcg.io/pop5/17.png"]]};
  const POP6_SET_ROW={"k":"pop6","n":"POP Series 6","s":"POP","d":"2007-09-01","c":[["pop6-1","1","Bastiodon","Rare","https://images.pokemontcg.io/pop6/1.png"],["pop6-2","2","Lucario","Rare","https://images.pokemontcg.io/pop6/2.png"],["pop6-3","3","Manaphy","Rare","https://images.pokemontcg.io/pop6/3.png"],["pop6-4","4","Pachirisu","Rare","https://images.pokemontcg.io/pop6/4.png"],["pop6-5","5","Rampardos","Rare","https://images.pokemontcg.io/pop6/5.png"],["pop6-6","6","Drifloon","Uncommon","https://images.pokemontcg.io/pop6/6.png"],["pop6-7","7","Gible","Uncommon","https://images.pokemontcg.io/pop6/7.png"],["pop6-8","8","Riolu","Uncommon","https://images.pokemontcg.io/pop6/8.png"],["pop6-9","9","Pikachu","Uncommon","https://images.pokemontcg.io/pop6/9.png"],["pop6-10","10","Staravia","Uncommon","https://images.pokemontcg.io/pop6/10.png"],["pop6-11","11","Bidoof","Common","https://images.pokemontcg.io/pop6/11.png"],["pop6-12","12","Buneary","Common","https://images.pokemontcg.io/pop6/12.png"],["pop6-13","13","Cherubi","Common","https://images.pokemontcg.io/pop6/13.png"],["pop6-14","14","Chimchar","Common","https://images.pokemontcg.io/pop6/14.png"],["pop6-15","15","Piplup","Common","https://images.pokemontcg.io/pop6/15.png"],["pop6-16","16","Starly","Common","https://images.pokemontcg.io/pop6/16.png"],["pop6-17","17","Turtwig","Common","https://images.pokemontcg.io/pop6/17.png"]]};
  const POP7_SET_ROW={"k":"pop7","n":"POP Series 7","s":"POP","d":"2008-03-01","c":[["pop7-1","1","Ampharos","Rare","https://images.pokemontcg.io/pop7/1.png"],["pop7-2","2","Gallade","Rare","https://images.pokemontcg.io/pop7/2.png"],["pop7-3","3","Latias","Rare","https://images.pokemontcg.io/pop7/3.png"],["pop7-4","4","Latios","Rare","https://images.pokemontcg.io/pop7/4.png"],["pop7-5","5","Mothim","Rare","https://images.pokemontcg.io/pop7/5.png"],["pop7-6","6","Delibird","Uncommon","https://images.pokemontcg.io/pop7/6.png"],["pop7-7","7","Flaaffy","Uncommon","https://images.pokemontcg.io/pop7/7.png"],["pop7-8","8","Kirlia","Uncommon","https://images.pokemontcg.io/pop7/8.png"],["pop7-9","9","Stantler","Uncommon","https://images.pokemontcg.io/pop7/9.png"],["pop7-10","10","Wormadam Sandy Cloak","Uncommon","https://images.pokemontcg.io/pop7/10.png"],["pop7-11","11","Burmy Plant Cloak","Common","https://images.pokemontcg.io/pop7/11.png"],["pop7-12","12","Burmy Sandy Cloak","Common","https://images.pokemontcg.io/pop7/12.png"],["pop7-13","13","Corsola","Common","https://images.pokemontcg.io/pop7/13.png"],["pop7-14","14","Mareep","Common","https://images.pokemontcg.io/pop7/14.png"],["pop7-15","15","Ralts","Common","https://images.pokemontcg.io/pop7/15.png"],["pop7-16","16","Sentret","Common","https://images.pokemontcg.io/pop7/16.png"],["pop7-17","17","Spinda","Common","https://images.pokemontcg.io/pop7/17.png"]]};
  const POP8_SET_ROW={"k":"pop8","n":"POP Series 8","s":"POP","d":"2008-09-01","c":[["pop8-1","1","Heatran","Rare","https://images.pokemontcg.io/pop8/1.png"],["pop8-2","2","Lucario","Rare","https://images.pokemontcg.io/pop8/2.png"],["pop8-3","3","Luxray","Rare","https://images.pokemontcg.io/pop8/3.png"],["pop8-4","4","Probopass","Rare","https://images.pokemontcg.io/pop8/4.png"],["pop8-5","5","Yanmega","Rare","https://images.pokemontcg.io/pop8/5.png"],["pop8-6","6","Cherrim","Uncommon","https://images.pokemontcg.io/pop8/6.png"],["pop8-7","7","Carnivine","Uncommon","https://images.pokemontcg.io/pop8/7.png"],["pop8-8","8","Luxio","Uncommon","https://images.pokemontcg.io/pop8/8.png"],["pop8-9","9","Night Maintenance","Uncommon","https://images.pokemontcg.io/pop8/9.png"],["pop8-10","10","Rare Candy","Uncommon","https://images.pokemontcg.io/pop8/10.png"],["pop8-11","11","Roseanne's Research","Uncommon","https://images.pokemontcg.io/pop8/11.png"],["pop8-12","12","Chimchar","Common","https://images.pokemontcg.io/pop8/12.png"],["pop8-13","13","Croagunk","Common","https://images.pokemontcg.io/pop8/13.png"],["pop8-14","14","Happiny","Common","https://images.pokemontcg.io/pop8/14.png"],["pop8-15","15","Piplup","Common","https://images.pokemontcg.io/pop8/15.png"],["pop8-16","16","Riolu","Common","https://images.pokemontcg.io/pop8/16.png"],["pop8-17","17","Turtwig","Common","https://images.pokemontcg.io/pop8/17.png"]]};
  const POP9_SET_ROW={"k":"pop9","n":"POP Series 9","s":"POP","d":"2009-03-01","c":[["pop9-1","1","Garchomp","Rare","https://images.pokemontcg.io/pop9/1.png"],["pop9-2","2","Manaphy","Rare","https://images.pokemontcg.io/pop9/2.png"],["pop9-3","3","Raichu","Rare","https://images.pokemontcg.io/pop9/3.png"],["pop9-4","4","Regigigas","Rare","https://images.pokemontcg.io/pop9/4.png"],["pop9-5","5","Rotom","Rare","https://images.pokemontcg.io/pop9/5.png"],["pop9-6","6","Buizel","Uncommon","https://images.pokemontcg.io/pop9/6.png"],["pop9-7","7","Croagunk","Uncommon","https://images.pokemontcg.io/pop9/7.png"],["pop9-8","8","Gabite","Uncommon","https://images.pokemontcg.io/pop9/8.png"],["pop9-9","9","Lopunny","Uncommon","https://images.pokemontcg.io/pop9/9.png"],["pop9-10","10","Pachirisu","Uncommon","https://images.pokemontcg.io/pop9/10.png"],["pop9-11","11","Pichu","Uncommon","https://images.pokemontcg.io/pop9/11.png"],["pop9-12","12","Buneary","Common","https://images.pokemontcg.io/pop9/12.png"],["pop9-13","13","Chimchar","Common","https://images.pokemontcg.io/pop9/13.png"],["pop9-14","14","Gible","Common","https://images.pokemontcg.io/pop9/14.png"],["pop9-15","15","Pikachu","Common","https://images.pokemontcg.io/pop9/15.png"],["pop9-16","16","Piplup","Common","https://images.pokemontcg.io/pop9/16.png"],["pop9-17","17","Turtwig","Common","https://images.pokemontcg.io/pop9/17.png"]]};
  const RUMBLE_SET_ROW={"k":"ru1","n":"Pokémon Rumble","s":"Special","d":"2009-12-02","c":[["ru1-1","1","Venusaur","Promo","https://images.pokemontcg.io/ru1/1.png"],["ru1-2","2","Cherrim","Promo","https://images.pokemontcg.io/ru1/2.png"],["ru1-3","3","Ninetales","Promo","https://images.pokemontcg.io/ru1/3.png"],["ru1-4","4","Heatran","Promo","https://images.pokemontcg.io/ru1/4.png"],["ru1-5","5","Starmie","Promo","https://images.pokemontcg.io/ru1/5.png"],["ru1-6","6","Gyarados","Promo","https://images.pokemontcg.io/ru1/6.png"],["ru1-7","7","Pikachu","Promo","https://images.pokemontcg.io/ru1/7.png"],["ru1-8","8","Zapdos","Promo","https://images.pokemontcg.io/ru1/8.png"],["ru1-9","9","Mewtwo","Promo","https://images.pokemontcg.io/ru1/9.png"],["ru1-10","10","Mew","Promo","https://images.pokemontcg.io/ru1/10.png"],["ru1-11","11","Diglett","Promo","https://images.pokemontcg.io/ru1/11.png"],["ru1-12","12","Lucario","Promo","https://images.pokemontcg.io/ru1/12.png"],["ru1-13","13","Skuntank","Promo","https://images.pokemontcg.io/ru1/13.png"],["ru1-14","14","Bastiodon","Promo","https://images.pokemontcg.io/ru1/14.png"],["ru1-15","15","Rattata","Promo","https://images.pokemontcg.io/ru1/15.png"],["ru1-16","16","Bibarel","Promo","https://images.pokemontcg.io/ru1/16.png"]]};
  const CLV_SET_ROW={"k":"clv","n":"Pokémon TCG Classic - Venusaur","s":"Special","d":"2023-11-16","c":[["clv-1","1","Bulbasaur","Promo","https://images.pokemoncard.io/images/clv/clv-1.png"],["clv-2","2","Ivysaur","Promo","https://images.pokemoncard.io/images/clv/clv-2.png"],["clv-3","3","Venusaur","Promo","https://images.pokemoncard.io/images/clv/clv-3.png"],["clv-4","4","Paras","Promo","https://images.pokemoncard.io/images/clv/clv-4.png"],["clv-5","5","Parasect","Promo","https://images.pokemoncard.io/images/clv/clv-5.png"],["clv-6","6","Scyther","Promo","https://images.pokemoncard.io/images/clv/clv-6.png"],["clv-7","7","Pinsir","Promo","https://images.pokemoncard.io/images/clv/clv-7.png"],["clv-8","8","Sandshrew","Promo","https://images.pokemoncard.io/images/clv/clv-8.png"],["clv-9","9","Sandslash","Promo","https://images.pokemoncard.io/images/clv/clv-9.png"],["clv-10","10","Onix","Promo","https://images.pokemoncard.io/images/clv/clv-10.png"],["clv-11","11","Hitmonlee","Promo","https://images.pokemoncard.io/images/clv/clv-11.png"],["clv-12","12","Hitmonchan","Promo","https://images.pokemoncard.io/images/clv/clv-12.png"],["clv-13","13","Doduo","Promo","https://images.pokemoncard.io/images/clv/clv-13.png"],["clv-14","14","Dodrio","Promo","https://www.tcgmartlondon.com/wp-content/uploads/CLV-14-of-34-Dodrio-A.webp"],["clv-15","15","Chansey","Promo","https://images.pokemoncard.io/images/clv/clv-15.png"],["clv-16","16","Snorlax","Promo","https://images.pokemoncard.io/images/clv/clv-16.png"],["clv-17","17","Lugia ex","Promo","https://images.pokemoncard.io/images/clv/clv-17.png"],["clv-18","18","Bill","Promo","https://images.pokemoncard.io/images/clv/clv-18.png"],["clv-19","19","Boss's Orders","Promo","https://images.pokemoncard.io/images/clv/clv-19.png"],["clv-20","20","Computer Search","Promo","https://images.pokemoncard.io/images/clv/clv-20.png"],["clv-21","21","Poké Ball","Promo","https://images.pokemoncard.io/images/clv/clv-21.png"],["clv-22","22","Pokémon Fan Club","Promo","https://images.pokemoncard.io/images/clv/clv-22.png"],["clv-23","23","Pokémon Nurse","Promo","https://images.pokemoncard.io/images/clv/clv-23.png"],["clv-24","24","Professor Oak","Promo","https://images.pokemoncard.io/images/clv/clv-24.png"],["clv-25","25","Rare Candy","Promo","https://images.pokemoncard.io/images/clv/clv-25.png"],["clv-26","26","Rocket's Admin.","Promo","https://images.pokemoncard.io/images/clv/clv-26.png"],["clv-27","27","Sun Seed","Promo","https://www.tcgmartlondon.com/wp-content/uploads/CLV-27-of-34-Sun-Seed-A.webp"],["clv-28","28","Super Rod","Promo","https://images.pokemoncard.io/images/clv/clv-28.png"],["clv-29","29","Switch","Promo","https://images.pokemoncard.io/images/clv/clv-29.png"],["clv-30","30","Ultra Ball","Promo","https://images.pokemoncard.io/images/clv/clv-30.png"],["clv-31","31","VS Seeker","Promo","https://images.pokemoncard.io/images/clv/clv-31.png"],["clv-32","32","Double Colorless Energy","Promo","https://images.pokemoncard.io/images/clv/clv-32.png"],["clv-33","33","Grass Energy","Promo","https://images.pokemoncard.io/images/clv/clv-33.png"],["clv-34","34","Fighting Energy","Promo","https://images.pokemoncard.io/images/clv/clv-34.png"]]};
  const CLC_SET_ROW={"k":"clc","n":"Pokémon TCG Classic - Charizard","s":"Special","d":"2023-11-16","c":[["clc-1","1","Charmander","Promo","https://images.pokemoncard.io/images/clc/clc-1.png"],["clc-2","2","Charmeleon","Promo","https://images.pokemoncard.io/images/clc/clc-2.png"],["clc-3","3","Charizard","Promo","https://images.pokemoncard.io/images/clc/clc-3.png"],["clc-4","4","Ponyta","Promo","https://images.pokemoncard.io/images/clc/clc-4.png"],["clc-5","5","Rapidash","Promo","https://images.pokemoncard.io/images/clc/clc-5.png"],["clc-6","6","Magmar","Promo","https://images.pokemoncard.io/images/clc/clc-6.png"],["clc-7","7","Ho-Oh ex","Promo","https://images.pokemoncard.io/images/clc/clc-7.png"],["clc-8","8","Pikachu","Promo","https://images.pokemoncard.io/images/clc/clc-8.png"],["clc-9","9","Raichu","Promo","https://images.pokemoncard.io/images/clc/clc-9.png"],["clc-10","10","Voltorb","Promo","https://images.pokemoncard.io/images/clc/clc-10.png"],["clc-11","11","Electrode","Promo","https://images.pokemoncard.io/images/clc/clc-11.png"],["clc-12","12","Zapdos","Promo","https://images.pokemoncard.io/images/clc/clc-12.png"],["clc-13","13","Clefairy","Promo","https://images.pokemoncard.io/images/clc/clc-13.png"],["clc-14","14","Clefable","Promo","https://images.pokemoncard.io/images/clc/clc-14.png"],["clc-15","15","Dunsparce","Promo","https://images.pokemoncard.io/images/clc/clc-15.png"],["clc-16","16","Stantler","Promo","https://images.pokemoncard.io/images/clc/clc-16.png"],["clc-17","17","Miltank","Promo","https://images.pokemoncard.io/images/clc/clc-17.png"],["clc-18","18","Bill","Promo","https://images.pokemoncard.io/images/clc/clc-18.png"],["clc-19","19","Boss's Orders","Promo","https://images.pokemoncard.io/images/clc/clc-19.png"],["clc-20","20","Computer Search","Promo","https://images.pokemoncard.io/images/clc/clc-20.png"],["clc-21","21","Poké Ball","Promo","https://images.pokemoncard.io/images/clc/clc-21.png"],["clc-22","22","Pokémon Fan Club","Promo","https://images.pokemoncard.io/images/clc/clc-22.png"],["clc-23","23","Professor Oak","Promo","https://images.pokemoncard.io/images/clc/clc-23.png"],["clc-24","24","Rare Candy","Promo","https://images.pokemoncard.io/images/clc/clc-24.png"],["clc-25","25","Rocket's Admin.","Promo","https://images.pokemoncard.io/images/clc/clc-25.png"],["clc-26","26","Scorching Charcoal","Promo","https://images.pokemoncard.io/images/clc/clc-26.png"],["clc-27","27","Super Rod","Promo","https://images.pokemoncard.io/images/clc/clc-27.png"],["clc-28","28","Super Scoop Up","Promo","https://images.pokemoncard.io/images/clc/clc-28.png"],["clc-29","29","Switch","Promo","https://images.pokemoncard.io/images/clc/clc-29.png"],["clc-30","30","Ultra Ball","Promo","https://images.pokemoncard.io/images/clc/clc-30.png"],["clc-31","31","VS Seeker","Promo","https://images.pokemoncard.io/images/clc/clc-31.png"],["clc-32","32","Double Colorless Energy","Promo","https://images.pokemoncard.io/images/clc/clc-32.png"],["clc-33","33","Fire Energy","Promo","https://images.pokemoncard.io/images/clc/clc-33.png"],["clc-34","34","Lightning Energy","Promo","https://images.pokemoncard.io/images/clc/clc-34.png"]]};
  function validIndex(index){return !!(index&&Array.isArray(index.sets)&&index.sets.length&&Number(index.schema||0)>=1);}
  // Delta Reign shipped after the last full external index snapshot. Keep this
  // 141-card bundle available even while offline, or if the remote index is stale.
  function withBundledDeltaReign(index){
    const mep=index?.sets?.find(row=>String(row?.k||row?.key||"").toLowerCase()==="mebsp");
    if(mep){
      const existing=setCards(mep), numbers=new Set(existing.map(row=>normalizeNumber(recordFields(row).number)));
      const added=MEP_OVERLAY_ROWS.filter(row=>!numbers.has(normalizeNumber(row[1])));
      if(added.length){
        const replacement={...mep,c:[...existing,...added].sort((a,b)=>Number(recordFields(a).number)-Number(recordFields(b).number))};
        index={...index,sets:index.sets.map(row=>row===mep?replacement:row),card_count:Number(index.card_count||0)+added.length};
      }
    }
    const svp=index?.sets?.find(row=>String(row?.k||row?.key||"")==="svbsp");
    if(svp&&Array.isArray(svp.c)&&!svp.c.some(row=>String(row?.[1])==="225")){
      const replacement={...svp,c:[...svp.c,["svbsp-225","225","Pikachu","Promo","https://images.dexli.st/en/svp-225-71433a5af7/low.webp"]]};
      index={...index,sets:index.sets.map(row=>row===svp?replacement:row),card_count:Number(index.card_count||0)+1};
    }
    const previous=index&&typeof index==='object'?index:{schema:1,sets:[]};
    const existingSets=Array.isArray(previous.sets)?previous.sets:[];
    const totSets=existingSets.filter(row=>!['tot2022','tot22','tt22','tot2023','tot23','tt23','tot2024','tot24','tt24'].includes(setKey(row).toLowerCase())&&!['trick or trade 2022','trick or trade 2023','trick or trade 2024'].includes(normalizeName(setName(row))));
    const merged=[...totSets.filter(row=>!['pop1','pop2','pop3','pop4','pop5','pop6','pop7','pop8','pop9','ru1','clv','clc'].includes(setKey(row).toLowerCase())&&!['pop series 1','pop series 2','pop series 3','pop series 4','pop series 5','pop series 6','pop series 7','pop series 8','pop series 9','pokemon rumble','pokemon tcg classic venusaur','pokemon tcg classic charizard'].includes(normalizeName(setName(row)))),TOT22_SET_ROW,...TOT_LATER_SET_ROWS,POP1_SET_ROW,POP2_SET_ROW,POP3_SET_ROW,POP4_SET_ROW,POP5_SET_ROW,POP6_SET_ROW,POP7_SET_ROW,POP8_SET_ROW,POP9_SET_ROW,RUMBLE_SET_ROW,CLV_SET_ROW,CLC_SET_ROW];
    index={...previous,schema:Math.max(1,Number(previous.schema)||1),sets:merged,set_count:merged.length,card_count:merged.reduce((sum,row)=>sum+setCards(row).length,0)};
    const special=window.LuckyDexDeltaReignArtV069154?.setRow;
    if(!special)return index;
    const old=index&&typeof index==='object'?index:{schema:1,sets:[]};
    const others=(Array.isArray(old.sets)?old.sets:[]).filter(row=>!['me6','me06','dlr'].includes(String(row?.k||row?.key||'').toLowerCase())&&normalizeName(row?.n||row?.name)!=='delta reign');
    const sets=[...others,special];
    return {...old,schema:Math.max(1,Number(old.schema)||1),sets,set_count:sets.length,card_count:sets.reduce((sum,row)=>sum+(Array.isArray(row.c)?row.c.length:Array.isArray(row.cards)?row.cards.length:0),0)};
  }
  async function getIndex(options={}){
    const force=!!options.force;
    if(indexCache&&!force)return indexCache;
    if(indexPromise&&!force)return indexPromise;
    indexPromise=(async()=>{
      let cached=await dbGet();if(!validIndex(cached))cached=null;
      if(navigator.onLine===false){indexCache=withBundledDeltaReign(cached);return indexCache;}
      try{
        const response=await fetch(endpoint().indexUrl,{cache:'no-store'});
        if(!response.ok)throw new Error(`card-art index ${response.status}`);
        const index=await response.json();if(!validIndex(index))throw new Error('invalid card-art index');
        indexCache=withBundledDeltaReign(index);dbPut(index);return indexCache;
      }catch(error){
        console.warn('[LuckyDexCardArt] exact index unavailable; retaining safe legacy fallback',error);
        indexCache=withBundledDeltaReign(cached);return indexCache;
      }finally{indexPromise=null;}
    })();
    return indexPromise;
  }
  function setKey(row){return String(row?.k||row?.key||row?.code||'').trim();}
  function setName(row){return String(row?.n||row?.name||row?.code||setKey(row));}
  const MONTHS_V03515=Object.freeze({jan:0,january:0,feb:1,february:1,mar:2,march:2,apr:3,april:3,may:4,jun:5,june:5,jul:6,july:6,aug:7,august:7,sep:8,september:8,oct:9,october:9,nov:10,november:10,dec:11,december:11});
  function normalizedSetDateV03515(value){
    const raw=String(value||'').trim();if(!raw)return '';
    let y,m,d,hit=raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if(hit){y=Number(hit[1]);m=Number(hit[2])-1;d=Number(hit[3]);}
    else{hit=raw.match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);if(!hit)return raw;m=MONTHS_V03515[hit[1].toLowerCase()];d=Number(hit[2]);y=Number(hit[3]);if(m===undefined)return raw;}
    const n=Date.UTC(y,m,d),check=new Date(n);
    if(check.getUTCFullYear()!==y||check.getUTCMonth()!==m||check.getUTCDate()!==d)return raw;
    return check.toISOString().slice(0,10);
  }
  function setDate(row){return normalizedSetDateV03515(row?.d||row?.release_date||'');}
  function setSeries(row){return String(row?.s||row?.series||'');}
  function setCards(row){return Array.isArray(row?.c)?row.c:Array.isArray(row?.cards)?row.cards:[];}
  function appSet(row,catalogOrder=0){
    const key=setKey(row),cards=setCards(row),total=cards.length||Number(row?.total||row?.downloaded||0)||0;
    return {id:`library:${key}`,name:setName(row),releaseDate:setDate(row),cardCount:{total,official:total},cards:[],_libraryKey:key,_libraryCode:key,_librarySeries:setSeries(row),_libraryNative:true,_source:'library-index-v1',_catalogOrder:Number(catalogOrder)||0};
  }
  // Region-specific artwork ZIPs are hosted on the existing GitHub Release.
  // Their manifest is the collection identity authority until the author supplies
  // a final card spreadsheet; no unverified gameplay text is invented.
  const LENTAL_SETS=Object.freeze([
    ['SNAPFLORIO','New Pokémon Snap — Florio Nature Park',123],
    ['SNAPFOUNJA','New Pokémon Snap — Founja Jungle',86],
    /* Blushing Beach is unfinished, intentionally excluded from the catalogue. */
  ].map(([key,name,total])=>Object.freeze({id:`library:${key}`,name,
    releaseDate:'',cardCount:{total,official:total},cards:[],
    _libraryKey:key,_libraryCode:key,_librarySeries:'New Pokémon Snap',
    _libraryNative:true,_lentalSet:true,
    _libraryAssetName:key==='SNAPFLORIO'?'luckydex-set-SNAPFLORIO-v2.zip':`luckydex-set-${key}-v1.zip`,
    _libraryAssetSha256:key==='SNAPFLORIO'?'7ce3a624a909f2847e3ed5fa16e1853e7283570e13cc4f9dfd9ba85f4a28b1f2':''})));
  async function catalog(options={}){
    const index=await getIndex(options);
    const official=validIndex(index)?index.sets.map((row,indexOrder)=>({row,indexOrder})).filter(item=>setKey(item.row)&&setCards(item.row).length).map(item=>appSet(item.row,item.indexOrder)):[];
    return [...LENTAL_SETS,...official];
  }
  function findIndexSet(index,key){return index?.sets?.find(row=>setKey(row)===String(key||''))||null;}
  function normalizeSetIdentity(value=''){return normalizeName(value);}
  function findExactIndexSetForCard(index,card=null,set=null){
    if(!validIndex(index))return null;
    const explicit=String(card?._librarySetKey||set?._libraryKey||'').trim();
    if(explicit)return findIndexSet(index,explicit);
    const ids=[card?.set?.id,card?.setId,set?.id].map(v=>String(v||'').replace(/^library:/i,'').trim()).filter(Boolean);
    const idHits=index.sets.filter(row=>ids.some(id=>setKey(row).toLowerCase()===id.toLowerCase()));
    if(idHits.length===1)return idHits[0];
    if(idHits.length>1)return null;
    const names=[card?.set?.name,card?.setName,set?.name].map(normalizeSetIdentity).filter(Boolean);
    const nameHits=index.sets.filter(row=>names.includes(normalizeSetIdentity(setName(row))));
    const unique=[];for(const row of nameHits)if(!unique.includes(row))unique.push(row);
    return unique.length===1?unique[0]:null;
  }
  function localPath(key,file){
    const encodedKey=encodeURIComponent(String(key||''));
    const encodedFile=String(file||'').split('/').filter(Boolean).map(encodeURIComponent).join('/');
    return `https://luckydex.local/card-art/${encodedKey}/${encodedFile}`;
  }
  function isLocalUrl(url){return /^https:\/\/luckydex\.local\/card-art\//i.test(String(url||''));}
  function nativeAvailable(){return !!(window.Android&&typeof Android.getCardArtSetManifest==='function');}
  function isInstalled(key){
    if(!key||!nativeAvailable()||typeof Android.hasCardArtSet!=='function')return false;
    try{return !!Android.hasCardArtSet(String(key));}catch(_){return false;}
  }
  function installedManifest(key){
    if(!isInstalled(key))return null;
    try{const raw=Android.getCardArtSetManifest(String(key));return raw?JSON.parse(raw):null;}catch(_){return null;}
  }
  function recordFields(record){
    if(Array.isArray(record))return {id:String(record[0]||''),number:String(record[1]??''),name:String(record[2]||''),rarity:String(record[3]||'Unknown'),url:String(record[4]||''),file:'',variant:String(record[5]||'')};
    // card-art-index schema 1 has existed in both verbose and compact object
    // forms. Set rows already accept k/n/s/d/c; card rows must likewise accept
    // the live compact keys or every card hydrates as an anonymous blank row.
    const compactName=record?.name??record?.title??record?.t;
    const compactNumber=record?.number??record?.printed_number??record?.deck_position??record?.p??record?.no??record?.num??(compactName!=null?record?.n:undefined);
    const compactDisplayName=compactName??record?.n;
    return {
      id:String(record?.id??record?.i??record?.card_id??''),
      number:String(compactNumber??''),
      name:String(compactDisplayName??''),
      rarity:String(record?.rarity??record?.r??'Unknown'),
      url:String(record?.url??record?.source_url??record?.u??record?.image??record?.img??record?.a??''),
      file:String(record?.file??record?.f??''),
      variant:String(record?.variant??record?.v??'')
    };
  }
  function cardFromIndexRecord(record,set){
    const c=recordFields(record),key=set._libraryKey;
    const rarity=set?._lentalSet===true?(window.LuckyDexClassicTCGLental?.cardById(c.id)?.rarity||'Unknown'):(window.LuckyDexCardRarity?.normalizedPrintedRarity?.({rarity:c.rarity,localId:c.number,number:c.number,setId:set.id,setName:set.name},set)||c.rarity||'Unknown');
    return {id:c.id||`${key}-${c.number}`,name:c.name||'Unknown card',localId:c.number,number:c.number,rarity,image:c.url,set:{id:set.id,name:set.name,releaseDate:set.releaseDate,cardCount:{total:set.cardCount?.total||0}},setId:set.id,setName:set.name,source:'tcg',_libraryNative:true,_librarySetKey:key,_libraryCanonicalId:c.id,_libraryExactRemote:true,_libraryVariant:c.variant,_artIdentityVerified:true,_artSource:'luckydex-index-v1'};
  }
  function cardFromInstalledRecord(record,set){
    const c=recordFields(record),key=set._libraryKey,file=record?.file||c.file||'';
    const card=cardFromIndexRecord(record,set);
    if(key==='SNAPFLORIO'){
      const number=Number(card.number),illumina=new Set([4,6,10,16,23,25,28,30,32,34,37,39,40,48,55,57,59,60,70,71,75,80,85,91,94,97,99,100]);
      if(number===12)card.name='Heracross ex';
      else if(number===64)card.name='Torterra VSTAR';
      else if(number===55)card.name='Illumina Florges VSTAR';
      else if(number===49)card.name='Pichu&Grookey GX';
      else if(number===72)card.name='Pidgeot&Magikarp GX';
      else if(number===29)card.name='Shaymin Prism Star';
      else if(number===119)card.name="Pichu & Scorbunny's Surprise!";
      else if(illumina.has(number)&&!/^Illumina\s/i.test(card.name))card.name='Illumina '+card.name;
    }
    card.image=localPath(key,file);card._libraryExactRemote=false;card._artSource='luckydex-library-pack-v1';return card;
  }
  async function hydrateSet(set){
    if(!set?._libraryKey)return set;
    // Snap artwork is deliberately not bundled or reachable through remote
    // individual card URLs: the existing Android installer fetches the ZIP.
    if(set._lentalSet){
      if(!isInstalled(set._libraryKey))await ensureInstalled(set);
      else if(set._libraryKey==='SNAPFLORIO'&&Number(installedManifest(set._libraryKey)?.artRevision||0)<2){
        // Native installer atomically replaces the existing folder AFTER ZIP validation.
        await ensureInstalled(set,null,true);
      }
    }
    const manifest=installedManifest(set._libraryKey);
    if(manifest?.cards?.length){
      const cards=manifest.cards.filter(row=>row?.id&&row?.file).map(row=>cardFromInstalledRecord(row,set));
      // An older installed Mega promo ZIP must not hide the newly indexed promo prints.
      if(String(set._libraryKey).toLowerCase()==='mebsp'){
        const numbers=new Set(cards.map(card=>normalizeNumber(card.number)));
        for(const record of MEP_OVERLAY_ROWS)if(!numbers.has(normalizeNumber(record[1])))cards.push(cardFromIndexRecord(record,set));
        cards.sort((a,b)=>Number(a.number)-Number(b.number));
      }
      const total=cards.length;return {...set,cards,cardCount:{total,official:total},_libraryInstalled:true};
    }
    const index=await getIndex();const row=findIndexSet(index,set._libraryKey);if(!row)throw new Error('exact card index is unavailable for this set');
    const cards=setCards(row).map(record=>cardFromIndexRecord(record,set)).filter(card=>card.id&&card.name&&card.image);
    if(!cards.length)throw new Error('exact card index has no artwork for this set');
    const total=cards.length;return {...set,cards,cardCount:{total,official:total},_libraryInstalled:false};
  }
  async function prepareSet(set,signal=null){
    if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
    const hydrated=await hydrateSet(set);
    if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
    return hydrated;
  }
  async function exactRecordFor(card,set=null){
    const index=await getIndex();const row=findExactIndexSetForCard(index,card,set);if(!row)return null;
    const key=setKey(row),wantedId=String(card?._libraryCanonicalId||'');
    const wantedNumber=normalizeNumber(card?.localId??card?.number??''),wantedName=normalizeName(card?.name||'');
    let hit=null;
    for(const record of setCards(row)){
      const c=recordFields(record),idMatch=!!(wantedId&&c.id===wantedId),nameMatch=!wantedName||normalizeName(c.name)===wantedName,numberMatch=!!(wantedNumber&&normalizeNumber(c.number)===wantedNumber);
      if((idMatch&&nameMatch)||(wantedNumber&&wantedName&&numberMatch&&nameMatch)){
        if(hit)return null;hit={...c,_setKey:key};
      }
    }
    return hit;
  }
  async function resolveLocal(card,set=null){
    if(!card)return '';
    const hit=await exactRecordFor(card,set);
    const key=String(card?._librarySetKey||set?._libraryKey||hit?._setKey||'');
    if(!key)return '';
    if(isInstalled(key)){
      if(card?._libraryCanonicalId&&card?.image&&isLocalUrl(card.image))return card.image;
      if(nativeAvailable()&&typeof Android.lookupCardArt==='function'){
        try{
          const local=String(Android.lookupCardArt(key,String(card?._libraryCanonicalId||hit?.id||''),String(card?.localId??card?.number??hit?.number??''),String(card?.name||hit?.name||''))||'');
          if(local){card._libraryNative=true;card._librarySetKey=key;if(hit?.id)card._libraryCanonicalId=hit.id;card._artIdentityVerified=true;card._artSource='luckydex-library-pack-v1';return local;}
        }catch(_){ }
      }
    }
    if(hit?.url&&/^delta-reign-cards\//i.test(hit.url)){
      card._libraryNative=true;card._librarySetKey=key;card._libraryCanonicalId=hit.id;
      card._artIdentityVerified=true;card._artSource='luckydex-delta-reign-bundled';
      return hit.url;
    }
    if(navigator.onLine===false||!hit?.url)return '';
    card._libraryNative=true;card._librarySetKey=key;card._libraryCanonicalId=hit.id;card._artIdentityVerified=true;card._artSource='luckydex-index-v1';
    return hit.url;
  }

  // Optional future full-set ZIP installer. It is deliberately not automatic:
  // the current draft Release stays private while the app uses exact original
  // source URLs from the index. If a public/private authenticated asset host is
  // configured later, the same native installer can provide complete offline sets.
  function installAssetUrl(set){const ep=endpoint(),asset=set?._libraryAssetName||`luckydex-set-${set?._libraryKey}-v1.zip`;const base=set?._lentalSet?'https://github.com/FlintFireforge116/lucky-dex/releases/download/luckydex-lental-v1':ep.assetBase;return `${base}/${encodeURIComponent(asset)}`;}
  function ensureInstalled(set,signal=null,force=false){
    if(!set?._libraryKey)return Promise.reject(new Error('not a LuckyDex library set'));
    if(isInstalled(set._libraryKey)&&!force)return Promise.resolve(true);
    if(!nativeAvailable()||typeof Android.installCardArtPack!=='function')return Promise.reject(new Error('native card-art installer unavailable'));
    const token=`art-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const base=new Promise((resolve,reject)=>{pending.set(token,{resolve,reject});try{Android.installCardArtPack(String(set._libraryKey),installAssetUrl(set),String(set._libraryAssetSha256||''),token);}catch(error){pending.delete(token);reject(error);}});
    if(!signal)return base;
    return new Promise((resolve,reject)=>{const abort=()=>{cleanup();reject(new DOMException('Cancelled','AbortError'));},cleanup=()=>signal.removeEventListener('abort',abort);if(signal.aborted)return abort();signal.addEventListener('abort',abort,{once:true});base.then(v=>{cleanup();resolve(v);},e=>{cleanup();reject(e);});});
  }
  function _nativeInstallComplete(token,payload){const job=pending.get(token);if(!job)return;pending.delete(token);let result={ok:false,error:'unknown installer result'};try{result=JSON.parse(payload||'{}');}catch(_){ }if(result.ok)job.resolve(result);else job.reject(new Error(result.error||'card-art pack install failed'));}
  function configure(values={}){const current=endpoint(),next={repo:values.repo||current.repo,tag:values.tag||current.tag,indexUrl:values.indexUrl||current.indexUrl,assetBase:values.assetBase||current.assetBase};try{localStorage.setItem(ENDPOINT_KEY,JSON.stringify(next));}catch(_){ }indexCache=null;indexPromise=null;return next;}
  async function status(){const index=await getIndex();return {endpoint:endpoint(),indexCached:!!index,setCount:Number(index?.sets?.length||0),cardCount:Number(index?.card_count||0),native:nativeAvailable()};}

  window.LuckyDexCardArt={catalog,getIndex,isInstalled,prepareSet,resolveLocal,isLocalUrl,localPath,ensureInstalled,configure,status,_nativeInstallComplete,_recordFields:recordFields,releaseTag:DEFAULT_TAG,repo:DEFAULT_REPO};
})();
