/* Delta Reign — stage 1, original rules and bundled print-specific artwork. */
(function(root){'use strict';
const shared=typeof module==='object'&&module.exports?require('./tcg-classic-twilight-masquerade.js'):root.LuckyDexClassicTCGTwilightMasquerade;
const RAW=[
  {
    "id": "me6-1",
    "number": "1",
    "name": "Heracross",
    "kind": "pokemon",
    "hp": 130,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 3,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Spike Draw",
        "cost": [
          "Grass"
        ],
        "damage": "20",
        "text": "Draw 2 cards."
      },
      {
        "name": "High Horsepower",
        "cost": [
          "Grass",
          "Grass",
          "Colorless"
        ],
        "damage": "130",
        "text": "This Pokémon also does 30 damage to itself."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-001_heracross.webp",
    "imageLarge": "delta-reign-cards/me06-001_heracross.webp"
  },
  {
    "id": "me6-2",
    "number": "2",
    "name": "Surskit",
    "kind": "pokemon",
    "hp": 50,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Multiply",
        "cost": [
          "Colorless"
        ],
        "damage": "",
        "text": "Search your deck for up to 2 Surskit and put them onto your Bench. Then, shuffle your deck."
      },
      {
        "name": "Bug Bite",
        "cost": [
          "Grass"
        ],
        "damage": "10",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-002_surskit.webp",
    "imageLarge": "delta-reign-cards/me06-002_surskit.webp"
  },
  {
    "id": "me6-4",
    "number": "4",
    "name": "Cacnea",
    "kind": "pokemon",
    "hp": 70,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 2,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Knock Away",
        "cost": [
          "Colorless"
        ],
        "damage": "10+",
        "text": "Flip a coin. If heads, this attack does 10 more damage."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-004_cacnea.webp",
    "imageLarge": "delta-reign-cards/me06-004_cacnea.webp"
  },
  {
    "id": "me6-5",
    "number": "5",
    "name": "Cacturne",
    "kind": "pokemon",
    "hp": 130,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Stage 1"
    ],
    "rarity": "Rare",
    "retreat": 2,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Cacnea",
    "attacks": [
      {
        "name": "Linear Attack",
        "cost": [
          "Colorless"
        ],
        "damage": "",
        "text": "This attack does 30 damage to 1 of your opponent's Pokémon. (Don't apply Weakness and Resistance for Benched Pokémon.)"
      },
      {
        "name": "Punishing Needles",
        "cost": [
          "Grass"
        ],
        "damage": "10+",
        "text": "This attack does 50 more damage for each of your opponent's Pokémon in play that has an Ability."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-005_cacturne.webp",
    "imageLarge": "delta-reign-cards/me06-005_cacturne.webp"
  },
  {
    "id": "me6-7",
    "number": "7",
    "name": "Vespiquen",
    "kind": "pokemon",
    "hp": 120,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Stage 1"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Combee",
    "attacks": [
      {
        "name": "Pierce",
        "cost": [
          "Grass"
        ],
        "damage": "40",
        "text": ""
      },
      {
        "name": "Clean Hit",
        "cost": [
          "Colorless",
          "Colorless",
          "Colorless"
        ],
        "damage": "80+",
        "text": "If your opponent's Active Pokémon is an Evolution Pokémon, this attack does 80 more damage."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-007_vespiquen.webp",
    "imageLarge": "delta-reign-cards/me06-007_vespiquen.webp"
  },
  {
    "id": "me6-8",
    "number": "8",
    "name": "Shaymin",
    "kind": "pokemon",
    "hp": 80,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Uncommon",
    "retreat": 1,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Overrun",
        "cost": [
          "Grass"
        ],
        "damage": "20",
        "text": "This attack also does 20 damage to 1 of your opponent's Benched Pokémon. (Don't apply Weakness and Resistance for Benched Pokémon.)"
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-008_shaymin.webp",
    "imageLarge": "delta-reign-cards/me06-008_shaymin.webp"
  },
  {
    "id": "me6-9",
    "number": "9",
    "name": "Virizion",
    "kind": "pokemon",
    "hp": 120,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Uncommon",
    "retreat": 1,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Double Draw",
        "cost": [
          "Colorless"
        ],
        "damage": "",
        "text": "Draw 2 cards."
      },
      {
        "name": "Solar Beam",
        "cost": [
          "Grass",
          "Grass",
          "Colorless"
        ],
        "damage": "110",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-009_virizion.webp",
    "imageLarge": "delta-reign-cards/me06-009_virizion.webp"
  },
  {
    "id": "me6-10",
    "number": "10",
    "name": "Wimpod",
    "kind": "pokemon",
    "hp": 70,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 3,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Ram",
        "cost": [
          "Grass"
        ],
        "damage": "10",
        "text": ""
      }
    ],
    "abilities": [
      {
        "name": "Punk Out",
        "text": "If your opponent has any Pokémon ex in play, this Pokémon has no Retreat Cost."
      }
    ],
    "image": "delta-reign-cards/me06-010_wimpod.webp",
    "imageLarge": "delta-reign-cards/me06-010_wimpod.webp"
  },
  {
    "id": "me6-11",
    "number": "11",
    "name": "Mega Golisopod ex",
    "kind": "pokemon",
    "hp": 340,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Stage 1",
      "MEGA",
      "ex"
    ],
    "rarity": "Double Rare",
    "retreat": 3,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Wimpod",
    "attacks": [
      {
        "name": "Finishing Blow",
        "cost": [
          "Grass"
        ],
        "damage": "60+",
        "text": "If your opponent's Active Pokémon already has any damage counters on it, this attack does 160 more damage."
      },
      {
        "name": "Quadruple Hold",
        "cost": [
          "Colorless",
          "Colorless",
          "Colorless"
        ],
        "damage": "160",
        "text": "During your opponent's next turn, the Defending Pokémon can't retreat."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-011_mega_golisopod_ex.webp",
    "imageLarge": "delta-reign-cards/me06-011_mega_golisopod_ex.webp"
  },
  {
    "id": "me6-12",
    "number": "12",
    "name": "Sprigatito",
    "kind": "pokemon",
    "hp": 70,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Play Rough",
        "cost": [
          "Grass"
        ],
        "damage": "10+",
        "text": "Flip a coin. If heads, this attack does 20 more damage."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-012_sprigatito.webp",
    "imageLarge": "delta-reign-cards/me06-012_sprigatito.webp"
  },
  {
    "id": "me6-13",
    "number": "13",
    "name": "Floragato",
    "kind": "pokemon",
    "hp": 90,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Stage 1"
    ],
    "rarity": "Uncommon",
    "retreat": 1,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Sprigatito",
    "attacks": [
      {
        "name": "Slash",
        "cost": [
          "Grass",
          "Grass"
        ],
        "damage": "60",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-013_floragato.webp",
    "imageLarge": "delta-reign-cards/me06-013_floragato.webp"
  },
  {
    "id": "me6-14",
    "number": "14",
    "name": "Meowscarada ex",
    "kind": "pokemon",
    "hp": 320,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Stage 2",
      "ex"
    ],
    "rarity": "Double Rare",
    "retreat": 2,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Floragato",
    "attacks": [
      {
        "name": "Magical Bullet",
        "cost": [
          "Grass",
          "Grass"
        ],
        "damage": "120",
        "text": "This attack also does 120 damage to 1 of your opponent's Benched Pokémon that has any damage counters on it. (Don't apply Weakness and Resistance for Benched Pokémon.)"
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-014_meowscarada_ex.webp",
    "imageLarge": "delta-reign-cards/me06-014_meowscarada_ex.webp"
  },
  {
    "id": "me6-15",
    "number": "15",
    "name": "Smoliv",
    "kind": "pokemon",
    "hp": 60,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Spray Fluid",
        "cost": [
          "Grass"
        ],
        "damage": "20",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-015_smoliv.webp",
    "imageLarge": "delta-reign-cards/me06-015_smoliv.webp"
  },
  {
    "id": "me6-16",
    "number": "16",
    "name": "Dolliv",
    "kind": "pokemon",
    "hp": 90,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Stage 1"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Smoliv",
    "attacks": [
      {
        "name": "Leaf Step",
        "cost": [
          "Grass"
        ],
        "damage": "40",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-016_dolliv.webp",
    "imageLarge": "delta-reign-cards/me06-016_dolliv.webp"
  },
  {
    "id": "me6-17",
    "number": "17",
    "name": "Arboliva",
    "kind": "pokemon",
    "hp": 150,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Stage 2"
    ],
    "rarity": "Uncommon",
    "retreat": 2,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Dolliv",
    "attacks": [
      {
        "name": "Mega Drain",
        "cost": [
          "Grass",
          "Colorless"
        ],
        "damage": "100",
        "text": "Heal 30 damage from this Pokémon."
      }
    ],
    "abilities": [
      {
        "name": "Slippery Oil",
        "text": "Once during your turn, you may use this Ability. Switch out your opponent's Active Pokémon to the Bench. (Your opponent chooses the new Active Pokémon.)"
      }
    ],
    "image": "delta-reign-cards/me06-017_arboliva.webp",
    "imageLarge": "delta-reign-cards/me06-017_arboliva.webp"
  },
  {
    "id": "me6-18",
    "number": "18",
    "name": "Growlithe",
    "kind": "pokemon",
    "hp": 80,
    "types": [
      "Fire"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 2,
    "weakness": "Water",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Roar",
        "cost": [
          "Colorless"
        ],
        "damage": "",
        "text": "Switch out your opponent's Active Pokémon to the Bench. (Your opponent chooses the new Active Pokémon.)"
      },
      {
        "name": "Rear Kick",
        "cost": [
          "Fire",
          "Colorless",
          "Colorless"
        ],
        "damage": "50",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-018_growlithe.webp",
    "imageLarge": "delta-reign-cards/me06-018_growlithe.webp"
  },
  {
    "id": "me6-19",
    "number": "19",
    "name": "Arcanine",
    "kind": "pokemon",
    "hp": 150,
    "types": [
      "Fire"
    ],
    "subtypes": [
      "Stage 1"
    ],
    "rarity": "Rare",
    "retreat": 4,
    "weakness": "Water",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Growlithe",
    "attacks": [
      {
        "name": "Fervent Fang",
        "cost": [
          "Fire",
          "Colorless",
          "Colorless"
        ],
        "damage": "90+",
        "text": "If your opponent has 4 or fewer Prize cards remaining, this attack does 90 more damage."
      },
      {
        "name": "Heat Tackle",
        "cost": [
          "Fire",
          "Fire",
          "Colorless",
          "Colorless"
        ],
        "damage": "200",
        "text": "This Pokémon also does 50 damage to itself."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-019_arcanine.webp",
    "imageLarge": "delta-reign-cards/me06-019_arcanine.webp"
  },
  {
    "id": "me6-20",
    "number": "20",
    "name": "Magmar",
    "kind": "pokemon",
    "hp": 90,
    "types": [
      "Fire"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Uncommon",
    "retreat": 2,
    "weakness": "Water",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Gather Strength",
        "cost": [
          "Colorless"
        ],
        "damage": "",
        "text": "Search your deck for up to 2 Basic Energy cards, reveal them, and put them into your hand. Then, shuffle your deck."
      },
      {
        "name": "Combustion",
        "cost": [
          "Fire",
          "Colorless"
        ],
        "damage": "30",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-020_magmar.webp",
    "imageLarge": "delta-reign-cards/me06-020_magmar.webp"
  },
  {
    "id": "me6-22",
    "number": "22",
    "name": "Torkoal",
    "kind": "pokemon",
    "hp": 130,
    "types": [
      "Fire"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 3,
    "weakness": "Water",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Searing Flame",
        "cost": [
          "Fire",
          "Colorless"
        ],
        "damage": "30",
        "text": "Your opponent's Active Pokémon is now Burned."
      },
      {
        "name": "Combustion Blast",
        "cost": [
          "Fire",
          "Fire",
          "Colorless"
        ],
        "damage": "120",
        "text": "During your next turn, this Pokémon can't use Combustion Blast."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-022_torkoal.webp",
    "imageLarge": "delta-reign-cards/me06-022_torkoal.webp"
  },
  {
    "id": "me6-24",
    "number": "24",
    "name": "Heatmor",
    "kind": "pokemon",
    "hp": 110,
    "types": [
      "Fire"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Water",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Destructive Flame",
        "cost": [
          "Fire"
        ],
        "damage": "30",
        "text": "Flip a coin. If heads, discard an Energy from your opponent's Active Pokémon."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-024_heatmor.webp",
    "imageLarge": "delta-reign-cards/me06-024_heatmor.webp"
  },
  {
    "id": "me6-25",
    "number": "25",
    "name": "Mantine",
    "kind": "pokemon",
    "hp": 110,
    "types": [
      "Water"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Make Waves",
        "cost": [
          "Colorless"
        ],
        "damage": "",
        "text": "Each player shuffles their hand into their deck and draws 4 cards."
      },
      {
        "name": "Bubble Drain",
        "cost": [
          "Water",
          "Colorless"
        ],
        "damage": "30",
        "text": "Heal 30 damage from this Pokémon."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-025_mantine.webp",
    "imageLarge": "delta-reign-cards/me06-025_mantine.webp"
  },
  {
    "id": "me6-27",
    "number": "27",
    "name": "Frillish",
    "kind": "pokemon",
    "hp": 80,
    "types": [
      "Water"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 2,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Hook",
        "cost": [
          "Colorless"
        ],
        "damage": "10",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-027_frillish.webp",
    "imageLarge": "delta-reign-cards/me06-027_frillish.webp"
  },
  {
    "id": "me6-29",
    "number": "29",
    "name": "Wishiwashi ex",
    "kind": "pokemon",
    "hp": 260,
    "types": [
      "Water"
    ],
    "subtypes": [
      "Basic",
      "ex"
    ],
    "rarity": "Double Rare",
    "retreat": 3,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Hydro Splash",
        "cost": [
          "Water",
          "Water",
          "Water",
          "Colorless"
        ],
        "damage": "220",
        "text": ""
      }
    ],
    "abilities": [
      {
        "name": "Oceanic Gain",
        "text": "Once during your turn, if this Pokémon is in the Active Spot, you may use this Ability. Heal 50 damage from this Pokémon."
      }
    ],
    "image": "delta-reign-cards/me06-029_wishiwashi_ex.webp",
    "imageLarge": "delta-reign-cards/me06-029_wishiwashi_ex.webp"
  },
  {
    "id": "me6-30",
    "number": "30",
    "name": "Electabuzz",
    "kind": "pokemon",
    "hp": 90,
    "types": [
      "Lightning"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 2,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Call for Family",
        "cost": [
          "Colorless"
        ],
        "damage": "",
        "text": "Search your deck for up to 2 Basic Pokémon and put them onto your Bench. Then, shuffle your deck."
      },
      {
        "name": "Headbutt",
        "cost": [
          "Lightning",
          "Lightning",
          "Colorless"
        ],
        "damage": "60",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-030_electabuzz.webp",
    "imageLarge": "delta-reign-cards/me06-030_electabuzz.webp"
  },
  {
    "id": "me6-32",
    "number": "32",
    "name": "Jolteon",
    "kind": "pokemon",
    "hp": 110,
    "types": [
      "Lightning"
    ],
    "subtypes": [
      "Stage 1"
    ],
    "rarity": "Uncommon",
    "retreat": 0,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Eevee",
    "attacks": [
      {
        "name": "Tackle",
        "cost": [
          "Lightning"
        ],
        "damage": "30",
        "text": ""
      },
      {
        "name": "Thunderbolt",
        "cost": [
          "Lightning",
          "Lightning",
          "Lightning"
        ],
        "damage": "220",
        "text": "Discard all Energy from this Pokémon."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-032_jolteon.webp",
    "imageLarge": "delta-reign-cards/me06-032_jolteon.webp"
  },
  {
    "id": "me6-34",
    "number": "34",
    "name": "Rotom",
    "kind": "pokemon",
    "hp": 80,
    "types": [
      "Lightning"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Thunder Shock",
        "cost": [
          "Lightning",
          "Colorless"
        ],
        "damage": "50",
        "text": "Flip a coin. If heads, your opponent's Active Pokémon is now Paralyzed."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-034_rotom.webp",
    "imageLarge": "delta-reign-cards/me06-034_rotom.webp"
  },
  {
    "id": "me6-36",
    "number": "36",
    "name": "Pincurchin",
    "kind": "pokemon",
    "hp": 80,
    "types": [
      "Lightning"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Energy Crush",
        "cost": [
          "Colorless",
          "Colorless"
        ],
        "damage": "20×",
        "text": "This attack does 20 damage for each Energy attached to all of your opponent's Pokémon."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-036_pincurchin.webp",
    "imageLarge": "delta-reign-cards/me06-036_pincurchin.webp"
  },
  {
    "id": "me6-37",
    "number": "37",
    "name": "Pawmi",
    "kind": "pokemon",
    "hp": 60,
    "types": [
      "Lightning"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Quick Attack",
        "cost": [
          "Lightning"
        ],
        "damage": "10+",
        "text": "Flip a coin. If heads, this attack does 20 more damage."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-037_pawmi.webp",
    "imageLarge": "delta-reign-cards/me06-037_pawmi.webp"
  },
  {
    "id": "me6-38",
    "number": "38",
    "name": "Pawmo",
    "kind": "pokemon",
    "hp": 90,
    "types": [
      "Lightning"
    ],
    "subtypes": [
      "Stage 1"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Pawmi",
    "attacks": [
      {
        "name": "Electro Ball",
        "cost": [
          "Lightning"
        ],
        "damage": "40",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-038_pawmo.webp",
    "imageLarge": "delta-reign-cards/me06-038_pawmo.webp"
  },
  {
    "id": "me6-40",
    "number": "40",
    "name": "Wattrel",
    "kind": "pokemon",
    "hp": 60,
    "types": [
      "Lightning"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Agility",
        "cost": [
          "Lightning"
        ],
        "damage": "10",
        "text": "Flip a coin. If heads, during your opponent's next turn, prevent all damage from and effects of attacks done to this Pokémon."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-040_wattrel.webp",
    "imageLarge": "delta-reign-cards/me06-040_wattrel.webp"
  },
  {
    "id": "me6-42",
    "number": "42",
    "name": "Miraidon",
    "kind": "pokemon",
    "hp": 120,
    "types": [
      "Lightning"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Uncommon",
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Claw Slash",
        "cost": [
          "Lightning",
          "Colorless"
        ],
        "damage": "50",
        "text": ""
      },
      {
        "name": "Flashing Bolt",
        "cost": [
          "Lightning",
          "Lightning",
          "Colorless"
        ],
        "damage": "120",
        "text": "During your next turn, this Pokémon can't use Flashing Bolt."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-042_miraidon.webp",
    "imageLarge": "delta-reign-cards/me06-042_miraidon.webp"
  },
  {
    "id": "me6-43",
    "number": "43",
    "name": "Drowzee",
    "kind": "pokemon",
    "hp": 80,
    "types": [
      "Psychic"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 2,
    "weakness": "Darkness",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Pound",
        "cost": [
          "Psychic"
        ],
        "damage": "20",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-043_drowzee.webp",
    "imageLarge": "delta-reign-cards/me06-043_drowzee.webp"
  },
  {
    "id": "me6-44",
    "number": "44",
    "name": "Hypno",
    "kind": "pokemon",
    "hp": 120,
    "types": [
      "Psychic"
    ],
    "subtypes": [
      "Stage 1"
    ],
    "rarity": "Common",
    "retreat": 2,
    "weakness": "Darkness",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "evolvesFrom": "Drowzee",
    "attacks": [
      {
        "name": "Mind Ruler",
        "cost": [
          "Psychic"
        ],
        "damage": "20×",
        "text": "This attack does 20 damage for each card in your opponent's hand."
      },
      {
        "name": "Hypnoblast",
        "cost": [
          "Psychic",
          "Colorless"
        ],
        "damage": "50",
        "text": "Your opponent's Active Pokémon is now Asleep."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-044_hypno.webp",
    "imageLarge": "delta-reign-cards/me06-044_hypno.webp"
  },
  {
    "id": "me6-46",
    "number": "46",
    "name": "Golett",
    "kind": "pokemon",
    "hp": 90,
    "types": [
      "Psychic"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 3,
    "weakness": "Darkness",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Light Punch",
        "cost": [
          "Psychic",
          "Psychic"
        ],
        "damage": "50",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-046_golett.webp",
    "imageLarge": "delta-reign-cards/me06-046_golett.webp"
  },
  {
    "id": "me6-49",
    "number": "49",
    "name": "Sandshrew",
    "kind": "pokemon",
    "hp": 60,
    "types": [
      "Fighting"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Ascension",
        "cost": [
          "Fighting"
        ],
        "damage": "",
        "text": "Search your deck for a card that evolves from this Pokémon and put it onto this Pokémon to evolve it. Then, shuffle your deck."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-049_sandshrew.webp",
    "imageLarge": "delta-reign-cards/me06-049_sandshrew.webp"
  },
  {
    "id": "me6-51",
    "number": "51",
    "name": "Onix",
    "kind": "pokemon",
    "hp": 120,
    "types": [
      "Fighting"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 4,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Guard Press",
        "cost": [
          "Colorless",
          "Colorless",
          "Colorless"
        ],
        "damage": "80",
        "text": "During your opponent's next turn, this Pokémon takes 30 less damage from attacks (after applying Weakness and Resistance)."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-051_onix.webp",
    "imageLarge": "delta-reign-cards/me06-051_onix.webp"
  },
  {
    "id": "me6-55",
    "number": "55",
    "name": "Nidoran♀",
    "kind": "pokemon",
    "hp": 60,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Find a Friend",
        "cost": [
          "Colorless"
        ],
        "damage": "",
        "text": "Search your deck for a Pokémon, reveal it, and put it into your hand. Then, shuffle your deck."
      },
      {
        "name": "Gnaw",
        "cost": [
          "Darkness"
        ],
        "damage": "10",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-055_nidoran_f.webp",
    "imageLarge": "delta-reign-cards/me06-055_nidoran_f.webp"
  },
  {
    "id": "me6-56",
    "number": "56",
    "name": "Nidorina",
    "kind": "pokemon",
    "hp": 90,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Stage 1"
    ],
    "rarity": "Common",
    "retreat": 2,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Nidoran♀",
    "attacks": [
      {
        "name": "Tackle",
        "cost": [
          "Darkness",
          "Colorless"
        ],
        "damage": "60",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-056_nidorina.webp",
    "imageLarge": "delta-reign-cards/me06-056_nidorina.webp"
  },
  {
    "id": "me6-57",
    "number": "57",
    "name": "Nidoqueen",
    "kind": "pokemon",
    "hp": 170,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Stage 2"
    ],
    "rarity": "Rare",
    "retreat": 3,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Nidorina",
    "attacks": [
      {
        "name": "Giga Impact",
        "cost": [
          "Darkness",
          "Colorless",
          "Colorless"
        ],
        "damage": "150",
        "text": "During your next turn, this Pokémon can't use attacks."
      }
    ],
    "abilities": [
      {
        "name": "Maternal Call",
        "text": "Once during your turn, you may use this Ability. Flip a coin. If heads, switch in 1 of your opponent's Benched Pokémon to the Active Spot."
      }
    ],
    "image": "delta-reign-cards/me06-057_nidoqueen.webp",
    "imageLarge": "delta-reign-cards/me06-057_nidoqueen.webp"
  },
  {
    "id": "me6-59",
    "number": "59",
    "name": "Ariados",
    "kind": "pokemon",
    "hp": 100,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Stage 1"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Spinarak",
    "attacks": [
      {
        "name": "Tormenting Poison",
        "cost": [
          "Darkness"
        ],
        "damage": "",
        "text": "Your opponent's Active Pokémon is now Poisoned. During Pokémon Checkup, place 4 damage counters on that Pokémon instead of 1."
      },
      {
        "name": "Stealthy Sting",
        "cost": [
          "Colorless",
          "Colorless",
          "Colorless"
        ],
        "damage": "80",
        "text": "During your opponent's next turn, prevent all damage done to this Pokémon by attacks from Basic Pokémon."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-059_ariados.webp",
    "imageLarge": "delta-reign-cards/me06-059_ariados.webp"
  },
  {
    "id": "me6-61",
    "number": "61",
    "name": "Carvanha",
    "kind": "pokemon",
    "hp": 70,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Ambush",
        "cost": [
          "Darkness",
          "Colorless"
        ],
        "damage": "20+",
        "text": "Flip a coin. If heads, this attack does 20 more damage."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-061_carvanha.webp",
    "imageLarge": "delta-reign-cards/me06-061_carvanha.webp"
  },
  {
    "id": "me6-62",
    "number": "62",
    "name": "Sharpedo",
    "kind": "pokemon",
    "hp": 120,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Stage 1"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Carvanha",
    "attacks": [
      {
        "name": "Crunch",
        "cost": [
          "Darkness",
          "Colorless"
        ],
        "damage": "60",
        "text": "Flip a coin. If heads, discard an Energy from your opponent's Active Pokémon."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-062_sharpedo.webp",
    "imageLarge": "delta-reign-cards/me06-062_sharpedo.webp"
  },
  {
    "id": "me6-63",
    "number": "63",
    "name": "Darkrai",
    "kind": "pokemon",
    "hp": 120,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Uncommon",
    "retreat": 2,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Shadow-Clad",
        "cost": [
          "Darkness"
        ],
        "damage": "",
        "text": "Search your deck for up to 2 Basic Darkness Energy cards and attach them to this Pokémon. Then, shuffle your deck."
      },
      {
        "name": "Dark Cutter",
        "cost": [
          "Darkness",
          "Darkness",
          "Colorless"
        ],
        "damage": "110",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-063_darkrai.webp",
    "imageLarge": "delta-reign-cards/me06-063_darkrai.webp"
  },
  {
    "id": "me6-64",
    "number": "64",
    "name": "Purrloin",
    "kind": "pokemon",
    "hp": 60,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Dig Claws",
        "cost": [
          "Darkness"
        ],
        "damage": "20",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-064_purrloin.webp",
    "imageLarge": "delta-reign-cards/me06-064_purrloin.webp"
  },
  {
    "id": "me6-65",
    "number": "65",
    "name": "Liepard",
    "kind": "pokemon",
    "hp": 110,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Stage 1"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Purrloin",
    "attacks": [
      {
        "name": "Follow-Up Claw",
        "cost": [
          "Darkness"
        ],
        "damage": "20×",
        "text": "This attack does 20 damage for each damage counter on your opponent's Active Pokémon."
      },
      {
        "name": "Slash",
        "cost": [
          "Darkness",
          "Colorless",
          "Colorless"
        ],
        "damage": "90",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-065_liepard.webp",
    "imageLarge": "delta-reign-cards/me06-065_liepard.webp"
  },
  {
    "id": "me6-66",
    "number": "66",
    "name": "Zorua",
    "kind": "pokemon",
    "hp": 70,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Stampede",
        "cost": [
          "Darkness"
        ],
        "damage": "10",
        "text": ""
      },
      {
        "name": "Scratch",
        "cost": [
          "Darkness",
          "Colorless"
        ],
        "damage": "30",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-066_zorua.webp",
    "imageLarge": "delta-reign-cards/me06-066_zorua.webp"
  },
  {
    "id": "me6-67",
    "number": "67",
    "name": "Zoroark ex",
    "kind": "pokemon",
    "hp": 270,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Stage 1",
      "ex"
    ],
    "rarity": "Double Rare",
    "retreat": 2,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Zorua",
    "attacks": [
      {
        "name": "Riotous Beating",
        "cost": [
          "Darkness"
        ],
        "damage": "20×",
        "text": "This attack does 20 damage for each of your Pokémon in play."
      },
      {
        "name": "Slashing Strike",
        "cost": [
          "Darkness",
          "Colorless",
          "Colorless"
        ],
        "damage": "210",
        "text": "During your next turn, this Pokémon can't use Slashing Strike."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-067_zoroark_ex.webp",
    "imageLarge": "delta-reign-cards/me06-067_zoroark_ex.webp"
  },
  {
    "id": "me6-68",
    "number": "68",
    "name": "Inkay",
    "kind": "pokemon",
    "hp": 60,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Knock Off",
        "cost": [
          "Darkness"
        ],
        "damage": "10",
        "text": "Discard a random card from your opponent's hand."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-068_inkay.webp",
    "imageLarge": "delta-reign-cards/me06-068_inkay.webp"
  },
  {
    "id": "me6-69",
    "number": "69",
    "name": "Mega Malamar ex",
    "kind": "pokemon",
    "hp": 320,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Stage 1",
      "MEGA",
      "ex"
    ],
    "rarity": "Double Rare",
    "retreat": 2,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Inkay",
    "attacks": [
      {
        "name": "Psychic Marionette",
        "cost": [
          "Darkness",
          "Darkness"
        ],
        "damage": "70×",
        "text": "This attack does 70 damage for each of your opponent's Benched Pokémon."
      },
      {
        "name": "Eerie Wave",
        "cost": [
          "Darkness",
          "Darkness",
          "Darkness"
        ],
        "damage": "200",
        "text": "Your opponent's Active Pokémon is now Confused."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-069_mega_malamar_ex.webp",
    "imageLarge": "delta-reign-cards/me06-069_mega_malamar_ex.webp"
  },
  {
    "id": "me6-70",
    "number": "70",
    "name": "Morpeko",
    "kind": "pokemon",
    "hp": 80,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Uncommon",
    "retreat": 1,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Call for Family",
        "cost": [
          "Colorless"
        ],
        "damage": "",
        "text": "Search your deck for up to 2 Basic Pokémon and put them onto your Bench. Then, shuffle your deck."
      },
      {
        "name": "Slap",
        "cost": [
          "Darkness"
        ],
        "damage": "30",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-070_morpeko.webp",
    "imageLarge": "delta-reign-cards/me06-070_morpeko.webp"
  },
  {
    "id": "me6-71",
    "number": "71",
    "name": "Zarude",
    "kind": "pokemon",
    "hp": 130,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Uncommon",
    "retreat": 2,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Corkscrew Punch",
        "cost": [
          "Darkness"
        ],
        "damage": "20",
        "text": ""
      },
      {
        "name": "Deadly Whip",
        "cost": [
          "Darkness",
          "Colorless"
        ],
        "damage": "50+",
        "text": "Flip 2 coins. If both of them are heads, this attack does 150 more damage."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-071_zarude.webp",
    "imageLarge": "delta-reign-cards/me06-071_zarude.webp"
  },
  {
    "id": "me6-73",
    "number": "73",
    "name": "Jangmo-o",
    "kind": "pokemon",
    "hp": 70,
    "types": [
      "Dragon"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": null,
    "weaknessValue": null,
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Hard Head",
        "cost": [
          "Lightning",
          "Fighting"
        ],
        "damage": "30",
        "text": "During your opponent's next turn, this Pokémon takes 30 less damage from attacks (after applying Weakness and Resistance)."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-073_jangmo_o.webp",
    "imageLarge": "delta-reign-cards/me06-073_jangmo_o.webp"
  },
  {
    "id": "me6-74",
    "number": "74",
    "name": "Hakamo-o",
    "kind": "pokemon",
    "hp": 100,
    "types": [
      "Dragon"
    ],
    "subtypes": [
      "Stage 1"
    ],
    "rarity": "Common",
    "retreat": 2,
    "weakness": null,
    "weaknessValue": null,
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Jangmo-o",
    "attacks": [
      {
        "name": "Double Smash",
        "cost": [
          "Lightning",
          "Fighting"
        ],
        "damage": "70×",
        "text": "Flip 2 coins. This attack does 70 damage for each heads."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-074_hakamo_o.webp",
    "imageLarge": "delta-reign-cards/me06-074_hakamo_o.webp"
  },
  {
    "id": "me6-76",
    "number": "76",
    "name": "Cyclizar",
    "kind": "pokemon",
    "hp": 120,
    "types": [
      "Dragon"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": null,
    "weaknessValue": null,
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Bite",
        "cost": [
          "Colorless",
          "Colorless"
        ],
        "damage": "30",
        "text": ""
      },
      {
        "name": "Break Through",
        "cost": [
          "Grass",
          "Darkness",
          "Colorless"
        ],
        "damage": "110",
        "text": "This attack also does 30 damage to 1 of your opponent's Benched Pokémon. (Don't apply Weakness and Resistance for Benched Pokémon.)"
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-076_cyclizar.webp",
    "imageLarge": "delta-reign-cards/me06-076_cyclizar.webp"
  },
  {
    "id": "me6-77",
    "number": "77",
    "name": "Tauros",
    "kind": "pokemon",
    "hp": 130,
    "types": [
      "Colorless"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 2,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Raging Horns",
        "cost": [
          "Colorless",
          "Colorless"
        ],
        "damage": "50+",
        "text": "This attack does 10 more damage for each damage counter on this Pokémon."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-077_tauros.webp",
    "imageLarge": "delta-reign-cards/me06-077_tauros.webp"
  },
  {
    "id": "me6-78",
    "number": "78",
    "name": "Eevee",
    "kind": "pokemon",
    "hp": 70,
    "types": [
      "Colorless"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Nap",
        "cost": [
          "Colorless"
        ],
        "damage": "",
        "text": "Heal 20 damage from this Pokémon."
      },
      {
        "name": "Headbutt",
        "cost": [
          "Colorless"
        ],
        "damage": "10",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-078_eevee.webp",
    "imageLarge": "delta-reign-cards/me06-078_eevee.webp"
  },
  {
    "id": "me6-80",
    "number": "80",
    "name": "Azurill",
    "kind": "pokemon",
    "hp": 30,
    "types": [
      "Colorless"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 0,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Bouncy-Bounce Charge",
        "cost": [],
        "damage": "",
        "text": "Search your deck for an Energy card and attach it to 1 of your Benched Pokémon. Then, shuffle your deck."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-080_azurill.webp",
    "imageLarge": "delta-reign-cards/me06-080_azurill.webp"
  },
  {
    "id": "me6-81",
    "number": "81",
    "name": "Swablu",
    "kind": "pokemon",
    "hp": 50,
    "types": [
      "Colorless"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Run Around",
        "cost": [
          "Colorless"
        ],
        "damage": "",
        "text": "Switch this Pokémon with 1 of your Benched Pokémon."
      },
      {
        "name": "Peck",
        "cost": [
          "Colorless",
          "Colorless"
        ],
        "damage": "20",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-081_swablu.webp",
    "imageLarge": "delta-reign-cards/me06-081_swablu.webp"
  },
  {
    "id": "me6-82",
    "number": "82",
    "name": "Altaria",
    "kind": "pokemon",
    "hp": 110,
    "types": [
      "Colorless"
    ],
    "subtypes": [
      "Stage 1"
    ],
    "rarity": "Rare",
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "evolvesFrom": "Swablu",
    "attacks": [
      {
        "name": "Flap",
        "cost": [
          "Colorless",
          "Colorless",
          "Colorless"
        ],
        "damage": "80",
        "text": ""
      }
    ],
    "abilities": [
      {
        "name": "Cottony Carrier",
        "text": "Your Basic Pokémon in play have no Retreat Cost."
      }
    ],
    "image": "delta-reign-cards/me06-082_altaria.webp",
    "imageLarge": "delta-reign-cards/me06-082_altaria.webp"
  },
  {
    "id": "me6-86",
    "number": "86",
    "name": "Fletchling",
    "kind": "pokemon",
    "hp": 60,
    "types": [
      "Colorless"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Common",
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Surprise Attack",
        "cost": [
          "Colorless"
        ],
        "damage": "30",
        "text": "Flip a coin. If tails, this attack does nothing."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-086_fletchling.webp",
    "imageLarge": "delta-reign-cards/me06-086_fletchling.webp"
  },
  {
    "id": "me6-87",
    "number": "87",
    "name": "Fletchinder",
    "kind": "pokemon",
    "hp": 80,
    "types": [
      "Colorless"
    ],
    "subtypes": [
      "Stage 1"
    ],
    "rarity": "Common",
    "retreat": 0,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "evolvesFrom": "Fletchling",
    "attacks": [
      {
        "name": "Clutch",
        "cost": [
          "Colorless",
          "Colorless"
        ],
        "damage": "40",
        "text": "During your opponent's next turn, the Defending Pokémon can't retreat."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-087_fletchinder.webp",
    "imageLarge": "delta-reign-cards/me06-087_fletchinder.webp"
  },
  {
    "id": "me6-105",
    "number": "105",
    "name": "Sprigatito",
    "kind": "pokemon",
    "hp": 70,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Illustration Rare",
    "retreat": 1,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Play Rough",
        "cost": [
          "Grass"
        ],
        "damage": "10+",
        "text": "Flip a coin. If heads, this attack does 20 more damage."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-105_sprigatito_ir.webp",
    "imageLarge": "delta-reign-cards/me06-105_sprigatito_ir.webp"
  },
  {
    "id": "me6-106",
    "number": "106",
    "name": "Growlithe",
    "kind": "pokemon",
    "hp": 80,
    "types": [
      "Fire"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Illustration Rare",
    "retreat": 2,
    "weakness": "Water",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Roar",
        "cost": [
          "Colorless"
        ],
        "damage": "",
        "text": "Switch out your opponent's Active Pokémon to the Bench. (Your opponent chooses the new Active Pokémon.)"
      },
      {
        "name": "Rear Kick",
        "cost": [
          "Fire",
          "Colorless",
          "Colorless"
        ],
        "damage": "50",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-106_growlithe_ir.webp",
    "imageLarge": "delta-reign-cards/me06-106_growlithe_ir.webp"
  },
  {
    "id": "me6-109",
    "number": "109",
    "name": "Pincurchin",
    "kind": "pokemon",
    "hp": 80,
    "types": [
      "Lightning"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Illustration Rare",
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Energy Crush",
        "cost": [
          "Colorless",
          "Colorless"
        ],
        "damage": "20×",
        "text": "This attack does 20 damage for each Energy attached to all of your opponent's Pokémon."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-109_pincurchin_ir.webp",
    "imageLarge": "delta-reign-cards/me06-109_pincurchin_ir.webp"
  },
  {
    "id": "me6-112",
    "number": "112",
    "name": "Zorua",
    "kind": "pokemon",
    "hp": 70,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Illustration Rare",
    "retreat": 1,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Stampede",
        "cost": [
          "Darkness"
        ],
        "damage": "10",
        "text": ""
      },
      {
        "name": "Scratch",
        "cost": [
          "Darkness",
          "Colorless"
        ],
        "damage": "30",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-112_zorua_ir.webp",
    "imageLarge": "delta-reign-cards/me06-112_zorua_ir.webp"
  },
  {
    "id": "me6-113",
    "number": "113",
    "name": "Inkay",
    "kind": "pokemon",
    "hp": 60,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Illustration Rare",
    "retreat": 1,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Knock Off",
        "cost": [
          "Darkness"
        ],
        "damage": "10",
        "text": "Discard a random card from your opponent's hand."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-113_inkay_ir.webp",
    "imageLarge": "delta-reign-cards/me06-113_inkay_ir.webp"
  },
  {
    "id": "me6-114",
    "number": "114",
    "name": "Eevee",
    "kind": "pokemon",
    "hp": 70,
    "types": [
      "Colorless"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Illustration Rare",
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Nap",
        "cost": [
          "Colorless"
        ],
        "damage": "",
        "text": "Heal 20 damage from this Pokémon."
      },
      {
        "name": "Headbutt",
        "cost": [
          "Colorless"
        ],
        "damage": "10",
        "text": ""
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-114_eevee_ir.webp",
    "imageLarge": "delta-reign-cards/me06-114_eevee_ir.webp"
  },
  {
    "id": "me6-115",
    "number": "115",
    "name": "Azurill",
    "kind": "pokemon",
    "hp": 30,
    "types": [
      "Colorless"
    ],
    "subtypes": [
      "Basic"
    ],
    "rarity": "Illustration Rare",
    "retreat": 0,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Bouncy-Bounce Charge",
        "cost": [],
        "damage": "",
        "text": "Search your deck for an Energy card and attach it to 1 of your Benched Pokémon. Then, shuffle your deck."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-115_azurill_ir.webp",
    "imageLarge": "delta-reign-cards/me06-115_azurill_ir.webp"
  },
  {
    "id": "me6-116",
    "number": "116",
    "name": "Altaria",
    "kind": "pokemon",
    "hp": 110,
    "types": [
      "Colorless"
    ],
    "subtypes": [
      "Stage 1"
    ],
    "rarity": "Illustration Rare",
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "evolvesFrom": "Swablu",
    "attacks": [
      {
        "name": "Flap",
        "cost": [
          "Colorless",
          "Colorless",
          "Colorless"
        ],
        "damage": "80",
        "text": ""
      }
    ],
    "abilities": [
      {
        "name": "Cottony Carrier",
        "text": "Your Basic Pokémon in play have no Retreat Cost."
      }
    ],
    "image": "delta-reign-cards/me06-116_altaria_ir.webp",
    "imageLarge": "delta-reign-cards/me06-116_altaria_ir.webp"
  },
  {
    "id": "me6-118",
    "number": "118",
    "name": "Mega Golisopod ex",
    "kind": "pokemon",
    "hp": 340,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Stage 1",
      "MEGA",
      "ex"
    ],
    "rarity": "Ultra Rare",
    "retreat": 3,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Wimpod",
    "attacks": [
      {
        "name": "Finishing Blow",
        "cost": [
          "Grass"
        ],
        "damage": "60+",
        "text": "If your opponent's Active Pokémon already has any damage counters on it, this attack does 160 more damage."
      },
      {
        "name": "Quadruple Hold",
        "cost": [
          "Colorless",
          "Colorless",
          "Colorless"
        ],
        "damage": "160",
        "text": "During your opponent's next turn, the Defending Pokémon can't retreat."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-118_mega_golisopod_ex_ur.webp",
    "imageLarge": "delta-reign-cards/me06-118_mega_golisopod_ex_ur.webp"
  },
  {
    "id": "me6-120",
    "number": "120",
    "name": "Wishiwashi ex",
    "kind": "pokemon",
    "hp": 260,
    "types": [
      "Water"
    ],
    "subtypes": [
      "Basic",
      "ex"
    ],
    "rarity": "Ultra Rare",
    "retreat": 3,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": null,
    "attacks": [
      {
        "name": "Hydro Splash",
        "cost": [
          "Water",
          "Water",
          "Water",
          "Colorless"
        ],
        "damage": "220",
        "text": ""
      }
    ],
    "abilities": [
      {
        "name": "Oceanic Gain",
        "text": "Once during your turn, if this Pokémon is in the Active Spot, you may use this Ability. Heal 50 damage from this Pokémon."
      }
    ],
    "image": "delta-reign-cards/me06-120_wishiwashi_ex_ur.webp",
    "imageLarge": "delta-reign-cards/me06-120_wishiwashi_ex_ur.webp"
  },
  {
    "id": "me6-123",
    "number": "123",
    "name": "Mega Malamar ex",
    "kind": "pokemon",
    "hp": 320,
    "types": [
      "Darkness"
    ],
    "subtypes": [
      "Stage 1",
      "MEGA",
      "ex"
    ],
    "rarity": "Ultra Rare",
    "retreat": 2,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Inkay",
    "attacks": [
      {
        "name": "Psychic Marionette",
        "cost": [
          "Darkness",
          "Darkness"
        ],
        "damage": "70×",
        "text": "This attack does 70 damage for each of your opponent's Benched Pokémon."
      },
      {
        "name": "Eerie Wave",
        "cost": [
          "Darkness",
          "Darkness",
          "Darkness"
        ],
        "damage": "200",
        "text": "Your opponent's Active Pokémon is now Confused."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-123_mega_malamar_ex_ur.webp",
    "imageLarge": "delta-reign-cards/me06-123_mega_malamar_ex_ur.webp"
  },
  {
    "id": "me6-135",
    "number": "135",
    "name": "Mega Golisopod ex",
    "kind": "pokemon",
    "hp": 340,
    "types": [
      "Grass"
    ],
    "subtypes": [
      "Stage 1",
      "MEGA",
      "ex"
    ],
    "rarity": "Special Illustration Rare",
    "retreat": 3,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "evolvesFrom": "Wimpod",
    "attacks": [
      {
        "name": "Finishing Blow",
        "cost": [
          "Grass"
        ],
        "damage": "60+",
        "text": "If your opponent's Active Pokémon already has any damage counters on it, this attack does 160 more damage."
      },
      {
        "name": "Quadruple Hold",
        "cost": [
          "Colorless",
          "Colorless",
          "Colorless"
        ],
        "damage": "160",
        "text": "During your opponent's next turn, the Defending Pokémon can't retreat."
      }
    ],
    "abilities": [],
    "image": "delta-reign-cards/me06-135_mega_golisopod_ex_sir.webp",
    "imageLarge": "delta-reign-cards/me06-135_mega_golisopod_ex_sir.webp"
  }
];
const SET=Object.freeze({id:'me6',name:'Delta Reign',series:'Mega Evolution',releaseDate:'2026-11-06',cardCount:RAW.length,printedTotal:141,complete:false});
const ATTACKS={
'Multiply':{type:'benchFromDeck',amount:2,filter:{kind:'pokemon',stage:'Basic',name:'Surskit'},choose:true,optional:true},
'Punishing Needles':{type:'fieldCountDamage',side:'opponent',filter:{hasAbility:true},amount:50,mode:'add'},
'Magical Bullet':{type:'benchDamage',side:'opponent',amount:120,filter:{damaged:true}},
'Fervent Fang':{type:'bonusDamage',amount:90,condition:{type:'opponentPrizesAtMost',amount:4}},
'Gather Strength':{type:'searchChosen',source:'deck',amount:2,filter:{kind:'energy',basicEnergy:true},optional:true},
'Make Waves':{type:'handShuffle',side:'both',draw:4,opponentDraw:4},
'Thunderbolt':{type:'discardEnergyCard',amount:'all',target:'self'},
'Energy Crush':{type:'energyDamage',source:'opponent',all:true,amount:20,mode:'replace'},
'Ascension':{type:'evolveFromDeck'},
'Find a Friend':{type:'searchChosen',source:'deck',amount:1,filter:{kind:'pokemon'}},
'Giga Impact':{type:'lock',target:'self',action:'attack',duration:'nextOwnTurn'},
'Tormenting Poison':{type:'status',target:'opponentActive',status:'poison',amount:40},
'Stealthy Sting':{type:'preventDamage',target:'self',duration:'opponentTurn',attackerFilter:{stage:'Basic'}},
'Shadow-Clad':{type:'sm7Rule',rule:'sm9SearchAttach',amount:2,energyTypes:['Darkness'],sourceSelf:true,optional:true},
'Follow-Up Claw':{type:'damageFromDamage',source:'opponent',amount:2,mode:'replace'},
'Riotous Beating':{type:'fieldCountDamage',side:'self',filter:{kind:'pokemon'},amount:20,mode:'replace'},
'Knock Off':{type:'discardHand',side:'opponent',amount:1,random:true},
'Psychic Marionette':{type:'benchCountDamage',side:'opponent',amount:70,mode:'replace'},
'Deadly Whip':{type:'allHeadsBonus',coins:2,amount:150},
'Raging Horns':{type:'damageFromDamage',source:'self',amount:1,mode:'add'},
'Bouncy-Bounce Charge':{type:'sm7Rule',rule:'sm9SearchAttach',amount:1,benchOnly:true}
};
const ABILITIES={
'Punk Out':{type:'passive',effect:{type:'modifier',stat:'retreatCost',scope:'self',amount:-999,duration:'whileInPlay',condition:{type:'pokemonPresent',side:'opponent',zone:'inPlay',filter:{modernEx:true}}}},
'Slippery Oil':{type:'activated',oncePerTurn:true,effect:{type:'forceOpponentSwitch',condition:{type:'benchAtLeast',side:'opponent',amount:1}}},
'Oceanic Gain':{type:'activated',oncePerTurn:true,activeOnly:true,effect:{type:'healSelf',amount:50}},
'Maternal Call':{type:'activated',oncePerTurn:true,effect:{type:'coinFlip',condition:{type:'benchAtLeast',side:'opponent',amount:1},heads:{type:'forceOpponentSwitch',chooseBy:'attacker'}}},
'Cottony Carrier':{type:'passive',effect:{type:'modifier',stat:'retreatCost',amount:-99,scope:'team',duration:'whileInPlay',filter:{stage:'Basic'}}}
};
const CARDS=Object.freeze(RAW.map(c=>{const card=shared.makeCard(c,SET,{attack:a=>ATTACKS[a.name],ability:a=>ABILITIES[a.name]});return c.subtypes.includes('MEGA')?Object.freeze({...card,megaEvolution:true,megaEvolutionEx:true,points:3,prizeCards:3}):card;}));
const MAP=new Map(CARDS.map(c=>[c.id,c]));const api={SET,CARDS,cardById:id=>MAP.get(String(id||'').toLowerCase())||null,coverage:()=>({total:SET.printedTotal,registered:CARDS.length,battleEnabled:CARDS.filter(c=>c.battleEnabled).length,disabled:CARDS.filter(c=>!c.battleEnabled).map(c=>c.id),unregistered:SET.printedTotal-CARDS.length,set:SET})};
if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.LuckyDexClassicTCGDeltaReign=api;
})(typeof globalThis!=='undefined'?globalThis:this);
