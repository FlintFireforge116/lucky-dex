// Shared, opt-in Classic30 challenge restrictions. Never replaces core legality.
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./tcg-classic-battle-data.js'):root.LuckyDexClassicTCGBattleData);
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.LuckyDexClassicTCGRulesets=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(classic){
 'use strict';
 const TYPES=['Grass','Fire','Water','Lightning','Psychic','Fighting','Darkness','Metal','Fairy','Dragon','Colorless'];
 const STAGES=['Basic','Stage 1','Stage 2','Baby','Level-Up','LEGEND','Restored','BREAK','VMAX','VSTAR','V-UNION'];
 const KINDS=['pokemon','trainer','energy'];
 const MECHANICS=['ex','GX','V','VMAX','VSTAR','V-UNION','Mega','Tag Team','Radiant','Prism Star','Star','Level-Up','BREAK','LEGEND','Rule Box'];
 const SETS=new Set(classic.SETS.map(s=>s.id));
 // Era means the catalogue's exact series, not a Pokémon's debut generation.
 const ERAS=new Set(classic.SETS.map(s=>s.series));
 const SET_ERAS=new Map(classic.SETS.map(s=>[s.id,s.series]));
 const ZONE_TYPES=new Set(Object.keys(classic.ENERGY_CODE).filter(t=>t!=='Colorless'));
 // English species names / debut generations from docs/adventure/data-sources/
 // pokemon_species.csv and pokemon_species_names.csv (language 9).
 const SPECIES_BY_GENERATION={"1":["Abra","Aerodactyl","Alakazam","Arbok","Arcanine","Articuno","Beedrill","Bellsprout","Blastoise","Bulbasaur","Butterfree","Caterpie","Chansey","Charizard","Charmander","Charmeleon","Clefable","Clefairy","Cloyster","Cubone","Dewgong","Diglett","Ditto","Dodrio","Doduo","Dragonair","Dragonite","Dratini","Drowzee","Dugtrio","Eevee","Ekans","Electabuzz","Electrode","Exeggcute","Exeggutor","Farfetch’d","Fearow","Flareon","Gastly","Gengar","Geodude","Gloom","Golbat","Goldeen","Golduck","Golem","Graveler","Grimer","Growlithe","Gyarados","Haunter","Hitmonchan","Hitmonlee","Horsea","Hypno","Ivysaur","Jigglypuff","Jolteon","Jynx","Kabuto","Kabutops","Kadabra","Kakuna","Kangaskhan","Kingler","Koffing","Krabby","Lapras","Lickitung","Machamp","Machoke","Machop","Magikarp","Magmar","Magnemite","Magneton","Mankey","Marowak","Meowth","Metapod","Mew","Mewtwo","Moltres","Mr. Mime","Muk","Nidoking","Nidoqueen","Nidoran♀","Nidoran♂","Nidorina","Nidorino","Ninetales","Oddish","Omanyte","Omastar","Onix","Paras","Parasect","Persian","Pidgeot","Pidgeotto","Pidgey","Pikachu","Pinsir","Poliwag","Poliwhirl","Poliwrath","Ponyta","Porygon","Primeape","Psyduck","Raichu","Rapidash","Raticate","Rattata","Rhydon","Rhyhorn","Sandshrew","Sandslash","Scyther","Seadra","Seaking","Seel","Shellder","Slowbro","Slowpoke","Snorlax","Spearow","Squirtle","Starmie","Staryu","Tangela","Tauros","Tentacool","Tentacruel","Vaporeon","Venomoth","Venonat","Venusaur","Victreebel","Vileplume","Voltorb","Vulpix","Wartortle","Weedle","Weepinbell","Weezing","Wigglytuff","Zapdos","Zubat"],"2":["Aipom","Ampharos","Ariados","Azumarill","Bayleef","Bellossom","Blissey","Celebi","Chikorita","Chinchou","Cleffa","Corsola","Crobat","Croconaw","Cyndaquil","Delibird","Donphan","Dunsparce","Elekid","Entei","Espeon","Feraligatr","Flaaffy","Forretress","Furret","Girafarig","Gligar","Granbull","Heracross","Hitmontop","Ho-Oh","Hoothoot","Hoppip","Houndoom","Houndour","Igglybuff","Jumpluff","Kingdra","Lanturn","Larvitar","Ledian","Ledyba","Lugia","Magby","Magcargo","Mantine","Mareep","Marill","Meganium","Miltank","Misdreavus","Murkrow","Natu","Noctowl","Octillery","Phanpy","Pichu","Piloswine","Pineco","Politoed","Porygon2","Pupitar","Quagsire","Quilava","Qwilfish","Raikou","Remoraid","Scizor","Sentret","Shuckle","Skarmory","Skiploom","Slowking","Slugma","Smeargle","Smoochum","Sneasel","Snubbull","Spinarak","Stantler","Steelix","Sudowoodo","Suicune","Sunflora","Sunkern","Swinub","Teddiursa","Togepi","Togetic","Totodile","Typhlosion","Tyranitar","Tyrogue","Umbreon","Unown","Ursaring","Wobbuffet","Wooper","Xatu","Yanma"],"3":["Absol","Aggron","Altaria","Anorith","Armaldo","Aron","Azurill","Bagon","Baltoy","Banette","Barboach","Beautifly","Beldum","Blaziken","Breloom","Cacnea","Cacturne","Camerupt","Carvanha","Cascoon","Castform","Chimecho","Clamperl","Claydol","Combusken","Corphish","Cradily","Crawdaunt","Delcatty","Deoxys","Dusclops","Duskull","Dustox","Electrike","Exploud","Feebas","Flygon","Gardevoir","Glalie","Gorebyss","Groudon","Grovyle","Grumpig","Gulpin","Hariyama","Huntail","Illumise","Jirachi","Kecleon","Kirlia","Kyogre","Lairon","Latias","Latios","Lileep","Linoone","Lombre","Lotad","Loudred","Ludicolo","Lunatone","Luvdisc","Makuhita","Manectric","Marshtomp","Masquerain","Mawile","Medicham","Meditite","Metagross","Metang","Mightyena","Milotic","Minun","Mudkip","Nincada","Ninjask","Nosepass","Numel","Nuzleaf","Pelipper","Plusle","Poochyena","Ralts","Rayquaza","Regice","Regirock","Registeel","Relicanth","Roselia","Sableye","Salamence","Sceptile","Sealeo","Seedot","Seviper","Sharpedo","Shedinja","Shelgon","Shiftry","Shroomish","Shuppet","Silcoon","Skitty","Slaking","Slakoth","Snorunt","Solrock","Spheal","Spinda","Spoink","Surskit","Swablu","Swalot","Swampert","Swellow","Taillow","Torchic","Torkoal","Trapinch","Treecko","Tropius","Vibrava","Vigoroth","Volbeat","Wailmer","Wailord","Walrein","Whiscash","Whismur","Wingull","Wurmple","Wynaut","Zangoose","Zigzagoon"],"4":["Abomasnow","Ambipom","Arceus","Azelf","Bastiodon","Bibarel","Bidoof","Bonsly","Bronzong","Bronzor","Budew","Buizel","Buneary","Burmy","Carnivine","Chatot","Cherrim","Cherubi","Chimchar","Chingling","Combee","Cranidos","Cresselia","Croagunk","Darkrai","Dialga","Drapion","Drifblim","Drifloon","Dusknoir","Electivire","Empoleon","Finneon","Floatzel","Froslass","Gabite","Gallade","Garchomp","Gastrodon","Gible","Giratina","Glaceon","Glameow","Gliscor","Grotle","Happiny","Heatran","Hippopotas","Hippowdon","Honchkrow","Infernape","Kricketot","Kricketune","Leafeon","Lickilicky","Lopunny","Lucario","Lumineon","Luxio","Luxray","Magmortar","Magnezone","Mamoswine","Manaphy","Mantyke","Mesprit","Mime Jr.","Mismagius","Monferno","Mothim","Munchlax","Pachirisu","Palkia","Phione","Piplup","Porygon-Z","Prinplup","Probopass","Purugly","Rampardos","Regigigas","Rhyperior","Riolu","Roserade","Rotom","Shaymin","Shellos","Shieldon","Shinx","Skorupi","Skuntank","Snover","Spiritomb","Staraptor","Staravia","Starly","Stunky","Tangrowth","Togekiss","Torterra","Toxicroak","Turtwig","Uxie","Vespiquen","Weavile","Wormadam","Yanmega"],"5":["Accelgor","Alomomola","Amoonguss","Archen","Archeops","Audino","Axew","Basculin","Beartic","Beheeyem","Bisharp","Blitzle","Boldore","Bouffalant","Braviary","Carracosta","Chandelure","Cinccino","Cobalion","Cofagrigus","Conkeldurr","Cottonee","Crustle","Cryogonal","Cubchoo","Darmanitan","Darumaka","Deerling","Deino","Dewott","Drilbur","Druddigon","Ducklett","Duosion","Durant","Dwebble","Eelektrik","Eelektross","Elgyem","Emboar","Emolga","Escavalier","Excadrill","Ferroseed","Ferrothorn","Foongus","Fraxure","Frillish","Galvantula","Garbodor","Genesect","Gigalith","Golett","Golurk","Gothita","Gothitelle","Gothorita","Gurdurr","Haxorus","Heatmor","Herdier","Hydreigon","Jellicent","Joltik","Karrablast","Keldeo","Klang","Klink","Klinklang","Krokorok","Krookodile","Kyurem","Lampent","Landorus","Larvesta","Leavanny","Liepard","Lilligant","Lillipup","Litwick","Mandibuzz","Maractus","Meloetta","Mienfoo","Mienshao","Minccino","Munna","Musharna","Oshawott","Palpitoad","Panpour","Pansage","Pansear","Patrat","Pawniard","Petilil","Pidove","Pignite","Purrloin","Reshiram","Reuniclus","Roggenrola","Rufflet","Samurott","Sandile","Sawk","Sawsbuck","Scolipede","Scrafty","Scraggy","Seismitoad","Serperior","Servine","Sewaddle","Shelmet","Sigilyph","Simipour","Simisage","Simisear","Snivy","Solosis","Stoutland","Stunfisk","Swadloon","Swanna","Swoobat","Tepig","Terrakion","Throh","Thundurus","Timburr","Tirtouga","Tornadus","Tranquill","Trubbish","Tympole","Tynamo","Unfezant","Vanillish","Vanillite","Vanilluxe","Venipede","Victini","Virizion","Volcarona","Vullaby","Watchog","Whimsicott","Whirlipede","Woobat","Yamask","Zebstrika","Zekrom","Zoroark","Zorua","Zweilous"],"6":["Aegislash","Amaura","Aromatisse","Aurorus","Avalugg","Barbaracle","Bergmite","Binacle","Braixen","Bunnelby","Carbink","Chesnaught","Chespin","Clauncher","Clawitzer","Dedenne","Delphox","Diancie","Diggersby","Doublade","Dragalge","Espurr","Fennekin","Flabébé","Fletchinder","Fletchling","Floette","Florges","Froakie","Frogadier","Furfrou","Gogoat","Goodra","Goomy","Gourgeist","Greninja","Hawlucha","Heliolisk","Helioptile","Honedge","Hoopa","Inkay","Klefki","Litleo","Malamar","Meowstic","Noibat","Noivern","Pancham","Pangoro","Phantump","Pumpkaboo","Pyroar","Quilladin","Scatterbug","Skiddo","Skrelp","Sliggoo","Slurpuff","Spewpa","Spritzee","Swirlix","Sylveon","Talonflame","Trevenant","Tyrantrum","Tyrunt","Vivillon","Volcanion","Xerneas","Yveltal","Zygarde"],"7":["Araquanid","Bewear","Blacephalon","Bounsweet","Brionne","Bruxish","Buzzwole","Celesteela","Charjabug","Comfey","Cosmoem","Cosmog","Crabominable","Crabrawler","Cutiefly","Dartrix","Decidueye","Dewpider","Dhelmise","Drampa","Fomantis","Golisopod","Grubbin","Gumshoos","Guzzlord","Hakamo-o","Incineroar","Jangmo-o","Kartana","Komala","Kommo-o","Litten","Lunala","Lurantis","Lycanroc","Magearna","Mareanie","Marshadow","Melmetal","Meltan","Mimikyu","Minior","Morelull","Mudbray","Mudsdale","Naganadel","Necrozma","Nihilego","Oranguru","Oricorio","Palossand","Passimian","Pheromosa","Pikipek","Poipole","Popplio","Primarina","Pyukumuku","Ribombee","Rockruff","Rowlet","Salandit","Salazzle","Sandygast","Shiinotic","Silvally","Solgaleo","Stakataka","Steenee","Stufful","Tapu Bulu","Tapu Fini","Tapu Koko","Tapu Lele","Togedemaru","Torracat","Toucannon","Toxapex","Trumbeak","Tsareena","Turtonator","Type: Null","Vikavolt","Wimpod","Wishiwashi","Xurkitree","Yungoos","Zeraora"],"8":["Alcremie","Appletun","Applin","Arctovish","Arctozolt","Arrokuda","Barraskewda","Basculegion","Blipbug","Boltund","Calyrex","Carkol","Centiskorch","Chewtle","Cinderace","Clobbopus","Coalossal","Copperajah","Corviknight","Corvisquire","Cramorant","Cufant","Cursola","Dottler","Dracovish","Dracozolt","Dragapult","Drakloak","Drednaw","Dreepy","Drizzile","Dubwool","Duraludon","Eiscue","Eldegoss","Enamorus","Eternatus","Falinks","Flapple","Frosmoth","Glastrier","Gossifleur","Grapploct","Greedent","Grimmsnarl","Grookey","Hatenna","Hatterene","Hattrem","Impidimp","Indeedee","Inteleon","Kleavor","Kubfu","Milcery","Morgrem","Morpeko","Mr. Rime","Nickit","Obstagoon","Orbeetle","Overqwil","Perrserker","Pincurchin","Polteageist","Raboot","Regidrago","Regieleki","Rillaboom","Rolycoly","Rookidee","Runerigus","Sandaconda","Scorbunny","Silicobra","Sinistea","Sirfetch’d","Sizzlipede","Skwovet","Sneasler","Snom","Sobble","Spectrier","Stonjourner","Thievul","Thwackey","Toxel","Toxtricity","Ursaluna","Urshifu","Wooloo","Wyrdeer","Yamper","Zacian","Zamazenta","Zarude"],"9":["Annihilape","Arboliva","Archaludon","Arctibax","Armarouge","Baxcalibur","Bellibolt","Bombirdier","Brambleghast","Bramblin","Brute Bonnet","Capsakid","Ceruledge","Cetitan","Cetoddle","Charcadet","Chi-Yu","Chien-Pao","Clodsire","Crocalor","Cyclizar","Dachsbun","Dipplin","Dolliv","Dondozo","Dudunsparce","Espathra","Farigiraf","Fezandipiti","Fidough","Finizen","Flamigo","Flittle","Floragato","Flutter Mane","Frigibax","Fuecoco","Garganacl","Gholdengo","Gimmighoul","Glimmet","Glimmora","Gouging Fire","Grafaiai","Great Tusk","Greavard","Houndstone","Hydrapple","Iron Boulder","Iron Bundle","Iron Crown","Iron Hands","Iron Jugulis","Iron Leaves","Iron Moth","Iron Thorns","Iron Treads","Iron Valiant","Kilowattrel","Kingambit","Klawf","Koraidon","Lechonk","Lokix","Mabosstiff","Maschiff","Maushold","Meowscarada","Miraidon","Munkidori","Nacli","Naclstack","Nymble","Ogerpon","Oinkologne","Okidogi","Orthworm","Palafin","Pawmi","Pawmo","Pawmot","Pecharunt","Poltchageist","Quaquaval","Quaxly","Quaxwell","Rabsca","Raging Bolt","Rellor","Revavroom","Roaring Moon","Sandy Shocks","Scovillain","Scream Tail","Shroodle","Sinistcha","Skeledirge","Slither Wing","Smoliv","Spidops","Sprigatito","Squawkabilly","Tadbulb","Tandemaus","Tarountula","Tatsugiri","Terapagos","Ting-Lu","Tinkatink","Tinkaton","Tinkatuff","Toedscool","Toedscruel","Varoom","Veluza","Walking Wake","Wattrel","Wiglett","Wo-Chien","Wugtrio"]};
 const speciesKey=n=>String(n||'').normalize('NFKC').replace(/[’‘]/g,"'").toLowerCase().trim();
 const SPECIES=new Map(Object.entries(SPECIES_BY_GENERATION).flatMap(([g,names])=>names.map(n=>[speciesKey(n),Number(g)])));
 const FORM_ALIASES=new Map(Object.entries({
  'nidoran ♀':'nidoran♀','nidoran ♂':'nidoran♂','rain castform':'castform','snow-cloud castform':'castform','sunny castform':'castform',
  'gastrodon east sea':'gastrodon','gastrodon west sea':'gastrodon','shellos east sea':'shellos','shellos west sea':'shellos',
  'wormadam plant cloak':'wormadam','wormadam sandy cloak':'wormadam','wormadam trash cloak':'wormadam','burmy plant cloak':'burmy','burmy sandy cloak':'burmy','burmy trash cloak':'burmy',
  'deoxys normal forme':'deoxys','deoxys attack forme':'deoxys','deoxys defense forme':'deoxys','deoxys speed forme':'deoxys',
  'castform rain form':'castform','castform snow-cloud form':'castform','castform sunny form':'castform','castform rainy form':'castform','castform snowy form':'castform',
  'flying pikachu':'pikachu','surfing pikachu':'pikachu','fan rotom':'rotom','frost rotom':'rotom','heat rotom':'rotom','mow rotom':'rotom','wash rotom':'rotom',
  'black kyurem':'kyurem','white kyurem':'kyurem','dawn wings necrozma':'necrozma','dusk mane necrozma':'necrozma',
  'single strike urshifu':'urshifu','rapid strike urshifu':'urshifu','ice rider calyrex':'calyrex','shadow rider calyrex':'calyrex',
  'teal mask ogerpon':'ogerpon','hearthflame mask ogerpon':'ogerpon','wellspring mask ogerpon':'ogerpon','cornerstone mask ogerpon':'ogerpon','bloodmoon ursaluna':'ursaluna',
  'detective pikachu':'pikachu','cool porygon':'porygon','ash-greninja':'greninja','armored mewtwo':'mewtwo','special delivery pikachu':'pikachu','special delivery charizard':'charizard','special delivery bidoof':'bidoof',
  'pikachu with grey felt hat':'pikachu','pichu bros.':'pichu','pikachu on a ball':'pikachu','pikachu on the ball':'pikachu','eevee on the ball':'eevee','grookey on the ball':'grookey','scorbunny on the ball':'scorbunny','sobble on the ball':'sobble',
  'stump pikachu':'pikachu','speed pikachu':'pikachu','balloon pikachu':'pikachu','ball chansey':'chansey',
 }));
 const DEX_GEN=[151,251,386,493,649,721,809,905,1025];
 function speciesGeneration(name){
  let n=speciesKey(name);
  if(SPECIES.has(n))return SPECIES.get(n);
  // Only recognised decorations are removed. Unknown or custom names fail closed.
  n=n.replace(/^(?:mega |m |dark |light |shining |radiant |alolan |galarian |hisuian |paldean |primal |origin forme |ultra |ancient |illumina )/g,'');
  n=n.replace(/^[\w .?\-]+'s /,'').replace(/^(?:alolan |galarian |hisuian |paldean |mega |dark |light )/,'');
  n=n.replace(/(?:\s+(?:ex|gx|vmax|vstar|v-union|v|lv\.x|break|legend|prism star|tag team|prime|sp|c|g|gl|fb|e4|x|y)|-(?:gx|ex)|\s*[δ★☆◇]|\s*\[[a-z!?]\]|\s+\([^)]+\))$/i,'').trim();
  n=n.replace(/(?:\s+(?:ex|gx|vmax|vstar|v-union|v|lv\.x|break|legend|prism star|tag team|c|g|gl|fb|e4|x|y)|-(?:gx|ex)|\s*[δ★☆◇])$/i,'').trim();
  return SPECIES.get(FORM_ALIASES.get(n)||n)??null;
 }
 function pokemonGenerations(card){
  if(card?.kind!=='pokemon')return [];
  const parts=String(card.name||'').split(/\s*&\s*|\s+and\s+/i);
  if(parts.length>1){const found=parts.map(speciesGeneration);return found.every(Boolean)?[...new Set(found)]:null;}
  const n=Number(card.dex);if(Number.isInteger(n)&&n>=1&&n<=1025)return [DEX_GEN.findIndex(max=>n<=max)+1];
  const g=speciesGeneration(card.name);return g?[g]:null;
 }
 function printedRarity(card){
  if(typeof card?.rarity==='string'&&card.rarity.trim())return card.rarity.trim();
  if(card?.setId==='base1'){
   const n=Number(card.number);if(Number.isInteger(n)&&n>=1&&n<=96)return n<=16?'Rare Holo':n<=22?'Rare':n<=42?'Uncommon':n<=69?'Common':n<=79?'Rare':n<=90||n===96?'Uncommon':'Common';
  }
  if(card?.id==='base2-64')return 'Common';
  return null;
 }
 const RARITIES=new Set(classic.CARDS.map(printedRarity).filter(Boolean));
 const FIELDS=['schema','allowedSets','allowedEras','pokemonGenerations','allowedRarities','allowedEnergyTypes','pokemonTypes','pokemonStages','bannedMechanics','bannedCardIds','maxHP','minHP','maxPrizeValue','minPokemon','maxPokemon','minTrainers','maxTrainers','minSpecialEnergy','maxSpecialEnergy'];
 function normalize(input={}){
  if(!input||typeof input!=='object'||Array.isArray(input))throw new TypeError('Ruleset must be an object.');
  for(const key of Object.keys(input))if(!FIELDS.includes(key))throw new Error('Unknown ruleset field: '+key);
  if(input.schema!==undefined&&input.schema!==1)throw new Error('Unsupported ruleset schema.');
  const out={schema:1};
  for(const [key,valid] of [['allowedSets',SETS],['allowedEras',ERAS],['allowedRarities',RARITIES],['allowedEnergyTypes',ZONE_TYPES],['pokemonTypes',new Set(TYPES)],['pokemonStages',new Set(STAGES)],['bannedMechanics',new Set(MECHANICS)],['bannedCardIds',null]]){
   if(input[key]===undefined)continue;
   if(!Array.isArray(input[key])||input[key].some(v=>typeof v!=='string'||!(valid?valid.has(v):classic.cardById(v))))throw new Error('Invalid '+key+'.');
   if(key.startsWith('allowed')||key.startsWith('pokemon'))if(!input[key].length)throw new Error(key+' cannot be empty.');
   out[key]=Object.freeze([...new Set(input[key].map(v=>key==='bannedCardIds'?classic.cardById(v).id:v))].sort());
  }
  if(input.pokemonGenerations!==undefined){
   if(!Array.isArray(input.pokemonGenerations)||!input.pokemonGenerations.length||input.pokemonGenerations.some(g=>!Number.isInteger(g)||g<1||g>9))throw new Error('Invalid pokemonGenerations.');
   out.pokemonGenerations=Object.freeze([...new Set(input.pokemonGenerations)].sort((a,b)=>a-b));
  }
  for(const [key,max,min] of [['minHP',1000,1],['maxHP',1000,1],['maxPrizeValue',3,1],...['Pokemon','Trainers','SpecialEnergy'].flatMap(k=>[['min'+k,30,0],['max'+k,30,0]])]){
   if(input[key]===undefined)continue;
   if(!Number.isInteger(input[key])||input[key]<min||input[key]>max)throw new Error('Invalid '+key+'.');
   out[key]=input[key];
  }
  for(const k of ['HP','Pokemon','Trainers','SpecialEnergy'])if(out['min'+k]!==undefined&&out['max'+k]!==undefined&&out['min'+k]>out['max'+k])throw new Error('Contradictory '+k+' limits.');
  const kinds=['Pokemon','Trainers','SpecialEnergy'];
  if(kinds.reduce((n,k)=>n+Math.max(k==='Pokemon'?1:0,out['min'+k]??0),0)>30||kinds.reduce((n,k)=>n+(out['max'+k]??30),0)<30||out.maxPokemon===0)throw new Error('Composition limits cannot form a 30-card deck with a Basic Pokémon.');
  return Object.freeze(out);
 }
 function mechanics(card){
  if(card?.kind!=='pokemon')return [];
  const n=String(card.name||''),s=card.stage,found=[];
  const add=(k,yes)=>{if(yes)found.push(k);};
  add('ex',card.isEx||card.pokemonEx||card.pokemonEX||/\bex$/i.test(n));
  add('GX',card.pokemonGX||card.isPokemonGX||/-GX$/i.test(n));
  add('V',card.pokemonV||/\sV$/i.test(n));
  add('VMAX',card.pokemonVMAX||s==='VMAX');add('VSTAR',card.pokemonVSTAR||s==='VSTAR');add('V-UNION',card.pokemonVUnion||s==='V-UNION');
  add('Mega',card.megaEvolution||/^Mega\s|^M\s.+EX$/i.test(n));add('Tag Team',card.tagTeam);
  add('Radiant',card.radiant||/^Radiant /i.test(n));add('Prism Star',card.prismStar);add('Star',card.pokemonStar||/★$/.test(n));
  add('Level-Up',card.isLevelX||s==='Level-Up');add('BREAK',card.breakEvolution||s==='BREAK');add('LEGEND',s==='LEGEND');
  // Catalogue rule-box flag plus known rule-bearing families; not a claim that
  // every historical printed special rule has been annotated in the catalogue.
  add('Rule Box',card.ruleBox||found.some(k=>['ex','GX','V','VMAX','VSTAR','V-UNION','Mega','Tag Team','Radiant','Prism Star'].includes(k)));
  return found;
 }
 function cardIssues(card,r){
  if(!card)return ['Unknown card'];
  const issues=[];
  if(!card.battleEnabled||card.deckEligible===false||card.basicEnergy||!KINDS.includes(card.kind))issues.push('Not a playable Classic deck card');
  if(r.allowedSets&&!r.allowedSets.includes(card.setId))issues.push('Expansion not permitted');
  if(r.allowedEras&&!r.allowedEras.includes(SET_ERAS.get(card.setId)))issues.push('Expansion era not permitted');
  if(r.allowedRarities&&!r.allowedRarities.includes(printedRarity(card)))issues.push('Printed rarity not permitted or unknown');
  if(r.bannedCardIds?.includes(card.id))issues.push('Card is banned');
  if(card.kind==='pokemon'){
   if(r.pokemonGenerations){const gens=pokemonGenerations(card);if(!gens||!gens.length||gens.some(g=>!r.pokemonGenerations.includes(g)))issues.push('Pokémon species generation not permitted or unknown');}
   // All printed types must be permitted, not merely one. No implicit Colorless exemption.
   if(r.pokemonTypes&&(!(card.types||[]).length||card.types.some(t=>!r.pokemonTypes.includes(t))))issues.push('Printed Pokémon type not permitted');
   if(r.pokemonStages&&!r.pokemonStages.includes(card.stage))issues.push('Evolution stage not permitted');
   if(r.minHP!==undefined&&(!Number.isFinite(card.hp)||card.hp<r.minHP))issues.push('Below minimum HP or unknown HP');
   if(r.maxHP!==undefined&&(!Number.isFinite(card.hp)||card.hp>r.maxHP))issues.push('Above maximum HP or unknown HP');
   if(r.maxPrizeValue!==undefined&&classic.prizeValue(card)>r.maxPrizeValue)issues.push('Prize value exceeds limit');
   const banned=r.bannedMechanics&&mechanics(card).filter(k=>r.bannedMechanics.includes(k));if(banned?.length)issues.push('Banned mechanic: '+banned.join(', '));
   if(r.maxPokemon===0)issues.push('Pokémon slots forbidden');
  }else if(card.kind==='trainer'&&r.maxTrainers===0)issues.push('Trainer slots forbidden');
  else if(card.kind==='energy'&&r.maxSpecialEnergy===0)issues.push('Special Energy slots forbidden');
  return issues;
 }
 function filterRows(rows,input){const r=normalize(input);return (rows||[]).filter(row=>!cardIssues(classic.cardById(row.gameplayId),r).length);}
 // Conservative upper-bound preflight: quantities may exceed cross-print
 // copy limits, so passing this check does not certify a feasible deck.
 function poolIssues(rows,input){
  const r=normalize(input),counts={Pokemon:0,Trainers:0,SpecialEnergy:0};let basic=false;
  for(const row of filterRows(rows,r)){
   const c=classic.cardById(row.gameplayId),qty=Math.max(0,Math.floor(Number(row.quantity)||0));
   if(!qty)continue;
   const key=c.kind==='pokemon'?'Pokemon':c.kind==='trainer'?'Trainers':'SpecialEnergy';counts[key]+=qty;
   if(c.kind==='pokemon'&&(c.stage==='Basic'||c.legendCall===true)&&c.id!=='swsh4-66')basic=true;
  }
  const issues=[];
  if(!basic)issues.push('No eligible battle-ready Basic Pokémon in the available pool.');
  for(const [k,n] of Object.entries(counts))if(n<(r['min'+k]??0))issues.push(`Available ${k} slots (${n}) are below the requested minimum.`);
  if(Object.entries(counts).reduce((n,[k,v])=>n+Math.min(v,r['max'+k]??30),0)<30)issues.push('Available cards and composition limits cannot fill 30 slots.');
  return issues;
 }
 // A partial draft must leave room for each remaining minimum and respect
 // each maximum, including the implicit requirement for a Pokémon.
 function compositionRoom(ids, additions, r){
  const counts={Pokemon:0,Trainers:0,SpecialEnergy:0};
  for(const id of [...ids,...additions]){const c=classic.cardById(id);if(!c)return false;const k=c.kind==='pokemon'?'Pokemon':c.kind==='trainer'?'Trainers':c.kind==='energy'&&!c.basicEnergy?'SpecialEnergy':null;if(!k)return false;counts[k]++;}
  const remaining=30-ids.length-additions.length;
  return remaining>=0&&Object.keys(counts).every(k=>counts[k]<=(r['max'+k]??30))&&Object.keys(counts).reduce((n,k)=>n+Math.max(0,Math.max(k==='Pokemon'?1:0,r['min'+k]??0)-counts[k]),0)<=remaining;
 }
 function energyIssues(energyTypes,r){
  if(!r.allowedEnergyTypes)return [];
  if(!Array.isArray(energyTypes)||!energyTypes.length||energyTypes.length>8||new Set(energyTypes).size!==energyTypes.length||energyTypes.some(t=>!ZONE_TYPES.has(t)||!r.allowedEnergyTypes.includes(t)))return ['Energy Zone missing, invalid or contains a prohibited type.'];
  return [];
 }
 function validate(ids,input,energyTypes){
  const r=normalize(input),list=Array.isArray(ids)?ids:[],base=classic.validateDeck(list),violations=[],counts={Pokemon:0,Trainers:0,SpecialEnergy:0};
  for(const [index,id] of list.entries()){
   const c=classic.cardById(id);
   if(c?.kind==='pokemon')counts.Pokemon++;else if(c?.kind==='trainer')counts.Trainers++;else if(c?.kind==='energy'&&!c.basicEnergy)counts.SpecialEnergy++;
   for(const reason of cardIssues(c,r))violations.push({code:'CARD_RESTRICTION',index,id:c?.id||id,message:(c?.name||id)+': '+reason+'.'});
  }
  for(const [k,count] of Object.entries(counts))for(const [side,invalid] of [['min',count<(r['min'+k]??0)],['max',count>(r['max'+k]??30)]])if(invalid)violations.push({code:'COMPOSITION_LIMIT',kind:k,message:`${k}: ${count}; ${side}imum ${r[side+k]}.`});
  for(const message of energyIssues(energyTypes,r))violations.push({code:'ENERGY_ZONE_RESTRICTION',message});
  const errors=[...base.errors,...new Set(violations.map(v=>v.message))];
  return {ok:errors.length===0,errors,violations,counts,ruleset:r};
 }
 // Reusable restriction snapshots, independent of saved decks and build style.
 const MAX_PRESETS=40;
 function presetName(name){
  if(typeof name!=='string'||!name.trim()||name.trim().length>40||/[\x00-\x1f\x7f]/.test(name))throw new Error('Enter a preset name of 1–40 characters.');
  return name.trim();
 }
 function normalizePreset(input){
  if(!input||typeof input!=='object'||Array.isArray(input)||input.schema!==1||typeof input.id!=='string'||!/^custom-[1-9]\d{0,8}$/.test(input.id))throw new Error('Invalid saved preset.');
  const ruleset=normalize(input.ruleset);
  // These snapshots must contain the exact expansion selection; missing fields
  // cannot silently restore a less restrictive challenge.
  if(!input.ruleset||!ruleset.allowedSets?.length)throw new Error('Preset must specify permitted expansions.');
  return Object.freeze({schema:1,id:input.id,name:presetName(input.name),ruleset});
 }
 function copyPresets(input){
  const out=[],ids=new Set(),names=new Set();
  for(const item of Array.isArray(input)?input:[]){
   try{const p=normalizePreset(item),key=p.name.toLowerCase();if(ids.has(p.id)||names.has(key))continue;ids.add(p.id);names.add(key);out.push(p);if(out.length===MAX_PRESETS)break;}catch(_){} // malformed entries never become active
  }return out;
 }
 function savePreset(input,name,ruleset,id){
  const list=copyPresets(input),label=presetName(name),existing=id?list.find(p=>p.id===id):null;
  if(id&&!existing)throw new Error('Saved preset not found.');
  if(list.some(p=>p.id!==id&&p.name.toLowerCase()===label.toLowerCase()))throw new Error('A preset with that name already exists.');
  if(!existing&&list.length>=MAX_PRESETS)throw new Error('Preset library is full (40).');
  let next=1;while(list.some(p=>p.id==='custom-'+next))next++;
  const saved=normalizePreset({schema:1,id:existing?.id||'custom-'+next,name:label,ruleset});
  return existing?list.map(p=>p.id===id?saved:p):[...list,saved];
 }
 const BUILTIN_PRESETS=Object.freeze([
  ['builtin-purist','Pokémon Purist',{maxTrainers:0,maxSpecialEnergy:0,minPokemon:30}],
  ['builtin-underdog','Underdog Cup',{maxHP:100,maxPrizeValue:1,bannedMechanics:['Rule Box'],maxTrainers:5,maxSpecialEnergy:0}],
  ['builtin-vintage','Base Set Classic',{allowedSets:['base1'],maxSpecialEnergy:0}],
  ['builtin-basics','Basic Basics',{pokemonStages:['Basic'],maxPrizeValue:1,bannedMechanics:['Rule Box']}]
 ].map(([id,name,rules])=>Object.freeze({schema:1,id,name,ruleset:normalize(rules)})));
 // Random challenges are proposals, not guaranteed tournament formats. A legal,
 // owned witness deck is required before returning a result. Never relax a roll.
 const MAX_CHALLENGE_ATTEMPTS=8;
 function challengeRng(seed){let state=seed>>>0;return ()=>{state=(state+0x6D2B79F5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
 function challengeWitness(rows,rules,result){
  if(!result?.ok||!Array.isArray(result.cards)||!Array.isArray(result.energyTypes))return null;
  if(!result.energyTypes.length||result.energyTypes.length>8||new Set(result.energyTypes).size!==result.energyTypes.length||result.energyTypes.some(t=>!ZONE_TYPES.has(t)))return null;
  const check=validate(result.cards,rules,result.energyTypes);if(!check.ok)return null;
  const available=new Map();for(const row of rows||[]){const id=classic.cardById(row.gameplayId)?.id;if(id)available.set(id,(available.get(id)||0)+Math.max(0,Math.floor(Number(row.quantity)||0)));}
  for(const id of result.cards){const key=classic.cardById(id)?.id,qty=available.get(key)||0;if(qty<1)return null;available.set(key,qty-1);}
  return {cards:result.cards.slice(),energyTypes:result.energyTypes.slice(),counts:check.counts};
 }
 async function rollChallenge(rows,{sets,count=3,seed=0,build,options={},isCancelled=()=>false,onProgress=()=>{}}={}){
  if(![2,3,4].includes(count)||!Number.isInteger(seed)||seed<0||seed>0xffffffff||typeof build!=='function')throw Error('Invalid random challenge request.');
  const scope=normalize({allowedSets:sets});if(!scope.allowedSets)throw Error('Select at least one expansion.');
  const available=filterRows(rows,scope).filter(row=>Number(row.quantity)>0);
  const initial=poolIssues(available,scope);if(initial.length)return {ok:false,attempts:0,errors:initial};
  const random=challengeRng(seed),pick=xs=>xs[Math.floor(random()*xs.length)],shuffle=xs=>{const out=xs.slice();for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;};
  const cards=available.map(row=>classic.cardById(row.gameplayId));
  const gens=[...new Set(cards.filter(c=>c.kind==='pokemon').flatMap(c=>pokemonGenerations(c)||[]))].sort((a,b)=>a-b);
  const eras=[...new Set(cards.map(c=>SET_ERAS.get(c.setId)).filter(Boolean))].sort();
  const zone=[...ZONE_TYPES],requested=(options.types||[]).filter(t=>ZONE_TYPES.has(t));
  const categories=[
   [{maxHP:100},{maxHP:120},{maxHP:150},{maxHP:180}],
   [{maxPrizeValue:1},{maxPrizeValue:2}],
   [{pokemonStages:['Basic']},{pokemonStages:['Basic','Stage 1']}],
   [{maxTrainers:5},{maxTrainers:10},{maxTrainers:15},{maxTrainers:0}],
   [{maxSpecialEnergy:0},{maxSpecialEnergy:1}],
   [{allowedRarities:['Common','Uncommon']},{allowedRarities:['Common','Uncommon','Rare','Rare Holo']}].filter(r=>r.allowedRarities.every(v=>RARITIES.has(v)))
  ];
  if(gens.length>1)categories.push(gens.map(g=>({pokemonGenerations:[g]})));
  if(eras.length>1)categories.push(eras.map(e=>({allowedEras:[e]})));
  if(requested.length<zone.length-1)categories.push(zone.filter(t=>!requested.includes(t)).map(t=>({allowedEnergyTypes:[...new Set([...requested,t])]})));
  // Omit categories that would be vacuous in this expansion/ownership scope.
  const choices=categories.map(group=>group.filter(rule=>{
   if(rule.maxTrainers!==undefined)return cards.some(c=>c.kind==='trainer');
   if(rule.maxSpecialEnergy!==undefined)return cards.some(c=>c.kind==='energy');
   if(rule.allowedEnergyTypes)return rule.allowedEnergyTypes.length<zone.length;
   const r=normalize(rule);return cards.some(c=>cardIssues(c,r).length);
  })).filter(g=>g.length);
  if(choices.length<count)return {ok:false,seed,attempts:0,builds:0,errors:['Not enough applicable restriction categories in this expansion pool. Try fewer restrictions or a wider pool.']};
  const seen=new Set();let builds=0;
  for(let attempts=1;attempts<=MAX_CHALLENGE_ATTEMPTS;attempts++){
   if(isCancelled())return {ok:false,cancelled:true,attempts:attempts-1};
   const rules=normalize(Object.assign({},scope,...shuffle(choices).slice(0,count).map(pick)));
   const key=JSON.stringify(rules);if(seen.has(key))continue;seen.add(key);
   onProgress({attempt:attempts,maxAttempts:MAX_CHALLENGE_ATTEMPTS,builds});
   if(poolIssues(available,rules).length)continue;
   const trialSeed=Math.floor(random()*0x100000000)>>>0;builds++;
   // Only ordinary style/preferences may be inherited. No focused draft,
   // prior ruleset, rescue flags or other caller-supplied bypasses.
   const opts={style:options.style==='competitive'?'competitive':'random',types:(options.types||[]).slice(),requireSelectedTypes:true,basicOnly:options.basicOnly===true,theme:options.theme||'any',rarityFocus:options.rarityFocus||'any',sets:scope.allowedSets.slice(),ruleset:rules,randomSeed:trialSeed};
   const result=await build(available,opts,{isCancelled});
   if(isCancelled())return {ok:false,cancelled:true,attempts};
   const witness=challengeWitness(available,rules,result);
   if(witness)return {ok:true,seed,attempts,builds,count,ruleset:rules,witness};
  }
  return {ok:false,seed,attempts:MAX_CHALLENGE_ATTEMPTS,builds,errors:['No legal challenge deck found within the retry limit. Try fewer restrictions or a wider expansion pool. No filters were changed.']};
 }
 return Object.freeze({normalize,normalizePreset,copyPresets,savePreset,rollChallenge,challengeWitness,MAX_CHALLENGE_ATTEMPTS,MAX_PRESETS,BUILTIN_PRESETS,mechanics,cardIssues,filterRows,poolIssues,compositionRoom,validate,energyIssues,pokemonGenerations,printedRarity,ERAS:Object.freeze([...ERAS].sort()),RARITIES:Object.freeze([...RARITIES].sort()),ZONE_TYPES:Object.freeze([...ZONE_TYPES]),MECHANICS:Object.freeze(MECHANICS.slice())});
});
