# Wildlands meta report, v0.8.6

Made by `tools/wild_evolve.mjs` (evolving smart bots on a ladder) and `tools/wild_meta.mjs`. The numbers are bot play, so treat them as a strong-player estimate, not gospel.

## Evolution, generation by generation

Smart bots: 96 per generation, evolved. Casual bots: 32 per generation, the old v0.8.1 bots (half of them "tryhard"), kept as a yardstick. Every bot climbs a ladder: each win makes the next opponent stronger (target strength percentile 30% + 7% per win).

| gen | smart champion % | casual champion % | smart avg wins | casual avg wins | archetypes of the top 25% |
|---|---|---|---|---|---|
| 1 | 8% | 0% | 5.9 | 3.5 | dragon 4, water 4, bug 3, grass 3, hoarder 3, rock 2, toxic 1, ghost 1, brawler 1, duck 1, none 1 |
| 2 | 4% | 0% | 5.4 | 3.1 | water 4, hoarder 4, fire 3, dragon 2, bug 2, brawler 2, toxic 2, grass 2, rock 1, flying 1, ghost 1 |
| 3 | 9% | 0% | 5.7 | 3.3 | water 5, hoarder 5, fire 4, rock 2, bug 2, flying 2, none 1, toxic 1, ghost 1, dragon 1 |
| 4 | 9% | 0% | 5.6 | 3.5 | water 5, rock 3, hoarder 3, toxic 3, fire 2, brawler 2, dragon 2, bug 2, flying 1, none 1 |
| 5 | 6% | 0% | 5.8 | 3.1 | water 7, fire 4, hoarder 3, toxic 2, brawler 2, dragon 2, rock 1, none 1, bug 1, flying 1 |
| 6 | 14% | 0% | 5.8 | 3.4 | water 7, hoarder 3, brawler 3, dragon 2, fire 2, bug 2, rock 2, grass 1, flying 1, none 1 |
| 7 | 8% | 0% | 6.1 | 3.3 | water 5, brawler 4, dragon 3, hoarder 3, fire 2, rock 2, grass 2, bug 1, none 1, toxic 1 |
| 8 | 4% | 0% | 5.3 | 2.4 | water 5, brawler 5, hoarder 5, fire 3, dragon 3, rock 2, none 1 |
| 9 | 8% | 0% | 6.0 | 2.7 | brawler 8, dragon 4, fire 4, water 4, hoarder 3, rock 1 |
| 10 | 9% | 0% | 5.8 | 3.1 | brawler 9, fire 6, dragon 5, water 2, hoarder 1, toxic 1 |
| 11 | 3% | 0% | 5.2 | 2.8 | brawler 9, dragon 5, fire 3, hoarder 2, water 2, none 1, duck 1, toxic 1 |
| 12 | 11% | 0% | 5.8 | 3.1 | brawler 11, water 3, dragon 3, none 2, fire 2, grass 1, flying 1, duck 1 |
| 13 | 10% | 0% | 5.6 | 2.7 | brawler 9, water 4, dragon 3, fire 3, hoarder 2, duck 1, none 1, ghost 1 |
| 14 | 8% | 0% | 6.0 | 3.0 | brawler 11, water 6, duck 2, fire 1, grass 1, dragon 1, hoarder 1, bug 1 |
| 15 | 7% | 0% | 5.8 | 2.5 | brawler 8, water 7, grass 2, duck 2, bug 2, ghost 1, fire 1, none 1 |
| 16 | 7% | 0% | 5.8 | 2.5 | brawler 8, bug 5, water 4, duck 3, grass 1, ghost 1, dragon 1, toxic 1 |
| 17 | 16% | 0% | 6.4 | 2.6 | brawler 9, bug 5, ghost 2, water 2, flying 1, dragon 1, grass 1, none 1, fire 1, toxic 1 |
| 18 | 3% | 0% | 5.3 | 2.8 | brawler 13, bug 3, water 2, grass 2, duck 1, fire 1, none 1, rock 1 |
| 19 | 6% | 0% | 5.7 | 2.4 | brawler 8, bug 6, none 4, water 2, duck 2, dragon 1, grass 1 |
| 20 | 4% | 0% | 5.2 | 1.9 | brawler 11, none 3, bug 3, water 3, duck 3, grass 1 |
| 21 | 14% | 0% | 6.5 | 2.6 | brawler 14, none 3, bug 3, water 2, duck 1, rock 1 |
| 22 | 9% | 0% | 5.2 | 2.2 | brawler 13, none 4, bug 4, water 1, rock 1, toxic 1 |
| 23 | 10% | 0% | 6.1 | 2.0 | brawler 11, none 6, water 4, rock 1, toxic 1, bug 1 |
| 24 | 5% | 0% | 5.4 | 2.5 | brawler 11, water 5, none 4, bug 2, toxic 2 |

## Last generation by starting plan

The plan is only the seed: genomes drift a lot by mutation and crossover, so the label is where the bot started, not what it ended up building.

| plan | bots | champions | avg wins |
|---|---|---|---|
| brawler | 52 | 2 | 5.3 |
| none | 18 | 1 | 5.6 |
| water | 8 | 2 | 6.5 |
| toxic | 5 | 0 | 6.0 |
| bug | 4 | 0 | 7.3 |
| rock | 3 | 0 | 5.3 |
| duck | 2 | 0 | 5.5 |
| flying | 2 | 0 | 2.5 |
| dragon | 1 | 0 | 3.0 |
| hoarder | 1 | 0 | 2.0 |

## Kill times by day (last generation, all ladder fights)

| day | team HP | fights | median time | under 6s | over 30s (sudden death) | smart win % |
|---|---|---|---|---|---|---|
| 1 | 300 | 128 | 22.5s | 0% | 16% | 68% |
| 2 | 400 | 128 | 18.0s | 0% | 10% | 80% |
| 3 | 500 | 128 | 13.0s | 0% | 0% | 74% |
| 4 | 700 | 128 | 13.0s | 0% | 0% | 64% |
| 5 | 1000 | 128 | 12.0s | 0% | 1% | 70% |
| 6 | 1500 | 125 | 12.5s | 0% | 0% | 54% |
| 7 | 2300 | 117 | 14.0s | 0% | 0% | 44% |
| 8 | 3600 | 101 | 15.0s | 0% | 0% | 38% |
| 9 | 5700 | 79 | 15.0s | 0% | 0% | 40% |
| 10 | 9100 | 67 | 14.0s | 0% | 1% | 25% |
| 11 | 14600 | 48 | 16.0s | 0% | 4% | 11% |
| 12 | 23500 | 30 | 13.5s | 0% | 0% | 10% |
| 13 | 37900 | 20 | 13.1s | 5% | 0% | 10% |
| 14 | 61200 | 6 | 18.5s | 17% | 0% | 17% |

## Elite vs elite: does Fibonacci HP hold up?

The 10 strongest library teams of each day fight each other (both directions, 90 fights per day).

| day | team HP | median time | over 30s | over 45s |
|---|---|---|---|---|
| 1 | 300 | 16.0s | 0% | 0% |
| 2 | 400 | 18.0s | 2% | 0% |
| 3 | 500 | 16.5s | 9% | 0% |
| 4 | 700 | 14.5s | 3% | 0% |
| 5 | 1000 | 12.0s | 0% | 0% |
| 6 | 1500 | 12.0s | 0% | 0% |
| 7 | 2300 | 10.6s | 0% | 0% |
| 8 | 3600 | 9.9s | 0% | 0% |
| 9 | 5700 | 8.7s | 0% | 0% |
| 10 | 9100 | 8.7s | 0% | 0% |
| 11 | 14600 | 9.0s | 0% | 0% |
| 12 | 23500 | 13.5s | 0% | 0% |
| 13 | 37900 | 19.0s | 0% | 0% |
| 14 | 61200 | 13.7s | 0% | 0% |

## Strongest teams per day (library, top 3 by strength)

**Day 1**
- Grasshopper L1, Possum Kit L1, Wombat L1, Bowerbird Chick L1 · 0 trinkets · 0W 0L · beats 100% of the day's teams
- Wombat L1, Wombat L1 · 1 trinkets · 0W 0L · beats 100% of the day's teams
- Wombat L1, Wombat L1 · 0 trinkets · 0W 0L · beats 100% of the day's teams

**Day 2**
- Duckling L2, Squirrel L1, Duckling L1, Squirrel L1 · 1 trinkets · 0W 1L · beats 100% of the day's teams
- Armadillo L1, Tortoise L1, Tortoise L1, Grasshopper L1 · 1 trinkets · 1W 0L · beats 100% of the day's teams
- Wombat L1, Wasp L1, Bowerbird Chick L1, Firefly L1, Firefly L1, Armadillo L1 · 1 trinkets · 1W 0L · beats 100% of the day's teams

**Day 3**
- Wombat L2, Wombat L1, Armadillo L2, Armadillo L1, Stonefish L1 · 2 trinkets · 2W 0L · beats 100% of the day's teams
- Grasshopper L2, Armadillo L1, Leveret L1, Leveret L1, Mantis Shrimp L2, Wombat L1★ · 1 trinkets · 1W 1L · beats 100% of the day's teams
- Grasshopper L2★, Armadillo L2, Duckling L2, Stonefish L1, Stonefish L1 · 3 trinkets · 2W 0L · beats 100% of the day's teams

**Day 4**
- Wombat L2★, Stonefish L1, Armadillo L1, Wombat L3★, Armadillo L1, Vampire Bat L1 · 4 trinkets · 3W 0L · beats 100% of the day's teams
- Tadpole L1, Raccoon L1, Wombat L2, Duckling L2, Squirrel L1, Wombat L1 · 3 trinkets · 3W 0L · beats 100% of the day's teams
- Armadillo L3, Wasp L1, Bowerbird Chick L2⇧, Fire Ant L1, Wombat L1 · 4 trinkets · 3W 0L · beats 100% of the day's teams

**Day 5**
- Wombat L2★, Armadillo L2, Stonefish L2, Wombat L3★, Stonefish L1, Stonefish L1 · 7 trinkets · 4W 0L · beats 100% of the day's teams
- Wombat L2, Bowerbird Chick L3★⇧, Wombat L3★, Bowerbird Chick L1, Wombat L1, Wombat L1 · 8 trinkets · 3W 1L · beats 100% of the day's teams
- Tadpole L1, Raccoon L1, Wombat L2, Duckling L2, Squirrel L1, Rhinoceros L2★ · 6 trinkets · 4W 0L · beats 100% of the day's teams

**Day 6**
- Wasp L3, Grasshopper L2, Mantis Shrimp L2, Tadpole L3⇧, Hamster L1, Centipede L1 · 9 trinkets · 1W 4L · beats 100% of the day's teams
- Raccoon L2, Centipede L2, Duckling L3, Firefly L1, Grasshopper L2, Secretary Bird L1 · 15 trinkets · 1W 4L · beats 100% of the day's teams
- Grasshopper L2, Wombat L2★, Squirrel L1, Stonefish L1, Wombat L1, Wombat L1 · 3 trinkets · 4W 1L · beats 100% of the day's teams

**Day 7**
- Grasshopper L2, Tadpole L3⇧, Wasp L3, Squirrel L2, Jewel Beetle L1, Mantis Shrimp L3 · 11 trinkets · 2W 4L · beats 100% of the day's teams
- Golden Eagle L1, Bowerbird Chick L3★⇧, Wombat L3★, Mantis Shrimp L3, Wombat L3, Bowerbird Chick L2 · 13 trinkets · 5W 1L · beats 100% of the day's teams
- Tadpole L1, Raccoon L1, Wombat L2, Duckling L2, Squirrel L1, Rhinoceros L2★ · 8 trinkets · 6W 0L · beats 100% of the day's teams

**Day 8**
- Secretary Bird L1, Centipede L2, Duckling L3, Cockroach L2, Grasshopper L2, Secretary Bird L1 · 21 trinkets · 3W 4L · beats 100% of the day's teams
- Golden Scarab L2, Raccoon L2, Wombat L3★, Golden Eagle L1, Grasshopper L3, Raccoon L1 · 21 trinkets · 6W 1L · beats 100% of the day's teams
- Dragonfly L1, Golden Eagle L2, Stonefish L2★, Black Cat L2, Wasp L3, Wombat L3 · 7 trinkets · 6W 1L · beats 100% of the day's teams

**Day 9**
- Dragonfly L3, Dragonfly L1, Golden Eagle L2, Wombat L2★, Dragonfly L2, Wombat L2★ · 8 trinkets · 7W 1L · beats 100% of the day's teams
- Tadpole L1, Raccoon L1, Wombat L2, Duckling L2, Squirrel L1, Rhinoceros L2★ · 10 trinkets · 8W 0L · beats 100% of the day's teams
- Magpie L1★, Golden Eagle L1, Golden Eagle L2, Hamster L2, Grasshopper L2★, Secretary Bird L1 · 16 trinkets · 8W 0L · beats 100% of the day's teams

**Day 10**
- Wombat L2★, Chameleon L1★, Golden Eagle L2, Dragonfly L3, Wombat L2★, Dragonfly L2 · 8 trinkets · 7W 2L · beats 100% of the day's teams
- Golden Eagle L3★, Wombat L3, Mantis Shrimp L6, Chameleon L1★, Wombat L3★ · 16 trinkets · 8W 1L · beats 100% of the day's teams
- Pit Viper L2, Golden Scarab L2, Grasshopper L3, Golden Eagle L2, Golden Eagle L1, Snow Monkey L1 · 11 trinkets · 8W 1L · beats 100% of the day's teams

**Day 11**
- Wombat L2★, Chameleon L1★, Golden Eagle L2, Dragonfly L3, Wombat L2★, Dragonfly L2 · 8 trinkets · 8W 2L · beats 100% of the day's teams
- Golden Eagle L1, Snow Monkey L1, Golden Eagle L3, Golden Eagle L1, Red Panda Cub L1, Wombat L3★ · 10 trinkets · 9W 1L · beats 100% of the day's teams
- Golden Eagle L1, Grasshopper L3, Golden Eagle L1, Golden Eagle L2, Golden Scarab L3★, Golden Scarab L3 · 13 trinkets · 8W 2L · beats 100% of the day's teams

**Day 12**
- Tadpole L3⇧, Pistol Shrimp L2, Peachick L1, Golden Eagle L3, Mantis Shrimp L8, Grasshopper L3★ · 10 trinkets · 7W 4L · beats 100% of the day's teams
- Golden Eagle L1, Grasshopper L3, Golden Eagle L3, Komodo Dragon L1, Golden Scarab L3★, Golden Scarab L3 · 14 trinkets · 9W 2L · beats 100% of the day's teams
- Zombie Ant L1, King Cobra L2, Water Dragon L1, Zombie Ant L2★, Zombie Ant L1, Pangolin L1 · 13 trinkets · 7W 4L · beats 100% of the day's teams

**Day 13**
- Komodo Dragon L2★, Grasshopper L3, Grasshopper L3, Wombat L3★, Pistol Shrimp L3 · 20 trinkets · 8W 4L · beats 100% of the day's teams
- Fire Ant L3★, Tadpole L3⇧, Duckling L5, Pistol Shrimp L1, Duckling L3, Duckling L3 · 20 trinkets · 9W 3L · beats 90% of the day's teams
- Komodo Dragon L2, Leveret L3★⇧, Leafy Sea Dragon L2, Centipede L3, Leveret L3★⇧, Komodo Dragon L2 · 15 trinkets · 8W 4L · beats 80% of the day's teams

**Day 14**
- Platypus L1, Mantis Shrimp L11, Platypus L1, Platypus L2, Dragonfly L2, Mountain Goat L2 · 55 trinkets · 9W 4L · beats 100% of the day's teams
- Grasshopper L3, Vulture L1, Komodo Dragon L2★, Grasshopper L3, Wombat L3★, Pistol Shrimp L3 · 20 trinkets · 9W 4L · beats 100% of the day's teams
- Komodo Dragon L3, Fire Ant L2★, Snow Monkey L2, Water Dragon L1, Crocodile L2, Komodo Dragon L2 · 13 trinkets · 9W 4L · beats 80% of the day's teams

## Animals

Pick rate = share of strong library teams (top 30% of each day, 254 teams) that field the animal. Win rate = ladder fights won when the animal was on the team (last generation). Champion = on the final team of a last-generation champion (5 champions).

| animal | tier | pick rate (strong) | pick rate (all) | win rate | fights | champion teams |
|---|---|---|---|---|---|---|
| Wombat | T1 | 69% | 61% | 55% | 753 | 4 |
| Grasshopper | T1 | 43% | 42% | 52% | 530 | 2 |
| Duckling | T1 | 35% | 26% | 57% | 348 | 1 |
| Armadillo | T1 | 22% | 16% | 68% | 216 | 0 |
| Wasp | T1 | 20% | 21% | 48% | 298 | 0 |
| Golden Eagle | T4 | 20% | 13% | 31% | 106 | 3 |
| Leveret | T1 | 16% | 20% | 59% | 261 | 0 |
| Fire Ant | T3 | 14% | 10% | 41% | 102 | 0 |
| Stonefish | T1 | 13% | 12% | 60% | 188 | 0 |
| Tadpole | T1 | 13% | 9% | 61% | 115 | 0 |
| Mantis Shrimp | T2 | 13% | 9% | 51% | 123 | 1 |
| Dragonfly | T3 | 11% | 9% | 37% | 95 | 1 |
| Raccoon | T1 | 9% | 17% | 45% | 232 | 0 |
| Centipede | T2 | 7% | 10% | 41% | 122 | 0 |
| Snow Monkey | T3 | 7% | 7% | 27% | 64 | 1 |
| Pistol Shrimp | T4 | 7% | 6% | 31% | 45 | 2 |
| Possum Kit | T1 | 7% | 10% | 50% | 135 | 0 |
| Cone Snail | T2 | 7% | 8% | 47% | 95 | 0 |
| Golden Scarab | T2 | 6% | 6% | 24% | 70 | 0 |
| Bowerbird Chick | T1 | 6% | 5% | 53% | 76 | 0 |
| Hamster | T2 | 6% | 10% | 39% | 124 | 1 |
| Baboon | T2 | 6% | 8% | 50% | 96 | 0 |
| Secretary Bird | T3 | 5% | 6% | 31% | 61 | 2 |
| Squirrel | T2 | 5% | 5% | 62% | 65 | 0 |
| Tortoise | T2 | 5% | 6% | 49% | 80 | 0 |
| Pit Viper | T3 | 4% | 4% | 44% | 45 | 0 |
| Blue Whale | T4 | 4% | 4% | 14% | 35 | 0 |
| Black Cat | T2 | 4% | 5% | 43% | 61 | 0 |
| Rhinoceros | T3 | 4% | 6% | 32% | 62 | 0 |
| Water Dragon | T3 | 3% | 4% | 20% | 35 | 0 |
| Jellyfish | T3 | 3% | 3% | 13% | 30 | 0 |
| Barn Owl | T3 | 3% | 5% | 21% | 47 | 0 |
| Komodo Dragon | T4 | 3% | 3% | 44% | 25 | 1 |
| Vampire Bat | T1 | 3% | 9% | 32% | 128 | 0 |
| Zombie Ant | T3 | 3% | 5% | 38% | 52 | 0 |
| Goldfish | T2 | 2% | 4% | 45% | 56 | 0 |
| Magpie | T3 | 2% | 2% | 39% | 23 | 1 |
| Red Panda Cub | T4 | 2% | 2% | 47% | 19 | 1 |
| Chameleon | T5 | 2% | 1% | 50% | 6 | 1 |
| Firefly | T1 | 2% | 2% | 44% | 34 | 0 |
| Fire-bellied Toad | T2 | 2% | 5% | 22% | 50 | 0 |
| Cockroach | T3 | 2% | 3% | 33% | 30 | 0 |
| King Cobra | T5 | 2% | 1% | 25% | 8 | 0 |
| Red Fox | T2 | 1% | 3% | 33% | 39 | 0 |
| Pangolin | T4 | 1% | 1% | 27% | 11 | 0 |
| Poison Dart Frog | T4 | 1% | 1% | 21% | 19 | 0 |
| Jewel Beetle | T4 | 1% | 2% | 29% | 14 | 0 |
| Koala | T4 | 1% | 1% | 17% | 12 | 0 |
| Mountain Goat | T4 | 1% | 1% | 33% | 9 | 0 |
| Fire Salamander | T5 | 1% | 1% | 40% | 5 | 0 |
| Peachick | T5 | 1% | 1% | 20% | 5 | 0 |
| Bearded Dragon | T2 | 0% | 2% | 16% | 31 | 0 |
| Raven | T4 | 0% | 2% | 23% | 22 | 0 |
| Elephant | T5 | 0% | 1% | 0% | 3 | 0 |
| Crocodile | T5 | 0% | 0% | - | 0 | 0 |
| Platypus | T5 | 0% | 0% | - | 0 | 0 |
| Horned Lizard | T5 | 0% | 0% | - | 0 | 0 |
| Leafy Sea Dragon | T5 | 0% | 1% | 0% | 3 | 0 |
| Vulture | T5 | 0% | 1% | 40% | 5 | 1 |
| Rock Python | T3 | 0% | 1% | 0% | 17 | 0 |
| Hyena | T4 | 0% | 0% | 0% | 6 | 0 |
| Gorilla | T4 | 0% | 1% | 17% | 6 | 0 |
| Hermit Crab | T4 | 0% | 0% | 0% | 2 | 0 |
| Grizzly Bear | T5 | 0% | 0% | - | 0 | 0 |

**Never in the library:** Grizzly Bear.

**Almost never (under 1% of teams):** Chameleon, King Cobra, Fire Salamander, Peachick, Elephant, Crocodile, Platypus, Horned Lizard, Leafy Sea Dragon, Vulture, Hyena, Gorilla, Hermit Crab.

## Trinkets on strong teams (top 15)

Sharp Stick 48% · Hay Bale 42% · Blue Ribbon 36% · Acorn Stash 30% · Pacing Charm 29% · Prism Collar 29% · Trail Marker 28% · Iron Feed 28% · Dewdrop Ring 24% · Feed Coupon 19% · Big Branch 15% · Rally Banner 14% · Pebble Ring 13% · Shiny Pebble 12% · Bottle Cap 11%

