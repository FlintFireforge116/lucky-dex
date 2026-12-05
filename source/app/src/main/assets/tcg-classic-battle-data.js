(function(root,factory){
  const base=typeof module==='object'&&module.exports?require('./tcg-classic-base1.js'):root.LuckyDexClassicTCGBase1;
  const jungle=typeof module==='object'&&module.exports?require('./tcg-classic-jungle.js'):root.LuckyDexClassicTCGJungle;
  const fossil=typeof module==='object'&&module.exports?require('./tcg-classic-fossil.js'):root.LuckyDexClassicTCGFossil;
  const rocket=typeof module==='object'&&module.exports?require('./tcg-classic-team-rocket.js'):root.LuckyDexClassicTCGTeamRocket;
  const gym=typeof module==='object'&&module.exports?require('./tcg-classic-gym-heroes.js'):root.LuckyDexClassicTCGGymHeroes;
  const challenge=typeof module==='object'&&module.exports?require('./tcg-classic-gym-challenge.js'):root.LuckyDexClassicTCGGymChallenge;
  const neo=typeof module==='object'&&module.exports?require('./tcg-classic-neo-genesis.js'):root.LuckyDexClassicTCGNeoGenesis;
  const discovery=typeof module==='object'&&module.exports?require('./tcg-classic-neo-discovery.js'):root.LuckyDexClassicTCGNeoDiscovery;
  const revelation=typeof module==='object'&&module.exports?require('./tcg-classic-neo-revelation.js'):root.LuckyDexClassicTCGNeoRevelation;
  const destiny=typeof module==='object'&&module.exports?require('./tcg-classic-neo-destiny.js'):root.LuckyDexClassicTCGNeoDestiny;
  const legendary=typeof module==='object'&&module.exports?require('./tcg-classic-legendary-collection.js'):root.LuckyDexClassicTCGLegendaryCollection;
  const expedition=typeof module==='object'&&module.exports?require('./tcg-classic-expedition.js'):root.LuckyDexClassicTCGExpedition;
  const aquapolis=typeof module==='object'&&module.exports?require('./tcg-classic-aquapolis.js'):root.LuckyDexClassicTCGAquapolis;
  const skyridge=typeof module==='object'&&module.exports?require('./tcg-classic-skyridge.js'):root.LuckyDexClassicTCGSkyridge;
  const ruby=typeof module==='object'&&module.exports?require('./tcg-classic-ruby-sapphire.js'):root.LuckyDexClassicTCGRubySapphire;
  const sandstorm=typeof module==='object'&&module.exports?require('./tcg-classic-sandstorm.js'):root.LuckyDexClassicTCGSandstorm;
  const dragon=typeof module==='object'&&module.exports?require('./tcg-classic-dragon.js'):root.LuckyDexClassicTCGDragon;
  const magmaAqua=typeof module==='object'&&module.exports?require('./tcg-classic-team-magma-aqua.js'):root.LuckyDexClassicTCGTeamMagmaAqua;
  const teamRocketReturns=typeof module==='object'&&module.exports?require('./tcg-classic-team-rocket-returns.js'):root.LuckyDexClassicTCGTeamRocketReturns;
  const deoxys=typeof module==='object'&&module.exports?require('./tcg-classic-deoxys.js'):root.LuckyDexClassicTCGDeoxys;
  const emerald=typeof module==='object'&&module.exports?require('./tcg-classic-emerald.js'):root.LuckyDexClassicTCGEmerald;
  const unseen=typeof module==='object'&&module.exports?require('./tcg-classic-unseen-forces.js'):root.LuckyDexClassicTCGUnseenForces;
  const delta=typeof module==='object'&&module.exports?require('./tcg-classic-delta-species.js'):root.LuckyDexClassicTCGDeltaSpecies;
  const legendMaker=typeof module==='object'&&module.exports?require('./tcg-classic-legend-maker.js'):root.LuckyDexClassicTCGLegendMaker;
  const holonPhantoms=typeof module==='object'&&module.exports?require('./tcg-classic-holon-phantoms.js'):root.LuckyDexClassicTCGHolonPhantoms;
  const crystalGuardians=typeof module==='object'&&module.exports?require('./tcg-classic-crystal-guardians.js'):root.LuckyDexClassicTCGCrystalGuardians;
  const dragonFrontiers=typeof module==='object'&&module.exports?require('./tcg-classic-dragon-frontiers.js'):root.LuckyDexClassicTCGDragonFrontiers;
  const powerKeepers=typeof module==='object'&&module.exports?require('./tcg-classic-power-keepers.js'):root.LuckyDexClassicTCGPowerKeepers;
  const diamondPearl=typeof module==='object'&&module.exports?require('./tcg-classic-diamond-pearl.js'):root.LuckyDexClassicTCGDiamondPearl;
  const mysteriousTreasures=typeof module==='object'&&module.exports?require('./tcg-classic-mysterious-treasures.js'):root.LuckyDexClassicTCGMysteriousTreasures;
  const secretWonders=typeof module==='object'&&module.exports?require('./tcg-classic-secret-wonders.js'):root.LuckyDexClassicTCGSecretWonders;
  const greatEncounters=typeof module==='object'&&module.exports?require('./tcg-classic-great-encounters.js'):root.LuckyDexClassicTCGGreatEncounters;
  const majesticDawn=typeof module==='object'&&module.exports?require('./tcg-classic-majestic-dawn.js'):root.LuckyDexClassicTCGMajesticDawn;
  const legendsAwakened=typeof module==='object'&&module.exports?require('./tcg-classic-legends-awakened.js'):root.LuckyDexClassicTCGLegendsAwakened;
  const stormfront=typeof module==='object'&&module.exports?require('./tcg-classic-stormfront.js'):root.LuckyDexClassicTCGStormfront;
  const platinum=typeof module==='object'&&module.exports?require('./tcg-classic-platinum.js'):root.LuckyDexClassicTCGPlatinum;
  const rising=typeof module==='object'&&module.exports?require('./tcg-classic-rising-rivals.js'):root.LuckyDexClassicTCGRisingRivals;
  const supreme=typeof module==='object'&&module.exports?require('./tcg-classic-supreme-victors.js'):root.LuckyDexClassicTCGSupremeVictors;
  const arceus=typeof module==='object'&&module.exports?require('./tcg-classic-arceus.js'):root.LuckyDexClassicTCGArceus;
  const hgss1=typeof module==='object'&&module.exports?require('./tcg-classic-heartgold-soulsilver.js'):root.LuckyDexClassicTCGHGSS1;
  const hgss2=typeof module==='object'&&module.exports?require('./tcg-classic-unleashed.js'):root.LuckyDexClassicTCGHGSS2;
  const hgss3=typeof module==='object'&&module.exports?require('./tcg-classic-undaunted.js'):root.LuckyDexClassicTCGHGSS3;
  const hgss4=typeof module==='object'&&module.exports?require('./tcg-classic-triumphant.js'):root.LuckyDexClassicTCGHGSS4;
  const col1=typeof module==='object'&&module.exports?require('./tcg-classic-call-of-legends.js'):root.LuckyDexClassicTCGCOL1;
  const bw1=typeof module==='object'&&module.exports?require('./tcg-classic-black-white.js'):root.LuckyDexClassicTCGBW1;
  const bw2=typeof module==='object'&&module.exports?require('./tcg-classic-emerging-powers.js'):root.LuckyDexClassicTCGBW2;
  const bw3=typeof module==='object'&&module.exports?require('./tcg-classic-noble-victories.js'):root.LuckyDexClassicTCGBW3;
  const bw4=typeof module==='object'&&module.exports?require('./tcg-classic-next-destinies.js'):root.LuckyDexClassicTCGBW4;
  const bw5=typeof module==='object'&&module.exports?require('./tcg-classic-dark-explorers.js'):root.LuckyDexClassicTCGBW5;
  const bw6=typeof module==='object'&&module.exports?require('./tcg-classic-dragons-exalted.js'):root.LuckyDexClassicTCGBW6;
  const bw7=typeof module==='object'&&module.exports?require('./tcg-classic-boundaries-crossed.js'):root.LuckyDexClassicTCGBW7;
  const bw9=typeof module==='object'&&module.exports?require('./tcg-classic-plasma-freeze.js'):root.LuckyDexClassicTCGBW9;
  const bw10=typeof module==='object'&&module.exports?require('./tcg-classic-plasma-blast.js'):root.LuckyDexClassicTCGBW10;
  const bw11=typeof module==='object'&&module.exports?require('./tcg-classic-legendary-treasures.js'):root.LuckyDexClassicTCGBW11;
  const xy1=typeof module==='object'&&module.exports?require('./tcg-classic-xy-base.js'):root.LuckyDexClassicTCGXY1;
  const xy2=typeof module==='object'&&module.exports?require('./tcg-classic-flashfire.js'):root.LuckyDexClassicTCGXY2;
  const xy3=typeof module==='object'&&module.exports?require('./tcg-classic-furious-fists.js'):root.LuckyDexClassicTCGXY3;
  const xy4=typeof module==='object'&&module.exports?require('./tcg-classic-phantom-forces.js'):root.LuckyDexClassicTCGXY4;
  const xy5=typeof module==='object'&&module.exports?require('./tcg-classic-primal-clash.js'):root.LuckyDexClassicTCGXY5;
  const xy6=typeof module==='object'&&module.exports?require('./tcg-classic-roaring-skies.js'):root.LuckyDexClassicTCGXY6;
  const xy7=typeof module==='object'&&module.exports?require('./tcg-classic-ancient-origins.js'):root.LuckyDexClassicTCGXY7;
  const xy8=typeof module==='object'&&module.exports?require('./tcg-classic-breakthrough.js'):root.LuckyDexClassicTCGXY8;
  const xy9=typeof module==='object'&&module.exports?require('./tcg-classic-breakpoint.js'):root.LuckyDexClassicTCGXY9;
  const xy10=typeof module==='object'&&module.exports?require('./tcg-classic-fates-collide.js'):root.LuckyDexClassicTCGXY10;
  const xy11=typeof module==='object'&&module.exports?require('./tcg-classic-steam-siege.js'):root.LuckyDexClassicTCGXY11;
  const xy12=typeof module==='object'&&module.exports?require('./tcg-classic-evolutions.js'):root.LuckyDexClassicTCGXY12;
  const sm1=typeof module==='object'&&module.exports?require('./tcg-classic-sun-moon.js'):root.LuckyDexClassicTCGSM1;
  const sm2=typeof module==='object'&&module.exports?require('./tcg-classic-guardians-rising.js'):root.LuckyDexClassicTCGSM2;
  const sm3=typeof module==='object'&&module.exports?require('./tcg-classic-burning-shadows.js'):root.LuckyDexClassicTCGSM3;
  const sm4=typeof module==='object'&&module.exports?require('./tcg-classic-crimson-invasion.js'):root.LuckyDexClassicTCGSM4;
  const sm5=typeof module==='object'&&module.exports?require('./tcg-classic-ultra-prism.js'):root.LuckyDexClassicTCGSM5;
  const sm115=typeof module==='object'&&module.exports?require('./tcg-classic-hidden-fates.js'):root.LuckyDexClassicTCGSM115;
  const swsh1=typeof module==='object'&&module.exports?require('./tcg-classic-sword-shield.js'):root.LuckyDexClassicTCGSWSH1;
  const swsh2=typeof module==='object'&&module.exports?require('./tcg-classic-rebel-clash.js'):root.LuckyDexClassicTCGSWSH2;
  const swsh35=typeof module==='object'&&module.exports?require('./tcg-classic-champions-path.js'):root.LuckyDexClassicTCGSWSH35;
  const swsh4=typeof module==='object'&&module.exports?require('./tcg-classic-vivid-voltage.js'):root.LuckyDexClassicTCGSWSH4;
  const swsh45=typeof module==='object'&&module.exports?require('./tcg-classic-shining-fates.js'):root.LuckyDexClassicTCGSWSH45;
  const swsh45sv=typeof module==='object'&&module.exports?require('./tcg-classic-shining-fates-shiny-vault.js'):root.LuckyDexClassicTCGSWSH45SV;
  const swsh5=typeof module==='object'&&module.exports?require('./tcg-classic-battle-styles.js'):root.LuckyDexClassicTCGSWSH5;
  const swsh6=typeof module==='object'&&module.exports?require('./tcg-classic-chilling-reign.js'):root.LuckyDexClassicTCGSWSH6;
  const swsh7=typeof module==='object'&&module.exports?require('./tcg-classic-evolving-skies.js'):root.LuckyDexClassicTCGSWSH7;
  const cel25c=typeof module==='object'&&module.exports?require('./tcg-classic-celebrations-collection.js'):root.LuckyDexClassicTCGCEL25C;
  const swsh8=typeof module==='object'&&module.exports?require('./tcg-classic-fusion-strike.js'):root.LuckyDexClassicTCGSWSH8;
  const swsh9=typeof module==='object'&&module.exports?require('./tcg-classic-brilliant-stars.js'):root.LuckyDexClassicTCGSWSH9;
  const swsh10=typeof module==='object'&&module.exports?require('./tcg-classic-astral-radiance.js'):root.LuckyDexClassicTCGSWSH10;
  const swsh11=typeof module==='object'&&module.exports?require('./tcg-classic-lost-origin.js'):root.LuckyDexClassicTCGSWSH11;
  const swsh12=typeof module==='object'&&module.exports?require('./tcg-classic-silver-tempest.js'):root.LuckyDexClassicTCGSWSH12;
  const swsh12pt5=typeof module==='object'&&module.exports?require('./tcg-classic-crown-zenith.js'):root.LuckyDexClassicTCGSWSH12PT5;
  const cel25=typeof module==='object'&&module.exports?require('./tcg-classic-celebrations.js'):root.LuckyDexClassicTCGCEL25;
  const swsh3=typeof module==='object'&&module.exports?require('./tcg-classic-darkness-ablaze.js'):root.LuckyDexClassicTCGSWSH3;
  const sm12=typeof module==='object'&&module.exports?require('./tcg-classic-cosmic-eclipse.js'):root.LuckyDexClassicTCGSM12;
  const sma=typeof module==='object'&&module.exports?require('./tcg-classic-hidden-fates-shiny-vault.js'):root.LuckyDexClassicTCGSMA;
  const sm11=typeof module==='object'&&module.exports?require('./tcg-classic-unified-minds.js'):root.LuckyDexClassicTCGSM11;
  const sm10=typeof module==='object'&&module.exports?require('./tcg-classic-unbroken-bonds.js'):root.LuckyDexClassicTCGSM10;
  const det1=typeof module==='object'&&module.exports?require('./tcg-classic-detective-pikachu.js'):root.LuckyDexClassicTCGDET1;
  const sm9=typeof module==='object'&&module.exports?require('./tcg-classic-team-up.js'):root.LuckyDexClassicTCGSM9;
  const sm8=typeof module==='object'&&module.exports?require('./tcg-classic-lost-thunder.js'):root.LuckyDexClassicTCGSM8;
  const sm75=typeof module==='object'&&module.exports?require('./tcg-classic-dragon-majesty.js'):root.LuckyDexClassicTCGSM75;
  const sm7=typeof module==='object'&&module.exports?require('./tcg-classic-celestial-storm.js'):root.LuckyDexClassicTCGSM7;
  const sm6=typeof module==='object'&&module.exports?require('./tcg-classic-forbidden-light.js'):root.LuckyDexClassicTCGSM6;
  const bw8=typeof module==='object'&&module.exports?require('./tcg-classic-plasma-storm.js'):root.LuckyDexClassicTCGBW8;
  const fireRedLeafGreen=typeof module==='object'&&module.exports?require('./tcg-classic-firered-leafgreen.js'):root.LuckyDexClassicTCGFireRedLeafGreen;
  const hiddenLegends=typeof module==='object'&&module.exports?require('./tcg-classic-hidden-legends.js'):root.LuckyDexClassicTCGHiddenLegends;
  const snap99=typeof module==='object'&&module.exports?require('./tcg-classic-snap99.js'):root.LuckyDexClassicTCGSnap99;
  const lental=typeof module==='object'&&module.exports?require('./tcg-classic-lental.js'):root.LuckyDexClassicTCGLental;
  const sv1=typeof module==='object'&&module.exports?require('./tcg-classic-scarlet-violet.js'):root.LuckyDexClassicTCGScarletViolet;
  const sv2=typeof module==='object'&&module.exports?require('./tcg-classic-paldea-evolved.js'):root.LuckyDexClassicTCGPaldeaEvolved;
  const sv3=typeof module==='object'&&module.exports?require('./tcg-classic-obsidian-flames.js'):root.LuckyDexClassicTCGObsidianFlames;
  const sv5=typeof module==='object'&&module.exports?require('./tcg-classic-temporal-forces.js'):root.LuckyDexClassicTCGTemporalForces;
  const sv6=typeof module==='object'&&module.exports?require('./tcg-classic-twilight-masquerade.js'):root.LuckyDexClassicTCGTwilightMasquerade;
  const sv6pt5=typeof module==='object'&&module.exports?require('./tcg-classic-shrouded-fable.js'):root.LuckyDexClassicTCGShroudedFable;
  const sv7=typeof module==='object'&&module.exports?require('./tcg-classic-stellar-crown.js'):root.LuckyDexClassicTCGStellarCrown;
  const sv9=typeof module==='object'&&module.exports?require('./tcg-classic-journey-together.js'):root.LuckyDexClassicTCGJourneyTogether;
  const sv10=typeof module==='object'&&module.exports?require('./tcg-classic-destined-rivals.js'):root.LuckyDexClassicTCGDestinedRivals;
  const zsv10pt5=typeof module==='object'&&module.exports?require('./tcg-classic-black-bolt.js'):root.LuckyDexClassicTCGBlackBolt;
  const rsv10pt5=typeof module==='object'&&module.exports?require('./tcg-classic-white-flare.js'):root.LuckyDexClassicTCGWhiteFlare;
  const me1=typeof module==='object'&&module.exports?require('./tcg-classic-mega-evolution.js'):root.LuckyDexClassicTCGMegaEvolution;
  const me2pt5=typeof module==='object'&&module.exports?require('./tcg-classic-ascended-heroes.js'):root.LuckyDexClassicTCGAscendedHeroes;
  const me3=typeof module==='object'&&module.exports?require('./tcg-classic-perfect-order.js'):root.LuckyDexClassicTCGPerfectOrder;
  const me4=typeof module==='object'&&module.exports?require('./tcg-classic-chaos-rising.js'):root.LuckyDexClassicTCGChaosRising;
  const me5=typeof module==='object'&&module.exports?require('./tcg-classic-pitch-black.js'):root.LuckyDexClassicTCGPitchBlack;
  const sm35=typeof module==='object'&&module.exports?require('./tcg-classic-shining-legends.js'):root.LuckyDexClassicTCGShiningLegends;
  const pgo=typeof module==='object'&&module.exports?require('./tcg-classic-pokemon-go.js'):root.LuckyDexClassicTCGPokemonGO;
  const g1=typeof module==='object'&&module.exports?require('./tcg-classic-generations.js'):root.LuckyDexClassicTCGGenerations;
  const me6=typeof module==='object'&&module.exports?require('./tcg-classic-delta-reign.js'):root.LuckyDexClassicTCGDeltaReign;
  const base4=typeof module==='object'&&module.exports?require('./tcg-classic-base-set-2.js'):root.LuckyDexClassicTCGBaseSet2;
  const mcd=typeof module==='object'&&module.exports?require('./tcg-classic-mcdonalds.js'):root.LuckyDexClassicTCGMcDonalds;
  const me55c=typeof module==='object'&&module.exports?require('./tcg-classic-30th-classic-collection.js'):root.LuckyDexClassicTCG30thClassicCollection;
  const me55=typeof module==='object'&&module.exports?require('./tcg-classic-30th-celebration.js'):root.LuckyDexClassicTCG30thCelebration;
  const me2=typeof module==='object'&&module.exports?require('./tcg-classic-phantasmal-flames.js'):root.LuckyDexClassicTCGPhantasmalFlames;
  const sv8pt5=typeof module==='object'&&module.exports?require('./tcg-classic-prismatic-evolutions.js'):root.LuckyDexClassicTCGPrismaticEvolutions;
  const sv8=typeof module==='object'&&module.exports?require('./tcg-classic-surging-sparks.js'):root.LuckyDexClassicTCGSurgingSparks;
  const sv4pt5=typeof module==='object'&&module.exports?require('./tcg-classic-paldean-fates.js'):root.LuckyDexClassicTCGPaldeanFates;
  const sv4=typeof module==='object'&&module.exports?require('./tcg-classic-paradox-rift.js'):root.LuckyDexClassicTCGParadoxRift;
  const sv3pt5=typeof module==='object'&&module.exports?require('./tcg-classic-151.js'):root.LuckyDexClassicTCG151;
  const api=factory(base,jungle,fossil,rocket,gym,challenge,neo,discovery,revelation,destiny,legendary,expedition,aquapolis,skyridge,ruby,sandstorm,dragon,magmaAqua,hiddenLegends,fireRedLeafGreen,teamRocketReturns,deoxys,emerald,unseen,delta,legendMaker,holonPhantoms,crystalGuardians,dragonFrontiers,powerKeepers,diamondPearl,mysteriousTreasures,secretWonders,greatEncounters,majesticDawn,legendsAwakened,stormfront,platinum,rising,supreme,arceus,hgss1,hgss2,hgss3,hgss4,col1,bw1,bw2,bw3,bw4,bw5,bw6,bw7,bw8,bw9,bw10,bw11,xy1,xy2,xy3,xy4,xy5,xy6,xy7,xy8,xy9,xy10,xy11,xy12,sm1,sm2,sm3,sm4,sm5,sm6,sm7,sm75,sm8,sm9,det1,sm10,sm11,sm115,sma,sm12,swsh1,swsh2,swsh3,swsh35,swsh4,swsh45,swsh45sv,swsh5,swsh6,swsh7,cel25,cel25c,swsh8,swsh9,swsh10,swsh11,swsh12,swsh12pt5,lental,snap99,sv1,sv2,sv3,sv3pt5,sv4,sv4pt5,sv5,sv6,sv6pt5,sv7,sv8,sv8pt5,sv9,sv10,zsv10pt5,rsv10pt5,me1,me2,me2pt5,me3,me4,me5,me55,me55c,mcd,base4,me6,g1,pgo,sm35);
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.LuckyDexClassicTCGBattleData=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(base,jungle,fossil,rocket,gym,challenge,neo,discovery,revelation,destiny,legendary,expedition,aquapolis,skyridge,ruby,sandstorm,dragon,magmaAqua,hiddenLegends,fireRedLeafGreen,teamRocketReturns,deoxys,emerald,unseen,delta,legendMaker,holonPhantoms,crystalGuardians,dragonFrontiers,powerKeepers,diamondPearl,mysteriousTreasures,secretWonders,greatEncounters,majesticDawn,legendsAwakened,stormfront,platinum,rising,supreme,arceus,hgss1,hgss2,hgss3,hgss4,col1,bw1,bw2,bw3,bw4,bw5,bw6,bw7,bw8,bw9,bw10,bw11,xy1,xy2,xy3,xy4,xy5,xy6,xy7,xy8,xy9,xy10,xy11,xy12,sm1,sm2,sm3,sm4,sm5,sm6,sm7,sm75,sm8,sm9,det1,sm10,sm11,sm115,sma,sm12,swsh1,swsh2,swsh3,swsh35,swsh4,swsh45,swsh45sv,swsh5,swsh6,swsh7,cel25,cel25c,swsh8,swsh9,swsh10,swsh11,swsh12,swsh12pt5,lental,snap99,sv1,sv2,sv3,sv3pt5,sv4,sv4pt5,sv5,sv6,sv6pt5,sv7,sv8,sv8pt5,sv9,sv10,zsv10pt5,rsv10pt5,me1,me2,me2pt5,me3,me4,me5,me55,me55c,mcd,base4,me6,g1,pgo,sm35){
'use strict';
if(!base||!Array.isArray(base.CARDS)||!jungle||!Array.isArray(jungle.CARDS)||!fossil||!Array.isArray(fossil.CARDS)||!rocket||!Array.isArray(rocket.CARDS)||!gym||!Array.isArray(gym.CARDS)||!challenge||!Array.isArray(challenge.CARDS)||!neo||!Array.isArray(neo.CARDS)||!discovery||!Array.isArray(discovery.CARDS)||!revelation||!Array.isArray(revelation.CARDS)||!destiny||!Array.isArray(destiny.CARDS))throw new Error('Classic TCG set catalogues are missing.');
const CARDS=[...base.CARDS,...jungle.CARDS,...fossil.CARDS,...rocket.CARDS,...gym.CARDS,...challenge.CARDS,...neo.CARDS,...discovery.CARDS,...revelation.CARDS,...destiny.CARDS,...legendary.CARDS,...expedition.CARDS,...aquapolis.CARDS,...skyridge.CARDS,...ruby.CARDS,...sandstorm.CARDS,...dragon.CARDS,...magmaAqua.CARDS,...hiddenLegends.CARDS,...fireRedLeafGreen.CARDS,...teamRocketReturns.CARDS,...deoxys.CARDS,...emerald.CARDS,...unseen.CARDS,...delta.CARDS,...legendMaker.CARDS,...holonPhantoms.CARDS,...crystalGuardians.CARDS,...dragonFrontiers.CARDS,...powerKeepers.CARDS,...diamondPearl.CARDS,...mysteriousTreasures.CARDS,...secretWonders.CARDS,...greatEncounters.CARDS,...majesticDawn.CARDS,...legendsAwakened.CARDS,...stormfront.CARDS,...platinum.CARDS,...rising.CARDS,...supreme.CARDS,...arceus.CARDS,...hgss1.CARDS,...hgss2.CARDS,...hgss3.CARDS,...hgss4.CARDS,...col1.CARDS,...bw1.CARDS,...bw2.CARDS,...bw3.CARDS,...bw4.CARDS,...bw5.CARDS,...bw6.CARDS,...bw7.CARDS,...bw8.CARDS,...bw9.CARDS,...bw10.CARDS,...bw11.CARDS,...xy1.CARDS,...xy2.CARDS,...xy3.CARDS,...xy4.CARDS,...xy5.CARDS,...xy6.CARDS,...xy7.CARDS,...xy8.CARDS,...xy9.CARDS,...xy10.CARDS,...xy11.CARDS,...xy12.CARDS,...sm1.CARDS,...sm2.CARDS,...sm3.CARDS,...sm35.CARDS,...sm4.CARDS,...sm5.CARDS,...sm6.CARDS,...sm7.CARDS,...sm75.CARDS,...sm8.CARDS,...sm9.CARDS,...det1.CARDS,...sm10.CARDS,...sm11.CARDS,...sm115.CARDS,...sma.CARDS,...sm12.CARDS,...swsh1.CARDS,...swsh2.CARDS,...swsh3.CARDS,...swsh35.CARDS,...swsh4.CARDS,...swsh45.CARDS,...swsh45sv.CARDS,...swsh5.CARDS,...swsh6.CARDS,...swsh7.CARDS,...cel25.CARDS,...cel25c.CARDS,...swsh8.CARDS,...swsh9.CARDS,...swsh10.CARDS,...pgo.CARDS,...swsh11.CARDS,...swsh12.CARDS,...swsh12pt5.CARDS,...lental.CARDS,...(snap99?.CARDS||[]),...sv1.CARDS,...sv2.CARDS,...sv3.CARDS,...sv3pt5.CARDS,...sv4.CARDS,...sv4pt5.CARDS,...sv5.CARDS,...sv6.CARDS,...sv6pt5.CARDS,...sv7.CARDS,...sv8.CARDS,...sv8pt5.CARDS,...sv9.CARDS,...sv10.CARDS,...zsv10pt5.CARDS,...rsv10pt5.CARDS,...me1.CARDS,...me2.CARDS,...me2pt5.CARDS,...me3.CARDS,...me4.CARDS,...me5.CARDS,...me55.CARDS,...me55c.CARDS,...mcd.CARDS,...base4.CARDS,...me6.CARDS,...g1.CARDS];


// Southern Islands — all 18 historical prints enabled; mixed-set evolution families.
const SI_SET=Object.freeze({id:'si1',name:'Southern Islands',series:'Original',releaseDate:'2001-07-31',cardCount:18,printedTotal:18,complete:true,mixedOnly:true});
const SI_CARDS=[{"id":"si1-1","setId":"si1","number":"1","name":"Mew","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare Holo","stage":"Basic","hp":30,"retreat":0,"types":["Psychic"],"subtype":"Psychic","evolvesFrom":null,"weakness":"Psychic","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Rainbow Wave","cost":"P","damage":0,"damageText":null,"text":"Choose a non-Colorless attached Energy type; deal 20 to every opposing Pokémon of that type, without weakness or resistance.","effect":{"type":"siRule","rule":"rainbowWave"}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/1.png","imageLarge":"https://images.pokemontcg.io/si1/1_hires.png","deckMeta":{"roles":["spread","snipe"],"synergy":["spread","snipe"],"energyTypes":["Psychic"],"preferredEnergyTypes":["Psychic"],"conditionalAttackEnergyTypes":[],"preferredPartners":[],"inflicts":[],"payoffs":[]}},{"id":"si1-2","setId":"si1","number":"2","name":"Pidgeot","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare","stage":"Stage 2","hp":70,"retreat":0,"types":["Colorless"],"subtype":"Colorless","evolvesFrom":"Pidgeotto","weakness":"Lightning","weaknessValue":"×2","resistance":"Fighting","resistanceValue":"-30","attacks":[{"name":"Supersonic Flight","cost":"CC","damage":40,"damageText":null,"text":"Tails: no damage or effect.","effect":{"type":"coinAttackGate","heads":{"type":"noop"}}},{"name":"Slicing Wind","cost":"CCCC","damage":50,"damageText":null,"text":"","effect":{"type":"noop"}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/2.png","imageLarge":"https://images.pokemontcg.io/si1/2_hires.png","deckMeta":{"roles":[],"synergy":[],"energyTypes":["Colorless"],"preferredEnergyTypes":["Colorless"],"conditionalAttackEnergyTypes":[],"preferredPartners":["Pidgeotto"],"inflicts":[],"payoffs":[]}},{"id":"si1-3","setId":"si1","number":"3","name":"Onix","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare","stage":"Basic","hp":90,"retreat":3,"types":["Fighting"],"subtype":"Fighting","evolvesFrom":null,"weakness":"Grass","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Slam","cost":"CC","damage":0,"damageText":"20×","text":"Two flips; 20 per heads.","effect":{"type":"coinDamage","coins":2,"amount":20,"mode":"replace"}},{"name":"Body Slam","cost":"FFFF","damage":40,"damageText":null,"text":"Heads: Paralyze.","effect":{"type":"coinFlip","heads":{"type":"status","target":"opponentActive","status":"paralysis"}}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/3.png","imageLarge":"https://images.pokemontcg.io/si1/3_hires.png","deckMeta":{"roles":["status"],"synergy":["status"],"energyTypes":["Fighting"],"preferredEnergyTypes":["Fighting"],"conditionalAttackEnergyTypes":[],"preferredPartners":[],"inflicts":["paralysis"],"payoffs":[]}},{"id":"si1-4","setId":"si1","number":"4","name":"Togepi","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare Holo","stage":"Basic","hp":40,"retreat":1,"types":["Colorless"],"subtype":"Colorless","evolvesFrom":null,"weakness":null,"weaknessValue":null,"resistance":"Psychic","resistanceValue":"-30","attacks":[{"name":"Bawl","cost":"C","damage":10,"damageText":null,"text":"Heads: Confuse.","effect":{"type":"coinFlip","heads":{"type":"status","target":"opponentActive","status":"confusion"}}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/4.png","imageLarge":"https://images.pokemontcg.io/si1/4_hires.png","deckMeta":{"roles":["status"],"synergy":["status"],"energyTypes":["Colorless"],"preferredEnergyTypes":["Colorless"],"conditionalAttackEnergyTypes":[],"preferredPartners":[],"inflicts":["confusion"],"payoffs":[]}},{"id":"si1-5","setId":"si1","number":"5","name":"Ivysaur","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare","stage":"Stage 1","hp":60,"retreat":1,"types":["Grass"],"subtype":"Grass","evolvesFrom":"Bulbasaur","weakness":"Fire","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Strange Scent","cost":"G","damage":0,"damageText":null,"text":"Each player flips; on heads that player distributes three counters of healing among their own Pokémon.","effect":{"type":"siRule","rule":"strangeScent"}},{"name":"Razor Leaf","cost":"GG","damage":30,"damageText":null,"text":"","effect":{"type":"noop"}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/5.png","imageLarge":"https://images.pokemontcg.io/si1/5_hires.png","deckMeta":{"roles":["heal"],"synergy":["heal"],"energyTypes":["Grass"],"preferredEnergyTypes":["Grass"],"conditionalAttackEnergyTypes":[],"preferredPartners":["Bulbasaur"],"inflicts":[],"payoffs":[]}},{"id":"si1-6","setId":"si1","number":"6","name":"Raticate","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare","stage":"Stage 1","hp":60,"retreat":0,"types":["Colorless"],"subtype":"Colorless","evolvesFrom":"Rattata","weakness":"Fighting","weaknessValue":"×2","resistance":"Psychic","resistanceValue":"-30","attacks":[{"name":"Sharp Teeth","cost":"CC","damage":10,"damageText":"10+","text":"Heads: 30 extra damage.","effect":{"type":"coinFlip","heads":{"type":"bonusDamage","amount":30}}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/6.png","imageLarge":"https://images.pokemontcg.io/si1/6_hires.png","deckMeta":{"roles":[],"synergy":[],"energyTypes":["Colorless"],"preferredEnergyTypes":["Colorless"],"conditionalAttackEnergyTypes":[],"preferredPartners":["Rattata"],"inflicts":[],"payoffs":[]}},{"id":"si1-7","setId":"si1","number":"7","name":"Ledyba","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare Holo","stage":"Basic","hp":40,"retreat":1,"types":["Grass"],"subtype":"Grass","evolvesFrom":null,"weakness":"Fire","weaknessValue":"×2","resistance":"Fighting","resistanceValue":"-30","attacks":[{"name":"Gnaw","cost":"C","damage":10,"damageText":null,"text":"","effect":{"type":"noop"}},{"name":"Agility","cost":"GG","damage":20,"damageText":null,"text":"Heads: block attack damage and effects next opposing turn.","effect":{"type":"coinFlip","heads":{"type":"preventDamage","target":"self","duration":"opponentTurn","effects":true}}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/7.png","imageLarge":"https://images.pokemontcg.io/si1/7_hires.png","deckMeta":{"roles":["wall"],"synergy":["wall"],"energyTypes":["Grass"],"preferredEnergyTypes":["Grass"],"conditionalAttackEnergyTypes":[],"preferredPartners":[],"inflicts":[],"payoffs":[]}},{"id":"si1-8","setId":"si1","number":"8","name":"Jigglypuff","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare","stage":"Basic","hp":50,"retreat":1,"types":["Colorless"],"subtype":"Colorless","evolvesFrom":null,"weakness":"Fighting","weaknessValue":"×2","resistance":"Psychic","resistanceValue":"-30","attacks":[{"name":"Tempting Eyes","cost":"C","damage":0,"damageText":null,"text":"Choose an opposing Benched Pokémon to switch in.","effect":{"type":"switch","side":"opponent"}},{"name":"Sing","cost":"C","damage":0,"damageText":null,"text":"Heads: Sleep.","effect":{"type":"coinFlip","heads":{"type":"status","target":"opponentActive","status":"sleep"}}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/8.png","imageLarge":"https://images.pokemontcg.io/si1/8_hires.png","deckMeta":{"roles":["control","status"],"synergy":["control","status"],"energyTypes":["Colorless"],"preferredEnergyTypes":["Colorless"],"conditionalAttackEnergyTypes":[],"preferredPartners":[],"inflicts":["sleep"],"payoffs":[]}},{"id":"si1-9","setId":"si1","number":"9","name":"Butterfree","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare","stage":"Stage 2","hp":80,"retreat":1,"types":["Grass"],"subtype":"Grass","evolvesFrom":"Metapod","weakness":"Fire","weaknessValue":"×2","resistance":"Fighting","resistanceValue":"-30","attacks":[{"name":"Fly","cost":"CCC","damage":30,"damageText":null,"text":"Heads: damage and attack protection; tails: miss.","effect":{"type":"coinAttackGate","heads":{"type":"preventDamage","target":"self","duration":"opponentTurn","effects":true}}},{"name":"Rainbow Powder","cost":"GGC","damage":20,"damageText":null,"text":"Heads: Paralyze; tails: Poison.","effect":{"type":"coinFlip","heads":{"type":"status","target":"opponentActive","status":"paralysis"},"tails":{"type":"status","target":"opponentActive","status":"poison"}}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/9.png","imageLarge":"https://images.pokemontcg.io/si1/9_hires.png","deckMeta":{"roles":["wall","status"],"synergy":["wall","status"],"energyTypes":["Grass"],"preferredEnergyTypes":["Grass"],"conditionalAttackEnergyTypes":[],"preferredPartners":["Metapod"],"inflicts":["paralysis","poison"],"payoffs":[]}},{"id":"si1-10","setId":"si1","number":"10","name":"Tentacruel","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare Holo","stage":"Stage 1","hp":60,"retreat":1,"types":["Water"],"subtype":"Water","evolvesFrom":"Tentacool","weakness":"Lightning","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Tentacle Grip","cost":"W","damage":0,"damageText":null,"text":"Flip once per attached Water Energy; draw two per heads.","effect":{"type":"siRule","rule":"tentacleGrip"}},{"name":"Poison Sting","cost":"WW","damage":20,"damageText":null,"text":"Heads: Paralyze.","effect":{"type":"coinFlip","heads":{"type":"status","target":"opponentActive","status":"paralysis"}}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/10.png","imageLarge":"https://images.pokemontcg.io/si1/10_hires.png","deckMeta":{"roles":["draw","status"],"synergy":["draw","status"],"energyTypes":["Water"],"preferredEnergyTypes":["Water"],"conditionalAttackEnergyTypes":[],"preferredPartners":["Tentacool"],"inflicts":["paralysis"],"payoffs":[]}},{"id":"si1-11","setId":"si1","number":"11","name":"Marill","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare","stage":"Basic","hp":40,"retreat":1,"types":["Water"],"subtype":"Water","evolvesFrom":null,"weakness":"Lightning","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Squirt","cost":"W","damage":0,"damageText":null,"text":"Choose any opposing Pokémon for 10, ignoring weakness and resistance.","effect":{"type":"selectedDamage","target":"opponentPokemon","amount":10,"ignoreWeakness":true,"ignoreResistance":true}},{"name":"Rolling Tackle","cost":"CC","damage":20,"damageText":null,"text":"","effect":{"type":"noop"}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/11.png","imageLarge":"https://images.pokemontcg.io/si1/11_hires.png","deckMeta":{"roles":["snipe"],"synergy":["snipe"],"energyTypes":["Water"],"preferredEnergyTypes":["Water"],"conditionalAttackEnergyTypes":[],"preferredPartners":[],"inflicts":[],"payoffs":[]}},{"id":"si1-12","setId":"si1","number":"12","name":"Lapras","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare","stage":"Basic","hp":70,"retreat":1,"types":["Water"],"subtype":"Water","evolvesFrom":null,"weakness":"Lightning","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Gentle Song","cost":"C","damage":0,"damageText":null,"text":"Heal both Active Pokémon by up to 20; opposing Active falls Asleep.","effect":{"type":"sequence","effects":[{"type":"heal","target":"self","amount":20},{"type":"heal","target":"opponentActive","amount":20},{"type":"status","target":"opponentActive","status":"sleep"}]}},{"name":"Ice Beam","cost":"WW","damage":20,"damageText":null,"text":"Heads: Paralyze.","effect":{"type":"coinFlip","heads":{"type":"status","target":"opponentActive","status":"paralysis"}}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/12.png","imageLarge":"https://images.pokemontcg.io/si1/12_hires.png","deckMeta":{"roles":["heal","status"],"synergy":["heal","status"],"energyTypes":["Water"],"preferredEnergyTypes":["Water"],"conditionalAttackEnergyTypes":[],"preferredPartners":[],"inflicts":["sleep","paralysis"],"payoffs":[]}},{"id":"si1-13","setId":"si1","number":"13","name":"Exeggutor","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare Holo","stage":"Stage 1","hp":70,"retreat":2,"types":["Grass"],"subtype":"Grass","evolvesFrom":"Exeggcute","weakness":"Fire","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Sharpshooter","cost":"G","damage":0,"damageText":null,"text":"Select any opponent Pokémon; flip per attached Grass Energy, 10 per heads without weakness/resistance.","effect":{"type":"selectedDamage","target":"opponentPokemon","amount":10,"siCoinType":"Grass","ignoreWeakness":true,"ignoreResistance":true}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/13.png","imageLarge":"https://images.pokemontcg.io/si1/13_hires.png","deckMeta":{"roles":["snipe","damageScaling"],"synergy":["snipe","damageScaling"],"energyTypes":["Grass"],"preferredEnergyTypes":["Grass"],"conditionalAttackEnergyTypes":[],"preferredPartners":["Exeggcute"],"inflicts":[],"payoffs":[]}},{"id":"si1-14","setId":"si1","number":"14","name":"Slowking","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare","stage":"Stage 1","hp":70,"retreat":2,"types":["Psychic"],"subtype":"Psychic","evolvesFrom":"Slowpoke","weakness":"Psychic","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Revelation","cost":"P","damage":0,"damageText":null,"text":"Heads: choose a Trainer from your deck.","effect":{"type":"coinFlip","heads":{"type":"searchChosen","source":"deck","amount":1,"filter":{"kind":"trainer"}}}},{"name":"Psychic","cost":"PC","damage":10,"damageText":"10+","text":"10 more per Energy card on opposing Active.","effect":{"type":"energyDamage","source":"opponent","amount":10,"countCards":true}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/14.png","imageLarge":"https://images.pokemontcg.io/si1/14_hires.png","deckMeta":{"roles":["search"],"synergy":["search"],"energyTypes":["Psychic"],"preferredEnergyTypes":["Psychic"],"conditionalAttackEnergyTypes":[],"preferredPartners":["Slowpoke"],"inflicts":[],"payoffs":[]}},{"id":"si1-15","setId":"si1","number":"15","name":"Wartortle","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare","stage":"Stage 1","hp":60,"retreat":1,"types":["Water"],"subtype":"Water","evolvesFrom":"Squirtle","weakness":"Lightning","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Water Gun","cost":"WW","damage":20,"damageText":"20+","text":"10 per extra Water beyond two, maximum +20.","effect":{"type":"energyDamage","source":"self","energyType":"Water","extraAbove":2,"maxCount":2,"amount":10}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/15.png","imageLarge":"https://images.pokemontcg.io/si1/15_hires.png","deckMeta":{"roles":[],"synergy":[],"energyTypes":["Water"],"preferredEnergyTypes":["Water"],"conditionalAttackEnergyTypes":[],"preferredPartners":["Squirtle"],"inflicts":[],"payoffs":[]}},{"id":"si1-16","setId":"si1","number":"16","name":"Lickitung","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare Holo","stage":"Basic","hp":70,"retreat":2,"types":["Colorless"],"subtype":"Colorless","evolvesFrom":null,"weakness":"Fighting","weaknessValue":"×2","resistance":"Psychic","resistanceValue":"-30","attacks":[{"name":"Lick Wounds","cost":"C","damage":0,"damageText":null,"text":"Heads: heal 20 from any damaged Pokémon on either side.","effect":{"type":"siRule","rule":"lickWounds"}},{"name":"Tongue Stretch","cost":"CC","damage":0,"damageText":null,"text":"Heads: choose any opposing Pokémon for 20, ignoring weakness and resistance.","effect":{"type":"selectedDamage","target":"opponentPokemon","amount":20,"siSingleCoin":true,"ignoreWeakness":true,"ignoreResistance":true}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/16.png","imageLarge":"https://images.pokemontcg.io/si1/16_hires.png","deckMeta":{"roles":["heal","snipe"],"synergy":["heal","snipe"],"energyTypes":["Colorless"],"preferredEnergyTypes":["Colorless"],"conditionalAttackEnergyTypes":[],"preferredPartners":[],"inflicts":[],"payoffs":[]}},{"id":"si1-17","setId":"si1","number":"17","name":"Vileplume","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare","stage":"Stage 2","hp":70,"retreat":2,"types":["Grass"],"subtype":"Grass","evolvesFrom":"Gloom","weakness":"Fire","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Paradise Pollen","cost":"G","damage":0,"damageText":null,"text":"Heads: heal self by 20, then choose a damaged friendly Benched Pokémon to heal by 20.","effect":{"type":"siRule","rule":"paradisePollen"}},{"name":"Horrid Pollen","cost":"GGC","damage":30,"damageText":null,"text":"Heads: Paralyze; tails: Confuse.","effect":{"type":"coinFlip","heads":{"type":"status","target":"opponentActive","status":"paralysis"},"tails":{"type":"status","target":"opponentActive","status":"confusion"}}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/17.png","imageLarge":"https://images.pokemontcg.io/si1/17_hires.png","deckMeta":{"roles":["heal","status"],"synergy":["heal","status"],"energyTypes":["Grass"],"preferredEnergyTypes":["Grass"],"conditionalAttackEnergyTypes":[],"preferredPartners":["Gloom"],"inflicts":["paralysis","confusion"],"payoffs":[]}},{"id":"si1-18","setId":"si1","number":"18","name":"Primeape","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare","stage":"Stage 1","hp":60,"retreat":1,"types":["Fighting"],"subtype":"Fighting","evolvesFrom":"Mankey","weakness":"Psychic","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Low Kick","cost":"F","damage":20,"damageText":null,"text":"","effect":{"type":"noop"}},{"name":"Rampage","cost":"FF","damage":20,"damageText":"20+","text":"10 extra per own damage counter; tails: self Confusion.","effect":{"type":"sequence","effects":[{"type":"damageFromDamage","source":"self","amount":1},{"type":"coinFlip","tails":{"type":"status","target":"self","status":"confusion"}}]}}],"abilities":[],"baby":false,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/si1/18.png","imageLarge":"https://images.pokemontcg.io/si1/18_hires.png","deckMeta":{"roles":["damageScaling"],"synergy":["damageScaling"],"energyTypes":["Fighting"],"preferredEnergyTypes":["Fighting"],"conditionalAttackEnergyTypes":[],"preferredPartners":["Mankey"],"inflicts":[],"payoffs":[]}}];
CARDS.push(...SI_CARDS);
const BP_SET=Object.freeze({id:"bp",name:"Best of Game",series:"Other",releaseDate:"2002-12-01",cardCount:9,printedTotal:9,complete:true,mixedOnly:true});
const BP_CARDS=[{"id":"bp-1","name":"Electabuzz","setId":"bp","number":"1","kind":"pokemon","battleFormat":"classic","source":"tcg","battleEnabled":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/bp/1.png","imageLarge":"https://images.pokemontcg.io/bp/1_hires.png","stage":"Basic","subtype":"Lightning","types":["Lightning"],"hp":70,"retreat":2,"weakness":"Fighting","weaknessValue":"×2","resistance":null,"resistanceValue":null,"evolvesFrom":null,"points":1,"attacks":[{"name":"Thundershock","cost":"L","damage":10,"effect":{"type":"coinFlip","heads":{"type":"status","target":"opponentActive","status":"paralysis"}},"text":"Flip a coin. On heads, the Defending Pokémon becomes Paralyzed."},{"name":"Thunderpunch","cost":"LC","damage":30,"effect":{"type":"coinFlip","heads":{"type":"bonusDamage","amount":10},"tails":{"type":"selfDamage","amount":10}},"text":"Flip a coin. On heads, add 10 damage; on tails, Electabuzz takes 10 damage."}],"abilities":[],"ability":null,"deckEligible":true,"rarity":"Promo","deckMeta":{"roles":["status","damageScaling"],"synergy":["status","damageScaling"],"inflicts":["paralysis"],"energyTypes":["Lightning"],"preferredEnergyTypes":["Lightning"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"bp-2","name":"Hitmonchan","setId":"bp","number":"2","kind":"pokemon","battleFormat":"classic","source":"tcg","battleEnabled":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/bp/2.png","imageLarge":"https://images.pokemontcg.io/bp/2_hires.png","stage":"Basic","subtype":"Fighting","types":["Fighting"],"hp":70,"retreat":2,"weakness":"Psychic","weaknessValue":"×2","resistance":null,"resistanceValue":null,"evolvesFrom":null,"points":1,"attacks":[{"name":"Jab","cost":"F","damage":20,"effect":{"type":"noop"},"printedText":""},{"name":"Special Punch","cost":"FFC","damage":40,"effect":{"type":"noop"},"printedText":""}],"abilities":[],"ability":null,"deckEligible":true,"rarity":"Promo","deckMeta":{"roles":[],"synergy":[],"inflicts":[],"energyTypes":["Fighting"],"preferredEnergyTypes":["Fighting"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"bp-3","setId":"bp","number":"3","name":"Professor Elm","source":"tcg","battleFormat":"classic","kind":"trainer","rarity":"Promo","trainerType":"Item","text":"Shuffle your hand into your deck; draw seven. You cannot play another Trainer this turn.","effect":{"type":"neoRule","rule":"elm"},"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"image":"https://images.pokemontcg.io/bp/3.png","imageLarge":"https://images.pokemontcg.io/bp/3_hires.png","deckMeta":{"roles":["draw","handRefresh"],"synergy":["draw","handRefresh"],"inflicts":[],"energyTypes":[],"preferredEnergyTypes":[],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Rocket's Scizor","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":60,"retreat":2,"types":["Metal"],"subtype":"Metal","weakness":"Fire","weaknessValue":"×2","resistance":"Grass","resistanceValue":"-30","attacks":[{"name":"Focus","cost":"C","damage":0,"effect":{"type":"nextAttackBonus","attackName":"Agility","amount":20},"text":"Next turn Agility gains 20 base damage.","damageText":null},{"name":"Agility","cost":"MCC","damage":20,"effect":{"type":"coinFlip","heads":{"type":"preventDamage","target":"self","duration":"opponentTurn","effects":true}},"text":"Heads: prevent attack damage and effects next opposing turn.","damageText":null}],"abilities":[],"evolvesFrom":null,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"id":"bp-4","setId":"bp","number":"4","rarity":"Promo","image":"https://images.pokemontcg.io/bp/4.png","imageLarge":"https://images.pokemontcg.io/bp/4_hires.png","deckMeta":{"roles":["defense","damageScaling"],"synergy":["defense","damageScaling"],"inflicts":[],"energyTypes":["Metal"],"preferredEnergyTypes":["Metal"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Rocket's Sneasel","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":60,"retreat":1,"types":["Darkness"],"subtype":"Darkness","weakness":"Fighting","weaknessValue":"×2","resistance":"Psychic","resistanceValue":"-30","attacks":[{"name":"Entrap","cost":"D","damage":0,"effect":{"type":"lock","target":"opponentActive","action":"retreat","duration":"opponentTurn"},"text":"Prevent opposing Active retreat next turn.","damageText":null},{"name":"Continuous Scratch","cost":"CC","damage":0,"effect":{"type":"coinDamage","coins":4,"amount":10,"mode":"replace"},"text":"Four flips; 10 damage per heads.","damageText":"10×"}],"abilities":[],"evolvesFrom":null,"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"id":"bp-5","setId":"bp","number":"5","rarity":"Promo","image":"https://images.pokemontcg.io/bp/5.png","imageLarge":"https://images.pokemontcg.io/bp/5_hires.png","deckMeta":{"roles":["retreatLock","damageScaling"],"synergy":["retreatLock","damageScaling"],"inflicts":[],"energyTypes":["Darkness"],"preferredEnergyTypes":["Darkness"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Dark Ivysaur","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 1","hp":50,"retreat":2,"types":["Grass"],"subtype":"Grass","weakness":"Fire","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Fury Strikes","cost":"GG","damage":0,"effect":{"type":"bpFuryStrikes"},"text":"Opponent distributes three 10-damage markers across their own board; no weakness or resistance.","damageText":null}],"abilities":[{"name":"Vine Pull","text":"After retreating, choose an opposing Benched Pokémon to switch in.","effect":{"type":"switch","side":"opponent"},"type":"triggered","event":"retreated","printedPowerType":"body"}],"evolvesFrom":"Bulbasaur","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"id":"bp-6","setId":"bp","number":"6","rarity":"Promo","image":"https://images.pokemontcg.io/bp/6.png","imageLarge":"https://images.pokemontcg.io/bp/6_hires.png","deckMeta":{"roles":["spread","switch"],"synergy":["spread","switch"],"inflicts":[],"energyTypes":["Grass"],"preferredEnergyTypes":["Grass"],"preferredPartners":["Bulbasaur"],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Dark Venusaur","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 2","hp":70,"retreat":2,"types":["Grass"],"subtype":"Grass","weakness":"Fire","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Horrid Pollen","cost":"GGG","damage":30,"effect":{"type":"sequence","effects":[{"type":"status","target":"opponentActive","status":"poison"},{"type":"coinFlip","heads":{"type":"coinFlip","heads":{"type":"status","target":"opponentActive","status":"confusion"},"tails":{"type":"status","target":"opponentActive","status":"sleep"}},"tails":{"type":"coinFlip","heads":{"type":"status","target":"opponentActive","status":"sleep"},"tails":{"type":"status","target":"opponentActive","status":"paralysis"}}}]},"text":"Two flips: always Poison; two heads Confusion, one Sleep, zero Paralysis.","damageText":null}],"abilities":[],"evolvesFrom":"Dark Ivysaur","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"id":"bp-7","setId":"bp","number":"7","rarity":"Promo","image":"https://images.pokemontcg.io/bp/7.png","imageLarge":"https://images.pokemontcg.io/bp/7_hires.png","deckMeta":{"roles":["status"],"synergy":["status"],"inflicts":["poison","confusion","sleep","paralysis"],"energyTypes":["Grass"],"preferredEnergyTypes":["Grass"],"preferredPartners":["Dark Ivysaur"],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"bp-8","setId":"bp","number":"8","name":"Rocket's Mewtwo","source":"tcg","battleFormat":"classic","kind":"pokemon","stage":"Basic","hp":70,"retreat":2,"types":["Psychic"],"subtype":"Psychic","evolvesFrom":null,"weakness":"Psychic","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Juxtapose","cost":"P","damage":0,"damageText":null,"effect":{"type":"gymRule","rule":"challengeJuxtapose"},"text":"Flip a coin. On heads, swap the number of damage counters on Rocket's Mewtwo and the defender."},{"name":"Hypnoblast","cost":"PP","damage":20,"damageText":null,"effect":{"type":"coinFlip","heads":{"type":"status","status":"sleep","target":"opponentActive"}},"text":"Flip a coin. On heads, put the defender Asleep."},{"name":"Psyburn","cost":"PPPC","damage":60,"damageText":null,"effect":{"type":"noop"},"text":""}],"abilities":[],"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"rarity":"Promo","image":"https://images.pokemontcg.io/bp/8.png","imageLarge":"https://images.pokemontcg.io/bp/8_hires.png","deckMeta":{"roles":["damageScaling","status"],"synergy":["damageScaling","status"],"inflicts":["sleep"],"energyTypes":["Psychic"],"preferredEnergyTypes":["Psychic"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"bp-9","setId":"bp","number":"9","name":"Rocket's Hitmonchan","source":"tcg","battleFormat":"classic","kind":"pokemon","stage":"Basic","hp":60,"retreat":1,"types":["Fighting"],"subtype":"Fighting","evolvesFrom":null,"weakness":"Psychic","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Crosscounter","cost":"F","damage":0,"damageText":null,"effect":{"type":"gymRule","rule":"crosscounter"},"text":"If damaged by an attack during the opponent's next turn, flip a coin. On heads, deal double that damage to the attacking Pokémon."},{"name":"Magnum Punch","cost":"FFC","damage":50,"damageText":null,"effect":{"type":"noop"},"text":""}],"abilities":[],"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"rarity":"Promo","image":"https://images.pokemontcg.io/bp/9.png","imageLarge":"https://images.pokemontcg.io/bp/9_hires.png","deckMeta":{"roles":["defense","damageScaling"],"synergy":["defense","damageScaling"],"inflicts":[],"energyTypes":["Fighting"],"preferredEnergyTypes":["Fighting"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}}];
CARDS.push(...BP_CARDS);
const DV1_SET=Object.freeze({id:"dv1",name:"Dragon Vault",series:"Black & White",releaseDate:"2012-10-05",cardCount:21,printedTotal:20,complete:true,mixedOnly:true});
const DV1_CARDS=[{"name":"Dratini","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":40,"retreat":1,"types":["Dragon"],"subtype":"Dragon","weakness":"Dragon","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Wrap","cost":"GL","damage":20,"effect":{"type":"coinFlip","heads":{"type":"status","target":"opponentActive","status":"paralysis"}},"text":"Heads: Paralyze the opposing Active.","damageText":"20"}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"id":"dv1-1","setId":"dv1","number":"1","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/1.png","imageLarge":"https://images.pokemontcg.io/dv1/1_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["status"],"synergy":["status"],"inflicts":["paralysis"],"energyTypes":["Grass","Lightning"],"preferredEnergyTypes":["Grass","Lightning"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Dratini","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":40,"retreat":1,"types":["Dragon"],"subtype":"Dragon","weakness":"Dragon","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Hypnotic Gaze","cost":"G","damage":0,"effect":{"type":"status","target":"opponentActive","status":"sleep"},"text":"The opposing Active falls Asleep.","damageText":null},{"name":"Tail Whap","cost":"L","damage":10,"effect":{"type":"noop"},"text":"","damageText":"10"}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"id":"dv1-2","setId":"dv1","number":"2","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/2.png","imageLarge":"https://images.pokemontcg.io/dv1/2_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["status"],"synergy":["status"],"inflicts":["sleep"],"energyTypes":["Grass","Lightning"],"preferredEnergyTypes":["Grass","Lightning"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Dragonair","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 1","hp":70,"retreat":2,"types":["Dragon"],"subtype":"Dragon","weakness":"Dragon","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Tail Whap","cost":"CC","damage":20,"effect":{"type":"noop"},"text":"","damageText":"20"},{"name":"Dragon Pulse","cost":"GLC","damage":70,"effect":{"type":"discardTop","amount":1,"side":"self"},"text":"Discard the top card of your deck.","damageText":"70"}],"abilities":[],"evolvesFrom":"Dratini","prizeCards":1,"id":"dv1-3","setId":"dv1","number":"3","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/3.png","imageLarge":"https://images.pokemontcg.io/dv1/3_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["control"],"synergy":["control"],"inflicts":[],"energyTypes":["Grass","Lightning"],"preferredEnergyTypes":["Grass","Lightning"],"preferredPartners":["Dratini"],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Dragonair","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 1","hp":70,"retreat":2,"types":["Dragon"],"subtype":"Dragon","weakness":"Dragon","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Healing Melody","cost":"G","damage":0,"effect":{"type":"heal","target":"selfAll","amount":10},"text":"Heal 10 from each of your Pokémon.","damageText":null},{"name":"Slam","cost":"LC","damage":0,"effect":{"type":"coinDamage","coins":2,"amount":30,"mode":"replace"},"text":"Two flips; 30 per heads.","damageText":"30×"}],"abilities":[],"evolvesFrom":"Dratini","prizeCards":1,"id":"dv1-4","setId":"dv1","number":"4","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/4.png","imageLarge":"https://images.pokemontcg.io/dv1/4_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["heal","damageScaling"],"synergy":["heal","damageScaling"],"inflicts":[],"energyTypes":["Grass","Lightning"],"preferredEnergyTypes":["Grass","Lightning"],"preferredPartners":["Dratini"],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Dragonite","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 2","hp":150,"retreat":3,"types":["Dragon"],"subtype":"Dragon","weakness":"Dragon","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Hyper Beam","cost":"LCC","damage":50,"effect":{"type":"coinFlip","heads":{"type":"discardEnergyCard","target":"opponentActive","amount":1}},"text":"Heads: discard an Energy from the opposing Active.","damageText":"50"},{"name":"Hurricane Tail","cost":"GCCC","damage":0,"effect":{"type":"coinDamage","coins":4,"amount":60,"mode":"replace"},"text":"Four flips; 60 per heads.","damageText":"60×"}],"abilities":[],"evolvesFrom":"Dragonair","prizeCards":1,"id":"dv1-5","setId":"dv1","number":"5","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/5.png","imageLarge":"https://images.pokemontcg.io/dv1/5_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["control","damageScaling"],"synergy":["control","damageScaling"],"inflicts":[],"energyTypes":["Lightning","Grass"],"preferredEnergyTypes":["Lightning","Grass"],"preferredPartners":["Dragonair"],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Bagon","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":50,"retreat":1,"types":["Dragon"],"subtype":"Dragon","weakness":"Dragon","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Headbutt","cost":"C","damage":10,"effect":{"type":"noop"},"text":"","damageText":"10"},{"name":"Dragon Claw","cost":"RW","damage":20,"effect":{"type":"noop"},"text":"","damageText":"20"}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"id":"dv1-6","setId":"dv1","number":"6","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/6.png","imageLarge":"https://images.pokemontcg.io/dv1/6_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":[],"synergy":[],"inflicts":[],"energyTypes":["Fire","Water"],"preferredEnergyTypes":["Fire","Water"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Shelgon","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 1","hp":80,"retreat":3,"types":["Dragon"],"subtype":"Dragon","weakness":"Dragon","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Knock Away","cost":"C","damage":10,"effect":{"type":"coinFlip","heads":{"type":"bonusDamage","amount":20}},"text":"Heads: 20 more damage.","damageText":"10+"},{"name":"Rollout","cost":"RWC","damage":50,"effect":{"type":"noop"},"text":"","damageText":"50"}],"abilities":[],"evolvesFrom":"Bagon","prizeCards":1,"id":"dv1-7","setId":"dv1","number":"7","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/7.png","imageLarge":"https://images.pokemontcg.io/dv1/7_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["damageScaling"],"synergy":["damageScaling"],"inflicts":[],"energyTypes":["Fire","Water"],"preferredEnergyTypes":["Fire","Water"],"preferredPartners":["Bagon"],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Salamence","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 2","hp":140,"retreat":2,"types":["Dragon"],"subtype":"Dragon","weakness":"Dragon","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Shred","cost":"RWCC","damage":90,"effect":{"type":"damageRule","ignoreEffects":true},"text":"Ignore effects on the defending Pokémon.","damageText":"90"}],"abilities":[{"name":"Scornful Storm","text":"Once during your turn, you may have your opponent discard down to four cards.","effect":{"type":"trimHand","side":"opponent","maxSize":4,"chooseBy":"owner","condition":{"type":"swsh10OpponentHandAtLeast","amount":5}},"type":"activated","oncePerTurn":true,"printedPowerType":"ability"}],"evolvesFrom":"Shelgon","prizeCards":1,"id":"dv1-8","setId":"dv1","number":"8","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/8.png","imageLarge":"https://images.pokemontcg.io/dv1/8_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["control"],"synergy":["control"],"inflicts":[],"energyTypes":["Fire","Water"],"preferredEnergyTypes":["Fire","Water"],"preferredPartners":["Shelgon"],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Latias","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":100,"retreat":1,"types":["Dragon"],"subtype":"Dragon","weakness":"Dragon","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Energy Assist","cost":"C","damage":0,"effect":{"type":"neoRule","rule":"bw5:energyAssist"},"text":"Attach a basic Energy from your discard pile to a friendly Benched Pokémon.","damageText":null},{"name":"Sky Heal","cost":"RP","damage":40,"effect":{"type":"heal","target":"self","amount":20,"condition":{"type":"pokemonPresent","zone":"bench","filter":{"name":"Latios"}}},"text":"If Latios is on your Bench, heal 20 from this Pokémon.","damageText":"40"}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"id":"dv1-9","setId":"dv1","number":"9","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/9.png","imageLarge":"https://images.pokemontcg.io/dv1/9_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["energyAcceleration","heal"],"synergy":["energyAcceleration","heal"],"inflicts":[],"energyTypes":["Fire","Psychic"],"preferredEnergyTypes":["Fire","Psychic"],"preferredPartners":["Latios"],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Latios","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":100,"retreat":1,"types":["Dragon"],"subtype":"Dragon","weakness":"Dragon","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Sky Blade","cost":"WC","damage":20,"effect":{"type":"bonusDamage","amount":20,"condition":{"type":"pokemonPresent","zone":"bench","filter":{"name":"Latias"}}},"text":"If Latias is on your Bench, add 20 damage.","damageText":"20+"},{"name":"Speed Wing","cost":"PCC","damage":60,"effect":{"type":"noop"},"text":"","damageText":"60"}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"id":"dv1-10","setId":"dv1","number":"10","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/10.png","imageLarge":"https://images.pokemontcg.io/dv1/10_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["damageScaling"],"synergy":["damageScaling"],"inflicts":[],"energyTypes":["Water","Psychic"],"preferredEnergyTypes":["Water","Psychic"],"preferredPartners":["Latias"],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dv1-11","setId":"dv1","number":"11","name":"Rayquaza","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/11.png","imageLarge":"https://images.pokemontcg.io/dv1/11_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"stage":"Basic","hp":120,"types":["Dragon"],"subtype":"Dragon","evolvesFrom":null,"retreat":3,"weakness":"Dragon","weaknessValue":"×2","weaknesses":[{"type":"Dragon","value":"×2"}],"resistance":null,"resistanceValue":null,"resistances":[],"attacks":[{"name":"Dragon Pulse","cost":"L","damage":40,"damageText":"40","text":"Discard the top 2 cards of your deck.","effect":{"type":"discardTop","amount":2,"side":"self"}},{"name":"Shred","cost":"RLC","damage":90,"damageText":"90","text":"This attack's damage isn't affected by any effects on the Defending Pokémon.","effect":{"type":"damageRule","ignoreEffects":true}}],"abilities":[],"tags":["secret-rare"],"prizeCards":1,"noPrize":false,"pokemonEX":false,"isPokemonSP":false,"isLevelX":false,"deckMeta":{"roles":["control"],"synergy":["control"],"inflicts":[],"energyTypes":["Lightning","Fire"],"preferredEnergyTypes":["Lightning","Fire"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Axew","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":40,"retreat":1,"types":["Dragon"],"subtype":"Dragon","weakness":"Dragon","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Signs of Evolution","cost":"F","damage":0,"effect":{"type":"coinFlip","heads":{"type":"searchChosen","source":"deck","amount":1,"filter":{"kind":"pokemon","name":"Fraxure"}}},"text":"Heads: search your deck for Fraxure, put it in your hand, then shuffle.","damageText":null},{"name":"Scratch","cost":"M","damage":10,"effect":{"type":"noop"},"text":"","damageText":"10"}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"id":"dv1-12","setId":"dv1","number":"12","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/12.png","imageLarge":"https://images.pokemontcg.io/dv1/12_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["search"],"synergy":["search"],"inflicts":[],"energyTypes":["Fighting","Metal"],"preferredEnergyTypes":["Fighting","Metal"],"preferredPartners":["Fraxure"],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Axew","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":50,"retreat":1,"types":["Dragon"],"subtype":"Dragon","weakness":"Dragon","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Lunge","cost":"FM","damage":0,"effect":{"type":"coinDamage","coins":1,"amount":30,"mode":"replace"},"text":"Tails: this attack does nothing.","damageText":"30"}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"id":"dv1-13","setId":"dv1","number":"13","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/13.png","imageLarge":"https://images.pokemontcg.io/dv1/13_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["damageScaling"],"synergy":["damageScaling"],"inflicts":[],"energyTypes":["Fighting","Metal"],"preferredEnergyTypes":["Fighting","Metal"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Fraxure","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 1","hp":70,"retreat":1,"types":["Dragon"],"subtype":"Dragon","weakness":"Dragon","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Dragon Claw","cost":"FMC","damage":60,"effect":{"type":"noop"},"text":"","damageText":"60"}],"abilities":[{"name":"Grit","text":"If affected by a Special Condition, attacks do 40 more damage.","effect":{"type":"modifier","stat":"attackDamage","amount":40,"scope":"self","condition":{"type":"selfSpecialCondition"},"duration":"whileInPlay"},"type":"passive","printedPowerType":"ability"}],"evolvesFrom":"Axew","prizeCards":1,"id":"dv1-14","setId":"dv1","number":"14","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/14.png","imageLarge":"https://images.pokemontcg.io/dv1/14_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["damageScaling"],"synergy":["damageScaling"],"inflicts":[],"energyTypes":["Fighting","Metal"],"preferredEnergyTypes":["Fighting","Metal"],"preferredPartners":["Axew"],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Fraxure","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 1","hp":80,"retreat":2,"types":["Dragon"],"subtype":"Dragon","weakness":"Dragon","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Scratch","cost":"MC","damage":20,"effect":{"type":"noop"},"text":"","damageText":"20"},{"name":"Sharp Fang","cost":"FCC","damage":40,"effect":{"type":"noop"},"text":"","damageText":"40"}],"abilities":[],"evolvesFrom":"Axew","prizeCards":1,"id":"dv1-15","setId":"dv1","number":"15","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/15.png","imageLarge":"https://images.pokemontcg.io/dv1/15_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":[],"synergy":[],"inflicts":[],"energyTypes":["Metal","Fighting"],"preferredEnergyTypes":["Metal","Fighting"],"preferredPartners":["Axew"],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Haxorus","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 2","hp":140,"retreat":2,"types":["Dragon"],"subtype":"Dragon","weakness":"Dragon","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Axe Slugger","cost":"CC","damage":60,"effect":{"type":"bonusDamage","amount":60,"condition":{"type":"opponentMatches","filter":{"subtype":"Colorless"}}},"text":"60 more damage against Colorless Pokémon.","damageText":"60+"},{"name":"Dragon Pulse","cost":"FMCC","damage":100,"effect":{"type":"discardTop","amount":1,"side":"self"},"text":"Discard the top card of your deck.","damageText":"100"}],"abilities":[],"evolvesFrom":"Fraxure","prizeCards":1,"id":"dv1-16","setId":"dv1","number":"16","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/16.png","imageLarge":"https://images.pokemontcg.io/dv1/16_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["damageScaling","control"],"synergy":["damageScaling","control"],"inflicts":[],"energyTypes":["Fighting","Metal"],"preferredEnergyTypes":["Fighting","Metal"],"preferredPartners":["Fraxure"],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Druddigon","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":110,"retreat":2,"types":["Dragon"],"subtype":"Dragon","weakness":"Dragon","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Tight Jaw","cost":"CC","damage":20,"effect":{"type":"coinFlip","heads":{"type":"status","target":"opponentActive","status":"paralysis"}},"text":"Heads: Paralyze the opposing Active.","damageText":"20"},{"name":"Dragon Tail","cost":"RWC","damage":0,"effect":{"type":"coinDamage","coins":2,"amount":80,"mode":"replace"},"text":"Two flips; 80 per heads.","damageText":"80×"}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"id":"dv1-17","setId":"dv1","number":"17","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/17.png","imageLarge":"https://images.pokemontcg.io/dv1/17_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["status","damageScaling"],"synergy":["status","damageScaling"],"inflicts":["paralysis"],"energyTypes":["Fire","Water"],"preferredEnergyTypes":["Fire","Water"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dv1-18","setId":"dv1","number":"18","name":"Exp. Share","source":"tcg","battleFormat":"classic","kind":"trainer","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/18.png","imageLarge":"https://images.pokemontcg.io/dv1/18_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"trainerType":"Tool","text":"Attach a Pokémon Tool to 1 of your Pokémon that doesn't already have a Pokémon Tool attached to it.\nWhen your Active Pokémon is Knocked Out by damage from an opponent's attack, you may move 1 basic Energy card that was attached to that Pokémon to the Pokémon this card is attached to.\nYou may play as many Item cards as you like during your turn (before your attack).","effect":{"type":"neoRule","rule":"bw4:expShare"},"tags":[],"deckMeta":{"roles":["energyAcceleration"],"synergy":["energyAcceleration"],"inflicts":[],"energyTypes":[],"preferredEnergyTypes":[],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"First Ticket","source":"tcg","battleFormat":"classic","kind":"trainer","trainerType":"Item","text":"Before the first-player coin toss, play this card to go first. If both players play it, toss as normal. Only one per player.","effect":{"type":"noop","openingOnly":"firstTicket"},"id":"dv1-19","setId":"dv1","number":"19","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/19.png","imageLarge":"https://images.pokemontcg.io/dv1/19_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["setup"],"synergy":["setup"],"inflicts":[],"energyTypes":[],"preferredEnergyTypes":[],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dv1-20","setId":"dv1","number":"20","name":"Super Rod","source":"tcg","battleFormat":"classic","kind":"trainer","rarity":"Rare Holo","image":"https://images.pokemontcg.io/dv1/20.png","imageLarge":"https://images.pokemontcg.io/dv1/20_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"trainerType":"Item","text":"Shuffle 3 in any combination of Pokémon and basic Energy cards from your discard pile back into your deck.\nYou may play as many Item cards as you like during your turn (before your attack).","effect":{"type":"neoRule","rule":"bw3:superRod"},"tags":[],"deckMeta":{"roles":["recovery"],"synergy":["recovery"],"inflicts":[],"energyTypes":[],"preferredEnergyTypes":[],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"name":"Kyurem","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":130,"retreat":2,"types":["Dragon"],"subtype":"Dragon","weakness":"Dragon","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Dragon Claw","cost":"CCC","damage":60,"effect":{"type":"noop"},"text":"","damageText":"60"},{"name":"Blizzard","cost":"WPCC","damage":90,"effect":{"type":"benchDamage","amount":10,"side":"opponent","all":true},"text":"10 damage to every opposing Benched Pokémon; no Weakness or Resistance.","damageText":"90"}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"id":"dv1-21","setId":"dv1","number":"21","rarity":"Rare Secret","image":"https://images.pokemontcg.io/dv1/21.png","imageLarge":"https://images.pokemontcg.io/dv1/21_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["spread"],"synergy":["spread"],"inflicts":[],"energyTypes":["Water","Psychic"],"preferredEnergyTypes":["Water","Psychic"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}}];
CARDS.push(...DV1_CARDS);
const DC1_SET=Object.freeze({id:"dc1",name:"Double Crisis",series:"XY",releaseDate:"2015-03-25",cardCount:34,printedTotal:34,complete:true,mixedOnly:true});
const DC1_CARDS=[{"id":"dc1-1","setId":"dc1","number":"1","name":"Team Magma's Numel","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":70,"retreat":2,"types":["Fire"],"subtype":"Fire","weakness":"Water","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Ember","cost":"RC","damage":30,"damageText":"30","effect":{"type":"discardEnergyCard","target":"self","amount":1},"text":"Discard an attached Energy."}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"rarity":"Common","image":"https://images.pokemontcg.io/dc1/1.png","imageLarge":"https://images.pokemontcg.io/dc1/1_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["attacker"],"synergy":["magma","attacker"],"inflicts":[],"energyTypes":["Fire"],"preferredEnergyTypes":["Fire"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-2","setId":"dc1","number":"2","name":"Team Magma's Camerupt","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 1","hp":110,"retreat":3,"types":["Fire"],"subtype":"Fire","weakness":"Water","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Flame Ball","cost":"RCC","damage":60,"damageText":"60","effect":{"type":"moveEnergy","source":"self","target":"selfBench","amount":1,"allowedEnergyTypes":["Grass","Fire","Water","Lightning","Psychic","Fighting","Darkness","Metal","Fairy"]},"text":"Move a basic Energy to a friendly Benched Pokémon."}],"abilities":[{"name":"Burning Draft","type":"activated","oncePerTurn":true,"printedPowerType":"ability","effect":{"type":"attachEnergyFromDiscard","target":"self","amount":1,"allowedEnergyTypes":["Fire","Fighting"]},"text":"Attach a basic Fire or Fighting Energy from discard to this Pokémon."}],"evolvesFrom":"Team Magma's Numel","prizeCards":1,"rarity":"Rare Holo","image":"https://images.pokemontcg.io/dc1/2.png","imageLarge":"https://images.pokemontcg.io/dc1/2_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["energy-ramp","attacker"],"synergy":["magma","energy-ramp","attacker"],"inflicts":[],"energyTypes":["Fire"],"preferredEnergyTypes":["Fire"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-3","setId":"dc1","number":"3","name":"Team Aqua's Spheal","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":60,"retreat":2,"types":["Water"],"subtype":"Water","weakness":"Metal","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Water Gun","cost":"W","damage":10,"damageText":"10","effect":{"type":"noop"},"text":""}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"rarity":"Common","image":"https://images.pokemontcg.io/dc1/3.png","imageLarge":"https://images.pokemontcg.io/dc1/3_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["attacker"],"synergy":["aqua","attacker"],"inflicts":[],"energyTypes":["Water"],"preferredEnergyTypes":["Water"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-4","setId":"dc1","number":"4","name":"Team Aqua's Sealeo","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 1","hp":90,"retreat":3,"types":["Water"],"subtype":"Water","weakness":"Metal","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Splatter","cost":"WC","damage":0,"damageText":null,"effect":{"type":"selectedDamage","target":"opponentPokemon","amount":20},"text":"Deal 20 to a chosen opposing Pokémon."},{"name":"Hail Storm","cost":"WCC","damage":60,"damageText":"60+","effect":{"type":"bonusDamage","amount":60,"condition":{"type":"opponentFaction","faction":"Magma"}},"text":"60 extra damage against Team Magma."}],"abilities":[],"evolvesFrom":"Team Aqua's Spheal","prizeCards":1,"rarity":"Common","image":"https://images.pokemontcg.io/dc1/4.png","imageLarge":"https://images.pokemontcg.io/dc1/4_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["snipe","attacker"],"synergy":["aqua","snipe","attacker"],"inflicts":[],"energyTypes":["Water"],"preferredEnergyTypes":["Water"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-5","setId":"dc1","number":"5","name":"Team Aqua's Walrein","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 2","hp":140,"retreat":4,"types":["Water"],"subtype":"Water","weakness":"Metal","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Power Blow","cost":"C","damage":0,"damageText":"30×","effect":{"type":"energyDamage","amount":30,"source":"self"},"text":"30 damage per attached Energy unit."},{"name":"Dual Blizzard","cost":"WWWC","damage":0,"damageText":null,"effect":{"type":"sm7Rule","rule":"dc1DualBlizzard"},"text":"Discard two Water Energy from this Pokémon; deal 80 damage to two distinct opposing Pokémon."}],"abilities":[],"evolvesFrom":"Team Aqua's Sealeo","prizeCards":1,"rarity":"Rare Holo","image":"https://images.pokemontcg.io/dc1/5.png","imageLarge":"https://images.pokemontcg.io/dc1/5_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["attacker","snipe"],"synergy":["aqua","attacker","snipe"],"inflicts":[],"energyTypes":["Water"],"preferredEnergyTypes":["Water"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-6","setId":"dc1","number":"6","name":"Team Aqua's Kyogre-EX","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":190,"retreat":4,"types":["Water"],"subtype":"Water","weakness":"Grass","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Aqua Impact","cost":"WWWC","damage":80,"damageText":"80+","effect":{"type":"retreatCostDamage","amount":20},"text":"20 extra damage per opposing Active Retreat Cost."}],"abilities":[{"name":"Power Saver","type":"passive","oncePerTurn":false,"printedPowerType":"ability","effect":{"type":"attackRequirement","condition":{"type":"dc1FactionCount","faction":"Aqua","amount":5}},"text":"Cannot attack unless at least five matching faction Pokémon are in play across both sides."}],"evolvesFrom":null,"prizeCards":2,"rarity":"Rare Ultra","image":"https://images.pokemontcg.io/dc1/6.png","imageLarge":"https://images.pokemontcg.io/dc1/6_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["attacker"],"synergy":["aqua","attacker"],"inflicts":[],"energyTypes":["Water"],"preferredEnergyTypes":["Water"],"preferredPartners":["Team Aqua's Poochyena","Team Aqua's Carvanha","Team Aqua's Grimer","Team Aqua's Spheal","Team Aqua's Seviper"],"conditionalAttackEnergyTypes":[],"payoffs":[]},"pokemonEX":true,"isEx":true,"ruleBox":true,"points":2},{"id":"dc1-7","setId":"dc1","number":"7","name":"Team Aqua's Grimer","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":70,"retreat":2,"types":["Psychic"],"subtype":"Psychic","weakness":"Psychic","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Pound","cost":"P","damage":10,"damageText":"10","effect":{"type":"noop"},"text":""},{"name":"Mud-Slap","cost":"PCC","damage":30,"damageText":"30","effect":{"type":"noop"},"text":""}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"rarity":"Common","image":"https://images.pokemontcg.io/dc1/7.png","imageLarge":"https://images.pokemontcg.io/dc1/7_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["attacker"],"synergy":["aqua","attacker"],"inflicts":[],"energyTypes":["Psychic"],"preferredEnergyTypes":["Psychic"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-8","setId":"dc1","number":"8","name":"Team Aqua's Muk","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 1","hp":110,"retreat":3,"types":["Psychic"],"subtype":"Psychic","weakness":"Psychic","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Pester","cost":"PCC","damage":60,"damageText":"60+","effect":{"type":"bonusDamage","amount":60,"condition":{"type":"opponentSpecialCondition"}},"text":"60 extra damage against an Active with a Special Condition."}],"abilities":[{"name":"Sludge Festival","type":"passive","oncePerTurn":false,"printedPowerType":"ability","effect":{"type":"modifier","stat":"retreatCost","scope":"both","amount":1,"duration":"whileInPlay","filter":{"notNameContains":"Team Aqua's "}},"text":"Non-Team Aqua Pokémon on both sides have one extra Retreat Cost."}],"evolvesFrom":"Team Aqua's Grimer","prizeCards":1,"rarity":"Rare Holo","image":"https://images.pokemontcg.io/dc1/8.png","imageLarge":"https://images.pokemontcg.io/dc1/8_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["disruption","attacker"],"synergy":["aqua","disruption","attacker"],"inflicts":[],"energyTypes":["Psychic"],"preferredEnergyTypes":["Psychic"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-9","setId":"dc1","number":"9","name":"Team Aqua's Seviper","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":90,"retreat":1,"types":["Psychic"],"subtype":"Psychic","weakness":"Psychic","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Venomous Fang","cost":"P","damage":10,"damageText":"10","effect":{"type":"coinFlip","heads":{"type":"status","target":"opponentActive","status":"poison"}},"text":"Heads: Poison the opposing Active."},{"name":"Venom Tail","cost":"CC","damage":30,"damageText":"30","effect":{"type":"discardEnergyCard","target":"opponentActive","amount":1,"condition":{"type":"opponentSpecialCondition"}},"text":"Discard an opposing Active Energy if it has a Special Condition."}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"rarity":"Common","image":"https://images.pokemontcg.io/dc1/9.png","imageLarge":"https://images.pokemontcg.io/dc1/9_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["status","energy-denial"],"synergy":["aqua","status","energy-denial"],"inflicts":["poison"],"energyTypes":["Psychic"],"preferredEnergyTypes":["Psychic"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-10","setId":"dc1","number":"10","name":"Team Magma's Baltoy","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":50,"retreat":1,"types":["Psychic"],"subtype":"Psychic","weakness":"Psychic","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Telekinesis","cost":"PC","damage":0,"damageText":null,"effect":{"type":"selectedDamage","target":"opponentPokemon","amount":20,"ignoreWeakness":true,"ignoreResistance":true},"text":"Deal 20 to a chosen opposing Pokémon, ignoring Weakness and Resistance."}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"rarity":"Common","image":"https://images.pokemontcg.io/dc1/10.png","imageLarge":"https://images.pokemontcg.io/dc1/10_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["snipe"],"synergy":["magma","snipe"],"inflicts":[],"energyTypes":["Psychic"],"preferredEnergyTypes":["Psychic"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-11","setId":"dc1","number":"11","name":"Team Magma's Claydol","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 1","hp":90,"retreat":2,"types":["Psychic"],"subtype":"Psychic","weakness":"Psychic","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Power Beam","cost":"PCC","damage":70,"damageText":"70","effect":{"type":"noop"},"text":""}],"abilities":[{"name":"Magma Switch","type":"activated","oncePerTurn":true,"printedPowerType":"ability","effect":{"type":"dc1MagmaSwitch"},"text":"Move one basic Energy from any friendly Pokémon to a different friendly Team Magma Pokémon."}],"evolvesFrom":"Team Magma's Baltoy","prizeCards":1,"rarity":"Rare Holo","image":"https://images.pokemontcg.io/dc1/11.png","imageLarge":"https://images.pokemontcg.io/dc1/11_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["energy-ramp","attacker"],"synergy":["magma","energy-ramp","attacker"],"inflicts":[],"energyTypes":["Psychic"],"preferredEnergyTypes":["Psychic"],"preferredPartners":["Team Magma's Groudon-EX"],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-12","setId":"dc1","number":"12","name":"Team Magma's Aron","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":60,"retreat":2,"types":["Fighting"],"subtype":"Fighting","weakness":"Grass","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Gnaw","cost":"F","damage":10,"damageText":"10","effect":{"type":"noop"},"text":""}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"rarity":"Common","image":"https://images.pokemontcg.io/dc1/12.png","imageLarge":"https://images.pokemontcg.io/dc1/12_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["attacker"],"synergy":["magma","attacker"],"inflicts":[],"energyTypes":["Fighting"],"preferredEnergyTypes":["Fighting"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-13","setId":"dc1","number":"13","name":"Team Magma's Lairon","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 1","hp":90,"retreat":3,"types":["Fighting"],"subtype":"Fighting","weakness":"Grass","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Gnaw","cost":"FC","damage":30,"damageText":"30","effect":{"type":"noop"},"text":""},{"name":"Take Down","cost":"FCC","damage":60,"damageText":"60","effect":{"type":"selfDamage","amount":10},"text":"Deal 10 damage to itself."}],"abilities":[],"evolvesFrom":"Team Magma's Aron","prizeCards":1,"rarity":"Common","image":"https://images.pokemontcg.io/dc1/13.png","imageLarge":"https://images.pokemontcg.io/dc1/13_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["attacker"],"synergy":["magma","attacker"],"inflicts":[],"energyTypes":["Fighting"],"preferredEnergyTypes":["Fighting"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-14","setId":"dc1","number":"14","name":"Team Magma's Aggron","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 2","hp":140,"retreat":4,"types":["Fighting"],"subtype":"Fighting","weakness":"Grass","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Rock Stomp","cost":"FC","damage":0,"damageText":"40×","effect":{"type":"sm7Rule","rule":"dc1RockStomp"},"text":"Discard any number of Fighting Energy from your Pokémon; 40 damage per Energy discarded."},{"name":"Boulder Storm","cost":"FFFC","damage":120,"damageText":"120","effect":{"type":"benchDamage","side":"opponent","all":true,"amount":20,"filter":{"damaged":true}},"text":"20 damage to each already-damaged opposing Benched Pokémon."}],"abilities":[],"evolvesFrom":"Team Magma's Lairon","prizeCards":1,"rarity":"Rare Holo","image":"https://images.pokemontcg.io/dc1/14.png","imageLarge":"https://images.pokemontcg.io/dc1/14_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["attacker","spread"],"synergy":["magma","attacker","spread"],"inflicts":[],"energyTypes":["Fighting"],"preferredEnergyTypes":["Fighting"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-15","setId":"dc1","number":"15","name":"Team Magma's Groudon-EX","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":190,"retreat":4,"types":["Fighting"],"subtype":"Fighting","weakness":"Grass","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Magma Quake","cost":"FFFC","damage":80,"damageText":"80+","effect":{"type":"bonusDamage","amount":80,"condition":{"type":"opponentDamaged"}},"text":"80 extra damage if opposing Active is damaged."}],"abilities":[{"name":"Power Saver","type":"passive","oncePerTurn":false,"printedPowerType":"ability","effect":{"type":"attackRequirement","condition":{"type":"dc1FactionCount","faction":"Magma","amount":5}},"text":"Cannot attack unless at least five matching faction Pokémon are in play across both sides."}],"evolvesFrom":null,"prizeCards":2,"rarity":"Rare Ultra","image":"https://images.pokemontcg.io/dc1/15.png","imageLarge":"https://images.pokemontcg.io/dc1/15_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["attacker"],"synergy":["magma","attacker"],"inflicts":[],"energyTypes":["Fighting"],"preferredEnergyTypes":["Fighting"],"preferredPartners":["Team Magma's Zangoose","Team Magma's Numel","Team Magma's Aron","Team Magma's Baltoy","Team Magma's Poochyena"],"conditionalAttackEnergyTypes":[],"payoffs":[]},"pokemonEX":true,"isEx":true,"ruleBox":true,"points":2},{"id":"dc1-16","setId":"dc1","number":"16","name":"Team Aqua's Poochyena","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":60,"retreat":1,"types":["Darkness"],"subtype":"Darkness","weakness":"Fighting","weaknessValue":"×2","resistance":"Psychic","resistanceValue":"-20","attacks":[{"name":"Roar","cost":"C","damage":0,"damageText":null,"effect":{"type":"forceOpponentSwitch"},"text":"Opponent chooses a replacement Active Pokémon."},{"name":"Bite","cost":"WC","damage":20,"damageText":"20","effect":{"type":"noop"},"text":""}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"rarity":"Common","image":"https://images.pokemontcg.io/dc1/16.png","imageLarge":"https://images.pokemontcg.io/dc1/16_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["disruption","attacker"],"synergy":["aqua","disruption","attacker"],"inflicts":[],"energyTypes":["Water"],"preferredEnergyTypes":["Water"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-17","setId":"dc1","number":"17","name":"Team Magma's Poochyena","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":60,"retreat":1,"types":["Darkness"],"subtype":"Darkness","weakness":"Fighting","weaknessValue":"×2","resistance":"Psychic","resistanceValue":"-20","attacks":[{"name":"Infiltrate","cost":"C","damage":0,"damageText":null,"effect":{"type":"revealHand","side":"opponent"},"text":"Reveal the opposing hand."},{"name":"Bite","cost":"FC","damage":20,"damageText":"20","effect":{"type":"noop"},"text":""}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"rarity":"Common","image":"https://images.pokemontcg.io/dc1/17.png","imageLarge":"https://images.pokemontcg.io/dc1/17_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["attacker"],"synergy":["magma","attacker"],"inflicts":[],"energyTypes":["Fighting"],"preferredEnergyTypes":["Fighting"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-18","setId":"dc1","number":"18","name":"Team Aqua's Mightyena","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 1","hp":100,"retreat":1,"types":["Darkness"],"subtype":"Darkness","weakness":"Fighting","weaknessValue":"×2","resistance":"Psychic","resistanceValue":"-20","attacks":[{"name":"Teampact","cost":"WC","damage":0,"damageText":"30×","effect":{"type":"coinDamageByPokemon","amount":30,"filter":{"kind":"pokemon","nameContains":"Team Aqua's "}},"text":"Flip once per friendly Team Aqua Pokémon; 30 damage per heads."},{"name":"Crunch","cost":"WWC","damage":80,"damageText":"80","effect":{"type":"coinFlip","heads":{"type":"discardEnergyCard","target":"opponentActive","amount":1,"allowNoTarget":true}},"text":"Heads: discard an Energy from opposing Active."}],"abilities":[],"evolvesFrom":"Team Aqua's Poochyena","prizeCards":1,"rarity":"Common","image":"https://images.pokemontcg.io/dc1/18.png","imageLarge":"https://images.pokemontcg.io/dc1/18_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["attacker","energy-denial"],"synergy":["aqua","attacker","energy-denial"],"inflicts":[],"energyTypes":["Water"],"preferredEnergyTypes":["Water"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-19","setId":"dc1","number":"19","name":"Team Magma's Mightyena","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 1","hp":100,"retreat":1,"types":["Darkness"],"subtype":"Darkness","weakness":"Fighting","weaknessValue":"×2","resistance":"Psychic","resistanceValue":"-20","attacks":[{"name":"Bite","cost":"FC","damage":30,"damageText":"30","effect":{"type":"noop"},"text":""},{"name":"Hostile Fang","cost":"FFC","damage":80,"damageText":"80+","effect":{"type":"bonusDamage","amount":40,"condition":{"type":"opponentFaction","faction":"Aqua"}},"text":"40 extra damage against Team Aqua."}],"abilities":[],"evolvesFrom":"Team Magma's Poochyena","prizeCards":1,"rarity":"Common","image":"https://images.pokemontcg.io/dc1/19.png","imageLarge":"https://images.pokemontcg.io/dc1/19_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["attacker"],"synergy":["magma","attacker"],"inflicts":[],"energyTypes":["Fighting"],"preferredEnergyTypes":["Fighting"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-20","setId":"dc1","number":"20","name":"Team Aqua's Carvanha","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":50,"retreat":1,"types":["Darkness"],"subtype":"Darkness","weakness":"Lightning","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Fin Smack","cost":"D","damage":0,"damageText":"10×","effect":{"type":"coinDamage","coins":2,"amount":10,"mode":"replace"},"text":"Flip two coins; 10 damage per heads."}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"rarity":"Common","image":"https://images.pokemontcg.io/dc1/20.png","imageLarge":"https://images.pokemontcg.io/dc1/20_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["attacker"],"synergy":["aqua","attacker"],"inflicts":[],"energyTypes":["Darkness"],"preferredEnergyTypes":["Darkness"],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-21","setId":"dc1","number":"21","name":"Team Aqua's Sharpedo","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Stage 1","hp":90,"retreat":0,"types":["Darkness"],"subtype":"Darkness","weakness":"Lightning","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Sharp Fang","cost":"DCC","damage":70,"damageText":"70","effect":{"type":"noop"},"text":""}],"abilities":[{"name":"Aqua Search","type":"activated","oncePerTurn":true,"printedPowerType":"ability","effect":{"type":"searchChosen","source":"deck","amount":1,"filter":{"kind":"pokemon","nameContains":"Team Aqua's "}},"text":"Once per turn, search for a Team Aqua Pokémon and put it in your hand, then shuffle."}],"evolvesFrom":"Team Aqua's Carvanha","prizeCards":1,"rarity":"Rare Holo","image":"https://images.pokemontcg.io/dc1/21.png","imageLarge":"https://images.pokemontcg.io/dc1/21_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["search","attacker"],"synergy":["aqua","search","attacker"],"inflicts":[],"energyTypes":["Darkness"],"preferredEnergyTypes":["Darkness"],"preferredPartners":["Team Aqua's Carvanha"],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-22","setId":"dc1","number":"22","name":"Team Magma's Zangoose","kind":"pokemon","source":"tcg","battleFormat":"classic","stage":"Basic","hp":90,"retreat":1,"types":["Colorless"],"subtype":"Colorless","weakness":"Fighting","weaknessValue":"×2","resistance":null,"resistanceValue":null,"attacks":[{"name":"Call for Family","cost":"C","damage":0,"damageText":null,"effect":{"type":"benchFromDeck","amount":2,"choose":true,"filter":{"kind":"pokemon","nameContains":"Team Magma's ","stage":"Basic"}},"text":"Bench up to two Basic Team Magma Pokémon from the deck."},{"name":"Team Play","cost":"CCC","damage":0,"damageText":"20×","effect":{"type":"benchCountDamage","amount":20,"filter":{"kind":"pokemon","nameContains":"Team Magma's "}},"text":"20 damage per friendly Benched Team Magma Pokémon."}],"abilities":[],"evolvesFrom":null,"prizeCards":1,"rarity":"Common","image":"https://images.pokemontcg.io/dc1/22.png","imageLarge":"https://images.pokemontcg.io/dc1/22_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["search","attacker"],"synergy":["magma","search","attacker"],"inflicts":[],"energyTypes":[],"preferredEnergyTypes":[],"preferredPartners":[],"conditionalAttackEnergyTypes":[],"payoffs":[]}},{"id":"dc1-23","setId":"dc1","number":"23","name":"Aqua Diffuser","kind":"trainer","trainerType":"Tool","source":"tcg","battleFormat":"classic","rarity":"Uncommon","image":"https://images.pokemontcg.io/dc1/23.png","imageLarge":"https://images.pokemontcg.io/dc1/23_hires.png","text":"Attached Team Aqua Pokémon can use the printed attack.","effect":{"type":"noop"},"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["status"],"synergy":["aqua","status"],"preferredPartners":[],"energyTypes":[],"preferredEnergyTypes":[],"conditionalAttackEnergyTypes":[],"inflicts":[],"payoffs":[],"requiredTeams":["aqua"],"team":"aqua"},"attacks":[{"name":"Aqua Diffuser","cost":"W","damage":0,"damageText":null,"effect":{"type":"sequence","effects":[{"type":"status","target":"opponentActive","status":"confusion"},{"type":"status","target":"opponentActive","status":"poison"}]},"text":"Confuse and Poison opposing Active."}]},{"id":"dc1-24","setId":"dc1","number":"24","name":"Magma Pointer","kind":"trainer","trainerType":"Tool","source":"tcg","battleFormat":"classic","rarity":"Uncommon","image":"https://images.pokemontcg.io/dc1/24.png","imageLarge":"https://images.pokemontcg.io/dc1/24_hires.png","text":"Attached Team Magma Pokémon can use the printed attack.","effect":{"type":"noop"},"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["snipe"],"synergy":["magma","snipe"],"preferredPartners":[],"energyTypes":[],"preferredEnergyTypes":[],"conditionalAttackEnergyTypes":[],"inflicts":[],"payoffs":[],"requiredTeams":["magma"],"team":"magma"},"attacks":[{"name":"Magma Pointer","cost":"F","damage":0,"damageText":null,"effect":{"type":"selectedDamage","target":"opponentPokemon","amount":20},"text":"Deal 20 damage to one opposing Pokémon."}]},{"id":"dc1-25","setId":"dc1","number":"25","name":"Team Aqua Admin","kind":"trainer","trainerType":"Supporter","source":"tcg","battleFormat":"classic","rarity":"Uncommon","image":"https://images.pokemontcg.io/dc1/25.png","imageLarge":"https://images.pokemontcg.io/dc1/25_hires.png","text":"Attach a basic Energy from your discard pile to your Active Team Aqua Pokémon.","effect":{"type":"attachEnergyFromDiscard","target":"selfActive","amount":1,"filter":{"kind":"pokemon","nameContains":"Team Aqua's "}},"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["energy-ramp"],"synergy":["aqua","energy-ramp"],"preferredPartners":[],"energyTypes":[],"preferredEnergyTypes":[],"conditionalAttackEnergyTypes":[],"inflicts":[],"payoffs":[]}},{"id":"dc1-26","setId":"dc1","number":"26","name":"Team Aqua Grunt","kind":"trainer","trainerType":"Supporter","source":"tcg","battleFormat":"classic","rarity":"Uncommon","image":"https://images.pokemontcg.io/dc1/26.png","imageLarge":"https://images.pokemontcg.io/dc1/26_hires.png","text":"Discard one card from hand; draw three, or four if it was a matching faction Pokémon.","effect":{"type":"dc1Grunt","faction":"Aqua"},"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["draw"],"synergy":["aqua","draw"],"preferredPartners":[],"energyTypes":[],"preferredEnergyTypes":[],"conditionalAttackEnergyTypes":[],"inflicts":[],"payoffs":[],"preferredTeams":["aqua"],"team":"aqua"}},{"id":"dc1-27","setId":"dc1","number":"27","name":"Team Aqua's Great Ball","kind":"trainer","trainerType":"Item","source":"tcg","battleFormat":"classic","rarity":"Uncommon","image":"https://images.pokemontcg.io/dc1/27.png","imageLarge":"https://images.pokemontcg.io/dc1/27_hires.png","text":"Search the draw deck for a matching faction Basic Pokémon and a basic Energy card.","effect":{"type":"sequence","anyChildLegal":true,"effects":[{"type":"searchChosen","source":"deck","amount":1,"filter":{"kind":"pokemon","nameContains":"Team Aqua's ","stage":"Basic"},"optional":true},{"type":"searchChosen","source":"deck","amount":1,"filter":{"kind":"energy","basicEnergy":true},"optional":true}]},"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["search"],"synergy":["aqua","search"],"preferredPartners":[],"energyTypes":[],"preferredEnergyTypes":[],"conditionalAttackEnergyTypes":[],"inflicts":[],"payoffs":[],"requiredTeams":["aqua"],"team":"aqua"}},{"id":"dc1-28","setId":"dc1","number":"28","name":"Team Aqua's Secret Base","kind":"trainer","trainerType":"Stadium","source":"tcg","battleFormat":"classic","rarity":"Uncommon","image":"https://images.pokemontcg.io/dc1/28.png","imageLarge":"https://images.pokemontcg.io/dc1/28_hires.png","text":"Non-Team Aqua Pokémon on both sides have one extra Retreat Cost.","effect":{"type":"modifier","stat":"retreatCost","amount":1,"scope":"both","duration":"whileInPlay","filter":{"notNameContains":"Team Aqua's "}},"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["disruption"],"synergy":["aqua","disruption"],"preferredPartners":[],"energyTypes":[],"preferredEnergyTypes":[],"conditionalAttackEnergyTypes":[],"inflicts":[],"payoffs":[]}},{"id":"dc1-29","setId":"dc1","number":"29","name":"Team Magma Admin","kind":"trainer","trainerType":"Supporter","source":"tcg","battleFormat":"classic","rarity":"Uncommon","image":"https://images.pokemontcg.io/dc1/29.png","imageLarge":"https://images.pokemontcg.io/dc1/29_hires.png","text":"Recover up to three Team Magma Pokémon from discard into hand.","effect":{"type":"searchChosen","source":"discard","amount":3,"optional":true,"filter":{"kind":"pokemon","nameContains":"Team Magma's "}},"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["recovery"],"synergy":["magma","recovery"],"preferredPartners":[],"energyTypes":[],"preferredEnergyTypes":[],"conditionalAttackEnergyTypes":[],"inflicts":[],"payoffs":[]}},{"id":"dc1-30","setId":"dc1","number":"30","name":"Team Magma Grunt","kind":"trainer","trainerType":"Supporter","source":"tcg","battleFormat":"classic","rarity":"Uncommon","image":"https://images.pokemontcg.io/dc1/30.png","imageLarge":"https://images.pokemontcg.io/dc1/30_hires.png","text":"Discard one card from hand; draw three, or four if it was a matching faction Pokémon.","effect":{"type":"dc1Grunt","faction":"Magma"},"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["draw"],"synergy":["magma","draw"],"preferredPartners":[],"energyTypes":[],"preferredEnergyTypes":[],"conditionalAttackEnergyTypes":[],"inflicts":[],"payoffs":[],"preferredTeams":["magma"],"team":"magma"}},{"id":"dc1-31","setId":"dc1","number":"31","name":"Team Magma's Great Ball","kind":"trainer","trainerType":"Item","source":"tcg","battleFormat":"classic","rarity":"Uncommon","image":"https://images.pokemontcg.io/dc1/31.png","imageLarge":"https://images.pokemontcg.io/dc1/31_hires.png","text":"Search the draw deck for a matching faction Basic Pokémon and a basic Energy card.","effect":{"type":"sequence","anyChildLegal":true,"effects":[{"type":"searchChosen","source":"deck","amount":1,"filter":{"kind":"pokemon","nameContains":"Team Magma's ","stage":"Basic"},"optional":true},{"type":"searchChosen","source":"deck","amount":1,"filter":{"kind":"energy","basicEnergy":true},"optional":true}]},"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["search"],"synergy":["magma","search"],"preferredPartners":[],"energyTypes":[],"preferredEnergyTypes":[],"conditionalAttackEnergyTypes":[],"inflicts":[],"payoffs":[],"requiredTeams":["magma"],"team":"magma"}},{"id":"dc1-32","setId":"dc1","number":"32","name":"Team Magma's Secret Base","kind":"trainer","trainerType":"Stadium","source":"tcg","battleFormat":"classic","rarity":"Uncommon","image":"https://images.pokemontcg.io/dc1/32.png","imageLarge":"https://images.pokemontcg.io/dc1/32_hires.png","text":"Whenever either player benches a non-Magma Basic from hand, place two damage counters on it.","effect":{"type":"noop"},"battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["disruption"],"synergy":["magma","disruption"],"preferredPartners":[],"energyTypes":[],"preferredEnergyTypes":[],"conditionalAttackEnergyTypes":[],"inflicts":[],"payoffs":[],"requiredTeams":["magma"],"team":"magma"}},{"id":"dc1-33","setId":"dc1","number":"33","name":"Double Aqua Energy","kind":"energy","source":"tcg","battleFormat":"classic","rarity":"Uncommon","image":"https://images.pokemontcg.io/dc1/33.png","imageLarge":"https://images.pokemontcg.io/dc1/33_hires.png","specialEnergy":true,"basicEnergy":false,"subtype":"Water","types":["Water"],"effect":{"type":"specialEnergy","provides":{"Water":2},"name":"Double Aqua Energy"},"text":"Only attaches to Team Aqua Pokémon. Provides two Water Energy. Discard at the end of the turn attached, or if attached to an ineligible Pokémon.","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["energy","energy-ramp"],"energyTypes":["Water"],"synergy":["aqua"],"requiredTeams":["aqua"],"team":"aqua","inflicts":[],"payoffs":[]}},{"id":"dc1-34","setId":"dc1","number":"34","name":"Double Magma Energy","kind":"energy","source":"tcg","battleFormat":"classic","rarity":"Uncommon","image":"https://images.pokemontcg.io/dc1/34.png","imageLarge":"https://images.pokemontcg.io/dc1/34_hires.png","specialEnergy":true,"basicEnergy":false,"subtype":"Fighting","types":["Fighting"],"effect":{"type":"specialEnergy","provides":{"Fighting":2},"name":"Double Magma Energy"},"text":"Only attaches to Team Magma Pokémon. Provides two Fighting Energy. Discard at the end of the turn attached, or if attached to an ineligible Pokémon.","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"deckMeta":{"roles":["energy","energy-ramp"],"energyTypes":["Fighting"],"synergy":["magma"],"requiredTeams":["magma"],"team":"magma","inflicts":[],"payoffs":[]}}];
CARDS.push(...DC1_CARDS);

// SWSH9 Trainer Gallery: all 30 prints are mechanically exact reprints.
// The pinned source packet and reprint-equivalence tests verify every field.
// Keep physical print identity/rarity/art separate; borrow only audited mechanics.
const GALLERY_SET=Object.freeze({id:'swsh9tg',name:'Brilliant Stars Trainer Gallery',series:'Sword & Shield',releaseDate:'2022-02-25',cardCount:30,printedTotal:30});
const GALLERY_REPRINTS=[["TG01","swsh4-26","Trainer Gallery Rare Holo"],["TG02","swsh4-30","Trainer Gallery Rare Holo"],["TG03","swsh5-37","Trainer Gallery Rare Holo"],["TG04","swsh4-47","Trainer Gallery Rare Holo"],["TG05","swsh4-60","Trainer Gallery Rare Holo"],["TG06","swsh4-71","Trainer Gallery Rare Holo"],["TG07","swsh9-67","Trainer Gallery Rare Holo"],["TG08","swsh9-71","Trainer Gallery Rare Holo"],["TG09","swsh3-103","Trainer Gallery Rare Holo"],["TG10","swsh5-96","Trainer Gallery Rare Holo"],["TG11","swsh7-125","Trainer Gallery Rare Holo"],["TG12","swsh1-148","Trainer Gallery Rare Holo"],["TG13","swsh2-67","Rare Holo V"],["TG14","swsh7-74","Rare Holo V"],["TG15","swsh7-75","Rare Holo VMAX"],["TG16","swsh9-68","Rare Holo V"],["TG17","swsh9-69","Rare Holo VMAX"],["TG18","swsh5-85","Rare Holo V"],["TG19","swsh5-86","Rare Holo VMAX"],["TG20","swsh5-87","Rare Holo V"],["TG21","swsh5-88","Rare Holo VMAX"],["TG22","swsh7-94","Rare Holo V"],["TG23","swsh7-95","Rare Holo VMAX"],["TG24","swsh9-129","Rare Ultra"],["TG25","swsh9-133","Rare Ultra"],["TG26","swsh9-141","Rare Ultra"],["TG27","swsh5-132","Rare Ultra"],["TG28","swsh5-134","Rare Ultra"],["TG29","swsh5-86","Rare Secret"],["TG30","swsh5-88","Rare Secret"]];
const GALLERY_CARDS=[];
for(const [number,reprintOf,rarity] of GALLERY_REPRINTS){
  const original=CARDS.find(c=>c.id===reprintOf);
  // Earlier Gradle tasks can run against empty source stubs. Never substitute a
  // different card if its source is absent; final gallery tests require all 30.
  if(!original)continue;
  const card=JSON.parse(JSON.stringify(original));
  Object.assign(card,{id:'swsh9tg-'+number,setId:'swsh9tg',number,rarity,reprintOf,
    image:'https://images.pokemontcg.io/swsh9tg/'+number+'.png',
    imageLarge:'https://images.pokemontcg.io/swsh9tg/'+number+'_hires.png'});
  GALLERY_CARDS.push(card);
}
CARDS.push(...GALLERY_CARDS);

// Crown Zenith Galarian Gallery: source-signature verified exact reprints.
// Four native descriptors and three prerequisite promo prints are explicitly implemented.
const CZ_GALLERY_SET=Object.freeze({id:'swsh12pt5gg',name:'Crown Zenith Galarian Gallery',series:'Sword & Shield',releaseDate:'2023-01-20',cardCount:70,printedTotal:70});
const CZ_GALLERY_REPRINTS=[["GG01","swsh10-2","Trainer Gallery Rare Holo"],["GG02","swsh10-10","Trainer Gallery Rare Holo"],["GG03","swsh9-20","Trainer Gallery Rare Holo"],["GG04","swsh8-42","Trainer Gallery Rare Holo"],["GG05","swsh9-31","Trainer Gallery Rare Holo"],["GG06","swsh9-41","Trainer Gallery Rare Holo"],["GG07","swsh10-45","Trainer Gallery Rare Holo"],["GG08","swsh9-47","Trainer Gallery Rare Holo"],["GG09","swsh8-108","Trainer Gallery Rare Holo"],["GG10","cel25-11","Trainer Gallery Rare Holo"],["GG11","swsh12pt5-62","Trainer Gallery Rare Holo"],["GG12","swsh8-120","Trainer Gallery Rare Holo"],["GG13","swsh10-68","Trainer Gallery Rare Holo"],["GG14","swsh11-79","Trainer Gallery Rare Holo"],["GG15","swsh12pt5-69","Trainer Gallery Rare Holo"],["GG16","swsh10-97","Trainer Gallery Rare Holo"],["GG17","swsh10-104","Trainer Gallery Rare Holo"],["GG18","swsh10-107","Trainer Gallery Rare Holo"],["GG19","swsh7-106","Trainer Gallery Rare Holo"],["GG20","swsh8-193","Trainer Gallery Rare Holo"],["GG21","swsh11-134","Trainer Gallery Rare Holo"],["GG22","swsh12pt5-107","Trainer Gallery Rare Holo"],["GG23","swsh8-207","Trainer Gallery Rare Holo"],["GG24","swsh10-126","Trainer Gallery Rare Holo"],["GG25","swsh9-121","Trainer Gallery Rare Holo"],["GG26","swsh12pt5-71","Trainer Gallery Rare Holo"],["GG27","swsh7-132","Trainer Gallery Rare Holo"],["GG28","swsh9-60","Trainer Gallery Rare Holo"],["GG29","swsh12pt5-111","Trainer Gallery Rare Holo"],["GG30","swsh11-52","Trainer Gallery Rare Holo"],["GG31","swsh9-6","Trainer Gallery Rare Holo"],["GG32","swsh11-4","Trainer Gallery Rare Holo"],["GG33","swsh10-95","Trainer Gallery Rare Holo"],["GG34","swsh7-54","Trainer Gallery Rare Holo"],["GG35","swsh12pt5-14","Rare Holo VSTAR"],["GG36","swsh9-22","Rare Holo V"],["GG37","swsh12pt5-23","Rare Holo VSTAR"],["GG38","swsh7-31","Rare Holo V"],["GG39","swsh9-40","Rare Holo V"],["GG41","swsh9-48","Rare Holo V"],["GG42","swsh12pt5-54","Rare Holo VMAX"],["GG43","swsh12pt5-55","Rare Holo VSTAR"],["GG47","swsh12pt5-66","Rare Holo VMAX"],["GG48","cel25-16","Rare Holo V"],["GG49","swsh11-118","Rare Holo V"],["GG50","swsh10-99","Rare Holo VSTAR"],["GG51","swsh10-101","Rare Holo V"],["GG52","swsh10-102","Rare Holo VSTAR"],["GG53","swsh8-253","Rare Holo V"],["GG54","swsh12pt5-98","Rare Holo V"],["GG55","swsh12pt5-114","Rare Holo VSTAR"],["GG56","swsh11-147","Rare Holo VSTAR"],["GG57","swsh10-135","Rare Ultra"],["GG58","swsh9-134","Rare Ultra"],["GG59","swsh11-155","Rare Ultra"],["GG60","swsh9-138","Rare Ultra"],["GG61","swsh10-143","Rare Ultra"],["GG62","swsh10-144","Rare Ultra"],["GG63","swsh10-147","Rare Ultra"],["GG64","swsh6-146","Rare Ultra"],["GG65","swsh12pt5-140","Rare Ultra"],["GG66","swsh10-150","Rare Ultra"],["GG67","swsh10-40","Rare Secret"],["GG68","swsh10-114","Rare Secret"],["GG69","swsh11-131","Rare Secret"],["GG70","swsh9-123","Rare Secret"]];
const CZ_GALLERY_CARDS=[];
for(const [number,reprintOf,rarity] of CZ_GALLERY_REPRINTS){
 const original=CARDS.find(c=>c.id===reprintOf);if(!original)continue;
 const card=JSON.parse(JSON.stringify(original));
 Object.assign(card,{id:'swsh12pt5gg-'+number,setId:'swsh12pt5gg',number,rarity,reprintOf,image:'https://images.pokemontcg.io/swsh12pt5gg/'+number+'.png',imageLarge:'https://images.pokemontcg.io/swsh12pt5gg/'+number+'_hires.png'});
 CZ_GALLERY_CARDS.push(card);
}
CZ_GALLERY_CARDS.push(...[{"id":"swsh12pt5gg-GG40","setId":"swsh12pt5gg","number":"GG40","name":"Glaceon VSTAR","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare Holo VSTAR","image":"https://images.pokemontcg.io/swsh12pt5gg/GG40.png","imageLarge":"https://images.pokemontcg.io/swsh12pt5gg/GG40_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"tags":["pokemon-v","pokemon-vstar"],"ultraBeast":false,"teamPlasma":false,"prismStar":false,"maxDeckCopies":4,"singleStrike":false,"rapidStrike":false,"fusionStrike":false,"stage":"VSTAR","hp":260,"types":["Water"],"subtype":"Water","evolvesFrom":"Glaceon V","retreat":2,"weakness":"Metal","weaknessValue":"×2","weaknesses":[{"type":"Metal","value":"×2"}],"resistance":null,"resistanceValue":null,"resistances":[],"attacks":[{"name":"Icicle Shot","cost":"WWC","damage":180,"damageText":"180","text":"During your opponent's next turn, the Defending Pokémon can't retreat.","gxAttack":false,"vstarPower":false,"effect":{"type":"lock","target":"opponentActive","action":"retreat","duration":"opponentTurn"}},{"name":"Crystal Star","cost":"WWC","damage":220,"damageText":"220","text":"During your opponent's next turn, prevent all damage from and effects of attacks done to this Pokémon. (You can't use more than 1 VSTAR Power in a game.)","gxAttack":false,"vstarPower":true,"effect":{"type":"preventDamage","target":"self","duration":"opponentTurn","preventEffects":true}}],"abilities":[],"ancientTrait":null,"prizeCards":2,"tagTeam":false,"pokemonGX":false,"isPokemonGX":false,"pokemonV":true,"pokemonVMAX":false,"pokemonVSTAR":true,"ruleBox":true,"pokemonEX":false,"pokemonEx":false,"megaEvolution":false,"breakEvolution":false,"isLevelX":false,"deckMeta":{"roles":[],"synergy":[],"energyTypes":["Water"],"preferredEnergyTypes":["Water"],"conditionalAttackEnergyTypes":[],"preferredPartners":["Glaceon V"],"payoffs":[]}},{"id":"swsh12pt5gg-GG44","setId":"swsh12pt5gg","number":"GG44","name":"Mewtwo VSTAR","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare Holo VSTAR","image":"https://images.pokemontcg.io/swsh12pt5gg/GG44.png","imageLarge":"https://images.pokemontcg.io/swsh12pt5gg/GG44_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"tags":["pokemon-v","pokemon-vstar"],"ultraBeast":false,"teamPlasma":false,"prismStar":false,"maxDeckCopies":4,"singleStrike":false,"rapidStrike":false,"fusionStrike":false,"stage":"VSTAR","hp":280,"types":["Psychic"],"subtype":"Psychic","evolvesFrom":"Mewtwo V","retreat":2,"weakness":"Darkness","weaknessValue":"×2","weaknesses":[{"type":"Darkness","value":"×2"}],"resistance":"Fighting","resistanceValue":"-30","resistances":[{"type":"Fighting","value":"-30"}],"attacks":[{"name":"Psy Purge","cost":"PC","damage":0,"damageText":"90×","text":"Discard up to 3 Psychic Energy from your Pokémon. This attack does 90 damage for each card you discarded in this way.","gxAttack":false,"vstarPower":false,"effect":{"type":"sm7Rule","rule":"czPsyPurge"}},{"name":"Star Raid","cost":"PC","damage":0,"damageText":null,"text":"This attack does 120 damage to each of your opponent's Pokémon V. This damage isn't affected by Weakness or Resistance. (You can't use more than 1 VSTAR Power in a game.)","gxAttack":false,"vstarPower":true,"effect":{"type":"sm7Rule","rule":"czStarRaid"}}],"abilities":[],"ancientTrait":null,"prizeCards":2,"tagTeam":false,"pokemonGX":false,"isPokemonGX":false,"pokemonV":true,"pokemonVMAX":false,"pokemonVSTAR":true,"ruleBox":true,"pokemonEX":false,"pokemonEx":false,"megaEvolution":false,"breakEvolution":false,"isLevelX":false,"deckMeta":{"roles":[],"synergy":[],"energyTypes":["Psychic"],"preferredEnergyTypes":["Psychic"],"conditionalAttackEnergyTypes":[],"preferredPartners":["Mewtwo V"],"payoffs":[]}},{"id":"swsh12pt5gg-GG45","setId":"swsh12pt5gg","number":"GG45","name":"Deoxys VMAX","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare Holo VMAX","image":"https://images.pokemontcg.io/swsh12pt5gg/GG45.png","imageLarge":"https://images.pokemontcg.io/swsh12pt5gg/GG45_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"tags":["pokemon-v","pokemon-vmax"],"ultraBeast":false,"teamPlasma":false,"prismStar":false,"maxDeckCopies":4,"singleStrike":false,"rapidStrike":false,"fusionStrike":false,"stage":"VMAX","hp":330,"types":["Psychic"],"subtype":"Psychic","evolvesFrom":"Deoxys V","retreat":3,"weakness":"Darkness","weaknessValue":"×2","weaknesses":[{"type":"Darkness","value":"×2"}],"resistance":"Fighting","resistanceValue":"-30","resistances":[{"type":"Fighting","value":"-30"}],"attacks":[{"name":"Max Drain","cost":"PCC","damage":160,"damageText":"160","text":"Heal 30 damage from this Pokémon.","gxAttack":false,"vstarPower":false,"effect":{"type":"heal","target":"self","amount":30}}],"abilities":[{"name":"Protective DNA","text":"All of your Pokémon take 30 less damage from attacks from your opponent's Pokémon VSTAR (after applying Weakness and Resistance).","printedPowerType":"ability","disabledByStatus":false,"type":"passive","effect":{"type":"modifier","stat":"damageReduction","amount":30,"scope":"team","duration":"whileInPlay","opponentFilter":{"tag":"pokemon-vstar"}}}],"ancientTrait":null,"prizeCards":3,"tagTeam":false,"pokemonGX":false,"isPokemonGX":false,"pokemonV":true,"pokemonVMAX":true,"pokemonVSTAR":false,"ruleBox":true,"pokemonEX":false,"pokemonEx":false,"megaEvolution":false,"breakEvolution":false,"isLevelX":false,"deckMeta":{"roles":[],"synergy":[],"energyTypes":["Psychic"],"preferredEnergyTypes":["Psychic"],"conditionalAttackEnergyTypes":[],"preferredPartners":["Deoxys V"],"payoffs":[]}},{"id":"swsh12pt5gg-GG46","setId":"swsh12pt5gg","number":"GG46","name":"Deoxys VSTAR","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Rare Holo VSTAR","image":"https://images.pokemontcg.io/swsh12pt5gg/GG46.png","imageLarge":"https://images.pokemontcg.io/swsh12pt5gg/GG46_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"tags":["pokemon-v","pokemon-vstar"],"ultraBeast":false,"teamPlasma":false,"prismStar":false,"maxDeckCopies":4,"singleStrike":false,"rapidStrike":false,"fusionStrike":false,"stage":"VSTAR","hp":270,"types":["Psychic"],"subtype":"Psychic","evolvesFrom":"Deoxys V","retreat":2,"weakness":"Darkness","weaknessValue":"×2","weaknesses":[{"type":"Darkness","value":"×2"}],"resistance":"Fighting","resistanceValue":"-30","resistances":[{"type":"Fighting","value":"-30"}],"attacks":[{"name":"Psychic Javelin","cost":"PPC","damage":190,"damageText":"190","text":"This attack also does 60 damage to 1 of your opponent's Benched Pokémon V. (Don't apply Weakness and Resistance for Benched Pokémon.)","gxAttack":false,"vstarPower":false,"effect":{"type":"benchDamage","side":"opponent","amount":60,"filter":{"tag":"pokemon-v"}}},{"name":"Star Force","cost":"P","damage":0,"damageText":"60×","text":"This attack does 60 damage for each Energy attached to both Active Pokémon. (You can't use more than 1 VSTAR Power in a game.)","gxAttack":false,"vstarPower":true,"effect":{"type":"energyDamage","source":"both","amount":60,"mode":"replace","countProvidedType":true}}],"abilities":[],"ancientTrait":null,"prizeCards":2,"tagTeam":false,"pokemonGX":false,"isPokemonGX":false,"pokemonV":true,"pokemonVMAX":false,"pokemonVSTAR":true,"ruleBox":true,"pokemonEX":false,"pokemonEx":false,"megaEvolution":false,"breakEvolution":false,"isLevelX":false,"deckMeta":{"roles":[],"synergy":[],"energyTypes":["Psychic"],"preferredEnergyTypes":["Psychic"],"conditionalAttackEnergyTypes":[],"preferredPartners":["Deoxys V"],"payoffs":[]}}]);
const CZ_PROMO_SET=Object.freeze({id:'swshp',name:'SWSH Black Star Promos (partial)',series:'Sword & Shield',releaseDate:'2019-11-15',cardCount:3,printedTotal:304,mixedOnly:true});
const CZ_PROMO_CARDS=[{"id":"swshp-SWSH223","setId":"swshp","number":"SWSH223","name":"Mewtwo V","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Promo","image":"https://images.pokemontcg.io/swshp/SWSH223.png","imageLarge":"https://images.pokemontcg.io/swshp/SWSH223_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"tags":["pokemon-v"],"ultraBeast":false,"teamPlasma":false,"prismStar":false,"maxDeckCopies":4,"singleStrike":false,"rapidStrike":false,"fusionStrike":false,"stage":"Basic","hp":220,"types":["Psychic"],"subtype":"Psychic","evolvesFrom":null,"retreat":2,"weakness":"Darkness","weaknessValue":"×2","weaknesses":[{"type":"Darkness","value":"×2"}],"resistance":"Fighting","resistanceValue":"-30","resistances":[{"type":"Fighting","value":"-30"}],"attacks":[{"name":"Super Psy Bolt","cost":"PC","damage":50,"damageText":"50","text":"","gxAttack":false,"vstarPower":false,"effect":{"type":"noop"}},{"name":"Transfer Break","cost":"PPC","damage":160,"damageText":"160","text":"Move an Energy from this Pokémon to 1 of your Benched Pokémon.","gxAttack":false,"vstarPower":false,"effect":{"type":"sm7Rule","rule":"swsh5Swirling"}}],"abilities":[],"ancientTrait":null,"prizeCards":2,"tagTeam":false,"pokemonGX":false,"isPokemonGX":false,"pokemonV":true,"pokemonVMAX":false,"pokemonVSTAR":false,"ruleBox":true,"pokemonEX":false,"pokemonEx":false,"megaEvolution":false,"breakEvolution":false,"isLevelX":false,"deckMeta":{"roles":[],"synergy":[],"energyTypes":["Psychic"],"preferredEnergyTypes":["Psychic"],"conditionalAttackEnergyTypes":[],"preferredPartners":[],"payoffs":[]}},{"id":"swshp-SWSH229","setId":"swshp","number":"SWSH229","name":"Mewtwo V","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Promo","image":"https://images.pokemontcg.io/swshp/SWSH229.png","imageLarge":"https://images.pokemontcg.io/swshp/SWSH229_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"tags":["pokemon-v"],"ultraBeast":false,"teamPlasma":false,"prismStar":false,"maxDeckCopies":4,"singleStrike":false,"rapidStrike":false,"fusionStrike":false,"stage":"Basic","hp":220,"types":["Psychic"],"subtype":"Psychic","evolvesFrom":null,"retreat":2,"weakness":"Darkness","weaknessValue":"×2","weaknesses":[{"type":"Darkness","value":"×2"}],"resistance":"Fighting","resistanceValue":"-30","resistances":[{"type":"Fighting","value":"-30"}],"attacks":[{"name":"Super Psy Bolt","cost":"PC","damage":50,"damageText":"50","text":"","gxAttack":false,"vstarPower":false,"effect":{"type":"noop"}},{"name":"Transfer Break","cost":"PPC","damage":160,"damageText":"160","text":"Move an Energy from this Pokémon to 1 of your Benched Pokémon.","gxAttack":false,"vstarPower":false,"effect":{"type":"sm7Rule","rule":"swsh5Swirling"}}],"abilities":[],"ancientTrait":null,"prizeCards":2,"tagTeam":false,"pokemonGX":false,"isPokemonGX":false,"pokemonV":true,"pokemonVMAX":false,"pokemonVSTAR":false,"ruleBox":true,"pokemonEX":false,"pokemonEx":false,"megaEvolution":false,"breakEvolution":false,"isLevelX":false,"deckMeta":{"roles":[],"synergy":[],"energyTypes":["Psychic"],"preferredEnergyTypes":["Psychic"],"conditionalAttackEnergyTypes":[],"preferredPartners":[],"payoffs":[]}},{"id":"swshp-SWSH266","setId":"swshp","number":"SWSH266","name":"Deoxys V","source":"tcg","battleFormat":"classic","kind":"pokemon","rarity":"Promo","image":"https://images.pokemontcg.io/swshp/SWSH266.png","imageLarge":"https://images.pokemontcg.io/swshp/SWSH266_hires.png","battleEnabled":true,"deckEligible":true,"support":{"status":"FULL","reasons":[]},"tags":["pokemon-v"],"ultraBeast":false,"teamPlasma":false,"prismStar":false,"maxDeckCopies":4,"singleStrike":false,"rapidStrike":false,"fusionStrike":false,"stage":"Basic","hp":210,"types":["Psychic"],"subtype":"Psychic","evolvesFrom":null,"retreat":2,"weakness":"Darkness","weaknessValue":"×2","weaknesses":[{"type":"Darkness","value":"×2"}],"resistance":"Fighting","resistanceValue":"-30","resistances":[{"type":"Fighting","value":"-30"}],"attacks":[{"name":"Psychic","cost":"PC","damage":30,"damageText":"30+","text":"This attack does 30 more damage for each Energy attached to your opponent's Active Pokémon.","gxAttack":false,"vstarPower":false,"effect":{"type":"energyDamage","source":"opponent","amount":30,"mode":"add","countProvidedType":true}},{"name":"Power Edge","cost":"PPC","damage":140,"damageText":"140","text":"","gxAttack":false,"vstarPower":false,"effect":{"type":"noop"}}],"abilities":[],"ancientTrait":null,"prizeCards":2,"tagTeam":false,"pokemonGX":false,"isPokemonGX":false,"pokemonV":true,"pokemonVMAX":false,"pokemonVSTAR":false,"ruleBox":true,"pokemonEX":false,"pokemonEx":false,"megaEvolution":false,"breakEvolution":false,"isLevelX":false,"deckMeta":{"roles":[],"synergy":[],"energyTypes":["Psychic"],"preferredEnergyTypes":["Psychic"],"conditionalAttackEnergyTypes":[],"preferredPartners":[],"payoffs":[]}}];
CARDS.push(...CZ_GALLERY_CARDS,...CZ_PROMO_CARDS);


// Every Classic subsystem (CPU, deck builder, action legality, card inspection,
// copied attacks, and Tool modifiers) must see the same compact, printed
// Energy-code format. Plasma Storm/Freeze/Blast imported many attacks with
// costs like ["R","C"], which String(cost) would turn into "R,C".  Fix once
// at registration so downstream consumers cannot disagree about energy units.
const PRINTED_ENERGY_CODES=/^[GRWLPFDMYC]*$/;
for(const card of CARDS)for(const attack of card.attacks||[]){
  const raw=attack.cost??'';
  const cost=Array.isArray(raw)?raw.join(''):raw;
  if(typeof cost!=='string'||!PRINTED_ENERGY_CODES.test(cost))
    throw new Error(`Invalid printed attack Energy cost: ${card.id} ${attack.name}: ${JSON.stringify(raw)}`);
  if(Array.isArray(raw))attack.cost=cost;
}

// Legacy v0.69.63 seed details retained as provenance fixtures. v0.69.64's
// complete Base Set mechanics live in tcg-classic-base1.js; registering these
// seed rows is idempotent and preserves the original audited starter records.
const VERIFIED_DETAILS=[
 {id:'base1-7',name:'Hitmonchan',supertype:'Pokémon',subtypes:['Basic'],hp:'70',types:['Fighting'],attacks:[{name:'Jab',cost:['Fighting'],damage:'20',text:''},{name:'Special Punch',cost:['Fighting','Fighting','Colorless'],damage:'40',text:''}],weaknesses:[{type:'Psychic',value:'×2'}],retreatCost:['Colorless','Colorless']},
 {id:'base1-26',name:'Dratini',supertype:'Pokémon',subtypes:['Basic'],hp:'40',types:['Colorless'],attacks:[{name:'Pound',cost:['Colorless'],damage:'10',text:''}],resistances:[{type:'Psychic',value:'-30'}],retreatCost:['Colorless']},
 {id:'base1-28',name:'Growlithe',supertype:'Pokémon',subtypes:['Basic'],hp:'60',types:['Fire'],attacks:[{name:'Flare',cost:['Fire','Colorless'],damage:'20',text:''}],weaknesses:[{type:'Water',value:'×2'}],retreatCost:['Colorless']},
 {id:'base1-52',name:'Machop',supertype:'Pokémon',subtypes:['Basic'],hp:'50',types:['Fighting'],attacks:[{name:'Low Kick',cost:['Fighting'],damage:'20',text:''}],weaknesses:[{type:'Psychic',value:'×2'}],retreatCost:['Colorless']},
 {id:'base1-60',name:'Ponyta',supertype:'Pokémon',subtypes:['Basic'],hp:'40',types:['Fire'],attacks:[{name:'Smash Kick',cost:['Colorless','Colorless'],damage:'20',text:''},{name:'Flame Tail',cost:['Fire','Fire'],damage:'30',text:''}],weaknesses:[{type:'Water',value:'×2'}],retreatCost:['Colorless']},
 {id:'base1-61',name:'Rattata',supertype:'Pokémon',subtypes:['Basic'],hp:'30',types:['Colorless'],attacks:[{name:'Bite',cost:['Colorless'],damage:'20',text:''}],weaknesses:[{type:'Fighting',value:'×2'}],resistances:[{type:'Psychic',value:'-30'}],retreatCost:[]},
 {id:'base1-65',name:'Staryu',supertype:'Pokémon',subtypes:['Basic'],hp:'40',types:['Water'],attacks:[{name:'Slap',cost:['Water'],damage:'20',text:''}],weaknesses:[{type:'Lightning',value:'×2'}],retreatCost:['Colorless']},
 {id:'base1-67',name:'Voltorb',supertype:'Pokémon',subtypes:['Basic'],hp:'40',types:['Lightning'],attacks:[{name:'Tackle',cost:['Colorless'],damage:'10',text:''}],weaknesses:[{type:'Fighting',value:'×2'}],retreatCost:['Colorless']}
];
for(const detail of VERIFIED_DETAILS)base.registerDetails(detail);
for(const card of base.CARDS){card.battleFormat='classic';card.source='tcg';}

const LAB_SUBSTITUTE=Object.freeze({id:'LAB-SUBSTITUTE',name:'Substitute',setId:'LAB',kind:'pokemon',stage:'Basic',
  types:['Colorless'],subtype:'Colorless',hp:1000,retreat:0,weakness:null,attacks:[],abilities:[],
  battleEnabled:true,deckEligible:false,noPrize:true,points:0,labDummy:true});
// Canonical IDs are the hot path for deck building and battle resolution.
// Keep the legacy lookup for aliases, casing, whitespace and unknown inputs.
const CANONICAL_CARD_INDEX=new Map();
for(const card of CARDS)if(!CANONICAL_CARD_INDEX.has(card.id))CANONICAL_CARD_INDEX.set(card.id,card);
function cardById(id){if(id==='LAB-SUBSTITUTE')return LAB_SUBSTITUTE;const direct=CANONICAL_CARD_INDEX.get(id);if(direct)return direct;return base.cardById(id)||jungle.cardById(id)||fossil.cardById(id)||rocket.cardById(id)||gym.cardById(id)||challenge.cardById(id)||neo.cardById(id)||discovery.cardById(id)||revelation.cardById(id)||destiny.cardById(id)||legendary.cardById(id)||expedition.cardById(id)||aquapolis.cardById(id)||skyridge.cardById(id)||ruby.cardById(id)||sandstorm.cardById(id)||dragon.cardById(id)||magmaAqua.cardById(id)||hiddenLegends.cardById(id)||fireRedLeafGreen.cardById(id)||teamRocketReturns.cardById(id)||deoxys.cardById(id)||emerald.cardById(id)||unseen.cardById(id)||delta.cardById(id)||legendMaker.cardById(id)||holonPhantoms.cardById(id)||crystalGuardians.cardById(id)||dragonFrontiers.cardById(id)||powerKeepers.cardById(id)||diamondPearl.cardById(id)||mysteriousTreasures.cardById(id)||secretWonders.cardById(id)||greatEncounters.cardById(id)||majesticDawn.cardById(id)||legendsAwakened.cardById(id)||stormfront.cardById(id)||platinum.cardById(id)||rising.cardById(id)||supreme.cardById(id)||arceus.cardById(id)||hgss1.cardById(id)||hgss2.cardById(id)||hgss3.cardById(id)||hgss4.cardById(id)||col1.cardById(id)||bw1.cardById(id)||bw2.cardById(id)||bw3.cardById(id)||bw4.cardById(id)||bw5.cardById(id)||bw6.cardById(id)||bw7.cardById(id)||bw8.cardById(id)||bw9.cardById(id)||bw10.cardById(id)||bw11.cardById(id)||xy1.cardById(id)||xy2.cardById(id)||xy3.cardById(id)||xy4.cardById(id)||xy5.cardById(id)||xy6.cardById(id)||xy7.cardById(id)||xy8.cardById(id)||xy9.cardById(id)||xy10.cardById(id)||xy11.cardById(id)||xy12.cardById(id)||sm1.cardById(id)||sm2.cardById(id)||sm3.cardById(id)||sm4.cardById(id)||sm5.cardById(id)||sm6.cardById(id)||sm7.cardById(id)||sm75.cardById(id)||sm8.cardById(id)||sm9.cardById(id)||det1.cardById(id)||sm10.cardById(id)||sm11.cardById(id)||sm115.cardById(id)||sma.cardById(id)||sm12.cardById(id)||swsh1.cardById(id)||swsh2.cardById(id)||swsh3.cardById(id)||swsh35.cardById(id)||swsh4.cardById(id)||swsh45.cardById(id)||swsh45sv.cardById(id)||swsh5.cardById(id)||swsh6.cardById(id)||swsh7.cardById(id)||cel25.cardById(id)||cel25c.cardById(id)||swsh8.cardById(id)||swsh9.cardById(id)||lental.cardById(id)||sv1.cardById(id)||sv2.cardById(id)||sv3.cardById(id)||sv3pt5.cardById(id)||sv4.cardById(id)||sv4pt5.cardById(id)||sv5.cardById(id)||sv6.cardById(id)||sv6pt5.cardById(id)||sv7.cardById(id)||sv8.cardById(id)||sv8pt5.cardById(id)||sv9.cardById(id)||sv10.cardById(id)||zsv10pt5.cardById(id)||rsv10pt5.cardById(id)||me1.cardById(id)||me2.cardById(id)||me2pt5.cardById(id)||me3.cardById(id)||me4.cardById(id)||me5.cardById(id)||me55.cardById(id)||me55c.cardById(id)||mcd.cardById(id);}
function typesOf(card){return Array.isArray(card?.types)&&card.types.length?card.types:[card?.subtype].filter(Boolean);}
function hasType(card,type){return typesOf(card).includes(type);}
function isBattleEnabled(value){const card=typeof value==='string'?cardById(value):cardById(value?.id);return !!(card&&card.battleEnabled&&card.deckEligible!==false);}
function ownedJungleCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const src=String(owned.source||'').toLowerCase();if(src&&src!=='tcg')return null;
 const setId=String(owned.setId||owned.set?.id||'').toLowerCase();
 const libraryKey=String(owned._librarySetKey||'').toLowerCase();
 const setName=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 const total=Number(owned.setTotal||owned.set?.cardCount?.total||0);
 if(!(['base2','library:ju','ju'].includes(setId)||libraryKey==='ju'||(setName==='jungle'&&total===64)))return null;
 const direct=jungle.cardById(owned.id);if(direct)return direct;
 for(const value of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const m=String(value??'').trim().match(/^(?:base2|ju)?[-_:]?0*(\d{1,2})$/i);
  if(m){const n=Number(m[1]);if(n>=1&&n<=64)return jungle.cardById(`base2-${n}`);}
 }
 return null;
}
function ownedFossilCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const src=String(owned.source||'').toLowerCase();if(src&&src!=='tcg')return null;
 const setId=String(owned.setId||owned.set?.id||'').toLowerCase();
 const key=String(owned._librarySetKey||'').toLowerCase();
 const name=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 const total=Number(owned.setTotal||owned.set?.cardCount?.total||0);
 if(!(['base3','library:fo','fo'].includes(setId)||key==='fo'||name==='fossil'&&total===62))return null;
 const direct=fossil.cardById(owned.id);if(direct)return direct;
 for(const value of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
   const match=String(value??'').trim().match(/^(?:base3|fo)?[-_:]?0*(\d{1,2})$/i);
   if(match){const num=Number(match[1]);if(num>=1&&num<=62)return fossil.cardById(`base3-${num}`);}
 }
 return null;
}

function ownedRocketCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const src=String(owned.source||'').toLowerCase();if(src&&src!=='tcg')return null;
 const setId=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase();
 const name=String(owned.setName||owned.set?.name||'').trim().toLowerCase(),total=Number(owned.setTotal||owned.set?.cardCount?.total||0);
 if(!(['base5','library:tr','library:ro','tr','ro'].includes(setId)||['tr','ro'].includes(key)||name==='team rocket'&&total===83))return null;
 const direct=rocket.cardById(owned.id);if(direct)return direct;
 for(const value of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
   const match=String(value??'').trim().match(/^(?:base5|tr|ro)?[-_:]?0*(\d{1,2})$/i);
   if(match){const num=Number(match[1]);if(num>=1&&num<=83)return rocket.cardById(`base5-${num}`);}
 }
 return null;
}
function generationsOwnership(owned){
 if(!owned||typeof owned!=='object')return {matched:false,card:null};
 const source=String(owned.source||'').toLowerCase();if(source&&source!=='tcg')return {matched:false,card:null};
 const norm=v=>String(v??'').trim().toLowerCase();
 const set=norm(owned.setId||owned.set?.id),key=norm(owned._librarySetKey),label=norm(owned.setName||owned.set?.name),name=norm(owned.name);
 if(label==='gym heroes'||['gym1','gh','gym','library:gh','library:gym1','library:gym'].includes(set)||['gym1','gh','gym'].includes(key))return {matched:false,card:null};
 const asNumber=v=>{const m=norm(v).match(/^(?:(?:library[:_-])?(?:g1|gen|generations)[-_:])?(rc)?0*(\d{1,3})([a-z]?)(?:\s*\/\s*(?:83|117|32))?$/);return m?(m[1]?'RC':'')+Number(m[2])+m[3]:null;};
 const refs=[owned.gameplayId,owned._scrydexId,owned.id,owned.cardId,owned._libraryCanonicalId];
 const explicit=label==='generations'||label==='generations radiant collection'||['gen','generations','library:gen','library:generations'].includes(set)||['gen','generations'].includes(key)||norm(owned.gameplayId).startsWith('g1-');
 const ambiguous=set==='g1'||set==='library:g1'||key==='g1'||refs.some(v=>/^(?:library[:_-])?g1[-_:]/.test(norm(v)));
 if(!explicit&&!ambiguous)return {matched:false,card:null};
 const nums=[...refs,owned.localId,owned.number].map(asNumber).filter(Boolean);
 for(let num of nums){if(label==='generations radiant collection'&&!num.startsWith('RC'))num='RC'+num;const card=g1.cardById('g1-'+num);if(card&&(explicit||num.startsWith('RC')||name===norm(card.name)||(!name&&refs.some(v=>norm(v)==='g1-'+num.toLowerCase()))))return {matched:true,card};}
 // Ambiguous library aliases historically belong to Gym Heroes; only explicit Generations identity blocks fallback.
 return {matched:explicit||nums.some(n=>n.startsWith('RC'))||set==='g1'&&Number(owned.setTotal||owned.set?.cardCount?.total)===83,card:null};
}
function ownedGymHeroesCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const src=String(owned.source||'').toLowerCase();if(src&&src!=='tcg')return null;
 const setId=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase();
 const name=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 const isGym=['gym1','library:gh','gh','library:g1','g1','library:gym1','library:gym','gym'].includes(setId)||['gh','g1','gym1','gym'].includes(key)||name==='gym heroes';
 if(!isGym)return null;
 const direct=gym.cardById(owned.id);if(direct)return direct;
 for(const value of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const raw=String(value??'').trim();
  const match=raw.match(/^(?:0*(\d{1,3})(?:\s*\/\s*132)?|(?:library[:_-])?(?:gym1|gym|gh|g1)[-_:]0*(\d{1,3})(?:\s*\/\s*132)?)$/i);
  if(match){const num=Number(match[1]||match[2]);if(num>=1&&num<=132)return gym.cardById(`gym1-${num}`);}
 }
 return null;
}
function ownedGymChallengeCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const src=String(owned.source||'').toLowerCase();if(src&&src!=='tcg')return null;
 const setId=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 const isChallenge=['gym2','library:g2','g2','library:gc','gc','library:gym2'].includes(setId)||['g2','gc','gym2'].includes(key)||name==='gym challenge';
 if(!isChallenge)return null;
 const direct=challenge.cardById(owned.id);if(direct)return direct;
 for(const value of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const raw=String(value??'').trim();const match=raw.match(/^(?:0*(\d{1,3})(?:\s*\/\s*132)?|(?:library[:_-])?(?:gym2|gc|g2)[-_:]0*(\d{1,3})(?:\s*\/\s*132)?)$/i);
  if(match){const n=Number(match[1]||match[2]);if(n>=1&&n<=132)return challenge.cardById(`gym2-${n}`);}
 }
 return null;
}
function ownedNeoGenesisCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const src=String(owned.source||'').toLowerCase();if(src&&src!=='tcg')return null;
 const setId=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase();
 const setName=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 const isNeo=['neo1','n1','library:n1','library:neo1'].includes(setId)||['n1','neo1'].includes(key)||setName==='neo genesis';
 if(!isNeo)return null;
 const direct=neo.cardById(owned.id);if(direct)return direct;
 for(const value of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const raw=String(value??'').trim();const match=raw.match(/^(?:0*(\d{1,3})(?:\s*\/\s*111)?|(?:library[:_-])?(?:neo1|n1)[-_:]0*(\d{1,3})(?:\s*\/\s*111)?)$/i);
  if(match){const n=Number(match[1]||match[2]);if(n>=1&&n<=111)return neo.cardById(`neo1-${n}`);}
 }
 return null;
}
function ownedNeoDiscoveryCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const src=String(owned.source||'').toLowerCase();if(src&&src!=='tcg')return null;
 const setId=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 if(!(['neo2','n2','library:n2','library:neo2'].includes(setId)||['neo2','n2'].includes(key)||name==='neo discovery'))return null;
 const direct=discovery.cardById(owned.id);if(direct)return direct;
 for(const value of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(value??'').trim().match(/^(?:0*(\d{1,2})(?:\s*\/\s*75)?|(?:library[:_-])?(?:neo2|n2)[-_:]0*(\d{1,2})(?:\s*\/\s*75)?)$/i);
  if(match){const n=Number(match[1]||match[2]);if(n>=1&&n<=75)return discovery.cardById('neo2-'+n);}
 }
 return null;
}
function ownedNeoRevelationCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const src=String(owned.source||'').toLowerCase();if(src&&src!=='tcg')return null;
 const setId=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 if(!(['neo3','n3','library:n3','library:neo3'].includes(setId)||['neo3','n3'].includes(key)||name==='neo revelation'))return null;
 const direct=revelation.cardById(owned.id);if(direct)return direct;
 for(const value of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(value??'').trim().match(/^(?:0*(\d{1,2})(?:\s*\/\s*66)?|(?:library[:_-])?(?:neo3|n3)[-_:]0*(\d{1,2})(?:\s*\/\s*66)?)$/i);
  if(match){const n=Number(match[1]||match[2]);if(n>=1&&n<=66)return revelation.cardById('neo3-'+n);}
 }
 return null;
}
function ownedNeoDestinyCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const id of [owned.id,owned.gameplayId,owned.cardId,owned._libraryCanonicalId]){const direct=destiny.cardById(id);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 if(!(['neo4','n4','library:neo4','library:n4'].includes(set)||['n4','neo4'].includes(key)||name==='neo destiny'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const m=String(raw??'').trim().match(/^(?:0*(\d{1,3})(?:\s*\/\s*105)?|(?:library[:_-])?(?:neo4|n4)[-_:]0*(\d{1,3})(?:\s*\/\s*105)?)$/i);
  if(m){const n=Number(m[1]||m[2]);if(n>=1&&n<=113)return destiny.cardById('neo4-'+n);}
 }
 return null;
}
function ownedLegendaryCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 const key=String(owned._librarySetKey||'').toLowerCase(),set=String(owned.setId||owned.set?.id||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['base6','library:base6','lc','library:lc'].includes(set)||['base6','lc'].includes(key)||name==='legendary collection'))return null;
 for(const raw of [owned.id,owned.gameplayId,owned.cardId,owned.localId,owned.number,owned._libraryCanonicalId]){
  const m=String(raw??'').trim().match(/^(?:0*(\d{1,3})(?:\s*\/\s*110)?|(?:library[:_-])?(?:base6|lc)[-_:]0*(\d{1,3})(?:\s*\/\s*110)?)$/i);
  if(m){const n=Number(m[1]||m[2]);if(n>=1&&n<=110)return legendary.cardById('base6-'+n);}
 }
 return null;
}
function ownedExpeditionCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 if(!(['ecard1','library:ecard1','ex','library:ex'].includes(set)||['ecard1','ex'].includes(key)||name==='expedition base set'))return null;
 for(const raw of [owned.id,owned.gameplayId,owned.cardId,owned.localId,owned.number,owned._libraryCanonicalId]){
  const m=String(raw??'').trim().match(/^(?:0*(\d{1,3})(?:\s*\/\s*165)?|(?:library[:_-])?(?:ecard1|ex)[-_:]0*(\d{1,3})(?:\s*\/\s*165)?)$/i);
  if(m){const n=Number(m[1]||m[2]);if(n>=1&&n<=165)return expedition.cardById('ecard1-'+n);}
 }
 return null;
}
function ownedAquapolisCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 if(!(['ecard2','library:ecard2','aq','library:aq'].includes(set)||['ecard2','aq'].includes(key)||name==='aquapolis'))return null;
 for(const raw of [owned.id,owned.gameplayId,owned.cardId,owned.localId,owned.number,owned._libraryCanonicalId]){
  const m=String(raw??'').trim().match(/^(?:(H\d{1,2}|0*\d{1,3})(?:\s*\/\s*(?:147|150|182))?|(?:library[:_-])?(?:ecard2|aq)[-_:](H\d{1,2}|0*\d{1,3})(?:\s*\/\s*(?:147|150|182))?)$/i);
  if(!m)continue;
  const n=String(m[1]||m[2]).toUpperCase(),id=n.startsWith('H')?'H'+Number(n.slice(1)):String(Number(n));
  const card=aquapolis.cardById('ecard2-'+id);if(card)return card;
 }
 return null;
}
function ownedSkyridgeCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 if(!(['ecard3','library:ecard3','sk','library:sk'].includes(set)||['ecard3','sk'].includes(key)||name==='skyridge'))return null;
 for(const raw of [owned.id,owned.gameplayId,owned.cardId,owned.localId,owned.number,owned._libraryCanonicalId]){
  const match=String(raw??'').trim().match(/^(?:(H\d{1,2}|0*\d{1,3})(?:\s*\/\s*(?:144|150|182))?|(?:library[:_-])?(?:ecard3|sk)[-_:](H\d{1,2}|0*\d{1,3})(?:\s*\/\s*(?:144|150|182))?)$/i);
  if(!match)continue;
  const n=String(match[1]||match[2]).toUpperCase(),id=n.startsWith('H')?'H'+Number(n.slice(1)):String(Number(n));
  const card=skyridge.cardById('ecard3-'+id);if(card)return card;
 }
 return null;
}
function ownedRubySapphireCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 if(!(['ex1','library:ex1','rs','library:rs'].includes(set)||['ex1','rs'].includes(key)||name==='ex ruby & sapphire'||name==='ruby & sapphire'))return null;
 for(const raw of [owned.id,owned.gameplayId,owned.cardId,owned.localId,owned.number,owned._libraryCanonicalId]){
  const match=String(raw??'').trim().match(/^(?:0*(\d{1,3})(?:\s*\/\s*109)?|(?:library[:_-])?(?:ex1|rs)[-_:]0*(\d{1,3})(?:\s*\/\s*109)?)$/i);
  if(!match)continue;
  const n=Number(match[1]||match[2]);if(n>=1&&n<=109)return ruby.cardById('ex1-'+n);
 }
 return null;
}
function ownedSandstormCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.id,owned.gameplayId,owned.cardId,owned._libraryCanonicalId]){
   const direct=sandstorm.cardById(raw);if(direct)return direct;
 }
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['ex2','library:ex2','ss','library:ss'].includes(set)||['ex2','ss'].includes(key)||name==='ex sandstorm'||name==='sandstorm'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(raw??'').trim().match(/^(?:(?:ex2|ss)[-_:])?0*(\d{1,3})(?:\s*\/\s*100)?$/i);
  if(match){const n=Number(match[1]);if(n>=1&&n<=100)return sandstorm.cardById('ex2-'+n);}
 }
 return null;
}
function ownedDragonCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.id,owned.gameplayId,owned.cardId,owned._libraryCanonicalId]){const direct=dragon.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['ex3','library:ex3','dr','library:dr'].includes(set)||['ex3','dr'].includes(key)||name==='ex dragon'||name==='dragon'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(raw??'').trim().match(/^(?:(?:ex3|dr)[-_:])?0*(\d{1,3})(?:\s*\/\s*(?:97|100))?$/i);
  if(match){const n=Number(match[1]);if(n>=1&&n<=100)return dragon.cardById('ex3-'+n);}
 }
 return null;
}
function ownedMagmaAquaCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.id,owned.gameplayId,owned.cardId,owned._libraryCanonicalId]){const direct=magmaAqua.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['ex4','library:ex4','ma','library:ma'].includes(set)||['ex4','ma'].includes(key)||name==='ex team magma vs team aqua'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(raw??'').trim().match(/^(?:(?:ex4|ma)[-_:])?0*(\d{1,3})(?:\s*\/\s*97)?$/i);
  if(match){const n=Number(match[1]);if(n>=1&&n<=97)return magmaAqua.cardById('ex4-'+n);}
 }
 return null;
}
function ownedHiddenLegendsCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.id,owned.gameplayId,owned.cardId,owned._libraryCanonicalId]){const direct=hiddenLegends.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['ex5','library:ex5','hl','library:hl'].includes(set)||['ex5','hl'].includes(key)||name==='ex hidden legends'||name==='hidden legends'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(raw??'').trim().match(/^(?:(?:ex5|hl)[-_:])?0*(\d{1,3})(?:\s*\/\s*101)?$/i);
  if(match){const n=Number(match[1]);if(n>=1&&n<=102)return hiddenLegends.cardById('ex5-'+n);}
 }
 return null;
}
function ownedFireRedLeafGreenCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.id,owned.gameplayId,owned.cardId,owned._libraryCanonicalId]){const direct=fireRedLeafGreen.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['ex6','library:ex6','rg','library:rg'].includes(set)||['ex6','rg'].includes(key)||name==='ex firered & leafgreen'||name==='firered & leafgreen'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(raw??'').trim().match(/^(?:(?:ex6|rg)[-_:])?0*(\d{1,3})(?:\s*\/\s*112)?$/i);
  if(match){const n=Number(match[1]);if(n>=1&&n<=116)return fireRedLeafGreen.cardById('ex6-'+n);}
 }
 return null;
}
function ownedTeamRocketReturnsCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.id,owned.gameplayId,owned.cardId,owned._libraryCanonicalId]){const direct=teamRocketReturns.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['ex7','library:ex7','rr','library:rr'].includes(set)||['ex7','rr'].includes(key)||name==='ex team rocket returns'||name==='team rocket returns'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(raw??'').trim().match(/^(?:(?:ex7|rr)[-_:])?0*(\d{1,3})(?:\s*\/\s*109)?$/i);
  if(match){const n=Number(match[1]);if(n>=1&&n<=111)return teamRocketReturns.cardById('ex7-'+n);}
 }
 return null;
}
function ownedDeoxysCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.id,owned.gameplayId,owned.cardId,owned._libraryCanonicalId]){const found=deoxys.cardById(raw);if(found)return found;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['ex8','library:ex8','dx','library:dx'].includes(set)||['ex8','dx'].includes(key)||name==='ex deoxys'||name==='deoxys'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(raw??'').trim().match(/^(?:(?:ex8|dx)[-_:])?0*(\d{1,3})(?:\s*\/\s*107)?$/i);
  if(match){const n=Number(match[1]);if(n>=1&&n<=108)return deoxys.cardById('ex8-'+n);}
 }
 return null;
}
function ownedEmeraldCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.id,owned.gameplayId,owned.cardId,owned._libraryCanonicalId]){const found=emerald.cardById(raw);if(found)return found;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['ex9','library:ex9','em','library:em'].includes(set)||['ex9','em'].includes(key)||['ex emerald','emerald'].includes(name)))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(raw??'').trim().match(/^(?:(?:ex9|em)[-_:])?0*(\d{1,3})(?:\s*\/\s*(?:106|107))?$/i);
  if(match){const n=Number(match[1]);if(n>=1&&n<=107)return emerald.cardById('ex9-'+n);}
 }
 return null;
}
function ownedUnseenCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.id,owned.gameplayId,owned.cardId,owned._libraryCanonicalId]){const found=unseen.cardById(raw);if(found)return found;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['ex10','library:ex10','uf','library:uf'].includes(set)||['ex10','uf'].includes(key)||name.includes('unseen forces')))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
   const n=String(raw??'').trim().replace(/^(ex10|uf)[-_:]/i,'').replace(/\s*\/\s*145$/,'');
   const number=/^\d{1,3}$/.test(n)?String(Number(n)):n;
   if((Number(number)>=1&&Number(number)<=117)||/^[A-Z!?]$/.test(number)){const found=unseen.cardById('ex10-'+number);if(found)return found;}
 }
 return null;
}
function ownedDeltaCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.id,owned.gameplayId,owned.cardId,owned._libraryCanonicalId]){const found=delta.cardById(raw);if(found)return found;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['ex11','library:ex11','ds','library:ds'].includes(set)||['ex11','ds'].includes(key)||name.includes('delta species')))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(raw??'').trim().match(/^(?:(?:ex11|ds)[-_:])?0*(\d{1,3})(?:\s*\/\s*(?:113|114))?$/i);
  if(match){const n=Number(match[1]);if(n>=1&&n<=114)return delta.cardById('ex11-'+n);}
 }
 return null;
}
function ownedLegendMakerCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.id,owned.gameplayId,owned.cardId,owned._libraryCanonicalId]){const c=legendMaker.cardById(raw);if(c)return c;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['ex12','library:ex12','lm','library:lm'].includes(set)||['ex12','lm'].includes(key)||name.includes('legend maker')))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const m=String(raw||'').trim().match(/^(?:(?:ex12|lm)[-_:])?0*(\d{1,2})(?:\s*\/\s*92)?$/i);
  if(m){const n=Number(m[1]);if(n>=1&&n<=93)return legendMaker.cardById('ex12-'+n);}
 }
 return null;
}
function ownedRecentEXCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.id,owned.gameplayId,owned.cardId,owned._libraryCanonicalId]){
  const direct=holonPhantoms.cardById(raw)||crystalGuardians.cardById(raw)||dragonFrontiers.cardById(raw)||powerKeepers.cardById(raw);if(direct)return direct;
 }
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 const is16=['ex16','library:ex16'].includes(set)||key==='ex16'||name.includes('power keepers');
 const is15=['ex15','library:ex15'].includes(set)||key==='ex15'||name.includes('dragon frontiers');
 const is14=['ex14','library:ex14'].includes(set)||key==='ex14'||name.includes('crystal guardians');
 const is13=['ex13','library:ex13'].includes(set)||key==='ex13'||name.includes('holon phantoms');
 if(!is16&&!is15&&!is14&&!is13)return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const m=String(raw??'').trim().match(/^(?:(?:ex13|ex14|ex15|ex16)[-_:])?0*(\d{1,3})(?:\s*\/\s*\d{2,3})?$/i);
  if(m){const n=Number(m[1]);if(n>=1&&n<=(is16?108:is15?101:is14?100:111))return (is16?powerKeepers:is15?dragonFrontiers:is14?crystalGuardians:holonPhantoms).cardById(`${is16?'ex16':is15?'ex15':is14?'ex14':'ex13'}-${n}`);}
 }
 return null;
}
function ownedDiamondPearlCard(owned){
 if(!owned||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const direct=diamondPearl.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['dp1','library:dp1'].includes(set)||key==='dp1'||name==='diamond & pearl'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){const m=String(raw??'').match(/^(?:dp1[-_:])?0*(\d{1,3})(?:\s*\/\s*130)?$/i);if(m){const n=Number(m[1]);if(n>=1&&n<=130)return diamondPearl.cardById('dp1-'+n);}}
 return null;
}
function ownedMysteriousTreasuresCard(owned){
 if(!owned||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const direct=mysteriousTreasures.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['dp2','library:dp2'].includes(set)||key==='dp2'||name==='mysterious treasures'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){const m=String(raw??'').match(/^(?:dp2[-_:])?0*(\d{1,3})(?:\s*\/\s*12[34])?$/i);if(m){const n=Number(m[1]);if(n>=1&&n<=124)return mysteriousTreasures.cardById('dp2-'+n);}}
 return null;
}
function ownedSecretWondersCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const direct=secretWonders.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['dp3','library:dp3'].includes(set)||key==='dp3'||name==='secret wonders'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const m=String(raw??'').match(/^(?:dp3[-_:])?0*(\d{1,3})(?:\s*\/\s*132)?$/i);
  if(m){const n=Number(m[1]);if(n>=1&&n<=132)return secretWonders.cardById('dp3-'+n);}
 }
 return null;
}
function ownedGreatEncountersCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const direct=greatEncounters.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['dp4','library:dp4'].includes(set)||key==='dp4'||name==='great encounters'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const m=String(raw??'').match(/^(?:dp4[-_:])?0*(\d{1,3})(?:\s*\/\s*106)?$/i);
  if(m){const n=Number(m[1]);if(n>=1&&n<=106)return greatEncounters.cardById('dp4-'+n);}
 }
 return null;
}
function ownedMajesticDawnCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const direct=majesticDawn.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['dp5','library:dp5'].includes(set)||key==='dp5'||name==='majestic dawn'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const m=String(raw??'').match(/^(?:dp5[-_:])?0*(\d{1,3})(?:\s*\/\s*100)?$/i);
  if(m){const n=Number(m[1]);if(n>=1&&n<=100)return majesticDawn.cardById('dp5-'+n);}
 }
 return null;
}
function ownedLegendsAwakenedCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const direct=legendsAwakened.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['dp6','library:dp6'].includes(set)||key==='dp6'||name==='legends awakened'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const m=String(raw??'').match(/^(?:dp6[-_:])?0*(\d{1,3})(?:\s*\/\s*146)?$/i);
  if(m){const n=Number(m[1]);if(n>=1&&n<=146)return legendsAwakened.cardById('dp6-'+n);}
 }
 return null;
}
function ownedStormfrontCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const direct=stormfront.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['dp7','library:dp7'].includes(set)||key==='dp7'||name==='stormfront'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const m=String(raw??'').trim().match(/^(?:dp7[-_:])?(?:0*(\d{1,3})|SH([1-3]))(?:\s*\/\s*(?:100|103|106))?$/i);
  if(m){const id=m[2]?'SH'+m[2]:String(Number(m[1]));if(m[2]||Number(m[1])>=1&&Number(m[1])<=103)return stormfront.cardById('dp7-'+id);}
 }return null;
}
function ownedPlatinumCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const direct=platinum.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['pl1','library:pl1'].includes(set)||key==='pl1'||name==='platinum'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(raw??'').trim().match(/^(?:pl1[-_:])?(?:0*(\d{1,3})|SH([4-6]))(?:\s*\/\s*(?:127|130|133))?$/i);
  if(!match)continue;
  const id=match[2]?'SH'+match[2]:String(Number(match[1]));
  if(match[2]||Number(match[1])>=1&&Number(match[1])<=130)return platinum.cardById('pl1-'+id);
 }
 return null;
}
function ownedRisingRivalsCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){
   const direct=rising.cardById(raw);if(direct)return direct;
 }
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['pl2','library:pl2'].includes(set)||key==='pl2'||name==='rising rivals'||name==='platinum—rising rivals'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
   const match=String(raw??'').trim().match(/^(?:pl2[-_:])?(?:0*(\d{1,3})|RT([1-6]))(?:\s*\/\s*(?:111|114|120))?$/i);
   if(!match)continue;
   const id=match[2]?'RT'+match[2]:String(Number(match[1]));
   if(match[2]||Number(match[1])>=1&&Number(match[1])<=114)return rising.cardById('pl2-'+id);
 }
 return null;
}
function ownedSupremeVictorsCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){
   const direct=supreme.cardById(raw);if(direct)return direct;
 }
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['pl3','library:pl3'].includes(set)||key==='pl3'||name==='supreme victors'||name==='platinum—supreme victors'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
   const match=String(raw??'').trim().match(/^(?:pl3[-_:])?(?:0*(\d{1,3})|SH([7-9]))(?:\s*\/\s*(?:147|150|153))?$/i);
   if(!match)continue;
   const id=match[2]?'SH'+match[2]:String(Number(match[1]));
   if(match[2]||Number(match[1])>=1&&Number(match[1])<=150)return supreme.cardById('pl3-'+id);
 }
 return null;
}
function ownedArceusCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const direct=arceus.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['pl4','library:pl4'].includes(set)||key==='pl4'||name==='arceus'||name.includes('arceus')))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(raw??'').trim().match(/^(?:pl4[-_:])?(?:0*(\d{1,2})|(AR[1-9])|(SH1[0-2]))(?:\s*\/\s*(?:99|111))?$/i);
  if(!match)continue;
  const id=match[2]||match[3]||String(Number(match[1]));if(id&&arceus.cardById('pl4-'+id))return arceus.cardById('pl4-'+id);
 }return null;
}
function ownedHGSSCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const direct=hgss1.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['hgss1','library:hgss1','hgss','library:hgss'].includes(set)||['hgss1','hgss'].includes(key)||name==='heartgold & soulsilver'||name==='heartgold and soulsilver'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(raw??'').trim().match(/^(?:(?:hgss1|hgss)[-_:])?(0*\d{1,3}|ONE)(?:\s*\/\s*(?:123|124))?$/i);
  if(!match)continue;
  const number=/^ONE$/i.test(match[1])?'ONE':String(Number(match[1]));
  const found=hgss1.cardById('hgss1-'+number);if(found)return found;
 }return null;
}
function ownedUnleashedCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const direct=hgss2.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['hgss2','library:hgss2'].includes(set)||key==='hgss2'||name==='unleashed'||name==='heartgold & soulsilver—unleashed'||name==='heartgold & soulsilver - unleashed'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(raw??'').trim().match(/^(?:hgss2[-_:])?(0*\d{1,2}|TWO)(?:\s*\/\s*(?:95|96))?$/i);
  if(!match)continue;
  const number=/^TWO$/i.test(match[1])?'TWO':String(Number(match[1]));
  const found=hgss2.cardById('hgss2-'+number);if(found)return found;
 }return null;
}
function ownedUndauntedCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const direct=hgss3.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['hgss3','library:hgss3'].includes(set)||key==='hgss3'||name==='undaunted'||name==='heartgold & soulsilver—undaunted'||name==='heartgold & soulsilver - undaunted'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(raw??'').trim().match(/^(?:hgss3[-_:])?(0*\d{1,2}|THREE)(?:\s*\/\s*(?:90|91))?$/i);
  if(!match)continue;
  const number=/^THREE$/i.test(match[1])?'THREE':String(Number(match[1]));
  const found=hgss3.cardById('hgss3-'+number);if(found)return found;
 }return null;
}
function ownedTriumphantCard(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const direct=hgss4.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['hgss4','library:hgss4'].includes(set)||key==='hgss4'||name==='triumphant'||name==='heartgold & soulsilver—triumphant'||name==='heartgold & soulsilver - triumphant'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(raw??'').trim().match(/^(?:hgss4[-_:])?(0*\d{1,3}|FOUR)(?:\s*\/\s*(?:102|103))?$/i);
  if(!match)continue;
  const number=/^FOUR$/i.test(match[1])?'FOUR':String(Number(match[1]));
  const found=hgss4.cardById('hgss4-'+number);if(found)return found;
 }return null;
}
function ownedCOL1Card(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const direct=col1.cardById(raw);if(direct)return direct;}
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(set==='col1'||set==='library:col1'||key==='col1'||name==='call of legends'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const m=String(raw??'').trim().match(/^(?:col1[-_:])?(SL\d{1,2}|0*\d{1,2})(?:\s*\/\s*(?:95|106|SL11))?$/i);
  if(!m)continue;let n=/^SL/i.test(m[1])?'SL'+Number(m[1].slice(2)):String(Number(m[1]));
  const found=col1.cardById('col1-'+n);if(found)return found;
 }return null;
}
function ownedLentalCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const source=String(owned.source||'tcg').toLowerCase();if(source!=='tcg')return null;
 for(const id of [owned.id,owned._libraryCanonicalId,owned.gameplayId,owned.cardId]){
   const direct=lental.cardById(id);if(direct)return direct;
 }
 const key=String(owned._librarySetKey||'').toUpperCase(),set=String(owned.setId||owned.set?.id||'').toUpperCase();
 const name=String(owned.setName||owned.set?.name||'').toLowerCase();
 const florio=key==='SNAPFLORIO'||['SNAPFLORIO','LIBRARY:SNAPFLORIO'].includes(set)||name.includes('florio nature park');
 const founja=key==='SNAPFOUNJA'||['SNAPFOUNJA','LIBRARY:SNAPFOUNJA'].includes(set)||name.includes('founja jungle');
 if(!florio&&!founja)return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId,owned.id]){
  const match=String(raw??'').trim().match(/(?:^|[-_:])0*(\d{1,3})(?:\/\d+)?$/);
  if(match){const number=Number(match[1]);if(number>=1&&number<=(florio?123:86))return lental.cardById(`${florio?'SNAPFLORIO':'SNAPFOUNJA'}-${String(number).padStart(3,'0')}`);}
 }
 return null;
}
function ownedSV2Card(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?sv2[-_:]0*(\d{1,3})$/i);if(m)return sv2.cardById('sv2-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='sv2')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*193)?$/);return n?sv2.cardById('sv2-'+Number(n[1])):null;
}
function ownedSV3Card(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?sv3[-_:]0*(\d{1,3})$/i);if(m)return sv3.cardById('sv3-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='sv3')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*197)?$/);return n?sv3.cardById('sv3-'+Number(n[1])):null;
}
function ownedSV5Card(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?sv5[-_:]0*(\d{1,3})$/i);if(m)return sv5.cardById('sv5-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='sv5')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*162)?$/);return n?sv5.cardById('sv5-'+Number(n[1])):null;
}
function ownedSV6Card(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?sv6[-_:]0*(\d{1,3})$/i);if(m)return sv6.cardById('sv6-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='sv6')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*167)?$/);return n?sv6.cardById('sv6-'+Number(n[1])):null;
}
function ownedSV9Card(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?sv9[-_:]0*(\d{1,3})$/i);if(m)return sv9.cardById('sv9-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='sv9')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*159)?$/);return n?sv9.cardById('sv9-'+Number(n[1])):null;
}
function ownedSV10Card(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?sv10[-_:]0*(\d{1,3})$/i);if(m)return sv10.cardById('sv10-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='sv10')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*182)?$/);return n?sv10.cardById('sv10-'+Number(n[1])):null;
}
function ownedBlackBoltCard(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?zsv10pt5[-_:]0*(\d{1,3})$/i);if(m)return zsv10pt5.cardById('zsv10pt5-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='zsv10pt5')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*0?86)?$/);return n?zsv10pt5.cardById('zsv10pt5-'+Number(n[1])):null;
}
function ownedWhiteFlareCard(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?rsv10pt5[-_:]0*(\d{1,3})$/i);if(m)return rsv10pt5.cardById('rsv10pt5-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='rsv10pt5')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*0?86)?$/);return n?rsv10pt5.cardById('rsv10pt5-'+Number(n[1])):null;
}
function ownedMegaEvolutionCard(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?me1[-_:]0*(\d{1,3})$/i);if(m)return me1.cardById('me1-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='me1')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*0?132)?$/);return n?me1.cardById('me1-'+Number(n[1])):null;
}
function ownedAscendedHeroesCard(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?me2pt5[-_:]0*(\d{1,3})$/i);if(m)return me2pt5.cardById('me2pt5-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='me2pt5')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*0?217)?$/);return n?me2pt5.cardById('me2pt5-'+Number(n[1])):null;
}
function ownedPerfectOrderCard(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?me3[-_:]0*(\d{1,3})$/i);if(m)return me3.cardById('me3-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='me3')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*0?88)?$/);return n?me3.cardById('me3-'+Number(n[1])):null;
}
function ownedChaosRisingCard(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?me4[-_:]0*(\d{1,3})$/i);if(m)return me4.cardById('me4-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='me4')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*0?86)?$/);return n?me4.cardById('me4-'+Number(n[1])):null;
}
function ownedPitchBlackCard(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?me5[-_:]0*(\d{1,3})$/i);if(m)return me5.cardById('me5-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='me5')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*0?84)?$/);return n?me5.cardById('me5-'+Number(n[1])):null;
}
function ownedDeltaReignCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 const normalize=v=>String(v||'').trim().toLowerCase().replace(/^library[:_-]/,'');
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId,owned._scrydexId]){const m=normalize(raw).match(/^(?:me0?6|dlr)[-_:]0*(\d{1,3})$/);if(m){const c=me6.cardById('me6-'+Number(m[1]));if(c)return c;}}
 const set=normalize(owned._librarySetKey||owned.setId||owned.set?.id),name=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 if(!['me6','me06','dlr'].includes(set)&&name!=='delta reign')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*\d+)?$/);return n?me6.cardById('me6-'+Number(n[1])):null;
}
function ownedBaseSet2Card(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 const normalize=v=>String(v||'').trim().toLowerCase().replace(/^library[:_-]/,'');
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId,owned._scrydexId]){const m=normalize(raw).match(/^base4[-_:]0*(\d{1,3})$/);if(m)return base4.cardById('base4-'+Number(m[1]));}
 const set=normalize(owned._librarySetKey||owned.setId||owned.set?.id),name=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 if(set!=='base4'&&name!=='base set 2')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*130)?$/);return n?base4.cardById('base4-'+Number(n[1])):null;
}
function ownedMcDonaldsCard(owned){
 const norm=v=>String(v||'').trim().toLowerCase().replace(/^library[:_-]/,'').replace(/^2023sv(?=-|$)/,'mcd23').replace(/^2024sv(?=-|$)/,'mcd24').replace(/^(mcd(?:23|24)-)0+(?=\d)/,'$1');
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId,owned._scrydexId]){const id=norm(raw);if(/^mcd(?:11|12|14|15|16|17|18|19|21|22|23|24)-\d+$/.test(id)){const card=mcd.cardById(id);if(card)return card;}}
 const set=norm(owned._librarySetKey||owned.setId||owned.set?.id);if(!mcd.SETS.some(x=>x.id===set))return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^(0*\d{1,2})(?:\s*\/\s*(?:12|15|25))?$/);return n?mcd.cardById(set+'-'+Number(n[1])):null;
}
function owned30thClassicCollectionCard(owned){
 const normalize=v=>String(v||'').trim().toLowerCase().replace(/^library[:_-]/,'');
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId,owned._scrydexId]){const key=normalize(raw);if(/^me55c-[0-9]+[a-z]?$/.test(key)){const exact=me55c.cardById(key);if(exact)return exact;}}
 const set=normalize(owned._librarySetKey||owned.setId||owned.set?.id);if(!['me55c','30th-c'].includes(set))return null;
 for(const image of [owned.image,owned.imageUrl,owned._scrydexImageSmall,owned._scrydexImageLarge]){const match=String(image||'').match(/\/pokemon\/(me55c-[0-9]+[a-z]?)\/(?:small|large)(?:[?#]|$)/i);if(match){const exact=me55c.cardById(match[1].toLowerCase());if(exact)return exact;}}
 const name=String(owned.name||'').toLowerCase().replace(/\s*δ$/u,'').replace(/[^a-z0-9]/g,'');
 const candidates=me55c.CARDS.filter(c=>c.name.toLowerCase().replace(/\s*δ$/u,'').replace(/[^a-z0-9]/g,'')===name);
 return candidates.length===1?candidates[0]:null;
}
function owned30thCelebrationCard(owned){
 const parse=n=>/^0*\d{1,3}$/.test(n)?String(Number(n)):n.toUpperCase();
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?(?:me55|30th)[-_:](0*\d{1,3}|[RGB])$/i);if(m)return me55.cardById('me55-'+parse(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(!['me55','30th'].includes(key))return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^(0*\d{1,3}|[RGB])(?:\s*\/\s*0?128)?$/i);return n?me55.cardById('me55-'+parse(n[1])):null;
}
function ownedPhantasmalFlamesCard(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?me2[-_:]0*(\d{1,3})$/i);if(m)return me2.cardById('me2-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='me2')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*0?94)?$/);return n?me2.cardById('me2-'+Number(n[1])):null;
}
function ownedSV8PT5Card(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?sv8pt5[-_:]0*(\d{1,3})$/i);if(m)return sv8pt5.cardById('sv8pt5-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='sv8pt5')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*131)?$/);return n?sv8pt5.cardById('sv8pt5-'+Number(n[1])):null;
}
function ownedSV8Card(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?sv8[-_:]0*(\d{1,3})$/i);if(m)return sv8.cardById('sv8-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='sv8')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*191)?$/);return n?sv8.cardById('sv8-'+Number(n[1])):null;
}
function ownedSV7Card(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?sv7[-_:]0*(\d{1,3})$/i);if(m)return sv7.cardById('sv7-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='sv7')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*142)?$/);return n?sv7.cardById('sv7-'+Number(n[1])):null;
}
function ownedSV6PT5Card(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?(?:sv6pt5|sv6-5)[-_:]0*(\d{1,3})$/i);if(m)return sv6pt5.cardById('sv6pt5-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(!['sv6pt5','sv6-5'].includes(key))return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*0*64)?$/);return n?sv6pt5.cardById('sv6pt5-'+Number(n[1])):null;
}
function ownedSV4PT5Card(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?sv4pt5[-_:]0*(\d{1,3})$/i);if(m)return sv4pt5.cardById('sv4pt5-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='sv4pt5')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*91)?$/);return n?sv4pt5.cardById('sv4pt5-'+Number(n[1])):null;
}
function ownedSV4Card(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?sv4[-_:]0*(\d{1,3})$/i);if(m)return sv4.cardById('sv4-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='sv4')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*182)?$/);return n?sv4.cardById('sv4-'+Number(n[1])):null;
}
function ownedSV3PT5Card(owned){
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?sv3pt5[-_:]0*(\d{1,3})$/i);if(m)return sv3pt5.cardById('sv3pt5-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='sv3pt5')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^0*(\d{1,3})(?:\s*\/\s*165)?$/);return n?sv3pt5.cardById('sv3pt5-'+Number(n[1])):null;
}
function ownedSV1Card(owned){
 if(!owned||typeof owned!=='object'||String(owned.source||'tcg').toLowerCase()!=='tcg')return null;
 for(const direct of [owned.id,owned.gameplayId,owned.cardId,owned._libraryCanonicalId]){
   const found=sv1.cardById(direct);if(found)return found;
 }
 const key=String(owned._librarySetKey||'').toLowerCase(),set=String(owned.setId||owned.set?.id||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['sv1','library:sv1'].includes(set)||key==='sv1'||name==='scarlet & violet'))return null;
 for(const raw of [owned.localId,owned.number,owned._libraryCanonicalId]){
   const match=String(raw||'').match(/^(?:sv1[-_:])?0*(\d{1,3})(?:\s*\/\s*198)?$/i);
   if(match){const n=Number(match[1]);if(n>=1&&n<=258)return sv1.cardById('sv1-'+n);}
 }
 return null;
}
function bw1ProjectedCard(owned){
 const set=String(owned?.setId||owned?.set||owned?.expansionId||'').trim().toLowerCase();
 const name=String(owned?.setName||owned?.expansion||'').trim().toLowerCase();
 if(!(['bw1','library:bw1','black & white','black and white'].includes(set)||name==='black & white'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const direct=bw1.cardById(raw);if(direct)return direct;}
 for(const raw of [owned.number,owned.cardNumber,owned.collectorNumber,owned.id]){
  const m=String(raw??'').match(/^(?:bw1[-_:])?(0*\d{1,3})(?:\s*\/\s*(?:114|115))?$/i);
  if(m){const target=bw1.cardById('bw1-'+Number(m[1]));if(target)return target;}
 }
 return null;
}
function bw2ProjectedCard(owned){
 const set=String(owned?.setId||owned?.set||owned?.expansionId||'').trim().toLowerCase();
 const key=String(owned?._librarySetKey||'').trim().toLowerCase(),name=String(owned?.setName||owned?.expansion||'').trim().toLowerCase();
 if(!(['bw2','library:bw2'].includes(set)||key==='bw2'||name==='emerging powers'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const c=bw2.cardById(raw);if(c)return c;}
 for(const raw of [owned.number,owned.cardNumber,owned.collectorNumber,owned.localId,owned.id]){
  const m=String(raw??'').match(/^(?:bw2[-_:])?(0*\d{1,3})(?:\s*\/\s*98)?$/i);
  if(m){const n=Number(m[1]);if(n>=1&&n<=98)return bw2.cardById('bw2-'+n);}
 }return null;
}
function bw8ProjectedCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const set=String(owned.setId||owned.set||owned._librarySetId||'').toLowerCase(),name=String(owned.setName||owned.expansion||'').toLowerCase(),key=String(owned.setKey||'').toLowerCase();
 if(!(['bw8','library:bw8'].includes(set)||key==='bw8'||name==='plasma storm'))return null;
 for(const id of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const c=bw8.cardById(id);if(c)return c;}
 for(const raw of [owned.number,owned.localId,owned.id]){const m=String(raw??'').match(/^(?:bw8[-_:])?0*(\d{1,3})(?:\s*\/\s*(?:135|138))?$/i);if(m){const n=Number(m[1]);if(n>=1&&n<=138)return bw8.cardById('bw8-'+n);}}
 return null;
}
function bw9ProjectedCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const set=String(owned.setId||owned.set||owned._librarySetId||'').toLowerCase(),name=String(owned.setName||owned.expansion||'').toLowerCase(),key=String(owned.setKey||'').toLowerCase();
 if(!(['bw9','library:bw9'].includes(set)||key==='bw9'||name==='plasma freeze'))return null;
 for(const id of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const c=bw9.cardById(id);if(c)return c;}
 for(const raw of [owned.number,owned.localId,owned.id]){const m=String(raw??'').match(/^(?:bw9[-_:])?0*(\d{1,3})(?:\s*\/\s*(?:116|122))?$/i);if(m){const n=Number(m[1]);if(n>=1&&n<=122)return bw9.cardById('bw9-'+n);}}
 return null;
}
// BW11 supports numbered 1–115 plus separate Radiant Collection RC1–RC25.
// A Radiant print must never silently resolve to the regular numbered card.
// Preserve XY6 77a Shaymin-EX and 92a Trainers' Mail as distinct prints.
// Ancient Origins promotional 75a Hex Maniac must remain a distinct print.
function xy7ProjectedCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 if(!(['xy7','library:xy7'].includes(set)||key==='xy7'||name==='ancient origins'||name==='xy ancient origins'))return null;
 for(const id of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const c=xy7.cardById(id);if(c)return c;}
 for(const value of [owned.number,owned.localId,owned.id]){
  const m=String(value??'').match(/^(?:xy7[-_:])?0*([1-9]\d{0,2}a?)(?:\s*\/\s*100)?$/i);
  if(!m)continue;
  const num=m[1].toLowerCase(),n=num==='75a'?num:String(Number(num));
  const card=xy7.cardById('xy7-'+n);if(card)return card;
 }
 return null;
}
function xy6ProjectedCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),
  name=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 if(!(['xy6','library:xy6'].includes(set)||key==='xy6'||name==='roaring skies'||name==='xy roaring skies'))return null;
 for(const id of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){
  const c=xy6.cardById(id);if(c)return c;
 }
 for(const raw of [owned.number,owned.localId,owned.id]){
  const m=String(raw??'').match(/^(?:xy6[-_:])?0*([1-9]\d{0,2}a?)(?:\s*\/\s*110)?$/i);
  if(!m)continue;
  const num=m[1].toLowerCase(),key=num==='77a'||num==='92a'?num:String(Number(num));
  const c=xy6.cardById('xy6-'+key);if(c)return c;
 }
 return null;
}
function xy5ProjectedCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),
  name=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 if(!(['xy5','library:xy5'].includes(set)||key==='xy5'||name==='primal clash'||name==='xy primal clash'))return null;
 for(const id of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const c=xy5.cardById(id);if(c)return c;}
 for(const raw of [owned.number,owned.localId,owned.id]){
  const m=String(raw??'').match(/^(?:xy5[-_:])?0*([1-9]\d{0,2})(?:\s*\/\s*160)?$/i);
  if(m){const c=xy5.cardById('xy5-'+String(Number(m[1])));if(c)return c;}
 }
 return null;
}
function xy4ProjectedCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),
  name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['xy4','library:xy4'].includes(set)||key==='xy4'||name==='phantom forces'||name==='xy phantom forces'))return null;
 for(const id of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const c=xy4.cardById(id);if(c)return c;}
 for(const raw of [owned.number,owned.localId,owned.id]){
  const m=String(raw??'').match(/^(?:xy4[-_:])?0*([1-9]\d{0,2}a?)(?:\s*\/\s*119)?$/i);
  if(m){const n=/^(24a|65a)$/i.test(m[1])?m[1].toLowerCase():String(Number(m[1]));const c=xy4.cardById('xy4-'+n);if(c)return c;}
 }
 return null;
}
function xy3ProjectedCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),
   name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['xy3','library:xy3'].includes(set)||key==='xy3'||name==='furious fists'||name==='xy furious fists'))return null;
 for(const id of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const c=xy3.cardById(id);if(c)return c;}
 for(const raw of [owned.number,owned.localId,owned.id]){
  const m=String(raw??'').match(/^(?:xy3[-_:])?0*([1-9]\d{0,2}a?)(?:\s*\/\s*113)?$/i);
  if(m){const n=m[1].toLowerCase()==='55a'?'55a':String(Number(m[1]));const c=xy3.cardById('xy3-'+n);if(c)return c;}
 }
 return null;
}
function xy2ProjectedCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),
  name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['xy2','library:xy2'].includes(set)||key==='xy2'||name==='flashfire'||name==='xy flashfire'))return null;
 for(const id of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const c=xy2.cardById(id);if(c)return c;}
 for(const raw of [owned.number,owned.localId,owned.id]){
  const m=String(raw??'').match(/^(?:xy2[-_:])?0*([1-9]\d{0,2}a?)(?:\s*\/\s*109)?$/i);
  if(m){const num=m[1].toLowerCase(),id=num==='88a'?'xy2-88a':'xy2-'+Number(num);const c=xy2.cardById(id);if(c)return c;}
 }
 return null;
}
function xy1ProjectedCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),
       name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['xy1','library:xy1'].includes(set)||key==='xy1'||name==='xy'||name==='xy base set'))return null;
 for(const id of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){
  const c=xy1.cardById(id);if(c)return c;
 }
 for(const raw of [owned.number,owned.localId,owned.id]){
  const m=String(raw??'').match(/^(?:xy1[-_:])?0*([1-9]\d{0,2})(?:\s*\/\s*146)?$/i);
  if(m&&Number(m[1])>=1&&Number(m[1])<=146){const c=xy1.cardById('xy1-'+Number(m[1]));if(c)return c;}
 }
 return null;
}

function bw11ProjectedCard(owned){
 if(!owned)return null;
 const set=String(owned.setId||owned.set||owned.set?.id||'').toLowerCase(),
       key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').toLowerCase();
 if(!(['bw11','library:bw11'].includes(set)||key==='bw11'||name==='legendary treasures'))return null;
 for(const id of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const c=bw11.cardById(id);if(c)return c;}
 for(const raw of [owned.number,owned.localId,owned.id]){
  const m=String(raw??'').match(/^(?:bw11[-_:])?(RC(?:[1-9]|1\d|2[0-5])|0*(?:[1-9]|[1-9]\d|10\d|11[0-5]))(?:\s*\/\s*(?:115|140|25))?$/i);
  if(!m)continue;const n=m[1].toUpperCase().startsWith('RC')?'RC'+Number(m[1].slice(2)):String(Number(m[1]));
  const c=bw11.cardById('bw11-'+n);if(c)return c;
 }
 return null;
}

function bw10ProjectedCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const set=String(owned.setId||owned.set||owned._librarySetId||'').toLowerCase(),name=String(owned.setName||owned.expansion||'').toLowerCase(),key=String(owned.setKey||'').toLowerCase();
 if(!(['bw10','library:bw10'].includes(set)||key==='bw10'||name==='plasma blast'))return null;
 for(const id of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const c=bw10.cardById(id);if(c)return c;}
 for(const raw of [owned.number,owned.localId,owned.id]){const m=String(raw??'').match(/^(?:bw10[-_:])?0*(\d{1,3})(?:\s*\/\s*(?:101|105))?$/i);if(m){const n=Number(m[1]);if(n>=1&&n<=105)return bw10.cardById('bw10-'+n);}}
 return null;
}
function bw7ProjectedCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const set=String(owned.setId||owned.set||owned._librarySetId||'').toLowerCase(),name=String(owned.setName||owned.expansion||'').toLowerCase(),key=String(owned.setKey||'').toLowerCase();
 if(!(['bw7','library:bw7'].includes(set)||key==='bw7'||name==='boundaries crossed'))return null;
 for(const id of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const c=bw7.cardById(id);if(c)return c;}
 for(const raw of [owned.number,owned.localId,owned.id]){const m=String(raw??'').match(/^(?:bw7[-_:])?0*(\d{1,3})(?:\s*\/\s*(?:149|153))?$/i);if(m){const n=Number(m[1]);if(n>=1&&n<=153)return bw7.cardById('bw7-'+n);}}
 return null;
}
function bw6ProjectedCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const set=String(owned.setId||owned.set||owned._librarySetId||'').toLowerCase(),name=String(owned.setName||owned.expansion||'').toLowerCase(),key=String(owned.setKey||'').toLowerCase();
 if(!(['bw6','library:bw6'].includes(set)||key==='bw6'||name==='dragons exalted'))return null;
 for(const id of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const c=bw6.cardById(id);if(c)return c;}
 for(const raw of [owned.number,owned.localId,owned.id]){const m=String(raw??'').match(/^(?:bw6[-_:])?0*(\d{1,3})(?:\s*\/\s*(?:124|128))?$/i);if(m){const n=Number(m[1]);if(n>=1&&n<=128)return bw6.cardById('bw6-'+n);}}
 return null;
}
function bw5ProjectedCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const set=String(owned.setId||owned.set||owned._librarySetId||'').toLowerCase(),name=String(owned.setName||owned.expansion||'').toLowerCase(),key=String(owned.setKey||'').toLowerCase();
 if(!(['bw5','library:bw5'].includes(set)||key==='bw5'||name==='dark explorers'))return null;
 for(const id of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const c=bw5.cardById(id);if(c)return c;}
 for(const raw of [owned.number,owned.localId,owned.id]){const m=String(raw??'').match(/^(?:bw5[-_:])?0*(\d{1,3})(?:\s*\/\s*(?:108|111))?$/i);if(m){const n=Number(m[1]);if(n>=1&&n<=111)return bw5.cardById('bw5-'+n);}}
 return null;
}
function bw4ProjectedCard(owned){
 if(!owned||typeof owned!=='object')return null;
 const set=String(owned.setId||owned.set?.id||'').toLowerCase(),key=String(owned._librarySetKey||'').toLowerCase(),name=String(owned.setName||owned.set?.name||'').trim().toLowerCase();
 if(!(['bw4','library:bw4'].includes(set)||key==='bw4'||name==='next destinies'))return null;
 for(const id of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const c=bw4.cardById(id);if(c)return c;}
 for(const raw of [owned.number,owned.localId,owned.id]){const m=String(raw??'').match(/^(?:bw4[-_:])?0*(\d{1,3})(?:\s*\/\s*(?:99|103))?$/i);if(m){const n=Number(m[1]);if(n>=1&&n<=103)return bw4.cardById('bw4-'+n);}}
 return null;
}
function bw3ProjectedCard(owned){
 const set=String(owned?.setId||owned?.set||owned?.expansionId||'').trim().toLowerCase();
 const key=String(owned?._librarySetKey||'').trim().toLowerCase(),name=String(owned?.setName||owned?.expansion||'').trim().toLowerCase();
 if(!(['bw3','library:bw3'].includes(set)||key==='bw3'||name==='noble victories'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const c=bw3.cardById(raw);if(c)return c;}
 for(const raw of [owned.number,owned.cardNumber,owned.collectorNumber,owned.localId,owned.id]){
  const m=String(raw??'').match(/^(?:bw3[-_:])?(0*\d{1,3})(?:\s*\/\s*102)?$/i);
  if(m){const n=Number(m[1]);if(n>=1&&n<=102)return bw3.cardById('bw3-'+n);}
 }return null;
}
function ownedShiningFatesCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){
  const m=String(raw||'').trim().match(/^(?:library[:_-])?swsh45(?:sv)?[-_:](SV0*\d{1,3}|0*\d{1,3})$/i);
  if(m){const n=m[1].toUpperCase();return n.startsWith('SV')?swsh45sv.cardById('swsh45sv-SV'+String(Number(n.slice(2))).padStart(3,'0')):swsh45.cardById('swsh45-'+Number(n));}
 }
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');
 if(!['swsh45','swsh45sv'].includes(key))return null;
 const n=String(owned.localId||owned.number||'').trim().toUpperCase();
 if(/^SV0*\d{1,3}$/.test(n))return swsh45sv.cardById('swsh45sv-SV'+String(Number(n.slice(2))).padStart(3,'0'));
 if(/^0*\d{1,3}$/.test(n))return swsh45.cardById('swsh45-'+Number(n));
 return null;
}
function ownedBattleStylesCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?swsh5[-_:](0*\d{1,3})$/i);if(m)return swsh5.cardById('swsh5-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='swsh5')return null;
 const n=String(owned.localId||owned.number||'').trim();return /^0*\d{1,3}$/.test(n)?swsh5.cardById('swsh5-'+Number(n)):null;
}
function ownedChillingReignCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?swsh6[-_:](0*\d{1,3})$/i);if(m)return swsh6.cardById('swsh6-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='swsh6')return null;
 const n=String(owned.localId||owned.number||'').trim();return /^0*\d{1,3}$/.test(n)?swsh6.cardById('swsh6-'+Number(n)):null;
}
function ownedEvolvingSkiesCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?swsh7[-_:](0*\d{1,3})$/i);if(m)return swsh7.cardById('swsh7-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='swsh7')return null;
 const n=String(owned.localId||owned.number||'').trim();return /^0*\d{1,3}$/.test(n)?swsh7.cardById('swsh7-'+Number(n)):null;
}
function ownedFusionStrikeCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?swsh8[-_:](0*\d{1,3})$/i);if(m)return swsh8.cardById('swsh8-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='swsh8')return null;
 const n=String(owned.localId||owned.number||'').trim();return /^0*\d{1,3}$/.test(n)?swsh8.cardById('swsh8-'+Number(n)):null;
}
function ownedBrilliantStarsCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?swsh9[-_:](0*\d{1,3})$/i);if(m)return swsh9.cardById('swsh9-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='swsh9')return null;
 const n=String(owned.localId||owned.number||'').trim();return /^0*\d{1,3}$/.test(n)?swsh9.cardById('swsh9-'+Number(n)):null;
}
function ownedAstralRadianceCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?swsh10[-_:](0*\d{1,3})$/i);if(m)return swsh10.cardById('swsh10-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='swsh10')return null;
 const n=String(owned.localId||owned.number||'').trim();return /^0*\d{1,3}$/.test(n)?swsh10.cardById('swsh10-'+Number(n)):null;
}
function ownedPokemonGOCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?pgo[-_:](0*\d{1,3})$/i);if(m)return pgo.cardById('pgo-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='pgo')return null;
 const n=String(owned.localId||owned.number||'').trim();return /^0*\d{1,3}$/.test(n)?pgo.cardById('pgo-'+Number(n)):null;
}
function ownedShiningLegendsCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?sm35[-_:](0*\d{1,3}[a-z]?)$/i);if(m)return sm35.cardById('sm35-'+m[1].replace(/^0+/,'').toLowerCase());}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='sm35')return null;
 const n=String(owned.localId||owned.number||'').trim();return /^0*\d{1,3}[a-z]?$/.test(n)?sm35.cardById('sm35-'+n.replace(/^0+/,'').toLowerCase()):null;
}
function ownedLostOriginCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?swsh11[-_:](0*\d{1,3})$/i);if(m)return swsh11.cardById('swsh11-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='swsh11')return null;
 const n=String(owned.localId||owned.number||'').trim();return /^0*\d{1,3}$/.test(n)?swsh11.cardById('swsh11-'+Number(n)):null;
}
function ownedSilverTempestCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?swsh12[-_:](0*\d{1,3})$/i);if(m)return swsh12.cardById('swsh12-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='swsh12')return null;
 const n=String(owned.localId||owned.number||'').trim();return /^0*\d{1,3}$/.test(n)?swsh12.cardById('swsh12-'+Number(n)):null;
}
function ownedCrownZenithCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?swsh12pt5[-_:](0*\d{1,3})$/i);if(m)return swsh12pt5.cardById('swsh12pt5-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='swsh12pt5')return null;
 const n=String(owned.localId||owned.number||'').trim();return /^0*\d{1,3}$/.test(n)?swsh12pt5.cardById('swsh12pt5-'+Number(n)):null;
}
function ownedDoubleCrisisCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?dc1[-_:](0*\d{1,2})$/i);if(m)return cardById('dc1-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(!['dc1'].includes(key))return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^(0*\d{1,2})(?:\/34)?$/);return n?cardById('dc1-'+Number(n[1])):null;
}
function ownedDragonVaultCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?dv1[-_:](0*\d{1,2})$/i);if(m)return cardById('dv1-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(!['dv1'].includes(key))return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^(0*\d{1,2})(?:\/20)?$/);return n?cardById('dv1-'+Number(n[1])):null;
}
function ownedBestOfGameCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?(?:bp|bog)[-_:](0*\d{1,2})$/i);if(m)return cardById('bp-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(!['bp','bog'].includes(key))return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^(0*\d{1,2})(?:\/9)?$/);return n?cardById('bp-'+Number(n[1])):null;
}
function ownedSouthernIslandsCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?si1[-_:](0*\d{1,2})$/i);if(m)return cardById('si1-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='si1')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^(0*\d{1,2})(?:\/18)?$/);return n?cardById('si1-'+Number(n[1])):null;
}
function ownedBrilliantStarsGalleryCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?swsh9tg[-_:]TG0*(\d{1,2})$/i);if(m)return cardById('swsh9tg-TG'+String(Number(m[1])).padStart(2,'0'));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='swsh9tg')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^(?:TG)?0*(\d{1,2})$/i);return n?cardById('swsh9tg-TG'+String(Number(n[1])).padStart(2,'0')):null;
}
function ownedCrownZenithGalleryCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?swsh12pt5gg[-_:]GG0*(\d{1,2})$/i);if(m)return cardById('swsh12pt5gg-GG'+String(Number(m[1])).padStart(2,'0'));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='swsh12pt5gg')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^(?:GG)?0*(\d{1,2})$/i);return n?cardById('swsh12pt5gg-GG'+String(Number(n[1])).padStart(2,'0')):null;
}
function ownedCZPromoCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?swshp[-_:](?:SWSH)?(223|229|266)$/i);if(m)return cardById('swshp-SWSH'+m[1]);}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='swshp')return null;
 const n=String(owned.localId||owned.number||'').trim().match(/^(?:SWSH)?(223|229|266)$/i);return n?cardById('swshp-SWSH'+n[1]):null;
}
function ownedCelebrationsCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?cel25[-_:](0*\d{1,3})$/i);if(m)return cel25.cardById('cel25-'+Number(m[1]));}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='cel25')return null;
 const n=String(owned.localId||owned.number||'').trim();return /^0*\d{1,3}$/.test(n)?cel25.cardById('cel25-'+Number(n)):null;
}
function ownedCelebrationsCollectionCard(owned){
 if(!owned||typeof owned!=='object'||(owned.source&&String(owned.source).toLowerCase()!=='tcg'))return null;
 for(const raw of [owned.gameplayId,owned.id,owned.cardId,owned._libraryCanonicalId]){const m=String(raw||'').trim().match(/^(?:library[:_-])?cel25c[-_:](\d+_[A-D]\d?)$/i);if(m){const key=m[1].toUpperCase();const direct=cel25c.cardById('cel25c-'+key);if(direct)return direct;if(key==='15_B'||key==='15_C'||key==='15_D')return cel25c.cardById('cel25c-15_A'+({B:2,C:3,D:4}[key.slice(-1)]));if(key==='15_A')return cel25c.cardById('cel25c-15_A1');}}
 const key=String(owned._librarySetKey||owned.setId||owned.set?.id||'').toLowerCase().replace(/^library:/,'');if(key!=='cel25c')return null;
 const n=String(owned.localId||owned.number||'').trim().toUpperCase();const exact=cel25c.cardById('cel25c-'+n);if(exact)return exact;
 const image=String(owned.image||owned.imageUrl||owned.images?.small||'');const art=image.match(/\/cel25c\/(\d+_[A-D])(?:_hires)?\.png/i)?.[1]?.toUpperCase();
 const candidates=cel25c.CARDS.filter(c=>c.number===n||c.image.endsWith('/'+n+'.png')||(art&&c.image.endsWith('/'+art+'.png')));
 if(art){const match=candidates.find(c=>c.image.endsWith('/'+art+'.png'));if(match)return match;}
 if(candidates.length===1)return candidates[0];
 return candidates.find(c=>c.name===owned.name)||null;
}
function projectOwnedCards(cards){
 const rows=Array.isArray(cards)?cards:Object.values(cards||{});
 const projected=base.projectOwnedCards(rows);
 const grouped=new Map();
 for(const owned of rows){const gen=generationsOwnership(owned);const card=gen.matched?gen.card:ownedDeltaReignCard(owned)||ownedBaseSet2Card(owned)||ownedJungleCard(owned)||ownedFossilCard(owned)||ownedRocketCard(owned)||ownedGymHeroesCard(owned)||ownedGymChallengeCard(owned)||ownedNeoGenesisCard(owned)||ownedNeoDiscoveryCard(owned)||ownedNeoRevelationCard(owned)||ownedNeoDestinyCard(owned)||ownedLegendaryCard(owned)||ownedExpeditionCard(owned)||ownedAquapolisCard(owned)||ownedSkyridgeCard(owned)||ownedRubySapphireCard(owned)||ownedSandstormCard(owned)||ownedDragonCard(owned)||ownedMagmaAquaCard(owned)||ownedHiddenLegendsCard(owned)||ownedFireRedLeafGreenCard(owned)||ownedTeamRocketReturnsCard(owned)||ownedDeoxysCard(owned)||ownedEmeraldCard(owned)||ownedUnseenCard(owned)||ownedDeltaCard(owned)||ownedLegendMakerCard(owned)||ownedRecentEXCard(owned)||ownedDiamondPearlCard(owned)||ownedMysteriousTreasuresCard(owned)||ownedSecretWondersCard(owned)||ownedGreatEncountersCard(owned)||ownedMajesticDawnCard(owned)||ownedLegendsAwakenedCard(owned)||ownedStormfrontCard(owned)||ownedPlatinumCard(owned)||ownedRisingRivalsCard(owned)||ownedSupremeVictorsCard(owned)||ownedArceusCard(owned)||ownedHGSSCard(owned)||ownedUnleashedCard(owned)||ownedUndauntedCard(owned)||ownedTriumphantCard(owned)||ownedCOL1Card(owned)||bw1ProjectedCard(owned)||bw2ProjectedCard(owned)||bw3ProjectedCard(owned)||bw4ProjectedCard(owned)||bw5ProjectedCard(owned)||bw6ProjectedCard(owned)||bw7ProjectedCard(owned)||bw8ProjectedCard(owned)||bw9ProjectedCard(owned)||bw10ProjectedCard(owned)||bw11ProjectedCard(owned)||xy1ProjectedCard(owned)||xy2ProjectedCard(owned)||xy3ProjectedCard(owned)||xy4ProjectedCard(owned)||xy5ProjectedCard(owned)||xy6ProjectedCard(owned)||xy7ProjectedCard(owned)||ownedShiningFatesCard(owned)||ownedBattleStylesCard(owned)||ownedChillingReignCard(owned)||ownedEvolvingSkiesCard(owned)||ownedCelebrationsCollectionCard(owned)||ownedFusionStrikeCard(owned)||ownedBrilliantStarsCard(owned)||ownedAstralRadianceCard(owned)||ownedPokemonGOCard(owned)||ownedShiningLegendsCard(owned)||ownedLostOriginCard(owned)||ownedSilverTempestCard(owned)||ownedCrownZenithCard(owned)||ownedDoubleCrisisCard(owned)||ownedDragonVaultCard(owned)||ownedBestOfGameCard(owned)||ownedSouthernIslandsCard(owned)||ownedBrilliantStarsGalleryCard(owned)||ownedCrownZenithGalleryCard(owned)||ownedCZPromoCard(owned)||ownedCelebrationsCard(owned)||ownedLentalCard(owned)||ownedBlackBoltCard(owned)||ownedWhiteFlareCard(owned)||ownedMegaEvolutionCard(owned)||ownedAscendedHeroesCard(owned)||ownedPerfectOrderCard(owned)||ownedChaosRisingCard(owned)||ownedPitchBlackCard(owned)||ownedMcDonaldsCard(owned)||owned30thClassicCollectionCard(owned)||owned30thCelebrationCard(owned)||ownedPhantasmalFlamesCard(owned)||ownedSV10Card(owned)||ownedSV9Card(owned)||ownedSV8PT5Card(owned)||ownedSV8Card(owned)||ownedSV7Card(owned)||ownedSV6PT5Card(owned)||ownedSV6Card(owned)||ownedSV5Card(owned)||ownedSV4PT5Card(owned)||ownedSV4Card(owned)||ownedSV3PT5Card(owned)||ownedSV3Card(owned)||ownedSV2Card(owned)||ownedSV1Card(owned);if(!card)continue;
  const quantity=Math.max(0,Number(owned.count??owned.quantity??1)||0);
  const variant={id:owned.id||card.id,quantity,image:owned.image||owned.imageUrl||null,rarity:owned.rarity||null,row:owned};
  const current=grouped.get(card.id);
  if(current){current.quantity+=quantity;current.variants.push(variant);}
  else grouped.set(card.id,{gameplayId:card.id,name:card.name,card,quantity,battleEnabled:!!card.battleEnabled,variants:[variant]});
 }
 return [...projected,...grouped.values()].sort((a,b)=>String(a.card.setId).localeCompare(String(b.card.setId))||Number(a.card.number)-Number(b.card.number));
}
function classicCardName(name){return String(name||'').replace(/^Imposter Professor Oak$/,'Impostor Professor Oak').replace(/[’]/g,"'").replace(/^Boss's Orders \([^)]*\)$/,"Boss's Orders").replace(/\s+(?=[♀♂])/g,'').replace(/\s*δ\s*$/u,'').trim();}
function validateDeck(ids,options){
 const deck=Array.isArray(ids)?ids:[],owned=options?.owned||null,errors=[];
 if(deck.length!==30)errors.push(`Classic TCG decks require exactly 30 cards (${deck.length}/30).`);
 const byId=new Map(),byName=new Map();
 for(const id of deck){
  const card=cardById(id);if(!card){errors.push(`Unknown Classic TCG card: ${id}.`);continue;}
  byId.set(card.id,(byId.get(card.id)||0)+1);
  byName.set(classicCardName(card.name),(byName.get(classicCardName(card.name))||0)+1);
  if(card.basicEnergy||card.deckEligible===false)errors.push(`${card.name} cannot occupy a Classic30 deck slot.`);
  else if(!card.battleEnabled)errors.push(`${card.name} is not battle-ready: ${(card.support?.reasons||['unsupported mechanics']).join('; ')}`);
 }
 for(const [name,count] of byName){if(count>4&&!['Arceus','Arceus LV.X'].includes(name))errors.push(`${name} exceeds the four-copy limit across all prints (${count}).`);if(name.startsWith('Shining ')&&count>1)errors.push(`${name} is limited to one card per deck.`);if(name==='Miracle Energy'&&count>1)errors.push('Miracle Energy is limited to one copy per deck.');if(count>1&&deck.some(id=>{const c=cardById(id);return c?.prismStar&&classicCardName(c.name)===name;}))errors.push(`${name} is a Prism Star card: only one copy across all prints.`);}
 if(deck.filter(id=>cardById(id)?.aceSpec).length>1)errors.push('Only one ACE SPEC card is permitted per Classic deck, across all prints.');
 if(deck.filter(id=>cardById(id)?.radiant).length>1)errors.push('Only one Radiant Pokémon is permitted per Classic deck, across all prints.');
 if(deck.filter(id=>cardById(id)?.pokemonStar).length>1)errors.push('Only one Pokémon ★ is permitted per Classic deck.');
 if(!deck.some(id=>{const c=cardById(id);return c?.kind==='pokemon'&&(c.stage==='Basic'||c.legendCall===true)&&c.battleEnabled&&c.id!=='swsh4-66';}))errors.push('Classic TCG decks require at least one battle-ready Basic Pokémon.');
 if(owned){const map=new Map(projectOwnedCards(owned).map(row=>[row.gameplayId,row.quantity]));for(const [id,count] of byId)if(count>Number(map.get(id)||0))errors.push(`Not enough owned copies of ${cardById(id)?.name||id}: need ${count}, own ${Number(map.get(id)||0)}.`);}
 return {ok:errors.length===0,errors};
}
  function prizeValue(card){
    if(card?.stage==='LEGEND')return 2;
    const explicit=Number(card?.prizeCards||card?.prizeValue||0);
    if(Number.isFinite(explicit)&&explicit>=1)return Math.max(1,Math.min(3,Math.floor(explicit)));
    if(/\b(?:TAG TEAM|VMAX)\b/i.test(card?.name||''))return 3;
    if(/\b(?:VSTAR|GX|V|ex)\b/i.test(card?.name||''))return 2;
    return 1;
  }
function coverage(){return {doubleCrisis:{total:34,registered:DC1_CARDS.length,enabled:DC1_CARDS.filter(c=>c.battleEnabled).length},dragonVault:{total:DV1_CARDS.length,enabled:DV1_CARDS.filter(c=>c.battleEnabled).length},bestOfGame:{total:BP_CARDS.length,enabled:BP_CARDS.filter(c=>c.battleEnabled).length},southernIslands:{total:SI_CARDS.length,enabled:SI_CARDS.filter(c=>c.battleEnabled).length},...base.coverage(),jungle:jungle.coverage(),fossil:fossil.coverage(),teamRocket:rocket.coverage(),gymHeroes:gym.coverage(),gymChallenge:challenge.coverage(),neoGenesis:neo.coverage(),neoDiscovery:discovery.coverage(),neoRevelation:revelation.coverage(),neoDestiny:destiny.coverage(),legendaryCollection:legendary.coverage(),expedition:expedition.coverage(),aquapolis:aquapolis.coverage(),skyridge:skyridge.coverage(),rubySapphire:ruby.coverage(),sandstorm:sandstorm.coverage(),dragon:dragon.coverage(),teamMagmaAqua:magmaAqua.coverage(),hiddenLegends:hiddenLegends.coverage(),fireRedLeafGreen:fireRedLeafGreen.coverage(),teamRocketReturns:teamRocketReturns.coverage(),deoxys:deoxys.coverage(),emerald:emerald.coverage(),unseenForces:unseen.coverage(),deltaSpecies:delta.coverage(),legendMaker:legendMaker.coverage(),holonPhantoms:holonPhantoms.coverage(),crystalGuardians:crystalGuardians.coverage(),dragonFrontiers:dragonFrontiers.coverage(),powerKeepers:powerKeepers.coverage(),diamondPearl:diamondPearl.coverage(),mysteriousTreasures:mysteriousTreasures.coverage(),secretWonders:secretWonders.coverage(),majesticDawn:majesticDawn.coverage(),legendsAwakened:legendsAwakened.coverage(),stormfront:stormfront.coverage(),platinum:platinum.coverage(),risingRivals:rising.coverage(),supremeVictors:supreme.coverage(),arceus:arceus.coverage(),heartGoldSoulSilver:hgss1.coverage(),unleashed:hgss2.coverage(),undaunted:hgss3.coverage(),triumphant:hgss4.coverage(),callOfLegends:col1.coverage(),blackWhite:bw1.coverage(),emergingPowers:bw2.coverage(),nobleVictories:bw3.coverage(),nextDestinies:bw4.coverage(),darkExplorers:bw5.coverage(),dragonsExalted:bw6.coverage(),boundariesCrossed:bw7.coverage(),plasmaStorm:bw8.coverage(),plasmaFreeze:bw9.coverage(),plasmaBlast:bw10.coverage(),legendaryTreasures:bw11.coverage(),xyBase:xy1.coverage(),flashfire:xy2.coverage(),furiousFists:xy3.coverage(),phantomForces:xy4.coverage(),primalClash:xy5.coverage(),roaringSkies:xy6.coverage(),ancientOrigins:xy7.coverage(),breakthrough:xy8.coverage(),breakpoint:xy9.coverage(),fatesCollide:xy10.coverage(),steamSiege:xy11.coverage(),evolutions:xy12.coverage(),sunMoon:sm1.coverage(),guardiansRising:sm2.coverage(),burningShadows:sm3.coverage(),crimsonInvasion:sm4.coverage(),ultraPrism:sm5.coverage(),forbiddenLight:sm6.coverage(),celestialStorm:sm7.coverage(),dragonMajesty:sm75.coverage(),lostThunder:sm8.coverage(),teamUp:sm9.coverage(),detectivePikachu:det1.coverage(),unbrokenBonds:sm10.coverage(),unifiedMinds:sm11.coverage(),hiddenFates:sm115.coverage(),shinyVault:sma.coverage(),cosmicEclipse:sm12.coverage(),swordShield:swsh1.coverage(),rebelClash:swsh2.coverage(),darknessAblaze:swsh3.coverage(),championsPath:swsh35.coverage(),vividVoltage:swsh4.coverage(),shiningFates:swsh45.coverage(),shiningFatesShinyVault:swsh45sv.coverage(),battleStyles:swsh5.coverage(),chillingReign:swsh6.coverage(),evolvingSkies:swsh7.coverage(),celebrations:cel25.coverage(),celebrationsCollection:cel25c.coverage(),fusionStrike:swsh8.coverage(),brilliantStars:swsh9.coverage(),astralRadiance:swsh10.coverage(),lostOrigin:swsh11.coverage(),silverTempest:swsh12.coverage(),crownZenith:swsh12pt5.coverage(),galarianGallery:{total:70,imported:CZ_GALLERY_CARDS.length,battleEnabled:CZ_GALLERY_CARDS.filter(c=>c.battleEnabled).length,gated:CZ_GALLERY_CARDS.filter(c=>!c.battleEnabled).map(c=>c.id),missing:[]},brilliantStarsGallery:{total:30,imported:GALLERY_CARDS.length,battleEnabled:GALLERY_CARDS.filter(c=>c.battleEnabled).length,gated:GALLERY_CARDS.filter(c=>!c.battleEnabled).map(c=>c.id)},lental:lental.coverage(),scarletViolet:sv1.coverage(),paldeaEvolved:sv2.coverage(),obsidianFlames:sv3.coverage(),pokemon151:sv3pt5.coverage(),paradoxRift:sv4.coverage(),paldeanFates:sv4pt5.coverage(),temporalForces:sv5.coverage(),twilightMasquerade:sv6.coverage(),shroudedFable:sv6pt5.coverage(),stellarCrown:sv7.coverage(),surgingSparks:sv8.coverage(),prismaticEvolutions:sv8pt5.coverage(),journeyTogether:sv9.coverage(),destinedRivals:sv10.coverage(),blackBolt:zsv10pt5.coverage(),whiteFlare:rsv10pt5.coverage(),megaEvolution:me1.coverage(),phantasmalFlames:me2.coverage(),ascendedHeroes:me2pt5.coverage(),perfectOrder:me3.coverage(),chaosRising:me4.coverage(),pitchBlack:me5.coverage(),anniversary30:me55.coverage(),anniversary30Classic:me55c.coverage(),mcdonalds:mcd.coverage(),baseSet2:base4.coverage(),deltaReign:me6.coverage(),generations:g1.coverage(),pokemonGo:pgo.coverage(),shiningLegends:sm35.coverage(),verifiedBattleSlice:CARDS.filter(c=>c.support?.status==='FULL').map(c=>c.id),set:base.SET,sets:[base.SET,jungle.SET,fossil.SET,base4.SET,rocket.SET,gym.SET,challenge.SET,neo.SET,discovery.SET,revelation.SET,destiny.SET,legendary.SET,expedition.SET,aquapolis.SET,skyridge.SET,ruby.SET,sandstorm.SET,dragon.SET,magmaAqua.SET,hiddenLegends.SET,fireRedLeafGreen.SET,teamRocketReturns.SET,deoxys.SET,emerald.SET,unseen.SET,delta.SET,legendMaker.SET,holonPhantoms.SET,crystalGuardians.SET,dragonFrontiers.SET,powerKeepers.SET,diamondPearl.SET,mysteriousTreasures.SET,secretWonders.SET,greatEncounters.SET,majesticDawn.SET,legendsAwakened.SET,stormfront.SET,platinum.SET,rising.SET,supreme.SET,arceus.SET,hgss1.SET,hgss2.SET,hgss3.SET,hgss4.SET,col1.SET,bw1.SET,bw2.SET,bw3.SET,bw4.SET,bw5.SET,bw6.SET,bw7.SET,bw8.SET,bw9.SET,bw10.SET,bw11.SET,xy1.SET,xy2.SET,xy3.SET,xy4.SET,xy5.SET,xy6.SET,xy7.SET,xy8.SET,g1.SET,xy9.SET,xy10.SET,xy11.SET,xy12.SET,sm1.SET,sm2.SET,sm3.SET,sm35.SET,sm4.SET,sm5.SET,sm6.SET,sm7.SET,sm75.SET,sm8.SET,sm9.SET,det1.SET,sm10.SET,sm11.SET,sm115.SET,sma.SET,sm12.SET,swsh1.SET,swsh2.SET,swsh3.SET,swsh35.SET,swsh4.SET,swsh45.SET,swsh45sv.SET,swsh5.SET,swsh6.SET,swsh7.SET,cel25.SET,cel25c.SET,swsh8.SET,swsh9.SET,GALLERY_SET,SI_SET,BP_SET,DV1_SET,DC1_SET,swsh10.SET,pgo.SET,swsh11.SET,swsh12.SET,swsh12pt5.SET,CZ_GALLERY_SET,CZ_PROMO_SET,...lental.SETS,sv1.SET,sv2.SET,sv3.SET,sv3pt5.SET,sv4.SET,sv4pt5.SET,sv5.SET,sv6.SET]};}
return {SET:base.SET,SETS:[base.SET,jungle.SET,fossil.SET,base4.SET,rocket.SET,gym.SET,challenge.SET,neo.SET,discovery.SET,revelation.SET,destiny.SET,legendary.SET,expedition.SET,aquapolis.SET,skyridge.SET,ruby.SET,sandstorm.SET,dragon.SET,magmaAqua.SET,hiddenLegends.SET,fireRedLeafGreen.SET,teamRocketReturns.SET,deoxys.SET,emerald.SET,unseen.SET,delta.SET,legendMaker.SET,holonPhantoms.SET,crystalGuardians.SET,dragonFrontiers.SET,powerKeepers.SET,diamondPearl.SET,mysteriousTreasures.SET,secretWonders.SET,greatEncounters.SET,majesticDawn.SET,legendsAwakened.SET,stormfront.SET,platinum.SET,rising.SET,supreme.SET,arceus.SET,hgss1.SET,hgss2.SET,hgss3.SET,hgss4.SET,col1.SET,bw1.SET,bw2.SET,bw3.SET,bw4.SET,bw5.SET,bw6.SET,bw7.SET,bw8.SET,bw9.SET,bw10.SET,bw11.SET,xy1.SET,xy2.SET,xy3.SET,xy4.SET,xy5.SET,xy6.SET,xy7.SET,xy8.SET,g1.SET,xy9.SET,xy10.SET,xy11.SET,xy12.SET,sm1.SET,sm2.SET,sm3.SET,sm35.SET,sm4.SET,sm5.SET,sm6.SET,sm7.SET,sm75.SET,sm8.SET,sm9.SET,det1.SET,sm10.SET,sm11.SET,sm115.SET,sma.SET,sm12.SET,swsh1.SET,swsh2.SET,swsh3.SET,swsh35.SET,swsh4.SET,swsh45.SET,swsh45sv.SET,swsh5.SET,swsh6.SET,swsh7.SET,cel25.SET,cel25c.SET,swsh8.SET,swsh9.SET,GALLERY_SET,SI_SET,BP_SET,DV1_SET,DC1_SET,swsh10.SET,pgo.SET,swsh11.SET,swsh12.SET,swsh12pt5.SET,CZ_GALLERY_SET,...lental.SETS,sv1.SET,sv2.SET,sv3.SET,sv3pt5.SET,sv4.SET,sv4pt5.SET,sv5.SET,sv6.SET,sv6pt5.SET,sv7.SET,sv8.SET,sv8pt5.SET,sv9.SET,sv10.SET,zsv10pt5.SET,rsv10pt5.SET,me1.SET,me2.SET,me2pt5.SET,me3.SET,me4.SET,me5.SET,me6.SET,me55.SET,me55c.SET,...mcd.SETS,snap99.SET],CARDS,ENERGY_CODE:{...base.ENERGY_CODE,Darkness:'D',Metal:'M',Fairy:'Y'},CLASSIC30_LOANER_DECK:base.CLASSIC30_LOANER_DECK,VERIFIED_DETAILS,prizeValue,cardById,typesOf,hasType,isBattleEnabled,projectOwnedCards,validateDeck,coverage};
});
