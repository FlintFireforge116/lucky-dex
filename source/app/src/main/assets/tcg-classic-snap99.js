/* Original Pokémon Snap (1999), final battle artwork; collection and booster release remain gated. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.LuckyDexClassicTCGSnap99=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const DESIGN=[
  {
    "id": "SNAP99-012",
    "artKey": "012",
    "name": "Butterfree",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "dex": 12,
    "course": "Beach",
    "category": "main",
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "hp": 90,
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "stage": "Basic",
    "attacks": [
      {
        "name": "Flutter Around",
        "cost": "CC",
        "damage": 0,
        "text": "During your opponent’s next turn, if the Defending Pokémon tries to attack, your opponent flips 2 coins. If either is tails, that attack does nothing.",
        "damageText": null,
        "effect": {
          "type": "attackCoinGate",
          "target": "opponentActive",
          "duration": "opponentTurn",
          "coins": 2
        }
      },
      {
        "name": "Wing Beat",
        "cost": "CCC",
        "damage": 90,
        "text": "",
        "damageText": "90"
      }
    ],
    "abilities": [
      {
        "name": "Kaleidoscope",
        "text": "This Pokémon gets +30 HP for each other Pokémon in play (both yours and your opponent’s) that has the Kaleidoscope Ability.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "1",
    "printedNumber": "1"
  },
  {
    "id": "SNAP99-016",
    "artKey": "016",
    "name": "Pidgey",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 16,
    "course": "Beach",
    "category": "main",
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "hp": 50,
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "stage": "Basic",
    "attacks": [
      {
        "name": "Whirlwind",
        "cost": "C",
        "damage": 10,
        "text": "This attack does 10 more damage for each other Pidgey in play with Whirlwind (both yours and your opponent’s). Your opponent’s Active Pokémon is now Confused.",
        "damageText": "10+",
        "effect": {
          "type": "sequence",
          "effects": [
            {
              "type": "fieldCountDamage",
              "amount": 10,
              "filter": {
                "name": "Pidgey",
                "attackName": "Whirlwind"
              },
              "excludeSelf": true
            },
            {
              "type": "fieldCountDamage",
              "amount": 10,
              "filter": {
                "name": "Pidgey",
                "attackName": "Whirlwind"
              },
              "side": "opponent"
            },
            {
              "type": "status",
              "target": "opponentActive",
              "status": "confusion"
            }
          ]
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "2",
    "printedNumber": "2"
  },
  {
    "id": "SNAP99-025",
    "artKey": "025",
    "name": "Pikachu",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 25,
    "course": "Beach",
    "category": "main",
    "types": [
      "Lightning"
    ],
    "subtype": "Lightning",
    "hp": 70,
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Thunder Jolt",
        "cost": "LL",
        "damage": 30,
        "text": "",
        "damageText": "30",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "abilities": [
      {
        "name": "Thundering Song",
        "text": "If you played a Poké Flute card from your hand during this turn, attacks used by this Pokémon do 50 more damage to your opponent’s Active Pokémon (before applying Weakness and Resistance).",
        "type": "passive",
        "effect": {
          "type": "modifier",
          "stat": "attackDamageActiveOnly",
          "scope": "self",
          "amount": 50,
          "duration": "whileInPlay",
          "condition": {
            "type": "snap99TrainerPlayed",
            "cardId": "SNAP99-flute"
          }
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "3",
    "printedNumber": "3"
  },
  {
    "id": "SNAP99-delta-1",
    "artKey": "delta-1",
    "name": "Surfing Pikachu δ",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "category": "delta",
    "course": "Beach",
    "species": "Pikachu",
    "deltaSpecies": true,
    "number": "4",
    "battleReady": true,
    "types": [
      "Water"
    ],
    "subtype": "Water",
    "hp": 90,
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Surf's Up",
        "cost": "WW",
        "damage": 60,
        "damageText": "60",
        "text": "This attack also does 10 damage to each Benched Pokémon (both yours and your opponent’s).",
        "effect": {
          "type": "sequence",
          "effects": [
            {
              "type": "benchDamage",
              "side": "self",
              "all": true,
              "amount": 10
            },
            {
              "type": "benchDamage",
              "side": "opponent",
              "all": true,
              "amount": 10
            }
          ]
        }
      },
      {
        "name": "Righteous Thunder",
        "cost": "LLL",
        "damage": 100,
        "damageText": "100+",
        "text": "Your opponent’s Active Pokémon is now Paralyzed. If you played a Poké Flute card from your hand during this turn, this attack does 30 more damage.",
        "effect": {
          "type": "sequence",
          "effects": [
            {
              "type": "status",
              "target": "opponentActive",
              "status": "paralysis"
            },
            {
              "type": "bonusDamage",
              "amount": 30,
              "condition": {
                "type": "snap99TrainerPlayed",
                "cardId": "SNAP99-flute"
              }
            }
          ]
        }
      }
    ],
    "abilities": [
      {
        "name": "Rad Moves",
        "text": "Damage from this Pokémon’s attacks isn’t affected by Weakness or Resistance.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "4"
  },
  {
    "id": "SNAP99-delta-2",
    "artKey": "delta-2",
    "name": "Stump Pikachu δ",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "category": "delta",
    "course": "Beach",
    "species": "Pikachu",
    "deltaSpecies": true,
    "number": "5",
    "battleReady": true,
    "types": [
      "Grass"
    ],
    "subtype": "Grass",
    "hp": 90,
    "retreat": 1,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Pikachu Dash",
        "cost": "GC",
        "damage": 0,
        "damageText": null,
        "text": "Switch this Pokémon with 1 of your Benched Pokémon. If the new Active Pokémon has Stump Buddy, you may move any number of Energy and Tools from this Pokémon to the new Active Pokémon.",
        "effect": {
          "type": "snap99Submerge",
          "stump": true
        }
      },
      {
        "name": "Nature’s Spark",
        "cost": "GLL",
        "damage": 60,
        "damageText": "60+",
        "text": "Flip a coin. If heads, your opponent’s Active Pokémon is now Paralyzed. If you played Poké Flute from your hand during this turn, this attack does 30 more damage.",
        "effect": {
          "type": "sequence",
          "effects": [
            {
              "type": "coinFlip",
              "heads": {
                "type": "status",
                "target": "opponentActive",
                "status": "paralysis"
              },
              "tails": {
                "type": "noop"
              }
            },
            {
              "type": "bonusDamage",
              "amount": 30,
              "condition": {
                "type": "snap99TrainerPlayed",
                "cardId": "SNAP99-flute"
              }
            }
          ]
        }
      }
    ],
    "abilities": [
      {
        "name": "Stump Buddy",
        "text": "If you have another Pokémon with Stump Buddy in play, damage from this Pokémon’s attacks is doubled (before Weakness and Resistance). The effect doesn’t stack.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "5"
  },
  {
    "id": "SNAP99-052",
    "artKey": "052",
    "name": "Meowth",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 52,
    "course": "Beach",
    "category": "main",
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "hp": 60,
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Jump Out",
        "cost": "C",
        "damage": 0,
        "text": "Choose 1 Energy card or Pokémon Tool attached to 1 of your opponent’s Pokémon and shuffle it into your opponent’s deck.",
        "damageText": null,
        "effect": {
          "type": "snap99JumpOut",
          "shuffle": true
        }
      },
      {
        "name": "Victory Dance",
        "cost": "CC",
        "damage": 0,
        "text": "If any of your opponent’s Pokémon were Knocked Out during your last turn, look at all of your face-down Prize cards. You may switch 1 card from your hand with 1 of those Prize cards. Then, put your Prize cards back face down.",
        "damageText": null,
        "effect": {
          "type": "snap99VictoryDance"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "6",
    "printedNumber": "6"
  },
  {
    "id": "SNAP99-084",
    "artKey": "084",
    "name": "Doduo",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 84,
    "course": "Beach",
    "category": "main",
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "hp": 80,
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "stage": "Basic",
    "attacks": [
      {
        "name": "Squawk",
        "cost": "C",
        "damage": 0,
        "text": "Put a random card from your opponent’s hand on the bottom of their deck.",
        "damageText": null,
        "effect": {
          "type": "shuffleRandomHandCard",
          "side": "opponent",
          "bottomOnly": true
        }
      },
      {
        "name": "Trample",
        "cost": "CC",
        "damage": 20,
        "text": "This attack does 20 damage to each of your opponent’s Pokémon. (Don’t apply Weakness and Resistance for Benched Pokémon.)",
        "damageText": null,
        "effect": {
          "type": "benchDamage",
          "side": "opponent",
          "all": true,
          "amount": 20
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "7",
    "printedNumber": "7"
  },
  {
    "id": "SNAP99-113",
    "artKey": "113",
    "name": "Chansey",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "dex": 113,
    "course": "Beach",
    "category": "main",
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "hp": 120,
    "retreat": 2,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Joyful Egg",
        "cost": "CCC",
        "damage": 0,
        "text": "Discard all Energy from this Pokémon. For each Energy card you discarded in this way, heal 10 damage from each of your Pokémon.",
        "damageText": null,
        "effect": {
          "type": "snap99JoyfulEgg"
        }
      },
      {
        "name": "Rollout",
        "cost": "CCCC",
        "damage": 0,
        "text": "Flip 5 coins. This attack does 40 damage for each heads.",
        "damageText": "40×",
        "effect": {
          "type": "coinDamage",
          "coins": 5,
          "amount": 40
        }
      }
    ],
    "abilities": [
      {
        "name": "Playful Partnership",
        "text": "If you have Eevee on your Bench, this Pokémon takes 20 less damage from attacks used by your opponent’s Pokémon (after applying Weakness and Resistance), and this Pokémon’s Rollout attack does 10 more damage for each heads flipped for that attack. The effect of Playful Partnership doesn’t stack.",
        "type": "passive",
        "effect": {
          "type": "modifier",
          "stat": "damageReduction",
          "scope": "self",
          "amount": 20,
          "duration": "whileInPlay",
          "condition": {
            "type": "pokemonPresent",
            "zone": "bench",
            "filter": {
              "name": "Eevee"
            }
          }
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "8",
    "printedNumber": "8"
  },
  {
    "id": "SNAP99-ball-chansey",
    "artKey": "ball-chansey",
    "name": "? Ball Chansey ?",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "category": "additionalForm",
    "course": "Beach",
    "number": "9",
    "designStatus": "specified",
    "battleReady": true,
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "hp": 130,
    "retreat": 2,
    "weakness": null,
    "weaknessValue": null,
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Defence Curl",
        "cost": "CC",
        "damage": 0,
        "damageText": null,
        "text": "During your opponent’s next turn, this Pokémon takes 30 less damage from attacks (after applying Weakness and Resistance).",
        "effect": {
          "type": "modifier",
          "stat": "damageReduction",
          "scope": "self",
          "target": "self",
          "amount": 30,
          "duration": "opponentTurn"
        }
      },
      {
        "name": "Ball Bounce",
        "cost": "CCCC",
        "damage": 0,
        "damageText": "50×",
        "text": "Flip 4 coins. This attack does 50 damage for each heads.",
        "effect": {
          "type": "coinDamage",
          "coins": 4,
          "amount": 50
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "9"
  },
  {
    "id": "SNAP99-115",
    "artKey": "115",
    "name": "Kangaskhan",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "dex": 115,
    "course": "Beach",
    "category": "main",
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "hp": 120,
    "retreat": 3,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Furious Tantrum",
        "cost": "CCC",
        "damage": 110,
        "text": "If you played a Pokémon Food or Pester Ball card from your hand during this turn, this attack does 50 more damage. If you played a Poké Flute card from your hand during this turn, this attack does 50 less damage.",
        "damageText": "110+",
        "effect": {
          "type": "sequence",
          "effects": [
            {
              "type": "bonusDamage",
              "amount": 50,
              "condition": {
                "type": "snap99TrainerPlayed",
                "cardIds": [
                  "SNAP99-food",
                  "SNAP99-pester"
                ]
              }
            },
            {
              "type": "bonusDamage",
              "amount": -50,
              "condition": {
                "type": "snap99TrainerPlayed",
                "cardId": "SNAP99-flute"
              }
            }
          ]
        }
      }
    ],
    "abilities": [
      {
        "name": "Parental Ignorance",
        "text": "While this Pokémon is in the Active Spot, it can’t be switched with a Benched Pokémon by effects of attacks, Abilities, or Trainer cards (either yours or your opponent’s).",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "10",
    "printedNumber": "10"
  },
  {
    "id": "SNAP99-123",
    "artKey": "123",
    "name": "Scyther",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "dex": 123,
    "course": "Beach",
    "category": "main",
    "types": [
      "Grass"
    ],
    "subtype": "Grass",
    "hp": 100,
    "retreat": 1,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Lawn Scythe",
        "cost": "GC",
        "damage": 30,
        "text": "Discard an Energy from your opponent’s Active Pokémon. If you discarded a Grass Energy card in this way, you may discard 1 more Grass Energy card from that Pokémon.",
        "damageText": "30",
        "effect": {
          "type": "discardEnergyCard",
          "target": "opponentActive",
          "amount": 1,
          "allowNoTarget": true,
          "extraSameBasicType": "Grass"
        }
      },
      {
        "name": "Double Slash",
        "cost": "CCC",
        "damage": 0,
        "text": "Flip 2 coins. This attack does 50 damage for each heads.",
        "damageText": "50×",
        "effect": {
          "type": "coinDamage",
          "coins": 2,
          "amount": 50,
          "mode": "replace"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "11",
    "printedNumber": "11"
  },
  {
    "id": "SNAP99-131",
    "artKey": "131",
    "name": "Lapras",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "dex": 131,
    "course": "Beach",
    "category": "main",
    "types": [
      "Water"
    ],
    "subtype": "Water",
    "hp": 100,
    "retreat": 2,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Submerge",
        "cost": "WW",
        "damage": 0,
        "text": "Switch this Pokémon with 1 of your Benched Pokémon. If you do, you may move any number of Energy cards and Pokémon Tools from this Pokémon to the new Active Pokémon. (You can’t move a Pokémon Tool if doing so would exceed that Pokémon’s Pokémon Tool limit.)",
        "damageText": null,
        "effect": {
          "type": "snap99Submerge"
        }
      },
      {
        "name": "Water Jet",
        "cost": "WWW",
        "damage": 70,
        "text": "",
        "damageText": "70"
      }
    ],
    "abilities": [
      {
        "name": "Serene Beauty",
        "text": "If you have at least 3 Pokémon with the Serene Beauty Ability in play, each Basic Water Energy attached to your Pokémon provides 2 Water Energy. The effect of Serene Beauty doesn’t stack.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "12",
    "printedNumber": "12"
  },
  {
    "id": "SNAP99-133",
    "artKey": "133",
    "name": "Eevee",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 133,
    "course": "Beach",
    "category": "main",
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "hp": 60,
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Chansey Chase",
        "cost": "C",
        "damage": 0,
        "text": "Search your deck for a Basic Chansey and put it onto your Bench. Then, shuffle your deck.",
        "damageText": null,
        "effect": {
          "type": "benchFromDeck",
          "amount": 1,
          "choose": true,
          "filter": {
            "kind": "pokemon",
            "stage": "Basic",
            "name": "Chansey"
          }
        }
      },
      {
        "name": "Joyful Jump",
        "cost": "CC",
        "damage": 30,
        "text": "If you put any Chansey onto your Bench during this turn or your last turn, you may attach an Energy card from your discard pile to 1 of those Chansey that is still on your Bench.",
        "damageText": "30",
        "effect": {
          "type": "snap99JoyfulJump"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "13",
    "printedNumber": "13"
  },
  {
    "id": "SNAP99-143",
    "artKey": "143",
    "name": "Snorlax",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "dex": 143,
    "course": "Beach",
    "category": "main",
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "hp": 170,
    "retreat": 4,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Energetic Dance",
        "cost": "CCCC",
        "damage": 120,
        "text": "Flip a coin. If heads, put an Item card from your discard pile into your hand. If you played a Poké Flute card from your hand during this turn, this attack does 40 more damage.",
        "damageText": "120+",
        "effect": {
          "type": "sequence",
          "effects": [
            {
              "type": "bonusDamage",
              "amount": 40,
              "condition": {
                "type": "snap99TrainerPlayed",
                "cardId": "SNAP99-flute"
              }
            },
            {
              "type": "coinFlip",
              "heads": {
                "type": "searchChosen",
                "source": "discard",
                "amount": 1,
                "filter": {
                  "kind": "trainer",
                  "trainerType": "Item"
                }
              },
              "tails": {
                "type": "noop"
              }
            }
          ]
        }
      }
    ],
    "abilities": [
      {
        "name": "Deep Sleep",
        "text": "At the beginning of your turn, if this Pokémon is in the Active Spot, it is now Asleep. Do not flip a coin for this Pokémon’s Asleep Special Condition during Pokémon Checkup.",
        "type": "triggered",
        "event": "beginTurn",
        "activeOnly": true,
        "effect": {
          "type": "status",
          "target": "self",
          "status": "sleep"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "14",
    "printedNumber": "14"
  },
  {
    "id": "SNAP99-sleeping-snorlax",
    "artKey": "sleeping-snorlax",
    "name": "? Sleeping Snorlax ?",
    "species": "Snorlax",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "course": "Beach",
    "category": "mystery",
    "number": "15",
    "printedNumber": "15",
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "hp": 140,
    "retreat": 4,
    "weakness": null,
    "weaknessValue": null,
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Yawn",
        "cost": "C",
        "damage": 0,
        "damageText": null,
        "text": "Both Active Pokémon are now Asleep.",
        "effect": {
          "type": "sequence",
          "effects": [
            {
              "type": "status",
              "target": "selfActive",
              "status": "sleep"
            },
            {
              "type": "status",
              "target": "opponentActive",
              "status": "sleep"
            }
          ]
        }
      },
      {
        "name": "Headbutt",
        "cost": "CCC",
        "damage": 70,
        "damageText": "70",
        "text": "",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "abilities": [
      {
        "name": "Do Not Disturb",
        "text": "As long as this Pokémon is in the Active Spot, neither player can play Stadium cards from their hand.",
        "type": "passive",
        "activeOnly": true,
        "effect": {
          "type": "actionLock",
          "cardType": "Stadium",
          "duration": "whileActive"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true
  },
  {
    "id": "SNAP99-014",
    "artKey": "014",
    "name": "Kakuna",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 14,
    "course": "Tunnel",
    "category": "main",
    "types": [
      "Grass"
    ],
    "subtype": "Grass",
    "hp": 80,
    "retreat": 2,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Thread Drop",
        "cost": "GG",
        "damage": 20,
        "text": "This attack's damage isn't affected by Weakness or Resistance.",
        "damageText": "20",
        "effect": {
          "type": "damageRule",
          "ignoreWeakness": true,
          "ignoreResistance": true
        }
      }
    ],
    "abilities": [
      {
        "name": "Zip Up",
        "text": "Once during your turn, you may use 1 of the following effects: • If this card is in your hand, put your Active Pokémon and all cards attached to it into your hand. Then, put this card into the Active Spot. • If this Pokémon is in the Active Spot and you have a Benched Pokémon, put this Pokémon and all cards attached to it into your hand. Then, switch in 1 of your Benched Pokémon to the Active Spot. You can’t use more than 1 Zip Up Ability during your turn.",
        "type": "activated",
        "sharedOncePerTurn": "snap99ZipUp",
        "effect": {
          "type": "snap99ZipOut"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "16",
    "printedNumber": "16"
  },
  {
    "id": "SNAP99-050",
    "artKey": "050",
    "name": "Diglett",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 50,
    "course": "Tunnel",
    "category": "main",
    "types": [
      "Fighting"
    ],
    "subtype": "Fighting",
    "hp": 50,
    "retreat": 1,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Burrow",
        "cost": "F",
        "damage": 0,
        "text": "During your opponent's next turn, prevent all damage done to this Pokémon by attacks from Basic Pokémon.",
        "damageText": null,
        "effect": {
          "type": "preventDamage",
          "target": "self",
          "duration": "opponentTurn",
          "attackerFilter": {
            "stage": "Basic"
          }
        }
      },
      {
        "name": "Corkscrew Dig",
        "cost": "FF",
        "damage": 0,
        "text": "This attack does 40 damage to 1 of your opponent's Pokémon. (Don't apply Weakness and Resistance for Benched Pokémon.)",
        "damageText": null,
        "effect": {
          "type": "selectedDamage",
          "target": "opponentPokemon",
          "amount": 40
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "17",
    "printedNumber": "17"
  },
  {
    "id": "SNAP99-051",
    "artKey": "051",
    "name": "Dugtrio",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "dex": 51,
    "course": "Tunnel",
    "category": "main",
    "types": [
      "Fighting"
    ],
    "subtype": "Fighting",
    "hp": 130,
    "retreat": 2,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Stage 1",
    "attacks": [
      {
        "name": "Magnitude",
        "cost": "FFF",
        "damage": 50,
        "text": "This attack does 50 more damage for each Dugtrio on your Bench and 20 more damage for each Diglett on your Bench.",
        "damageText": "50+",
        "effect": {
          "type": "sequence",
          "effects": [
            {
              "type": "fieldCountDamage",
              "amount": 50,
              "filter": {
                "name": "Dugtrio"
              },
              "benchOnly": true
            },
            {
              "type": "fieldCountDamage",
              "amount": 20,
              "filter": {
                "name": "Diglett"
              },
              "benchOnly": true
            }
          ]
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "evolvesFrom": "Diglett",
    "number": "18",
    "printedNumber": "18"
  },
  {
    "id": "SNAP99-081",
    "artKey": "081",
    "name": "Magnemite",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 81,
    "course": "Tunnel",
    "category": "main",
    "types": [
      "Lightning"
    ],
    "subtype": "Lightning",
    "hp": 60,
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Electric Zap",
        "cost": "L",
        "damage": 10,
        "text": "",
        "damageText": "10"
      }
    ],
    "abilities": [
      {
        "name": "Magnetic Evolution",
        "text": "Once during your turn, if you have at least 2 other Magnemite in play, you may discard 2 of your other Magnemite and all cards attached to them. If you do, evolve this Pokémon by putting a Magneton from your hand onto it. If you have no Magneton in your hand, search your deck for a Magneton, put it onto this Pokémon to evolve it, then shuffle your deck. You may use this Ability even during your first turn or the turn you put this Pokémon into play.",
        "type": "activated",
        "effect": {
          "type": "snap99MagneticEvolution"
        },
        "oncePerTurn": true
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "19",
    "printedNumber": "19"
  },
  {
    "id": "SNAP99-mystery-magnemite",
    "artKey": "mystery-magnemite",
    "name": "? Supersonic Magnemite ?",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "category": "mystery",
    "species": "Magnemite",
    "course": "Tunnel",
    "stage": "Basic",
    "number": "20",
    "battleReady": true,
    "types": [
      "Metal"
    ],
    "subtype": "Metal",
    "hp": 60,
    "retreat": 1,
    "weakness": null,
    "weaknessValue": null,
    "resistance": "Grass",
    "resistanceValue": "-30",
    "attacks": [
      {
        "name": "Supersonic",
        "cost": "MC",
        "damage": 30,
        "damageText": "30+",
        "text": "Your opponent’s Active Pokémon is now Confused. This attack does 30 more damage for each other Pokémon named ? Supersonic Magnemite ? in play.",
        "effect": {
          "type": "snap99Supersonic"
        }
      }
    ],
    "abilities": [
      {
        "name": "Sonic Barrier",
        "text": "Prevent all effects of attacks, Pokémon Powers, Abilities, and Trainer cards done to this Pokémon, except damage.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "20"
  },
  {
    "id": "SNAP99-082",
    "artKey": "082",
    "name": "Magneton",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "dex": 82,
    "course": "Tunnel",
    "category": "main",
    "types": [
      "Lightning"
    ],
    "subtype": "Lightning",
    "hp": 100,
    "retreat": 2,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Stage 1",
    "attacks": [
      {
        "name": "Floating Spin",
        "cost": "LMC",
        "damage": 90,
        "text": "You may move any amount of Energy from your Pokémon to your other Pokémon in any way you like.",
        "damageText": "90",
        "effect": {
          "type": "redistributeEnergy",
          "includeSpecialEnergy": true,
          "optional": true
        }
      }
    ],
    "abilities": [
      {
        "name": "Metal Pull",
        "text": "Once during your turn, you may search your deck for a Basic Metal Energy card and attach it to 1 of your Benched Pokémon. Then, shuffle your deck. You can’t use more than 1 Metal Pull Ability during your turn.",
        "type": "activated",
        "effect": {
          "type": "snap99MetalPull"
        },
        "oncePerTurn": true,
        "sharedOncePerTurn": "snap99MetalPull"
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "evolvesFrom": "Magnemite",
    "number": "21",
    "printedNumber": "21"
  },
  {
    "id": "SNAP99-093",
    "artKey": "093",
    "name": "Haunter",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "dex": 93,
    "course": "Tunnel",
    "category": "main",
    "types": [
      "Darkness"
    ],
    "subtype": "Darkness",
    "hp": 90,
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Scary Face",
        "cost": "D",
        "damage": 0,
        "text": "You may switch in 1 of your opponent’s Benched Pokémon to the Active Spot. If you do, this attack does 20 damage to the new Active Pokémon.",
        "damageText": null,
        "effect": {
          "type": "snap99ScaryFace"
        }
      },
      {
        "name": "Shadow Slash",
        "cost": "DDD",
        "damage": 70,
        "text": "You may switch this Pokémon with 1 of your Benched Pokémon.",
        "damageText": "70",
        "effect": {
          "type": "snap99ShadowSlash"
        }
      }
    ],
    "abilities": [
      {
        "name": "Hidden Orb",
        "text": "Prevent all damage and the placement of damage counters on this Pokémon by effects of your opponent’s cards, except by attacks from your opponent’s Active Pokémon.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "22",
    "printedNumber": "22"
  },
  {
    "id": "SNAP99-shadow-haunter",
    "artKey": "shadow-haunter",
    "number": "23",
    "name": "? Shadow Haunter ?",
    "kind": "pokemon",
    "rarity": "Rare",
    "category": "mystery",
    "species": "Haunter",
    "course": "Tunnel",
    "types": [
      "Darkness"
    ],
    "subtype": "Darkness",
    "stage": "Basic",
    "hp": 90,
    "retreat": 1,
    "weakness": null,
    "weaknessValue": null,
    "resistance": null,
    "resistanceValue": null,
    "attacks": [
      {
        "name": "Phase Punch",
        "cost": "DD",
        "damage": 0,
        "damageText": null,
        "text": "This attack does 60 damage to 1 of your opponent’s Pokémon. __(Don’t apply Weakness and Resistance for Benched Pokémon.)__",
        "effect": {
          "type": "selectedDamage",
          "target": "opponentPokemon",
          "amount": 60
        }
      }
    ],
    "abilities": [
      {
        "name": "Ethereal Form",
        "text": "Prevent all effects of Trainer cards and attacks done to this Pokémon, except damage.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "maxDeckCopies": 4,
    "designStatus": "specified",
    "printedNumber": "23",
    "battleReady": true
  },
  {
    "id": "SNAP99-101",
    "artKey": "101",
    "name": "Electrode",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "dex": 101,
    "course": "Tunnel",
    "category": "main",
    "types": [
      "Lightning"
    ],
    "subtype": "Lightning",
    "hp": 90,
    "retreat": 0,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Rolling Charge",
        "cost": "LCC",
        "damage": 80,
        "text": "",
        "damageText": "80",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "abilities": [
      {
        "name": "Unstable Charge",
        "text": "Whenever either player plays a Pokémon Food or Pester Ball card from their hand while this Pokémon is in the Active Spot, after that card’s effect, this Pokémon does 120 damage to itself and 120 damage to your opponent’s Active Pokémon. (Don’t apply Weakness and Resistance for this damage.)",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "24",
    "printedNumber": "24"
  },
  {
    "id": "SNAP99-delta-3",
    "artKey": "delta-3",
    "name": "Pikachu on a Ball δ",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "category": "delta",
    "course": "Tunnel",
    "species": "Pikachu",
    "deltaSpecies": true,
    "number": "25",
    "battleReady": true,
    "types": [
      "Metal"
    ],
    "subtype": "Metal",
    "hp": 90,
    "retreat": 1,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": "Grass",
    "resistanceValue": "-30",
    "stage": "Basic",
    "attacks": [
      {
        "name": "Electric Explosion",
        "cost": "LLL",
        "damage": 60,
        "damageText": "60+",
        "text": "You may discard 1 of your Benched Electrode and all cards attached to it. If you do, this attack does 120 more damage.",
        "effect": {
          "type": "snap99ElectricExplosion"
        }
      }
    ],
    "abilities": [
      {
        "name": "Circus Ride",
        "text": "As often as you like during your turn, move Energy between this Pokémon and one of your Benched Electrode.",
        "type": "activated",
        "effect": {
          "type": "snap99MoveBoard",
          "moveMode": "circus"
        },
        "oncePerTurn": false
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "25"
  },
  {
    "id": "SNAP99-125",
    "artKey": "125",
    "name": "Electabuzz",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 125,
    "course": "Tunnel",
    "category": "main",
    "types": [
      "Lightning"
    ],
    "subtype": "Lightning",
    "hp": 90,
    "retreat": 2,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Grumpy Mutter",
        "cost": "C",
        "damage": 0,
        "text": "Search your deck for a Pokémon Food or Fluffruit card, reveal it, and put it into your hand. Then, shuffle your deck. If this Pokémon used Grumpy Mutter during your last turn, this attack does 20 more damage.",
        "damageText": "0+",
        "effect": {
          "type": "sequence",
          "effects": [
            {
              "type": "bonusDamage",
              "amount": 20,
              "condition": {
                "type": "sm10LastAttackSelf",
                "name": "Grumpy Mutter"
              }
            },
            {
              "type": "searchChosen",
              "source": "deck",
              "filter": {
                "name": [
                  "Pokémon Food",
                  "Fluffruit"
                ]
              },
              "amount": 1,
              "optional": true,
              "snap99Reveal": true,
              "snap99PrintedSearch": true
            }
          ]
        }
      },
      {
        "name": "Thunder Slam",
        "cost": "LLC",
        "damage": 70,
        "text": "",
        "damageText": "70"
      }
    ],
    "abilities": [
      {
        "name": "Light Up",
        "text": "If Pinsir Shadow is in play, attacks used by this Pokémon do 40 more damage to your opponent’s Active Pokémon (before applying Weakness and Resistance).",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "26",
    "printedNumber": "26"
  },
  {
    "id": "SNAP99-145",
    "artKey": "145",
    "name": "Zapdos",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "dex": 145,
    "course": "Tunnel",
    "category": "main",
    "types": [
      "Lightning"
    ],
    "subtype": "Lightning",
    "hp": 150,
    "retreat": 2,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "stage": "Stage 1",
    "attacks": [
      {
        "name": "Electric Generator",
        "cost": "L",
        "damage": 0,
        "text": "You may search your deck for a Pinsir Shadow card and put it into play. (Discard the Stadium or Stadiums already in play.) If you do, attach up to 2 Basic Lightning Energy cards from your discard pile to this Pokémon. Then, shuffle your deck.",
        "damageText": null,
        "effect": {
          "type": "snap99Generator"
        }
      },
      {
        "name": "Thunderous Explosion",
        "cost": "LLLL",
        "damage": 140,
        "text": "This attack also does 30 damage to each Benched Pokémon (both yours and your opponent’s). (Don’t apply Weakness and Resistance for Benched Pokémon.) Discard 2 Energy from this Pokémon.",
        "damageText": "140",
        "effect": {
          "type": "sequence",
          "effects": [
            {
              "type": "benchDamage",
              "side": "opponent",
              "all": true,
              "amount": 30
            },
            {
              "type": "benchDamage",
              "side": "self",
              "all": true,
              "amount": 30
            },
            {
              "type": "discardEnergyCard",
              "target": "self",
              "amount": 2,
              "chooseEachEnergy": true
            }
          ]
        }
      }
    ],
    "abilities": [
      {
        "name": "Legend Call",
        "text": "You may play this Pokémon from your hand onto your Bench without evolving it. You may also put this Pokémon into play as if it were a Basic Pokémon during setup.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "evolvesFrom": "Zapdos's Egg",
    "number": "27",
    "legendCall": true,
    "printedNumber": "27"
  },
  {
    "id": "SNAP99-004",
    "artKey": "004",
    "name": "Charmander",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 4,
    "course": "Volcano",
    "category": "main",
    "types": [
      "Fire"
    ],
    "subtype": "Fire",
    "hp": 50,
    "retreat": 1,
    "weakness": "Water",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Call for Family",
        "cost": "C",
        "damage": 0,
        "text": "Search your deck for a Charmander and put it onto your Bench. Then, shuffle your deck.",
        "damageText": null,
        "effect": {
          "type": "benchFromDeck",
          "amount": 1,
          "filter": {
            "kind": "pokemon",
            "name": "Charmander",
            "stage": "Basic"
          },
          "choose": true,
          "optional": true,
          "snap99PrintedSearch": true
        }
      },
      {
        "name": "Group Torment",
        "cost": "RC",
        "damage": 10,
        "text": "This attack does 10 more damage for each Charmander on your Bench.",
        "damageText": "10+",
        "effect": {
          "type": "benchCountDamage",
          "side": "self",
          "amount": 10,
          "filter": {
            "name": "Charmander"
          }
        }
      }
    ],
    "abilities": [
      {
        "name": "Synchronised Dance",
        "text": "If you played a Poké Flute card from your hand during this turn, ignore the damage and effect of this Pokémon’s Group Torment attack. Instead, your opponent’s Active Pokémon is now Confused. For each of your Pokémon in play that has the Synchronised Dance Ability, discard an Energy from 1 of your opponent’s Pokémon.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "28",
    "printedNumber": "28"
  },
  {
    "id": "SNAP99-005",
    "artKey": "005",
    "name": "Charmeleon",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "dex": 5,
    "course": "Volcano",
    "category": "main",
    "types": [
      "Fire"
    ],
    "subtype": "Fire",
    "hp": 80,
    "retreat": 2,
    "weakness": "Water",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Stage 1",
    "attacks": [
      {
        "name": "Jump In",
        "cost": "R",
        "damage": 0,
        "text": "If Lava Pool isn’t in play, this attack does nothing. Search your deck for a card that evolves from this Pokémon and put it onto this Pokémon to evolve it. If you evolved this Pokémon in this way, put all Basic Fire Energy cards from your discard pile into your deck. Then, shuffle your deck.",
        "damageText": null,
        "effect": {
          "type": "snap99JumpIn",
          "condition": {
            "type": "stadiumInPlay",
            "cardId": "SNAP99-lava"
          }
        }
      },
      {
        "name": "Slash",
        "cost": "CC",
        "damage": 40,
        "text": "",
        "damageText": "40",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "evolvesFrom": "Charmander",
    "number": "29",
    "printedNumber": "29"
  },
  {
    "id": "SNAP99-006",
    "artKey": "006",
    "name": "Charizard",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "dex": 6,
    "course": "Volcano",
    "category": "main",
    "types": [
      "Fire"
    ],
    "subtype": "Fire",
    "hp": 190,
    "retreat": 3,
    "weakness": "Water",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Stage 2",
    "attacks": [
      {
        "name": "Flamethrower",
        "cost": "RRR",
        "damage": 90,
        "text": "",
        "damageText": "90",
        "effect": {
          "type": "noop"
        }
      },
      {
        "name": "Lava Burst",
        "cost": "RRRRC",
        "damage": 120,
        "text": "If Lava Pool is in play, this attack also does 40 damage to each Benched Pokémon (both yours and your opponent’s). (Don’t apply Weakness and Resistance for Benched Pokémon.)",
        "damageText": "120",
        "effect": {
          "type": "sequence",
          "effects": [
            {
              "type": "benchDamage",
              "side": "self",
              "all": true,
              "amount": 40,
              "condition": {
                "type": "stadiumInPlay",
                "cardId": "SNAP99-lava"
              }
            },
            {
              "type": "benchDamage",
              "side": "opponent",
              "all": true,
              "amount": 40,
              "condition": {
                "type": "stadiumInPlay",
                "cardId": "SNAP99-lava"
              }
            }
          ]
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "evolvesFrom": "Charmeleon",
    "number": "30",
    "printedNumber": "30"
  },
  {
    "id": "SNAP99-037",
    "artKey": "037",
    "name": "Vulpix",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 37,
    "course": "Volcano",
    "category": "main",
    "types": [
      "Fire"
    ],
    "subtype": "Fire",
    "hp": 60,
    "retreat": 1,
    "weakness": "Water",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Playful Dance",
        "cost": "C",
        "damage": 0,
        "text": "Search your deck for an Item card that has an effect that heals damage from a Pokémon, reveal it, and put it into your hand. Then, shuffle your deck.",
        "damageText": null,
        "effect": {
          "type": "searchChosen",
          "source": "deck",
          "amount": 1,
          "filter": {
            "kind": "trainer",
            "trainerType": "Item",
            "healingItem": true
          },
          "optional": true,
          "snap99Reveal": true,
          "snap99PrintedSearch": true
        }
      },
      {
        "name": "Run Away",
        "cost": "C",
        "damage": 10,
        "text": "Switch this Pokémon with 1 of your Benched Pokémon.",
        "damageText": "10",
        "effect": {
          "type": "switch",
          "side": "self"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "31",
    "printedNumber": "31"
  },
  {
    "id": "SNAP99-058",
    "artKey": "058",
    "name": "Growlithe",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 58,
    "course": "Volcano",
    "category": "main",
    "types": [
      "Fire"
    ],
    "subtype": "Fire",
    "hp": 60,
    "retreat": 1,
    "weakness": "Water",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Burning Embers",
        "cost": "RR",
        "damage": 10,
        "text": "Flip a coin. If heads, your opponent’s Active Pokémon is now Burned.",
        "damageText": "10",
        "effect": {
          "type": "coinFlip",
          "heads": {
            "type": "status",
            "target": "opponentActive",
            "status": "burn"
          }
        }
      }
    ],
    "abilities": [
      {
        "name": "Extreme Heat",
        "text": "Once during your turn, if Lava Pool is in play, you may search your deck for a card that evolves from this Pokémon and put it onto this Pokémon to evolve it. Then, shuffle your deck.",
        "type": "activated",
        "oncePerTurn": true,
        "effect": {
          "type": "snap99ExtremeHeat",
          "condition": {
            "type": "stadiumInPlay",
            "cardId": "SNAP99-lava"
          }
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "notes": "Normal evolution timing applies provisionally; no explicit first-turn exception.",
    "number": "32",
    "printedNumber": "32"
  },
  {
    "id": "SNAP99-059",
    "artKey": "059",
    "name": "Arcanine",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "dex": 59,
    "course": "Volcano",
    "category": "main",
    "types": [
      "Fire"
    ],
    "subtype": "Fire",
    "hp": 140,
    "retreat": 3,
    "weakness": "Water",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Stage 1",
    "attacks": [
      {
        "name": "Howl",
        "cost": "C",
        "damage": 0,
        "text": "Put a Supporter card from your discard pile into your hand.",
        "damageText": null,
        "effect": {
          "type": "searchChosen",
          "source": "discard",
          "amount": 1,
          "filter": {
            "kind": "trainer",
            "trainerType": "Supporter"
          }
        }
      },
      {
        "name": "Scorched Embers",
        "cost": "RRR",
        "damage": 60,
        "text": "Your opponent’s Active Pokémon is now Burned.",
        "damageText": "60",
        "effect": {
          "type": "status",
          "target": "opponentActive",
          "status": "burn"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "evolvesFrom": "Growlithe",
    "number": "33",
    "printedNumber": "33"
  },
  {
    "id": "SNAP99-078",
    "artKey": "078",
    "name": "Rapidash",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "dex": 78,
    "course": "Volcano",
    "category": "main",
    "types": [
      "Fire"
    ],
    "subtype": "Fire",
    "hp": 110,
    "retreat": 1,
    "weakness": "Water",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Rear",
        "cost": "CC",
        "damage": 60,
        "text": "",
        "damageText": "60"
      },
      {
        "name": "Stampede",
        "cost": "RCC",
        "damage": 80,
        "text": "Discard a Pokémon Tool from your opponent’s Active Pokémon.",
        "damageText": "80",
        "effect": {
          "type": "discardTool",
          "target": "opponentActive",
          "amount": 1
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "34",
    "printedNumber": "34"
  },
  {
    "id": "SNAP99-126",
    "artKey": "126",
    "name": "Magmar",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 126,
    "course": "Volcano",
    "category": "main",
    "types": [
      "Fire"
    ],
    "subtype": "Fire",
    "hp": 100,
    "retreat": 2,
    "weakness": "Water",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Flamethrower",
        "cost": "RRR",
        "damage": 90,
        "text": "Discard all Energy from this Pokémon.",
        "damageText": "90",
        "effect": {
          "type": "snap99Territory"
        }
      }
    ],
    "abilities": [
      {
        "name": "Fight for Territory",
        "type": "passive",
        "effect": {
          "type": "noop"
        },
        "text": "When this Pokémon uses Flamethrower, you may choose 1 of your Benched Charmander or Magmar instead of your opponent’s Active Pokémon as the target of that attack. If you choose a Charmander, instead of doing damage to it, search your deck for a Charmeleon and put it onto that Charmander to evolve it. Then, shuffle your deck. If you choose a Magmar, Knock Out that Magmar instead of doing damage to it."
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "number": "35",
    "printedNumber": "35"
  },
  {
    "id": "SNAP99-146",
    "artKey": "146",
    "name": "Moltres",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "dex": 146,
    "course": "Volcano",
    "category": "main",
    "types": [
      "Fire"
    ],
    "subtype": "Fire",
    "hp": 150,
    "retreat": 2,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "stage": "Stage 1",
    "attacks": [
      {
        "name": "Fiery Explosion",
        "cost": "RRRR",
        "damage": 180,
        "text": "Discard all Energy from this Pokémon.",
        "damageText": "180",
        "effect": {
          "type": "discardEnergyCard",
          "target": "self",
          "amount": "all"
        }
      },
      {
        "name": "Fiery Aftermath",
        "cost": "RR",
        "damage": 60,
        "text": "If this Pokémon used Fiery Explosion during your last turn, this attack does 100 more damage.",
        "damageText": "60+",
        "effect": {
          "type": "bonusDamage",
          "amount": 100,
          "condition": {
            "type": "sm10LastAttackSelf",
            "name": "Fiery Explosion"
          }
        }
      }
    ],
    "abilities": [
      {
        "name": "Legend Call",
        "text": "You may play this Pokémon from your hand onto your Bench without evolving it. You may also put this Pokémon into play as if it were a Basic Pokémon during setup.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "evolvesFrom": "Moltres's Egg",
    "number": "36",
    "legendCall": true,
    "printedNumber": "36"
  },
  {
    "id": "SNAP99-001",
    "artKey": "001",
    "name": "Bulbasaur",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 1,
    "course": "River",
    "category": "main",
    "number": "37",
    "battleReady": true,
    "types": [
      "Grass"
    ],
    "subtype": "Grass",
    "hp": 70,
    "retreat": 1,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Hide Away",
        "cost": "C",
        "damage": 0,
        "damageText": null,
        "text": "Flip a coin. If heads, during your opponent's next turn, prevent all damage done to this Pokémon by attacks. If Fallen Logs is in play, don't flip a coin and apply this effect instead.",
        "effect": {
          "type": "snap99HideAway"
        }
      },
      {
        "name": "Vine Whip",
        "cost": "GG",
        "damage": 30,
        "damageText": "30",
        "text": "",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "37"
  },
  {
    "id": "SNAP99-011",
    "artKey": "011",
    "name": "Metapod",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 11,
    "course": "River",
    "category": "main",
    "number": "38",
    "battleReady": true,
    "types": [
      "Grass"
    ],
    "subtype": "Grass",
    "hp": 90,
    "retreat": 3,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Thread Bash",
        "cost": "GC",
        "damage": 0,
        "damageText": null,
        "text": "This attack does 40 damage to 1 of your opponent’s Pokémon. (Don’t apply Weakness and Resistance for Benched Pokémon.)",
        "effect": {
          "type": "selectedDamage",
          "target": "opponentPokemon",
          "amount": 40
        }
      }
    ],
    "abilities": [
      {
        "name": "Obstruction",
        "text": "If you played a Pester Ball from your hand during your turn, prevent all damage done to your Benched Pokémon during that turn and during your opponent’s next turn.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "38"
  },
  {
    "id": "SNAP99-045",
    "artKey": "045",
    "name": "Vileplume",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "dex": 45,
    "course": "River",
    "category": "main",
    "number": "39",
    "battleReady": true,
    "types": [
      "Darkness"
    ],
    "subtype": "Darkness",
    "hp": 110,
    "retreat": 2,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Petal Dance",
        "cost": "GGG",
        "damage": 90,
        "damageText": "90",
        "text": "Move all Grass Energy from this Pokémon to your Benched Pokémon in any way you like.",
        "effect": {
          "type": "snap99MoveBoard",
          "moveMode": "grass"
        }
      }
    ],
    "abilities": [
      {
        "name": "Floral Dance",
        "text": "Once during your turn, if you played a Poké Flute card from your hand during this turn, you may heal 30 damage from each of your Grass Pokémon.",
        "type": "activated",
        "effect": {
          "type": "snap99FloralDance",
          "condition": {
            "type": "snap99TrainerPlayed",
            "cardId": "SNAP99-flute"
          }
        },
        "oncePerTurn": true
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "39"
  },
  {
    "id": "SNAP99-mystery-vileplume",
    "artKey": "mystery-vileplume",
    "name": "? Poison Cloud Vileplume ?",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "category": "mystery",
    "species": "Vileplume",
    "course": "River",
    "stage": "Basic",
    "number": "40",
    "battleReady": true,
    "types": [
      "Darkness"
    ],
    "subtype": "Darkness",
    "hp": 130,
    "retreat": 2,
    "weakness": null,
    "weaknessValue": null,
    "resistance": null,
    "resistanceValue": null,
    "attacks": [
      {
        "name": "Intense Fumes",
        "cost": "DDD",
        "damage": 20,
        "damageText": "20+",
        "text": "If your opponent’s Active Pokémon is Poisoned, this attack does 80 more damage.",
        "effect": {
          "type": "statusDamage",
          "status": "poison",
          "amount": 80
        }
      }
    ],
    "abilities": [
      {
        "name": "Thick Smog",
        "text": "As long as this Pokémon is in the Active Spot, your opponent’s Active Pokémon is Poisoned.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "40"
  },
  {
    "id": "SNAP99-054",
    "artKey": "054",
    "name": "Psyduck",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 54,
    "course": "River",
    "category": "main",
    "number": "41",
    "battleReady": true,
    "types": [
      "Water"
    ],
    "subtype": "Water",
    "stage": "Basic",
    "hp": 60,
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "attacks": [
      {
        "name": "Sink",
        "cost": "W",
        "damage": 0,
        "text": "Draw a card.",
        "damageText": null,
        "effect": {
          "type": "draw",
          "amount": 1
        }
      },
      {
        "name": "Water Launch",
        "cost": "WWC",
        "damage": 50,
        "damageText": "50+",
        "text": "If this Pokémon used Sink during your last turn, this attack does 20 more damage.",
        "effect": {
          "type": "bonusDamage",
          "amount": 20,
          "condition": {
            "type": "sm10LastAttackSelf",
            "name": "Sink"
          }
        }
      }
    ],
    "implementationNote": "Original River design recovered: Sink W draw 1; Water Launch WWC 50 +20 after Sink. Provisional retreat 1 and Lightning weakness.",
    "printedNumber": "41"
  },
  {
    "id": "SNAP99-060",
    "artKey": "060",
    "name": "Poliwag",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 60,
    "course": "River",
    "category": "main",
    "number": "42",
    "battleReady": true,
    "types": [
      "Water"
    ],
    "subtype": "Water",
    "hp": 50,
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Water Cannonball",
        "cost": "WW",
        "damage": 0,
        "damageText": "20×",
        "text": "Flip a coin for each Poliwag in play (both yours and your opponent’s). This attack does 20 damage for each heads.",
        "effect": {
          "type": "coinDamageByPokemon",
          "bothSides": true,
          "filter": {
            "name": "Poliwag"
          },
          "amount": 20
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "42"
  },
  {
    "id": "SNAP99-079",
    "artKey": "079",
    "name": "Slowpoke",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 79,
    "course": "River",
    "category": "main",
    "number": "43",
    "battleReady": true,
    "types": [
      "Water"
    ],
    "subtype": "Water",
    "hp": 60,
    "retreat": 2,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Tail Fishing",
        "cost": "W",
        "damage": 0,
        "damageText": null,
        "text": "Search your deck for a Shellder and a Slowbro that evolves from this Pokémon. If you find both cards, discard that Shellder and evolve this Pokémon with that Slowbro. Then shuffle your deck.",
        "effect": {
          "type": "snap99TailFishing"
        }
      }
    ],
    "abilities": [
      {
        "name": "Slow Shuffle",
        "text": "As long as this Pokémon is in the Active Spot, each player can’t play more than 1 card from their hand during their turn.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "43"
  },
  {
    "id": "SNAP99-080",
    "artKey": "080",
    "name": "Slowbro",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "dex": 80,
    "course": "River",
    "category": "main",
    "number": "44",
    "battleReady": true,
    "types": [
      "Water"
    ],
    "subtype": "Water",
    "hp": 130,
    "retreat": 3,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Stage 1",
    "attacks": [
      {
        "name": "Tail Slam",
        "cost": "WCC",
        "damage": 80,
        "damageText": "80",
        "text": "",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "abilities": [
      {
        "name": "Shell Protection",
        "text": "During your opponent’s turn immediately after the turn you evolved this Pokémon, this Pokémon takes 60 less damage from attacks from your opponent’s Active Pokémon (after applying Weakness and Resistance).",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "evolvesFrom": "Slowpoke",
    "printedNumber": "44"
  },
  {
    "id": "SNAP99-090",
    "artKey": "090",
    "name": "Shellder",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 90,
    "course": "River",
    "category": "main",
    "number": "45",
    "battleReady": true,
    "types": [
      "Water"
    ],
    "subtype": "Water",
    "hp": 40,
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Water Dip",
        "cost": "",
        "damage": 0,
        "damageText": null,
        "text": "Choose either player. Move a Water Energy from 1 of that player's Pokémon to another of their Pokémon.",
        "effect": {
          "type": "snap99MoveBoard",
          "moveMode": "water"
        }
      },
      {
        "name": "Water Spit",
        "cost": "W",
        "damage": 10,
        "damageText": "10",
        "text": "",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "45"
  },
  {
    "id": "SNAP99-091",
    "artKey": "091",
    "name": "Cloyster",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "dex": 91,
    "course": "River",
    "category": "main",
    "number": "46",
    "battleReady": true,
    "types": [
      "Water"
    ],
    "subtype": "Water",
    "hp": 110,
    "retreat": 3,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Stage 1",
    "attacks": [
      {
        "name": "Splash",
        "cost": "WW",
        "damage": 0,
        "damageText": null,
        "text": "Flip 3 coins. For each heads, put a Basic Water Energy from your discard pile into your deck. Then shuffle your deck. During your next turn, this Pokémon can’t use Splash.",
        "effect": {
          "type": "snap99Splash"
        }
      },
      {
        "name": "Shell Clamp",
        "cost": "WWC",
        "damage": 100,
        "damageText": "100",
        "text": "During your opponent’s next turn, this Pokémon has no Exoskeleton Ability.",
        "effect": {
          "type": "snap99Clamp"
        }
      }
    ],
    "abilities": [
      {
        "name": "Exoskeleton",
        "text": "This Pokémon takes 40 less damage from all sources (after applying Weakness and Resistance).",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "evolvesFrom": "Shellder",
    "printedNumber": "46"
  },
  {
    "id": "SNAP99-137",
    "artKey": "137",
    "name": "Porygon",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 137,
    "course": "River",
    "category": "main",
    "number": "47",
    "battleReady": true,
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "hp": 80,
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Camouflage Explosion",
        "cost": "CC",
        "damage": 30,
        "damageText": "30+",
        "text": "This attack does 30 more damage for each Mystery Pokémon on your Bench.",
        "effect": {
          "type": "snap99Camouflage"
        }
      }
    ],
    "abilities": [
      {
        "name": "Pattern Recognition",
        "text": "Attacks used by your Mystery Pokémon do 20 more damage to your opponent’s Active Pokémon (before applying Weakness and Resistance). The effect of Pattern Recognition doesn’t stack.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "47"
  },
  {
    "id": "SNAP99-mystery-porygon",
    "artKey": "mystery-porygon",
    "name": "? Camouflaged Porygon ?",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "category": "mystery",
    "species": "Porygon",
    "course": "River",
    "stage": "Basic",
    "number": "48",
    "battleReady": true,
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "hp": 80,
    "retreat": 1,
    "weakness": null,
    "weaknessValue": null,
    "resistance": null,
    "resistanceValue": null,
    "attacks": [
      {
        "name": "Unknown Barrage",
        "cost": "CC",
        "damage": 40,
        "damageText": null,
        "text": "",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "abilities": [
      {
        "name": "Adaptive Camouflage",
        "text": "Once during your turn, choose a Pokémon type. Until you use this Ability again, this Pokémon is that type instead of Colorless.",
        "type": "activated",
        "oncePerTurn": true,
        "effect": {
          "type": "snap99AdaptiveCamouflage"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "48"
  },
  {
    "id": "SNAP99-delta-4",
    "artKey": "delta-4",
    "name": "Speed Pikachu δ",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "category": "delta",
    "course": "River",
    "species": "Pikachu",
    "deltaSpecies": true,
    "number": "49",
    "battleReady": true,
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "hp": 90,
    "retreat": 0,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Quick Attack",
        "cost": "CC",
        "damage": 30,
        "damageText": "30",
        "text": "You may switch this Pokémon with 1 of your Benched Pokémon.",
        "effect": {
          "type": "snap99ShadowSlash"
        }
      },
      {
        "name": "Lightning Fast",
        "cost": "CCC",
        "damage": 0,
        "damageText": null,
        "text": "Put 10 damage counters on your opponent's Pokémon in any way you like.",
        "effect": {
          "type": "snap99LightningFast"
        }
      }
    ],
    "abilities": [
      {
        "name": "Surge Dash",
        "text": "If this Pokémon has any Lightning Energy attached, it can attack during your first turn, even if you go first. If it is your Active Pokémon and has any Lightning Energy attached, whenever your opponent's Active Pokémon tries to attack, your opponent flips a coin. If tails, that attack doesn't happen.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "49"
  },
  {
    "id": "SNAP99-039",
    "artKey": "039",
    "name": "Jigglypuff",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 39,
    "course": "Cave",
    "category": "main",
    "number": "50",
    "battleReady": true,
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "hp": 80,
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Jigglypuff on Stage",
        "cost": "CCC",
        "damage": 40,
        "damageText": "40+",
        "text": "If at least 1 other Pokémon on your Bench has Jigglypuff on Stage, your opponent’s Active Pokémon is now Asleep. If at least 2 have that attack, this attack does 40 more damage.",
        "effect": {
          "type": "snap99OnStage"
        }
      }
    ],
    "abilities": [
      {
        "name": "Jigglypuff Rescue",
        "text": "Once during your turn, if you played Koffing’s Torment from your hand this turn, you may search your deck for a Jigglypuff and put it onto your Bench. You can’t use more than 1 Jigglypuff Rescue Ability each turn.",
        "type": "activated",
        "effect": {
          "type": "snap99Rescue",
          "condition": {
            "type": "snap99TrainerPlayed",
            "cardId": "SNAP99-koffing-torment"
          }
        },
        "oncePerTurn": true,
        "sharedOncePerTurn": "snap99Rescue"
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "50"
  },
  {
    "id": "SNAP99-041",
    "artKey": "041",
    "name": "Zubat",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 41,
    "course": "Cave",
    "category": "main",
    "number": "51",
    "implementationNote": "User clarification 2026-12-02: movement only; NEVER devolve a Pokémon or detach its evolution cards. Preserve the complete evolution stack when moving a Pokémon. Exact Carry Away/Fast Flap effects still require the original design.",
    "battleReady": true,
    "types": [
      "Darkness"
    ],
    "subtype": "Darkness",
    "hp": 50,
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "stage": "Basic",
    "attacks": [
      {
        "name": "Fast Flap",
        "cost": "C",
        "damage": 20,
        "damageText": "20",
        "text": "",
        "effect": {
          "type": "noop"
        }
      },
      {
        "name": "Carry Away",
        "cost": "CC",
        "damage": 0,
        "damageText": null,
        "text": "Flip a coin for each Zubat you have in play. For each heads, you may choose either player and switch the positions of 2 of that player's Pokémon, or move an Energy or Pokémon Tool card between 2 of that player's Pokémon that can legally have that card attached. Never move an Evolution card separately.",
        "effect": {
          "type": "snap99MoveBoard",
          "moveMode": "zubat"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "51"
  },
  {
    "id": "SNAP99-070",
    "artKey": "070",
    "name": "Weepinbell",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 70,
    "course": "Cave",
    "category": "main",
    "number": "52",
    "battleReady": true,
    "types": [
      "Grass"
    ],
    "subtype": "Grass",
    "hp": 80,
    "retreat": 2,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Spit Up",
        "cost": "GGC",
        "damage": 60,
        "damageText": "60",
        "text": "If Reflecting Pool is in play, apply Weakness and Resistance as if this Pokémon were Water. Otherwise, your opponent’s Active Pokémon is now Poisoned.",
        "effect": {
          "type": "snap99SpitUp"
        }
      }
    ],
    "abilities": [
      {
        "name": "Precarious Perch",
        "text": "Once during your turn, if you played Pester Ball, Pokémon Food, or Fluffruit from your hand this turn, you may search your deck for a compatible Victreebel and evolve this Pokémon. Normal evolution timing applies.",
        "type": "activated",
        "effect": {
          "type": "snap99Perch"
        },
        "oncePerTurn": true
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "52"
  },
  {
    "id": "SNAP99-071",
    "artKey": "071",
    "name": "Victreebel",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "dex": 71,
    "course": "Cave",
    "category": "main",
    "number": "53",
    "battleReady": true,
    "types": [
      "Grass"
    ],
    "subtype": "Grass",
    "hp": 120,
    "retreat": 2,
    "weakness": "Fire",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Stage 1",
    "attacks": [
      {
        "name": "Deafening Screech",
        "cost": "CC",
        "damage": 0,
        "damageText": null,
        "text": "During your opponent's next turn, they can't evolve any of their Pokémon.",
        "effect": {
          "type": "actionLock",
          "cardType": "Evolution",
          "side": "opponent",
          "duration": "opponentTurn"
        }
      },
      {
        "name": "Vine Lash",
        "cost": "GGG",
        "damage": 120,
        "damageText": "120",
        "text": "",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "evolvesFrom": "Weepinbell",
    "printedNumber": "53"
  },
  {
    "id": "SNAP99-088",
    "artKey": "088",
    "name": "Grimer",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 88,
    "course": "Cave",
    "category": "main",
    "number": "54",
    "battleReady": true,
    "types": [
      "Darkness"
    ],
    "subtype": "Darkness",
    "hp": 70,
    "retreat": 2,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Shrink Down",
        "cost": "D",
        "damage": 0,
        "damageText": null,
        "text": "Flip a coin. If heads, prevent all attack damage to this Pokémon during your opponent’s next turn.",
        "effect": {
          "type": "coinFlip",
          "heads": {
            "type": "preventDamage",
            "target": "self",
            "duration": "opponentTurn"
          },
          "tails": {
            "type": "noop"
          }
        }
      },
      {
        "name": "Poison Latch",
        "cost": "DD",
        "damage": 20,
        "damageText": "20",
        "text": "Your opponent’s Active Pokémon is now Poisoned.",
        "effect": {
          "type": "status",
          "target": "opponentActive",
          "status": "poison"
        }
      }
    ],
    "abilities": [
      {
        "name": "Pester Reaction",
        "text": "Once during your turn, if you played a Pester Ball card from your hand during this turn, you may evolve this Pokémon with a Muk card from your hand. You may use this Ability during your first turn or the turn this Pokémon was put into play.",
        "type": "activated",
        "effect": {
          "type": "snap99PesterReaction",
          "condition": {
            "type": "snap99TrainerPlayed",
            "cardId": "SNAP99-pester"
          }
        },
        "oncePerTurn": true
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "54"
  },
  {
    "id": "SNAP99-089",
    "artKey": "089",
    "name": "Muk",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "dex": 89,
    "course": "Cave",
    "category": "main",
    "number": "55",
    "battleReady": true,
    "types": [
      "Darkness"
    ],
    "subtype": "Darkness",
    "hp": 120,
    "retreat": 3,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Stage 1",
    "attacks": [
      {
        "name": "Corrosive Grab",
        "cost": "DDD",
        "damage": 20,
        "damageText": "20",
        "text": "Choose an Energy or Pokémon Tool card attached to 1 of your opponent’s Pokémon and put it in the Lost Zone.",
        "effect": {
          "type": "snap99JumpOut",
          "lost": true
        }
      },
      {
        "name": "Toxic Cloud",
        "cost": "DDD",
        "damage": 0,
        "damageText": null,
        "text": "Your opponent’s Active Pokémon is now Poisoned. During Pokémon Checkup, put 5 damage counters on that Pokémon instead of 1.",
        "effect": {
          "type": "status",
          "target": "opponentActive",
          "status": "poison",
          "amount": 50
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "evolvesFrom": "Grimer",
    "printedNumber": "55"
  },
  {
    "id": "SNAP99-109",
    "artKey": "109",
    "name": "Koffing",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 109,
    "course": "Cave",
    "category": "main",
    "number": "56",
    "battleReady": true,
    "types": [
      "Darkness"
    ],
    "subtype": "Darkness",
    "hp": 70,
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Noxious Release",
        "cost": "CC",
        "damage": 0,
        "damageText": null,
        "text": "Discard a card from your hand and 1 or more Darkness Energy cards from this Pokémon. If you can’t discard cards in this way, this attack does nothing. Your opponent’s Active Pokémon is now Poisoned. During Pokémon Checkup, put 1 additional damage counter on that Pokémon for each Darkness Energy card you discarded in this way.",
        "effect": {
          "type": "snap99Noxious"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "56"
  },
  {
    "id": "SNAP99-124",
    "artKey": "124",
    "name": "Jynx",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "dex": 124,
    "course": "Cave",
    "category": "main",
    "number": "57",
    "battleReady": true,
    "types": [
      "Psychic"
    ],
    "subtype": "Psychic",
    "hp": 80,
    "retreat": 1,
    "weakness": "Darkness",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "stage": "Basic",
    "attacks": [
      {
        "name": "Frozen Melody",
        "cost": "P",
        "damage": 0,
        "damageText": null,
        "text": "If you played a Poké Flute card from your hand during this turn, you may choose 1 of your Benched Articuno’s Eggs and evolve it with an Articuno card from your hand or deck that evolves from that Pokémon. If you searched your deck in this way, shuffle your deck.",
        "effect": {
          "type": "snap99FrozenMelody"
        }
      },
      {
        "name": "Frost Breath",
        "cost": "WW",
        "damage": 40,
        "damageText": "40",
        "text": "Your opponent’s Active Pokémon is now Paralyzed.",
        "effect": {
          "type": "status",
          "target": "opponentActive",
          "status": "paralysis"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "57"
  },
  {
    "id": "SNAP99-132",
    "artKey": "132",
    "name": "Ditto",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "dex": 132,
    "course": "Cave",
    "category": "main",
    "number": "58",
    "battleReady": true,
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "hp": 60,
    "retreat": 1,
    "weakness": "Fighting",
    "weaknessValue": "×2",
    "resistance": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Patchy Transformation",
        "cost": "C",
        "damage": 0,
        "damageText": null,
        "text": "Choose 1 other Pokémon in play (either yours or your opponent's). Until this Pokémon leaves the Active Spot, it has the chosen Pokémon's printed maximum HP, attacks, Abilities, and Retreat Cost instead of its own. This Pokémon's name, type, Weakness, Resistance, Evolution Stage, and Prize value don't change.",
        "effect": {
          "type": "snap99Transform"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "implementationNote": "Copied printed characteristics use a separate card reference. Bespoke ID-specific attack and Ability interactions need further cross-set audit.",
    "printedNumber": "58"
  },
  {
    "id": "SNAP99-mystery-ditto",
    "artKey": "mystery-ditto",
    "category": "mystery",
    "species": "Ditto",
    "course": "Valley",
    "number": "59",
    "name": "? Transforming Ditto ?",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "battleReady": true,
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "hp": 60,
    "retreat": 1,
    "weakness": null,
    "weaknessValue": null,
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [],
    "abilities": [
      {
        "name": "Transforming",
        "text": "Once during your turn, you may evolve this Pokémon into any Stage 1 or Stage 2 Pokémon from your hand. You cannot use this Ability on your first turn or the turn this Pokémon was put into play.",
        "type": "activated",
        "oncePerTurn": true,
        "effect": {
          "type": "snap99Transforming"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "59"
  },
  {
    "id": "SNAP99-144",
    "artKey": "144",
    "name": "Articuno",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "dex": 144,
    "course": "Cave",
    "category": "main",
    "number": "60",
    "battleReady": true,
    "types": [
      "Water"
    ],
    "subtype": "Water",
    "hp": 150,
    "retreat": 2,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "stage": "Stage 1",
    "attacks": [
      {
        "name": "Frozen Majesty",
        "cost": "WWW",
        "damage": 90,
        "damageText": "90+",
        "text": "If this Pokémon evolved from Articuno’s Egg using Frozen Melody, this attack does 60 more damage, and your opponent’s Active Pokémon is now Paralyzed.",
        "effect": {
          "type": "snap99FrozenMajesty"
        }
      }
    ],
    "abilities": [
      {
        "name": "Legend Call",
        "text": "You may play this Pokémon from your hand onto your Bench without evolving it. You may also put this Pokémon into play as if it were a Basic Pokémon during setup.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "evolvesFrom": "Articuno's Egg",
    "legendCall": true,
    "printedNumber": "60"
  },
  {
    "id": "SNAP99-delta-5",
    "artKey": "delta-5",
    "name": "Balloon Pikachu δ",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "category": "delta",
    "course": "Cave",
    "species": "Pikachu",
    "deltaSpecies": true,
    "number": "61",
    "battleReady": true,
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "hp": 90,
    "retreat": 0,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Balloon Drop",
        "cost": "CC",
        "damage": 0,
        "damageText": null,
        "text": "This attack does 50 damage to 1 of your opponent’s Pokémon. (Don’t apply Weakness and Resistance for Benched Pokémon.)",
        "effect": {
          "type": "selectedDamage",
          "target": "opponentPokemon",
          "amount": 50
        }
      }
    ],
    "abilities": [
      {
        "name": "Delightful Floating",
        "text": "Prevent all damage done to this Pokémon by attacks from your opponent’s Fighting Pokémon.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "61"
  },
  {
    "id": "SNAP99-delta-6",
    "artKey": "delta-6",
    "name": "Flying Pikachu δ",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "category": "delta",
    "course": "Cave",
    "species": "Pikachu",
    "deltaSpecies": true,
    "number": "62",
    "battleReady": true,
    "types": [
      "Water"
    ],
    "subtype": "Water",
    "hp": 90,
    "retreat": 0,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Dive Bomb",
        "cost": "C",
        "damage": 20,
        "damageText": null,
        "text": "You may discard an Energy from this Pokémon or, through Frozen Friend, your Benched Articuno. If you do, your opponent’s Active Pokémon is now Paralyzed.",
        "effect": {
          "type": "snap99DiveBomb"
        }
      },
      {
        "name": "Jet Blast",
        "cost": "W",
        "damage": 0,
        "damageText": "20×",
        "text": "Flip a coin for each Energy attached to this Pokémon, including Energy available through Frozen Friend. For each heads, choose 1 of your opponent’s Pokémon and do 20 damage to it.",
        "effect": {
          "type": "snap99JetBlast"
        }
      }
    ],
    "abilities": [
      {
        "name": "Frozen Friend",
        "text": "This Pokémon may use Energy attached to your Benched Articuno as if that Energy were attached to this Pokémon when using its attacks.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "62"
  },
  {
    "id": "SNAP99-007",
    "artKey": "007",
    "name": "Squirtle",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 7,
    "course": "Valley",
    "category": "main",
    "number": "63",
    "battleReady": true,
    "types": [
      "Water"
    ],
    "subtype": "Water",
    "hp": 60,
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Withdraw",
        "cost": "W",
        "damage": 0,
        "damageText": null,
        "text": "Flip a coin. If heads, prevent all attack damage to this Pokémon during your opponent’s next turn.",
        "effect": {
          "type": "coinFlip",
          "heads": {
            "type": "preventDamage",
            "target": "self",
            "duration": "opponentTurn"
          },
          "tails": {
            "type": "noop"
          }
        }
      },
      {
        "name": "Shell Smash",
        "cost": "WW",
        "damage": 40,
        "damageText": "40",
        "text": "If this Pokémon used Withdraw during your last turn, your opponent switches their Active Pokémon with 1 of their Benched Pokémon.",
        "effect": {
          "type": "snap99ShellSmash"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "63"
  },
  {
    "id": "SNAP99-027",
    "artKey": "027",
    "name": "Sandshrew",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 27,
    "course": "Valley",
    "category": "main",
    "number": "64",
    "battleReady": true,
    "types": [
      "Fighting"
    ],
    "subtype": "Fighting",
    "hp": 60,
    "retreat": 1,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Magnitude",
        "cost": "FF",
        "damage": 30,
        "damageText": "30+",
        "text": "This attack does 20 more damage for each other Pokémon in play (both yours and your opponent’s) that has Subterranean Hole. This attack also does 10 damage to each of those Pokémon. This additional damage isn’t prevented by Subterranean Hole.",
        "effect": {
          "type": "snap99UndergroundAttack",
          "amount": 20,
          "collateral": true
        }
      }
    ],
    "abilities": [
      {
        "name": "Subterranean Hole",
        "text": "As long as this Pokémon is on your Bench, prevent all damage done to this Pokémon.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "64"
  },
  {
    "id": "SNAP99-028",
    "artKey": "028",
    "name": "Sandslash",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "dex": 28,
    "course": "Valley",
    "category": "main",
    "number": "65",
    "battleReady": true,
    "types": [
      "Fighting"
    ],
    "subtype": "Fighting",
    "hp": 120,
    "retreat": 2,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Stage 1",
    "attacks": [
      {
        "name": "Earthquake",
        "cost": "FFF",
        "damage": 60,
        "damageText": "60+",
        "text": "This attack does 30 more damage for each other Pokémon in play (both yours and your opponent’s) that has Subterranean Hole.",
        "effect": {
          "type": "snap99UndergroundAttack",
          "amount": 30
        }
      }
    ],
    "abilities": [
      {
        "name": "Subterranean Hole",
        "text": "As long as this Pokémon is on your Bench, prevent all damage done to this Pokémon.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "evolvesFrom": "Sandshrew",
    "printedNumber": "65"
  },
  {
    "id": "SNAP99-056",
    "artKey": "056",
    "name": "Mankey",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 56,
    "course": "Valley",
    "category": "main",
    "number": "66",
    "battleReady": true,
    "types": [
      "Fighting"
    ],
    "subtype": "Fighting",
    "hp": 70,
    "retreat": 1,
    "weakness": "Psychic",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Rage",
        "cost": "F",
        "damage": 10,
        "damageText": "10+",
        "text": "This attack does 10 more damage for each damage counter on this Pokémon.",
        "effect": {
          "type": "damageFromDamage",
          "source": "self",
          "amount": 1
        }
      },
      {
        "name": "Punch Away",
        "cost": "FFF",
        "damage": 30,
        "damageText": "30",
        "text": "Damage from this attack can’t be prevented. Switch out your opponent’s Active Pokémon to the Bench. (Your opponent chooses the new Active Pokémon.)",
        "effect": {
          "type": "snap99Unpreventable",
          "switch": true
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "66"
  },
  {
    "id": "SNAP99-074",
    "artKey": "074",
    "name": "Geodude",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 74,
    "course": "Valley",
    "category": "main",
    "number": "67",
    "battleReady": true,
    "types": [
      "Fighting"
    ],
    "subtype": "Fighting",
    "hp": 80,
    "retreat": 2,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Rock Throw",
        "cost": "F",
        "damage": 20,
        "damageText": "20",
        "text": "",
        "effect": {
          "type": "noop"
        }
      },
      {
        "name": "Boulder Crush",
        "cost": "FF",
        "damage": 40,
        "damageText": "40",
        "text": "This attack also does 10 damage to each Benched Pokémon (both yours and your opponent’s). Damage from this attack can’t be prevented.",
        "effect": {
          "type": "snap99Unpreventable",
          "bench": true
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "67"
  },
  {
    "id": "SNAP99-075",
    "artKey": "075",
    "name": "Graveler",
    "kind": "pokemon",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "dex": 75,
    "course": "Valley",
    "category": "main",
    "number": "68",
    "battleReady": true,
    "types": [
      "Fighting"
    ],
    "subtype": "Fighting",
    "hp": 130,
    "retreat": 3,
    "weakness": "Grass",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Stage 1",
    "attacks": [
      {
        "name": "Rock Concert",
        "cost": "FFF",
        "damage": 40,
        "damageText": "40+",
        "text": "If you played a Poké Flute card from your hand during this turn, this attack does 40 more damage for each Graveler on your Bench.",
        "effect": {
          "type": "benchCountDamage",
          "side": "self",
          "amount": 40,
          "filter": {
            "name": "Graveler"
          },
          "condition": {
            "type": "snap99TrainerPlayed",
            "cardId": "SNAP99-flute"
          }
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "evolvesFrom": "Geodude",
    "printedNumber": "68"
  },
  {
    "id": "SNAP99-118",
    "artKey": "118",
    "name": "Goldeen",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 118,
    "course": "Valley",
    "category": "main",
    "number": "69",
    "battleReady": true,
    "types": [
      "Water"
    ],
    "subtype": "Water",
    "hp": 40,
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Graceful Leap",
        "cost": "W",
        "damage": 0,
        "damageText": null,
        "text": "Discard a card from your hand. If you do, draw 2 cards.",
        "effect": {
          "type": "snap99GracefulLeap"
        }
      },
      {
        "name": "Water Splash",
        "cost": "WW",
        "damage": 30,
        "damageText": "30",
        "text": "",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "69"
  },
  {
    "id": "SNAP99-120",
    "artKey": "120",
    "name": "Staryu",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 120,
    "course": "Valley",
    "category": "main",
    "number": "70",
    "battleReady": true,
    "types": [
      "Water"
    ],
    "subtype": "Water",
    "hp": 60,
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Revolving Confusion",
        "cost": "C",
        "damage": 0,
        "damageText": null,
        "text": "Flip a coin for each Staryu you have in play. If any are heads, your opponent’s Active Pokémon is now Confused and prevent all attack damage to this Pokémon during your opponent’s next turn.",
        "effect": {
          "type": "snap99Revolving"
        }
      }
    ],
    "abilities": [
      {
        "name": "Whirlpool Dive",
        "type": "activated",
        "oncePerTurn": true,
        "text": "Once during your turn, if Whirlpool is in play, you may evolve this Pokémon with a Starmie from your hand. If you do, attach a Basic Water Energy from your discard pile to that Pokémon. Normal evolution timing applies.",
        "effect": {
          "type": "snap99WhirlpoolDive"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "70"
  },
  {
    "id": "SNAP99-121",
    "artKey": "121",
    "name": "Starmie",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "dex": 121,
    "course": "Valley",
    "category": "main",
    "number": "71",
    "battleReady": true,
    "types": [
      "Water"
    ],
    "subtype": "Water",
    "hp": 120,
    "retreat": 0,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Stage 1",
    "attacks": [
      {
        "name": "Rainbow Gem",
        "cost": "PPW",
        "damage": 50,
        "damageText": "50",
        "text": "This attack’s damage isn’t affected by Weakness or Resistance.",
        "effect": {
          "type": "damageRule",
          "ignoreWeakness": true,
          "ignoreResistance": true
        }
      },
      {
        "name": "Rapid Spin",
        "cost": "WWW",
        "damage": 50,
        "damageText": "50+",
        "text": "This attack does 30 more damage for each Starmie on your Bench.",
        "effect": {
          "type": "benchCountDamage",
          "side": "self",
          "amount": 30,
          "filter": {
            "name": "Starmie"
          }
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "evolvesFrom": "Staryu",
    "printedNumber": "71"
  },
  {
    "id": "SNAP99-129",
    "artKey": "129",
    "name": "Magikarp",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 129,
    "course": "Valley",
    "category": "main",
    "number": "72",
    "battleReady": true,
    "types": [
      "Water"
    ],
    "subtype": "Water",
    "hp": 30,
    "retreat": 1,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Upstream Leap",
        "cost": "W",
        "damage": 0,
        "damageText": null,
        "text": "If Waterfall is in play, heal all damage from this Pokémon. Search your deck for a Gyarados that evolves from this Pokémon and evolve it. If you do, attach one Basic Water Energy from your deck for each 10 damage healed. Otherwise, if Waterfall isn’t in play, do 10 damage to your opponent’s Active Pokémon and 10 damage to this Pokémon.",
        "effect": {
          "type": "snap99Upstream"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "72"
  },
  {
    "id": "SNAP99-130",
    "artKey": "130",
    "name": "Gyarados",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "dex": 130,
    "course": "Valley",
    "category": "main",
    "number": "73",
    "battleReady": true,
    "types": [
      "Water"
    ],
    "subtype": "Water",
    "hp": 200,
    "retreat": 4,
    "weakness": "Lightning",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Stage 1",
    "attacks": [
      {
        "name": "Dragon Spit",
        "cost": "WW",
        "damage": 60,
        "damageText": "60",
        "text": "Discard a Water Energy from this Pokémon.",
        "effect": {
          "type": "discardEnergyCard",
          "target": "self",
          "amount": 1,
          "energyType": "Water",
          "strictEnergyType": true
        }
      },
      {
        "name": "Furious Rage",
        "cost": "WWWW",
        "damage": 120,
        "damageText": "120+",
        "text": "If this Pokémon evolved from Magikarp with Upstream Leap during your last turn, this attack does 80 more damage.",
        "effect": {
          "type": "snap99FuriousRage"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "evolvesFrom": "Magikarp",
    "printedNumber": "73"
  },
  {
    "id": "SNAP99-147",
    "artKey": "147",
    "name": "Dratini",
    "kind": "pokemon",
    "rarity": "Common",
    "designStatus": "specified",
    "dex": 147,
    "course": "Valley",
    "category": "main",
    "number": "74",
    "battleReady": true,
    "types": [
      "Dragon"
    ],
    "subtype": "Dragon",
    "hp": 60,
    "retreat": 1,
    "weakness": "Fairy",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Aquatic Flip",
        "cost": "W",
        "damage": 20,
        "damageText": "20",
        "text": "You may switch this Pokémon with 1 of your Benched Pokémon.",
        "effect": {
          "type": "snap99ShadowSlash"
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "74"
  },
  {
    "id": "SNAP99-149",
    "artKey": "149",
    "name": "Dragonite",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "dex": 149,
    "course": "Valley",
    "category": "main",
    "number": "75",
    "battleReady": true,
    "types": [
      "Dragon"
    ],
    "subtype": "Dragon",
    "hp": 200,
    "retreat": 3,
    "weakness": "Fairy",
    "weaknessValue": "×2",
    "resistance": null,
    "resistanceValue": null,
    "stage": "Basic",
    "attacks": [
      {
        "name": "Victorious Emerge",
        "cost": "CCC",
        "damage": 140,
        "damageText": "140",
        "text": "If Whirlpool is in play and your opponent’s Active Pokémon is Knocked Out by damage from this attack, take 1 more Prize card. Discard all Energy from this Pokémon.",
        "effect": {
          "type": "snap99VictoriousEmerge"
        }
      },
      {
        "name": "Soar Above",
        "cost": "CCC",
        "damage": 80,
        "damageText": "80",
        "text": "Flip a coin. If heads, during your opponent’s next turn, prevent all damage done to this Pokémon by attacks.",
        "effect": {
          "type": "coinFlip",
          "heads": {
            "type": "preventDamage",
            "target": "self",
            "duration": "opponentTurn"
          },
          "tails": {
            "type": "noop"
          }
        }
      }
    ],
    "abilities": [
      {
        "name": "Whirlpool Dweller",
        "text": "If Whirlpool isn’t in play, this Pokémon’s attacks cost [C][C] more.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "printedNumber": "75"
  },
  {
    "id": "SNAP99-151",
    "artKey": "151",
    "name": "Mew",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "dex": 151,
    "course": "Rainbow Cloud",
    "category": "main",
    "number": "76",
    "types": [
      "Psychic"
    ],
    "subtype": "Psychic",
    "hp": 110,
    "retreat": 0,
    "weakness": "Darkness",
    "weaknessValue": "×2",
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "stage": "Basic",
    "attacks": [
      {
        "name": "Lost Bubble",
        "cost": "PP",
        "damage": 0,
        "damageText": null,
        "text": "Flip a coin. If heads, restore this Pokémon’s Psychic Bubble.",
        "effect": {
          "type": "snap99LostBubble"
        }
      },
      {
        "name": "Shield Launch",
        "cost": "PPP",
        "damage": 120,
        "damageText": "120",
        "text": "You can use this attack only if this Pokémon has its Psychic Bubble. Break the bubble.",
        "effect": {
          "type": "snap99ShieldLaunch"
        }
      }
    ],
    "abilities": [
      {
        "name": "Psychic Bubble",
        "text": "When this Pokémon enters play, it has a psychic bubble. Prevent the damage from the first opposing attack that would damage this Pokémon, then break the bubble and do 40 damage to the attacking Pokémon.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true,
    "printedNumber": "76"
  },
  {
    "id": "SNAP99-shielded-mew",
    "artKey": "shielded-mew",
    "name": "? Shielded Mew ?",
    "species": "Mew",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "course": "Rainbow Cloud",
    "category": "mystery",
    "number": "77",
    "printedNumber": "77",
    "types": [
      "Psychic"
    ],
    "subtype": "Psychic",
    "hp": 110,
    "retreat": 1,
    "weakness": null,
    "weaknessValue": null,
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "stage": "Basic",
    "attacks": [
      {
        "name": "Teleport",
        "cost": "",
        "damage": 0,
        "damageText": null,
        "text": "Switch this Pokémon with 1 of your Benched Pokémon.",
        "effect": {
          "type": "switch",
          "side": "self"
        }
      },
      {
        "name": "Psychic Barrier",
        "cost": "P",
        "damage": 0,
        "damageText": null,
        "text": "Flip a coin. If heads, during your opponent’s next turn, prevent all damage done to this Pokémon by attacks.",
        "effect": {
          "type": "coinFlip",
          "heads": {
            "type": "preventDamage",
            "target": "self",
            "duration": "opponentTurn",
            "preventEffects": false
          }
        }
      }
    ],
    "abilities": [
      {
        "name": "Psychic Disruption",
        "text": "Whenever this Pokémon is attacked by your opponent’s Pokémon, discard an Energy from the attacking Pokémon after that attack is resolved, even if this Pokémon is Knocked Out.",
        "type": "passive",
        "effect": {
          "type": "noop"
        }
      }
    ],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true
  },
  {
    "id": "SNAP99-radiant-mew",
    "artKey": "radiant-mew",
    "name": "? Radiant Mew ?",
    "species": "Mew",
    "kind": "pokemon",
    "rarity": "Rare",
    "designStatus": "specified",
    "course": "Rainbow Cloud",
    "category": "mystery",
    "number": "78",
    "printedNumber": "78",
    "types": [
      "Psychic"
    ],
    "subtype": "Psychic",
    "hp": 110,
    "retreat": 1,
    "weakness": null,
    "weaknessValue": null,
    "resistance": "Fighting",
    "resistanceValue": "-30",
    "stage": "Basic",
    "attacks": [
      {
        "name": "Teleport",
        "cost": "",
        "damage": 0,
        "damageText": null,
        "text": "Switch this Pokémon with 1 of your Benched Pokémon.",
        "effect": {
          "type": "switch",
          "side": "self"
        }
      },
      {
        "name": "Psychic Scatter",
        "cost": "PP",
        "damage": 0,
        "damageText": null,
        "text": "Put 5 damage counters on your opponent’s Pokémon in any way you like.",
        "effect": {
          "type": "snap99LightningFast",
          "remaining": 5
        }
      }
    ],
    "abilities": [],
    "points": 1,
    "prizeCards": 1,
    "ruleBox": false,
    "battleReady": true
  },
  {
    "id": "SNAP99-egg-zapdos",
    "artKey": "egg-zapdos",
    "name": "Zapdos's Egg",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "egg",
    "course": "Tunnel",
    "number": "79",
    "battleReady": true,
    "trainerType": "Item",
    "hp": 40,
    "stage": "Basic",
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "retreat": 0,
    "attacks": [],
    "abilities": [],
    "text": "Play this card as a 40 HP Colorless Pokémon. It cannot retreat or be used during setup. No Prize is taken when it is Knocked Out. Thunderstorm: When this Egg evolves into Zapdos, do 40 damage to each of your opponent’s Pokémon.",
    "effect": {
      "type": "playFossil",
      "hp": 40,
      "subtype": "Colorless",
      "canRetreat": false,
      "noPrize": true,
      "countsAsKnockout": false,
      "statusImmune": true,
      "discardable": true
    },
    "printedNumber": "79"
  },
  {
    "id": "SNAP99-egg-moltres",
    "artKey": "egg-moltres",
    "name": "Moltres's Egg",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "egg",
    "course": "Volcano",
    "number": "80",
    "battleReady": true,
    "trainerType": "Item",
    "hp": 40,
    "stage": "Basic",
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "retreat": 0,
    "attacks": [],
    "abilities": [],
    "text": "Play this card as a 40 HP Colorless Pokémon. It cannot retreat or be used during setup. No Prize is taken when it is Knocked Out. Searing Heat: When this Egg evolves into Moltres, discard all Energy except Fire Energy and all other attached cards from each of your opponent’s Pokémon.",
    "effect": {
      "type": "playFossil",
      "hp": 40,
      "subtype": "Colorless",
      "canRetreat": false,
      "noPrize": true,
      "countsAsKnockout": false,
      "statusImmune": true,
      "discardable": true
    },
    "printedNumber": "80"
  },
  {
    "id": "SNAP99-egg-articuno",
    "artKey": "egg-articuno",
    "name": "Articuno's Egg",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "egg",
    "course": "Cave",
    "number": "81",
    "battleReady": true,
    "trainerType": "Item",
    "hp": 40,
    "stage": "Basic",
    "types": [
      "Colorless"
    ],
    "subtype": "Colorless",
    "retreat": 0,
    "attacks": [],
    "abilities": [],
    "effect": {
      "type": "playFossil",
      "hp": 40,
      "subtype": "Colorless",
      "canRetreat": false,
      "noPrize": true,
      "countsAsKnockout": false,
      "statusImmune": true,
      "discardable": true
    },
    "text": "Play this card as a 40 HP Colorless Pokémon. It cannot retreat or be used during setup. No Prize is taken when it is Knocked Out. Freeze Burn: When this Egg evolves into Articuno, your opponent’s Active Pokémon becomes Paralyzed and Burned. At the end of that Pokémon’s owner’s turn during Pokémon Checkup, flip 2 coins. If both are heads, it recovers from Paralysis.",
    "printedNumber": "81"
  },
  {
    "id": "SNAP99-food",
    "artKey": "food",
    "name": "Pokémon Food",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Item",
    "number": "82",
    "battleReady": true,
    "printedRules": "Heal 20 damage from 1 of your Pokémon.",
    "effect": {
      "type": "heal",
      "target": "selfPokemon",
      "amount": 20
    },
    "printedNumber": "82"
  },
  {
    "id": "SNAP99-pester",
    "artKey": "pester",
    "name": "Pester Ball",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Item",
    "number": "83",
    "battleReady": true,
    "printedRules": "Discard an Energy from your opponent's Active Pokémon. Then, your opponent switches their Active Pokémon with 1 of their Benched Pokémon.",
    "effect": {
      "type": "snap99PesterBall"
    },
    "implementationNote": "Resolve as much as possible: the switch is not conditional on discarding Energy (provisional interpretation).",
    "printedNumber": "83"
  },
  {
    "id": "SNAP99-flute",
    "artKey": "flute",
    "name": "Poké Flute",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Item",
    "printedRules": "Your Active Pokémon recovers from all Special Conditions. You may play this card even if your Active Pokémon has no Special Conditions.",
    "number": "84",
    "battleReady": true,
    "effect": {
      "type": "removeStatus",
      "target": "selfActive"
    },
    "printedNumber": "84"
  },
  {
    "id": "SNAP99-dash",
    "artKey": "dash",
    "name": "Dash Engine",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Item",
    "number": "85",
    "printedRules": "You can use this card only on the first turn of the game if you are going first. Your Active Pokémon can attack this turn.",
    "implementationNote": "First player, first game turn only; grants Active attack permission without overriding other costs and restrictions.",
    "battleReady": true,
    "text": "You can use this card only on the first turn of the game if you are going first. Your Active Pokémon can attack this turn.",
    "effect": {
      "type": "snap99Dash"
    },
    "printedNumber": "85"
  },
  {
    "id": "SNAP99-zero-one",
    "artKey": "zero-one",
    "name": "ZERO-ONE",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Item",
    "number": "86",
    "battleReady": true,
    "printedRules": "Look at the top 5 cards of your deck and put them back in any order.",
    "text": "Look at the top 5 cards of your deck and put them back in any order.",
    "effect": {
      "type": "reorderTop",
      "count": 5
    },
    "implementationNote": "Provisional Item classification; effect based on recovered design summary.",
    "printedNumber": "86"
  },
  {
    "id": "SNAP99-camera",
    "artKey": "camera",
    "name": "Snap Camera",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Item",
    "number": "87",
    "battleReady": true,
    "printedRules": "Choose 1 of your Pokémon in play. Search your deck for a Pokémon with the same name as that Pokémon, reveal it, and put it into your hand. Then, shuffle your deck.",
    "text": "Choose 1 of your Pokémon in play. Search your deck for a Pokémon with the same name as that Pokémon, reveal it, and put it into your hand. Then, shuffle your deck.",
    "effect": {
      "type": "snap99Camera"
    },
    "maxDeckCopies": 1,
    "printedNumber": "87"
  },
  {
    "id": "SNAP99-album",
    "artKey": "album",
    "name": "Pokémon Album",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Item",
    "number": "88",
    "battleReady": true,
    "printedRules": "Shuffle up to 3 Pokémon with different names from your discard pile into your deck.",
    "text": "Shuffle up to 3 Pokémon with different names from your discard pile into your deck.",
    "effect": {
      "type": "snap99Album"
    },
    "maxDeckCopies": 1,
    "printedNumber": "88"
  },
  {
    "id": "SNAP99-goal",
    "artKey": "goal",
    "name": "Goal Gate",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Item",
    "number": "89",
    "battleReady": true,
    "printedRules": "Put a Trainer card from your discard pile into your hand.",
    "text": "Put a Trainer card from your discard pile into your hand.",
    "effect": {
      "type": "searchChosen",
      "source": "discard",
      "amount": 1,
      "filter": {
        "kind": "trainer"
      },
      "excludePlayedTrainer": true
    },
    "implementationNote": "Provisional Item classification; effect based on recovered design summary.",
    "printedNumber": "89"
  },
  {
    "id": "SNAP99-koffing-torment",
    "artKey": "koffing-torment",
    "name": "Koffing's Torment",
    "kind": "trainer",
    "rarity": "Uncommon",
    "category": "equipment",
    "course": "Cave",
    "number": "90",
    "trainerType": "Item",
    "designStatus": "specified",
    "battleReady": true,
    "text": "You can use this card only if you discard another card from your hand. Switch your Active Pokémon with 1 of your Benched Pokémon. If you do, your opponent switches their Active Pokémon with 1 of their Benched Pokémon.",
    "implementationNote": "Implemented with chosen hand discard and both owners choosing their replacements.",
    "effect": {
      "type": "snap99Torment"
    },
    "printedNumber": "90"
  },
  {
    "id": "SNAP99-fighting-magmar",
    "artKey": "fighting-magmar",
    "name": "Fighting Magmar",
    "kind": "trainer",
    "rarity": "Rare",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Item",
    "number": "91",
    "battleReady": true,
    "text": "==You can’t have more than 1 Fighting Magmar in your deck.==\n\nChoose 1 of your Benched Pokémon and 1 of your opponent’s Benched Pokémon. Your chosen Pokémon uses 1 of its attacks against your opponent’s chosen Pokémon as if both Pokémon were in the Active Spot. __(Neither Pokémon changes its position.)__ You must have the necessary Energy to use that attack. Your turn ends after that attack is resolved.",
    "effect": {
      "type": "snap99FightingMagmar"
    },
    "maxDeckCopies": 1,
    "implementationNote": "Uses a temporary attack-only positional projection; the ordinary attack resolver, choices and Energy payments run before returning to real positions and resolving Knock Outs. Explicit repeat-attack effects are excluded in this playtest.",
    "printedRules": "==You can’t have more than 1 Fighting Magmar in your deck.==\n\nChoose 1 of your Benched Pokémon and 1 of your opponent’s Benched Pokémon. Your chosen Pokémon uses 1 of its attacks against your opponent’s chosen Pokémon as if both Pokémon were in the Active Spot. __(Neither Pokémon changes its position.)__ You must have the necessary Energy to use that attack. Your turn ends after that attack is resolved.",
    "printedNumber": "91"
  },
  {
    "id": "SNAP99-magnemite-monitor",
    "artKey": "magnemite-monitor",
    "name": "Magnemite Monitor",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Item",
    "number": "92",
    "printedNumber": "92",
    "battleReady": true,
    "text": "Search your deck for a Trainer card or a Basic Pokémon, reveal it, and put it into your hand. Then, shuffle your deck.",
    "effect": {
      "type": "searchChosen",
      "source": "deck",
      "amount": 1,
      "filter": {
        "anyOf": [
          {
            "kind": "trainer"
          },
          {
            "kind": "pokemon",
            "stage": "Basic"
          }
        ]
      },
      "optional": true,
      "snap99Reveal": true,
      "snap99PrintedSearch": true,
      "forcePhysical": true
    }
  },
  {
    "id": "SNAP99-pikachu-monitor",
    "artKey": "pikachu-monitor",
    "name": "Pikachu Monitor",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Item",
    "number": "93",
    "printedNumber": "93",
    "battleReady": true,
    "text": "Search your deck for a Basic Pokémon or an Evolution Pokémon, reveal it, and put it into your hand. Then, shuffle your deck.",
    "effect": {
      "type": "searchChosen",
      "source": "deck",
      "amount": 1,
      "filter": {
        "kind": "pokemon",
        "stage": [
          "Basic",
          "Stage 1",
          "Stage 2",
          "BREAK",
          "VMAX",
          "VSTAR"
        ]
      },
      "optional": true,
      "snap99Reveal": true,
      "snap99PrintedSearch": true,
      "forcePhysical": true
    }
  },
  {
    "id": "SNAP99-ancient-engraving",
    "artKey": "ancient-engraving",
    "name": "Ancient Engraving",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Item",
    "number": "94",
    "printedNumber": "94",
    "battleReady": true,
    "text": "Search your deck for a Zapdos’s Egg, Moltres’s Egg, or Articuno’s Egg card, reveal it, and put it into your hand. Then, shuffle your deck.",
    "effect": {
      "type": "searchChosen",
      "source": "deck",
      "amount": 1,
      "filter": {
        "kind": "trainer",
        "name": [
          "Zapdos's Egg",
          "Moltres's Egg",
          "Articuno's Egg"
        ]
      },
      "optional": true,
      "snap99Reveal": true,
      "snap99PrintedSearch": true,
      "forcePhysical": true
    }
  },
  {
    "id": "SNAP99-shellder-sign",
    "artKey": "shellder-sign",
    "name": "Shellder Sign",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Item",
    "number": "95",
    "printedNumber": "95",
    "battleReady": true,
    "text": "Put a Basic Pokémon from your discard pile into your hand.",
    "effect": {
      "type": "searchChosen",
      "source": "discard",
      "amount": 1,
      "filter": {
        "kind": "pokemon",
        "stage": "Basic"
      }
    }
  },
  {
    "id": "SNAP99-hidden-passage-1",
    "artKey": "hidden-passage-1",
    "name": "Hidden Passage",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Item",
    "number": "96",
    "printedNumber": "96",
    "battleReady": true,
    "text": "Search your deck for a Stadium card, reveal it, and put it into your hand. Then, shuffle your deck.",
    "effect": {
      "type": "searchChosen",
      "source": "deck",
      "amount": 1,
      "filter": {
        "kind": "trainer",
        "trainerType": "Stadium"
      },
      "optional": true,
      "snap99Reveal": true,
      "snap99PrintedSearch": true,
      "forcePhysical": true
    }
  },
  {
    "id": "SNAP99-hidden-passage-2",
    "artKey": "hidden-passage-2",
    "name": "Hidden Passage",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Item",
    "number": "97",
    "printedNumber": "97",
    "battleReady": true,
    "text": "Search your deck for a Stadium card, reveal it, and put it into your hand. Then, shuffle your deck.",
    "effect": {
      "type": "searchChosen",
      "source": "deck",
      "amount": 1,
      "filter": {
        "kind": "trainer",
        "trainerType": "Stadium"
      },
      "optional": true,
      "snap99Reveal": true,
      "snap99PrintedSearch": true,
      "forcePhysical": true
    }
  },
  {
    "id": "SNAP99-hidden-passage-3",
    "artKey": "hidden-passage-3",
    "name": "Hidden Passage",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Item",
    "number": "98",
    "printedNumber": "98",
    "battleReady": true,
    "text": "Search your deck for a Stadium card, reveal it, and put it into your hand. Then, shuffle your deck.",
    "effect": {
      "type": "searchChosen",
      "source": "deck",
      "amount": 1,
      "filter": {
        "kind": "trainer",
        "trainerType": "Stadium"
      },
      "optional": true,
      "snap99Reveal": true,
      "snap99PrintedSearch": true,
      "forcePhysical": true
    }
  },
  {
    "id": "SNAP99-oaks-getaway",
    "artKey": "oaks-getaway",
    "name": "Oak’s Getaway",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Item",
    "number": "99",
    "printedNumber": "99",
    "battleReady": true,
    "text": "You can use this card only if you have at least 1 Benched Pokémon.\n\nShuffle 1 of your Pokémon and all cards attached to it into your deck.",
    "effect": {
      "type": "shuffleIntoDeck",
      "target": "selfPokemon",
      "includeAttached": true,
      "snap99OaksGetaway": true
    }
  },
  {
    "id": "SNAP99-sign-1",
    "artKey": "sign-1",
    "name": "Kingler Rock",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "sign",
    "course": "Beach",
    "trainerType": "Stadium",
    "number": "100",
    "battleReady": true,
    "text": "Attacks used by Water Pokémon (both yours and your opponent’s) cost 1 Colorless Energy less.",
    "effect": {
      "type": "noop"
    },
    "printedNumber": "100"
  },
  {
    "id": "SNAP99-sign-2",
    "artKey": "sign-2",
    "name": "Pinsir Shadow",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "sign",
    "course": "Tunnel",
    "trainerType": "Stadium",
    "number": "101",
    "battleReady": true,
    "text": "Once during each player’s turn, that player may attach a Basic Lightning Energy card from their discard pile to their Active Pokémon. If they do, that Pokémon’s attacks do 10 more damage to the opponent’s Active Pokémon during that turn (before applying Weakness and Resistance).",
    "effect": {
      "type": "stadiumAction",
      "effect": {
        "type": "snap99Pinsir"
      }
    },
    "printedNumber": "101"
  },
  {
    "id": "SNAP99-sign-3",
    "artKey": "sign-3",
    "name": "Koffing Smoke",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "sign",
    "course": "Volcano",
    "trainerType": "Stadium",
    "number": "102",
    "battleReady": true,
    "text": "Whenever either player’s Pokémon attacks with Fire Energy attached, flip a coin. If heads, the opponent’s Active Pokémon is Burned and Poisoned.",
    "effect": {
      "type": "noop"
    },
    "printedNumber": "102"
  },
  {
    "id": "SNAP99-sign-4",
    "artKey": "sign-4",
    "name": "Cubone Tree",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "sign",
    "course": "River",
    "trainerType": "Stadium",
    "number": "103",
    "battleReady": true,
    "text": "The first time during each player’s turn that a Grass Energy card would be discarded from that player’s Pokémon, that player puts that Energy card into their hand instead of the discard pile. If multiple Grass Energy cards would be discarded at the same time, that player chooses one of them.",
    "effect": {
      "type": "noop"
    },
    "implementationNote": "Playable development release; rare nested legacy sequences may recover in handler order.",
    "printedNumber": "103"
  },
  {
    "id": "SNAP99-sign-5",
    "artKey": "sign-5",
    "name": "Mewtwo Constellation",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "sign",
    "course": "Cave",
    "trainerType": "Stadium",
    "number": "104",
    "battleReady": true,
    "text": "For Weakness and Resistance, attacks by Psychic Pokémon also count as Fighting-type attacks.",
    "effect": {
      "type": "noop"
    },
    "printedNumber": "104"
  },
  {
    "id": "SNAP99-sign-6",
    "artKey": "sign-6",
    "name": "Mt. Dugtrio",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "sign",
    "course": "Valley",
    "trainerType": "Stadium",
    "number": "105",
    "battleReady": true,
    "text": "Fighting Pokémon (both yours and your opponent’s) take 20 less damage from attacks used by the opponent’s Active Pokémon (after applying Weakness and Resistance).",
    "effect": {
      "type": "noop"
    },
    "printedNumber": "105"
  },
  {
    "id": "SNAP99-lab",
    "artKey": "lab",
    "name": "Professor Oak's Laboratory",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "environment",
    "trainerType": "Stadium",
    "printedRules": "Once during each player’s turn, that player may search their deck for a Pokémon, reveal it, and put it into their hand. If that player played a Professor Oak Trainer card from their hand during this turn, they may search for up to 2 Pokémon instead. Then, that player shuffles their deck.",
    "number": "106",
    "battleReady": true,
    "effect": {
      "type": "stadiumAction",
      "effect": {
        "type": "snap99Lab"
      }
    },
    "printedNumber": "106"
  },
  {
    "id": "SNAP99-whirlpool",
    "artKey": "whirlpool",
    "name": "Whirlpool",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "environment",
    "trainerType": "Stadium",
    "printedRules": "Once during each player’s turn, that player may shuffle a Water Pokémon or a Basic Water Energy card from their discard pile into their deck.",
    "number": "107",
    "battleReady": true,
    "effect": {
      "type": "stadiumAction",
      "effect": {
        "type": "snap99Whirlpool"
      }
    },
    "printedNumber": "107"
  },
  {
    "id": "SNAP99-lava",
    "artKey": "lava",
    "name": "Lava Pool",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "environment",
    "trainerType": "Stadium",
    "printedRules": "Whenever either player’s Pokémon moves into the Active Spot, if that Pokémon is not a Fire Pokémon, it is now Burned.",
    "number": "108",
    "battleReady": true,
    "effect": {
      "type": "noop"
    },
    "printedNumber": "108"
  },
  {
    "id": "SNAP99-waterfall",
    "artKey": "waterfall",
    "name": "Waterfall",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "environment",
    "trainerType": "Stadium",
    "printedRules": "Whenever either player’s Water Pokémon moves from their Bench into the Active Spot, that player may search their deck for a Basic Water Energy card, reveal it, and put it into their hand. Then, that player shuffles their deck.",
    "number": "109",
    "battleReady": true,
    "text": "Whenever either player’s Water Pokémon moves from their Bench into the Active Spot, that player may search their deck for a Basic Water Energy card, reveal it, and put it into their hand. Then, that player shuffles their deck.",
    "effect": {
      "type": "triggeredEffect",
      "event": "snap99WaterfallEntry",
      "effect": {
        "type": "searchChosen",
        "source": "deck",
        "amount": 1,
        "filter": {
          "kind": "energy",
          "basicEnergy": true,
          "subtype": "Water"
        },
        "optional": true
      }
    },
    "printedNumber": "109"
  },
  {
    "id": "SNAP99-fallen-logs",
    "artKey": "fallen-logs",
    "name": "Fallen Logs",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Stadium",
    "number": "110",
    "battleReady": true,
    "text": "Prevent all effects of attacks used by either player done to their opponent’s Active Pokémon, except damage.",
    "effect": {
      "type": "noop"
    },
    "printedNumber": "110"
  },
  {
    "id": "SNAP99-reflecting-pool",
    "artKey": "reflecting-pool",
    "name": "Reflecting Pool",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Stadium",
    "number": "111",
    "battleReady": true,
    "text": "Once during each player’s turn, that player may draw cards until they have the same number of cards in their hand as their opponent.",
    "effect": {
      "type": "stadiumAction",
      "effect": {
        "type": "drawToHandSize",
        "matchSide": "opponent"
      }
    },
    "printedNumber": "111"
  },
  {
    "id": "SNAP99-discovery",
    "artKey": "discovery",
    "name": "Professor Oak's Discovery",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Supporter",
    "printedRules": "If a Pokémon Sign Stadium is in play, you may search your deck for a different Pokémon Sign Stadium and put it into play alongside that Stadium. Then, shuffle your deck. Both Stadiums remain in play and their effects apply simultaneously. Whenever either player plays a new Stadium normally, discard both of those Stadiums.",
    "number": "112",
    "battleReady": true,
    "text": "If a Pokémon Sign Stadium is in play, you may search your deck for a different Pokémon Sign Stadium and put it into play alongside that Stadium. Then, shuffle your deck. Both Stadiums remain in play and their effects apply simultaneously. Whenever either player plays a new Stadium normally, discard both of those Stadiums.",
    "effect": {
      "type": "snap99Discovery"
    },
    "printedNumber": "112"
  },
  {
    "id": "SNAP99-evaluation",
    "artKey": "evaluation",
    "name": "Professor Oak's Evaluation",
    "kind": "trainer",
    "rarity": "Rare",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Supporter",
    "printedRules": "==You can’t have more than 1 Professor Oak’s Evaluation in your deck.==\n\nYou can use this card only if both players have at least 1 Benched Pokémon. Evaluate both Active Pokémon. Shuffle the Pokémon with the lower total Evaluation score and all cards attached to it into its owner’s deck. If both Pokémon have the same Evaluation score, neither Pokémon is removed.",
    "maxDeckCopies": 1,
    "number": "113",
    "battleReady": true,
    "text": "==You can’t have more than 1 Professor Oak’s Evaluation in your deck.==\n\nYou can use this card only if both players have at least 1 Benched Pokémon. Evaluate both Active Pokémon. Shuffle the Pokémon with the lower total Evaluation score and all cards attached to it into its owner’s deck. If both Pokémon have the same Evaluation score, neither Pokémon is removed.",
    "effect": {
      "type": "noop"
    },
    "implementationNote": "Playable development release; isolated attack simulation, provisional choice policy and rarity mapping. Incomplete simulations roll back atomically.",
    "printedNumber": "113"
  },
  {
    "id": "SNAP99-todd",
    "artKey": "todd",
    "name": "Todd Snap",
    "kind": "trainer",
    "rarity": "Uncommon",
    "designStatus": "specified",
    "category": "trainer",
    "trainerType": "Supporter",
    "number": "114",
    "battleReady": true,
    "text": "Draw a card for each of your opponent’s Benched Pokémon.",
    "effect": {
      "type": "fieldCountDraw",
      "side": "opponent",
      "benchOnly": true,
      "filter": {}
    },
    "printedNumber": "114"
  },
  {
    "id": "SNAP99-cosmic-1",
    "artKey": "cosmic-1",
    "name": "Kingler Rock",
    "kind": "trainer",
    "rarity": "Secret Rare",
    "designStatus": "specified",
    "category": "cosmic",
    "course": "Beach",
    "trainerType": "Stadium",
    "reprintOf": "SNAP99-sign-1",
    "secret": true,
    "variant": "Cosmic",
    "number": "115",
    "battleReady": true,
    "text": "Attacks used by Water Pokémon (both yours and your opponent’s) cost 1 Colorless Energy less.",
    "effect": {
      "type": "noop"
    },
    "printedNumber": "115"
  },
  {
    "id": "SNAP99-cosmic-2",
    "artKey": "cosmic-2",
    "name": "Pinsir Shadow",
    "kind": "trainer",
    "rarity": "Secret Rare",
    "designStatus": "specified",
    "category": "cosmic",
    "course": "Tunnel",
    "trainerType": "Stadium",
    "reprintOf": "SNAP99-sign-2",
    "secret": true,
    "variant": "Cosmic",
    "number": "116",
    "battleReady": true,
    "text": "Once during each player’s turn, that player may attach a Basic Lightning Energy card from their discard pile to their Active Pokémon. If they do, that Pokémon’s attacks do 10 more damage to the opponent’s Active Pokémon during that turn (before applying Weakness and Resistance).",
    "effect": {
      "type": "stadiumAction",
      "effect": {
        "type": "snap99Pinsir"
      }
    },
    "printedNumber": "116"
  },
  {
    "id": "SNAP99-cosmic-3",
    "artKey": "cosmic-3",
    "name": "Koffing Smoke",
    "kind": "trainer",
    "rarity": "Secret Rare",
    "designStatus": "specified",
    "category": "cosmic",
    "course": "Volcano",
    "trainerType": "Stadium",
    "reprintOf": "SNAP99-sign-3",
    "secret": true,
    "variant": "Cosmic",
    "number": "117",
    "battleReady": true,
    "text": "Whenever either player’s Pokémon attacks with Fire Energy attached, flip a coin. If heads, the opponent’s Active Pokémon is Burned and Poisoned.",
    "effect": {
      "type": "noop"
    },
    "printedNumber": "117"
  },
  {
    "id": "SNAP99-cosmic-4",
    "artKey": "cosmic-4",
    "name": "Cubone Tree",
    "kind": "trainer",
    "rarity": "Secret Rare",
    "designStatus": "specified",
    "category": "cosmic",
    "course": "River",
    "trainerType": "Stadium",
    "reprintOf": "SNAP99-sign-4",
    "secret": true,
    "variant": "Cosmic",
    "number": "118",
    "battleReady": true,
    "text": "The first time during each player’s turn that a Grass Energy card would be discarded from that player’s Pokémon, that player puts that Energy card into their hand instead of the discard pile. If multiple Grass Energy cards would be discarded at the same time, that player chooses one of them.",
    "effect": {
      "type": "noop"
    },
    "implementationNote": "Playable development release; rare nested legacy sequences may recover in handler order.",
    "printedNumber": "118"
  },
  {
    "id": "SNAP99-cosmic-5",
    "artKey": "cosmic-5",
    "name": "Mewtwo Constellation",
    "kind": "trainer",
    "rarity": "Secret Rare",
    "designStatus": "specified",
    "category": "cosmic",
    "course": "Cave",
    "trainerType": "Stadium",
    "reprintOf": "SNAP99-sign-5",
    "secret": true,
    "variant": "Cosmic",
    "number": "119",
    "battleReady": true,
    "text": "For Weakness and Resistance, attacks by Psychic Pokémon also count as Fighting-type attacks.",
    "effect": {
      "type": "noop"
    },
    "printedNumber": "119"
  },
  {
    "id": "SNAP99-cosmic-6",
    "artKey": "cosmic-6",
    "name": "Mt. Dugtrio",
    "kind": "trainer",
    "rarity": "Secret Rare",
    "designStatus": "specified",
    "category": "cosmic",
    "course": "Valley",
    "trainerType": "Stadium",
    "reprintOf": "SNAP99-sign-6",
    "secret": true,
    "variant": "Cosmic",
    "number": "120",
    "battleReady": true,
    "text": "Fighting Pokémon (both yours and your opponent’s) take 20 less damage from attacks used by the opponent’s Active Pokémon (after applying Weakness and Resistance).",
    "effect": {
      "type": "noop"
    },
    "printedNumber": "120"
  }
];
const SET=Object.freeze({id:'SNAP99',name:'Pokémon Snap — Pokémon Island',series:'Pokémon Snap',cardCount:DESIGN.length,printedTotal:DESIGN.filter(x=>!x.secret).length,fanMade:true,developmentOnly:true,boosterImage:'snap99-final-art/booster.webp'});
// Artwork follows the final collector number, never the legacy gameplay ID or species number.
const CARDS=DESIGN.filter(x=>x.battleReady).map(x=>{const image='snap99-final-art/'+String(x.printedNumber).padStart(3,'0')+'.webp';return Object.freeze({...x,setId:SET.id,source:'tcg',battleFormat:'classic',image,imageLarge:image,maxDeckCopies:x.maxDeckCopies??4,battleEnabled:true,deckEligible:true,support:{status:'FULL',reasons:[]}});});
const cardById=id=>CARDS.find(x=>x.id===id)||null;
// Collector numbers are not internal IDs. In particular, SNAP99-004 is Charmander, not print 004.
const cardByNumber=number=>{const n=String(number??'');return /^\d{1,3}$/.test(n)?CARDS.find(x=>Number(x.number)===Number(n))||null:null;};
return {SET,CARDS,DESIGN,cardById,cardByNumber};
});
