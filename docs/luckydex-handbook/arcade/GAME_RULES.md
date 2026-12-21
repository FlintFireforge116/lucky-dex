# Game rules — source help snapshot

Entries reproduce the shipped help descriptors; they are not exhaustive engine specifications.

## Berry Picker
Venue: Kalos Amie Garden; implementation: `arcade-amie.js`.

berryPicker:{name:'Berry Picker',goal:'Serve as many requested Berries as possible before time runs out.',controls:'Tap a Berry, then tap the requesting Pokémon — or drag the Berry directly to it.',rules:'Requests expire if you are too slow. Correct deliveries build score, coins and combos; no score earns no coins. Unlimited ends after three misses.',tip:'Scan every request first, then choose the shortest delivery path instead of focusing on one Pokémon.'},

## Tile Puzzle
Venue: Kalos Amie Garden; implementation: `arcade-amie.js`.

tilePuzzle:{name:'Tile Puzzle',goal:'Restore the scrambled Pokémon picture.',controls:'Tap one tile, then another to swap their positions.',rules:'Keep swapping until every tile is back in the correct place. Larger difficulties use bigger grids.',tip:'Fix corners and distinctive edges first; they give the rest of the picture useful anchors.'},

## Voltorb Flip
Venue: Game Corner; implementation: `arcade-classics.js`.

voltorb:{name:'Voltorb Flip',goal:'Reveal numbered tiles and build your multiplier without uncovering a Voltorb.',controls:'Tap a tile to flip it. Use the memo controls to mark likely Voltorb or multiplier tiles.',rules:'Row and column clues show total points and Voltorb counts. A Voltorb ends the round and costs your unbanked progress. Reveal at least two multiplier tiles to cash out for partial coins. Cashing out retains your level; only a full clear advances the level and claims a revealed Mystery Gift.',tip:'Clear any row or column whose point total and Voltorb count make safe tiles certain before guessing.'},

## Poké Ball Drop
Venue: Game Corner; implementation: `arcade-ball-drop.js`.

ballDrop:{name:'Poké Ball Drop',goal:'Aim and drop balls into prize slots. Collect pickups, trigger move combos and hit distinct pins for extra rewards.',controls:'Drag or tap the launch rail, choose a ball, then press DROP BALL.',rules:'Three main balls per run. Only won slots reroll; move pins and uncollected pickups persist. PERK pickups unlock a choice after all balls and rewards settle, even on the last drop.',tip:'Aim for pickups and nearby combinations; the main ball earns pin-chain rewards.'},

## Mauville Roulette
Venue: Game Corner; implementation: `arcade-roulette.js`.

roulette:{name:'Mauville Roulette',goal:'Predict where the next ball will land and win more Lucky Coins than you wager.',controls:'Choose a single slot, a Pokémon group or a colour, set your stake, then spin.',rules:'Six balls are played on the table. Narrower bets pay more; occupied pockets and table state change as balls land.',tip:'Use broad bets while reading the board, then take exact-slot risks when the remaining pockets make them attractive.'},

## Mauville Slot Machine
Venue: Game Corner; implementation: `arcade-slot-machine.js`.

slotMachine:{name:'Mauville Slot Machine',goal:'Match symbols across active paylines to win Lucky Coins and trigger special modes.',controls:'Choose your stake, start the reels, then stop each reel in order.',rules:'Higher stakes activate more paylines. Winning symbols, Pika Power, and Reel Time can increase payouts or create bonus spins.',tip:'Watch all active paylines, not just the centre row — a useful stop can complete a diagonal or outer line.'},

## Berry Blender
Venue: Lilycove Contest Hall; implementation: `berry-blender.js`.

berry:{name:'Berry Blender',goal:'Blend Berries efficiently by hitting your marker with accurate timing.',controls:'Press A when the rotating pointer reaches your YOU marker.',rules:'Accurate hits increase blender speed and quality; poor timing slows the blend and reduces the result.',tip:'Watch the pointer rhythm rather than reacting to the marker at the last instant.'},

## Fossil Dig
Venue: Oreburgh Mining Museum; implementation: `arcade-fossil-museum.js`.

fossil:{name:'Fossil Dig',goal:'Excavate valuable finds before the wall collapses.',controls:'Choose a digging tool and tap cells on the rock wall to remove layers.',rules:'Every strike damages the wall. Expose complete finds before stability reaches zero; tougher tools clear more rock but cost more wall health.',tip:'Use broad hits to locate shapes, then switch to precise taps around their edges.'},

## Museum Collection
Venue: Oreburgh Mining Museum; implementation: `arcade-fossil-museum.js`.

museum:{name:'Museum Collection',goal:'Inspect the Pokémon-world artifacts you have recovered from Fossil Dig.',controls:'Tap an exhibit in the museum to open its plaque and details.',rules:'The museum is a collection room rather than a timed challenge; new recovered items appear here permanently.',tip:'Check back after successful digs to see where newly discovered artifacts have been placed.'},

## Unown Decoder
Venue: Ruins of Alph; implementation: `arcade-unown.js`.

unown:{name:'Unown Decoder',goal:'Decode the message written in Unown before the timer expires.',controls:'Study the glyphs, open the answer field when needed, then type or choose your answer.',rules:'Harder modes give less assistance and less time. Correct answers score; incorrect or expired answers end the attempt.',tip:'Translate obvious repeated letters and short words first, then use the pattern to solve the rest.'},

## Who's That Pokémon?
Venue: Indigo Plateau; implementation: `arcade-quiz.js`.

quiz:{name:"Who's That Pokémon?",goal:'Identify the Pokémon silhouette before time runs out.',controls:'Tap the correct Pokémon name from the answer choices.',rules:'Each question is timed. Faster correct answers are worth more; wrong answers break your momentum.',tip:'Use distinctive body shapes, ears, tails, and poses before trying to identify fine details.'},

## Pokémon Dash
Venue: Pokémon Challenge Course; implementation: `arcade-dash.js`.

dash:{name:'Pokémon Dash',goal:'Race your chosen Pokémon to the finish ahead of the field.',controls:'Steer through the course, manage acceleration and use the on-screen race controls to hold a clean line.',rules:'Your Pokémon’s Speed matters, but stamina, terrain, collisions, and player driving decide the result. Exhibition and Cup events use different courses.',tip:'A slightly slower clean line usually beats constant maximum input and repeated collisions.'},

## Power Trial
Venue: Pokémon Challenge Course; implementation: `arcade-power-trial.js`.

powerTrial:{name:'Power Trial',goal:'Deliver the strongest possible hit to each of five targets.',controls:'Charge the attack, then release at the ideal moment for maximum impact.',rules:'Attack stat affects potential power, but timing quality determines how much of it you convert into score.',tip:'Learn the ideal release window and prioritise consistency over holding the charge too long.'},

## Impact Trial
Venue: Pokémon Challenge Course; implementation: `arcade-impact-trial.js`.

impactTrial:{name:'Impact Trial',goal:'Protect your Pokémon through five incoming hazards while preserving as much integrity as possible.',controls:'Read each incoming attack and time Harden/brace at the correct moment.',rules:'Defense improves your margin for error. Perfect defensive timing prevents more damage and raises score.',tip:'React to the hazard telegraph rather than mashing Harden — mistimed protection leaves you exposed.'},

## Target Range
Venue: Pokémon Challenge Course; implementation: `arcade-target-range.js`.

targetRange:{name:'Target Range',goal:'Land accurate special attacks on distant targets and build a high-scoring streak.',controls:'Aim on the range, hold to focus, then release to fire.',rules:'Wind, distance, and target movement affect the shot. Bullseyes and consecutive accurate hits build the best scores.',tip:'Correct for wind before you begin the final focus hold so the release can stay smooth.'},

## Elemental Gauntlet
Venue: Pokémon Challenge Course; implementation: `arcade-elemental-gauntlet.js`.

elementalGauntlet:{name:'Elemental Gauntlet',goal:'Survive waves of elemental attacks with as much health as possible.',controls:'Move to dodge incoming attacks and use Guard when avoiding a hit is impossible.',rules:'Sp. Def influences durability and shield strength, but repeated mistakes will still drain your limited HP.',tip:'Keep moving into open space early; emergency guarding is safer when you have not trapped yourself at an edge.'},

## Endurance Expedition
Venue: Pokémon Challenge Course; implementation: `arcade-endurance-expedition.js`.

enduranceExpedition:{name:'Endurance Expedition',goal:'Guide your Pokémon through all five expedition zones without exhausting its endurance.',controls:'Steer around hazards and use the available movement/jump controls to clear obstacles.',rules:'HP determines the size of your endurance pool. Hits cost endurance; clean sections and efficient movement protect your final score.',tip:'Avoiding one heavy collision is usually worth more than taking a risky shortcut.'},

## Ekans’ Hoop Hurl
Venue: Pokémon Stadium 1 · Kids Club; implementation: `arcade-ekans-hoop.js`.

ekansHoop:{name:'Ekans’ Hoop Hurl',goal:'Throw Ekans over Diglett and Dugtrio targets for the highest score.',controls:'Pull back to set the throw, aim the trajectory, then release.',rules:'Different targets have different values and distances. Clean consecutive hoops build your scoring streak.',tip:'Adjust one thing at a time — keep a known power and change the angle slightly when correcting a miss.'},

## Dig! Dig! Dig!
Venue: Pokémon Stadium 1 · Kids Club; implementation: `arcade-dig-dig-dig.js`.

digDigDig:{name:'Dig! Dig! Dig!',goal:'Out-dig the three COM Sandshrew and reach the bottom first.',controls:'Alternate LEFT and RIGHT as quickly and cleanly as possible.',rules:'Repeatedly pressing the same side does not dig efficiently. Difficulty changes the COM pace.',tip:'Settle into an even left-right rhythm; frantic double taps lose more time than a slightly slower clean cadence.'},

## Magikarp’s Splash
Venue: Pokémon Stadium 1 · Kids Club; implementation: `arcade-magikarp-splash.js`.

magikarpSplash:{name:'Magikarp’s Splash',goal:'Build the highest splash score by launching and rebounding Magikarp cleanly.',controls:'Hold to build launch height, release, then time the landing/rebound input.',rules:'Good launch height and precise rebounds preserve momentum. Poor landings kill the chain.',tip:'Do not always chase maximum height — a height you can land consistently produces better runs.'},

## Rock Harden
Venue: Pokémon Stadium 1 · Kids Club; implementation: `arcade-rock-harden.js`.

rockHarden:{name:'Rock Harden',goal:'Survive the falling rocks and finish with more HP than the other Kakuna.',controls:'Use Harden at the right moment before each rock strikes.',rules:'Well-timed Harden reduces or prevents damage. Bad timing wastes the defence window and leaves you vulnerable.',tip:'Watch the rock, not the button prompt; the falling distance gives the most reliable timing cue.'},

## Clefairy Says
Venue: Pokémon Stadium 1 · Kids Club; implementation: `clefairy-memory.js`.

clefairy:{name:'Clefairy Says',goal:'Memorise Clefairy’s sequence and repeat it correctly for as many rounds as you dare.',controls:'Watch the displayed sequence, then tap the matching direction buttons in order.',rules:'Each successful round lengthens the sequence and grows the bank. A mistake loses most of the unbanked reward; you can cash out between rounds.',tip:'Say the directions to yourself in small groups instead of trying to remember one long chain.'},

## Thundering Dynamo
Venue: Pokémon Stadium 1 · Kids Club; implementation: `arcade-thundering-dynamo.js`.

thunderingDynamo:{name:'Thundering Dynamo',goal:'Charge your generator before the opponents by matching each coloured lamp.',controls:'Press A for the blue A lamp and B for the green B lamp as quickly as possible.',rules:'Correct inputs add charge; wrong inputs cost time and accuracy. The first generator filled wins.',tip:'Read the colour and letter together so you do not fall into an alternating-button rhythm.'},

## Snore War
Venue: Pokémon Stadium 1 · Kids Club; implementation: `arcade-snore-war.js`.

snoreWar:{name:'Snore War',goal:'Stay awake longer than your rivals or build the longest Endless streak.',controls:'Press A when the moving marker reaches the red centre zone.',rules:'Accurate timing keeps you awake. Misses push you toward sleep; Endless mode accelerates as the streak grows.',tip:'Use the marker’s speed to anticipate the centre instead of waiting until it is already there.'},

## Run, Rattata, Run
Venue: Pokémon Stadium 1 · Kids Club; implementation: `arcade-run-rattata-run.js`.

runRattataRun:{name:'Run, Rattata, Run',goal:'Sprint to the finish while clearing every hurdle cleanly.',controls:'Mash RUN to build speed and press JUMP just before each hurdle.',rules:'Hitting hurdles costs momentum. Fast running only helps if you can preserve it through the obstacle rhythm.',tip:'Ease off the mash for a split second before a hurdle if it helps you time a clean jump.'},

## Sushi-Go-Round
Venue: Pokémon Stadium 1 · Kids Club; implementation: `arcade-sushi-go-round.js`.

sushiGoRound:{name:'Sushi-Go-Round',goal:'Eat the most valuable sushi and build matching-dish combos.',controls:'Move/select dishes from the conveyor and eat the sushi you want.',rules:'Different dishes have different values. Consecutive matching sushi builds bonuses; hot tea is a penalty.',tip:'Do not break a strong combo for a small-value dish unless a much better plate is about to pass.'},

## Clear Cut Challenge
Venue: Pokémon Stadium 2 · Kids Club; implementation: `arcade-clear-cut.js`.

clearCutChallenge:{name:'Clear Cut Challenge',goal:'Cut each target as close to the marked line and angle as possible.',controls:'Line up the cut, then swipe/perform the cut through the target.',rules:'Five normal targets score accuracy. A Mystery Bag can appear at the end; a perfect cut opens its prize.',tip:'Match the target angle first, then focus on passing directly through the centre line.'},

## Gutsy Golbat
Venue: Pokémon Stadium 2 · Kids Club; implementation: `arcade-gutsy-golbat.js`.

gutsyGolbat:{name:'Gutsy Golbat',goal:'Collect more hearts than the rival Golbat while surviving the cave.',controls:'Tap A to flap and use steering to position Golbat through the tunnel.',rules:'Hearts add score. Magnemite, walls, and rival collisions can cost hearts; momentum and altitude matter.',tip:'Use short correction flaps instead of constantly tapping — stable flight makes heart lines much easier to follow.'},

## Furret’s Frolic
Venue: Pokémon Stadium 2 · Kids Club; implementation: `arcade-furret-frolic.js`.

furretFrolic:{name:'Furret’s Frolic',goal:'Knock balls into your blue scoring corner and finish with the highest total.',controls:'Move Furret to lock onto a grass patch, release to spring back, and press A to strike a ball.',rules:'Only A drives balls. Higher-value Great, Ultra, and Master Balls appear later; rivals can steal or redirect them.',tip:'Approach the ball from the opposite side of your goal so your snap-back and A hit work in the same direction.'},

## Topsy-Turvy
Venue: Pokémon Stadium 2 · Kids Club; implementation: `arcade-topsy-turvy.js`.

topsyTurvy:{name:'Topsy-Turvy',goal:'Knock rival Hitmontop out of the ring and reach five ring-outs first.',controls:'Use the movement control to build momentum and press A for Rapid Spin when it is ready.',rules:'The match lasts 60 seconds or ends immediately at five KOs. Rapid Spin hits much harder than body contact and has a recharge.',tip:'Attack across the ring rather than toward its edge — a missed spin is much safer when your momentum carries you through the centre.'},

## Barrier Ball
Venue: Pokémon Stadium 2 · Kids Club; implementation: `arcade-barrier-ball.js`.

barrierBall:{name:'Barrier Ball',goal:'Defend your court and become the first Mr. Mime to reach five points.',controls:'Drag anywhere across the court with your control thumb to move your Barrier directly under your finger. Press A with your opposite thumb as a Poké Ball reaches it to smash; drag through contact to bend the return. Right-handed is the default layout; Settings can mirror it for left-handed play.',rules:'A goal gives the scorer +1 and costs the defender 1 point, never below zero. The match ends at five points or after 60 seconds, and multiple balls can enter play.',tip:'Track the ball with your finger, then drag through the contact point to curve the return toward an exposed rival goal.'},

## Pichu’s Power Plant
Venue: Pokémon Stadium 2 · Kids Club; implementation: `arcade-pichu-power-plant.js`.

pichuPowerPlant:{name:'Pichu’s Power Plant',goal:'Be the first Pichu to fill the power meter to 100%.',controls:'Hold the direction of the electrode that is lit around your Pichu, then rapidly press A for a blue electrode or B for a green electrode.',rules:'Both parts must match: the correct direction and the correct colour button. Correct zaps add charge; wrong direction or colour drains charge. The first player to fill the meter wins.',tip:'Use two thumbs: keep the lit direction held with one thumb while the other mashes A or B. Change direction immediately when a different electrode lights.'},

## Rampage Rollout
Venue: Pokémon Stadium 2 · Kids Club; implementation: `arcade-rampage-rollout.js`.

rampageRollout:{name:'Rampage Rollout',goal:'Be the first Donphan to complete nine laps of the fenced race course.',controls:'Drag the steering pad in the direction Donphan should move around the course. Press A / Dirt to leave a dust whirlwind when you have a stored Dirt use.',rules:'First place earns no Dirt at a lap crossing; second earns one, third earns two, and fourth earns three, with at most three stored. You can cut onto the grass, but Donphan slows dramatically until you return to dirt. Your own dust cannot hurt you, but rivals that hit it are slowed. On lap nine Donphan enters full Rollout speed.',tip:'Keep changing your steering direction as Donphan rounds each bend instead of holding one direction. If you are behind, bank Dirt uses and place them where a rival is likely to cross.'},

## Streaming Stampede
Venue: Pokémon Stadium 2 · Kids Club; implementation: `arcade-streaming-stampede.js`.

streamingStampede:{name:'Streaming Stampede',goal:'Finish five questions with the highest total score by counting the requested Pokémon accurately.',controls:'Press A once for each Pokémon you want to count. Press −1 / B to correct an accidental count. The target stays shown at the top, and you can keep editing your count briefly after the stream has passed.',rules:'Questions 1–2 are worth up to 10 points each, 3–4 up to 20, and question 5 up to 40. Near answers earn partial credit. Later questions use more studio lanes, and the final question asks you to count every Pokémon.',tip:'Do not mash just because the screen is busy. Track only the named species for the first four questions; on the final question, count the whole stream and use the short entry window to finish tapping.'},

## Delibird’s Delivery
Venue: Pokémon Stadium 2 · Kids Club; implementation: `arcade-delibird-delivery.js`.

delibirdDelivery:{name:'Delibird’s Delivery',goal:'Finish the 60-second factory shift with the highest delivery score.',controls:'Use the control stick to move Delibird. Presents are picked up automatically when you touch them, and walking into your conveyor at the top automatically banks everything in your sack.',rules:'Carry up to five presents at once. High-value and bulky presents are worth more but slow a loaded sack more. Swinub collisions make you lose every unbanked present, while already delivered points are safe. Deliver matching presents consecutively to build 2× and 3× scoring on the repeated items.',tip:'Do not always grab the first gift you see. A valuable matching set can justify a longer trip, but banking early is safer when Swinub are crossing your route.'},

## Egg Emergency
Venue: Pokémon Stadium 2 · Kids Club; implementation: `arcade-egg-emergency.js`.

eggEmergency:{name:'Egg Emergency',goal:'Catch more of the 100 falling Eggs than the other Chansey.',controls:'Hold LEFT / L or RIGHT / R to lean Chansey. Release the control to return to the centre catch position.',rules:'Eggs can fall left, centre or right. Missed Eggs are gone. Catching a Voltorb immediately removes five Eggs from your total. Highest Egg count after all 100 Eggs wins. Hard mode makes Eggs and Voltorb fall 25% faster.',tip:'Release early to snap back to centre instead of holding a side while reading the next falling object.'},

## Eager Eevee
Venue: Pokémon Stadium 2 · Kids Club; implementation: `arcade-eager-eevee.js`.

eagerEevee:{name:'Eager Eevee',goal:'Win the most fruit across ten rounds around Aipom’s covered table.',controls:'Press A to dash when Aipom reveals the table.',rules:'The first valid dash to fruit wins the round. Dashing too early locks that Eevee out of the current round. Pineco is a trap: the first Eevee to dash at it must sit out the following round.',tip:'Watch Aipom rather than the other Eevee. On fruit, commit quickly; on Pineco, do nothing.'},

## Ice Cream Scoop
Venue: Dream World; implementation: `arcade-ice-cream-scoop.js`.

iceCreamScoop:{name:'Ice Cream Scoop',goal:'Build the tallest stable ice-cream tower you can.',controls:'Move/track the incoming scoop and press DROP to place it on the stack.',rules:'Off-centre scoops create real wobble and can slide or roll off. Perfect placements score more and build streaks.',tip:'Correct the centre of mass, not just the top scoop — sometimes the best drop is slightly opposite the tower’s lean.'},

## Wailord’s Water Spout
Venue: Dream World; implementation: `arcade-wailord-water-spout.js`.

wailordWaterSpout:{name:'Wailord’s Water Spout',goal:'Catch falling Pokémon on Wailord’s spout and fire them into matching coloured balls.',controls:'Move Wailord left/right. Once a Pokémon is held on the spout, press SHOOT to launch it.',rules:'Launch position changes the trajectory. Matching balls builds score and multiplier; splashes break the combo.',tip:'Catch slightly off-centre when you need a steeper launch angle instead of always centring the Pokémon.'},

## Pokémon Seek
Venue: Dream World; implementation: `arcade-pokemon-seek.js`.

pokemonSeek:{name:'Pokémon Seek',goal:'Find the lost Pokémon hidden somewhere in the Dream World area before time runs out.',controls:'Move between areas, use Listen Carefully for distance clues, then tap a visible hiding spot to search it.',rules:'Wrong searches cost time/score. Exploring, listening, and finding the target quickly produce the best result.',tip:'Use Listen after moving a meaningful distance; comparing two clues is more useful than repeatedly listening in one place.'},

## Pokémon Picross
Venue: Pokémon Picross; implementation: `arcade-picross.js`.

picross:{name:'Pokémon Picross',goal:'Reveal the hidden Pokémon picture by solving every row and column clue.',controls:'Choose a cell tool, then tap or drag across cells to fill squares or mark Xs. Use magnify on larger boards.',rules:'Each clue gives the lengths of consecutive filled groups in that line. Completed stages save permanently and track time/mistakes. First clears pay coins; finishing a new area awards 600 bonus coins. Replays improve records but do not pay coins.',tip:'Start with lines where the clue total leaves very little empty space; they produce the most guaranteed cells.'},

## Fishing
Venue: Fishing Lodge; implementation: `arcade-fishing.js`.

fishing:{name:'Fishing',goal:'Build your Angler’s Log by progressing through regional fishing spots, landing Pokémon, unusual junk, and rare treasure.',controls:'Choose an unlocked region and spot, equip a rod and optional bait, then press START FISHING. Use the same action button to CAST LINE and HOLD TO REEL; hold to raise the green catch zone and release to let it fall.',rules:'Catch 3 distinct local Pokémon at each spot to unlock the next one. Complete all four spots and the regional collection target to unlock the next region from Kanto through Paldea. Pokémon stay hidden until landed. The first time you log each Pokémon species, earn 120–600 bonus Lucky Coins depending on rarity. Repeat catches still earn their usual tokens and coins. Stronger rods widen the catch zone and reveal additional species at places you have already visited.',tip:'Revisit older spots with stronger rods: their deeper local pools contain catches the Old Rod cannot reach. Feather the reel button and learn each movement style.'}
