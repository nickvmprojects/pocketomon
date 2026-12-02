# Wildlands meta report, v0.8.5

Made by `tools/wild_evolve.mjs` (evolving smart bots on a ladder) and `tools/wild_meta.mjs`. The numbers are bot play, so treat them as a strong-player estimate, not gospel.

## Evolution, generation by generation

Smart bots: 96 per generation, evolved. Casual bots: 32 per generation, the old v0.8.1 bots (half of them "tryhard"), kept as a yardstick. Every bot climbs a ladder: each win makes the next opponent stronger (target strength percentile 30% + 7% per win).

| gen | smart champion % | casual champion % | smart avg wins | casual avg wins | archetypes of the top 25% |
|---|---|---|---|---|---|
| 1 | 1% | 0% | 5.8 | 4.3 | brawler 4, fire 4, water 3, dragon 2, duck 2, flying 2, rock 2, bug 2, toxic 1, none 1, grass 1 |
| 2 | 16% | 0% | 6.3 | 2.7 | toxic 4, duck 3, brawler 3, bug 3, flying 2, dragon 2, hoarder 2, fire 1, rock 1, grass 1, water 1, ghost 1 |
| 3 | 8% | 0% | 5.8 | 2.7 | fire 3, toxic 3, bug 3, water 3, duck 2, dragon 2, flying 2, brawler 2, hoarder 2, none 1, grass 1 |
| 4 | 3% | 0% | 5.5 | 3.1 | dragon 6, flying 3, duck 2, fire 2, brawler 2, toxic 2, water 2, hoarder 2, bug 1, grass 1, none 1 |
| 5 | 10% | 0% | 5.8 | 2.9 | dragon 6, brawler 3, hoarder 3, grass 2, flying 2, fire 2, bug 2, none 1, toxic 1, water 1, duck 1 |
| 6 | 8% | 0% | 5.4 | 3.3 | dragon 7, brawler 4, duck 3, grass 3, fire 3, hoarder 2, bug 1, toxic 1 |
| 7 | 14% | 0% | 5.9 | 3.0 | dragon 12, duck 4, fire 2, brawler 2, none 1, bug 1, toxic 1, grass 1 |
| 8 | 8% | 0% | 5.4 | 2.8 | dragon 9, duck 5, fire 3, brawler 3, toxic 1, hoarder 1, none 1, grass 1 |
| 9 | 3% | 0% | 5.7 | 2.6 | dragon 10, brawler 4, duck 3, fire 2, bug 2, none 1, water 1, hoarder 1 |
| 10 | 17% | 3% | 6.6 | 2.8 | dragon 9, brawler 4, duck 4, fire 2, grass 2, bug 1, hoarder 1, none 1 |
| 11 | 7% | 0% | 5.6 | 3.2 | dragon 11, duck 4, brawler 3, fire 3, hoarder 2, none 1 |
| 12 | 7% | 0% | 6.0 | 3.1 | dragon 11, brawler 3, hoarder 3, fire 2, duck 1, water 1, none 1, grass 1, toxic 1 |
| 13 | 8% | 0% | 5.6 | 3.1 | dragon 10, fire 4, hoarder 2, grass 2, toxic 2, brawler 2, ghost 1, none 1 |
| 14 | 4% | 0% | 5.4 | 2.6 | dragon 9, fire 5, hoarder 4, grass 3, duck 1, brawler 1, ghost 1 |
| 15 | 7% | 0% | 6.2 | 2.7 | dragon 10, grass 4, hoarder 4, fire 2, duck 1, none 1, brawler 1, toxic 1 |
| 16 | 15% | 0% | 5.9 | 2.3 | dragon 10, grass 6, duck 3, toxic 1, brawler 1, hoarder 1, none 1, water 1 |
| 17 | 7% | 0% | 5.3 | 2.9 | dragon 9, duck 5, grass 4, hoarder 2, toxic 1, water 1, none 1, fire 1 |
| 18 | 7% | 0% | 5.7 | 2.6 | grass 8, dragon 6, none 4, hoarder 2, fire 2, duck 1, water 1 |
| 19 | 7% | 0% | 5.3 | 2.9 | grass 7, duck 3, fire 3, dragon 3, none 3, hoarder 2, water 2, bug 1 |
| 20 | 6% | 0% | 6.3 | 2.7 | grass 5, dragon 5, fire 4, hoarder 3, none 2, duck 2, bug 2, rock 1 |
| 21 | 5% | 0% | 6.1 | 2.3 | fire 6, hoarder 5, dragon 3, water 2, bug 2, duck 2, none 2, toxic 1, grass 1 |
| 22 | 6% | 0% | 5.6 | 2.1 | fire 7, bug 6, water 3, hoarder 3, dragon 2, brawler 1, grass 1, rock 1 |
| 23 | 7% | 0% | 5.7 | 2.0 | bug 8, brawler 3, fire 3, dragon 3, hoarder 2, water 2, none 2, grass 1 |
| 24 | 16% | 0% | 5.8 | 2.6 | bug 7, fire 6, hoarder 5, dragon 2, brawler 1, toxic 1, grass 1, water 1 |

## Last generation by starting plan

The plan is only the seed: genomes drift a lot by mutation and crossover, so the label is where the bot started, not what it ended up building.

| plan | bots | champions | avg wins |
|---|---|---|---|
| bug | 25 | 3 | 5.8 |
| fire | 15 | 4 | 6.9 |
| hoarder | 11 | 3 | 7.0 |
| dragon | 9 | 2 | 5.8 |
| brawler | 7 | 1 | 5.0 |
| none | 7 | 0 | 3.9 |
| grass | 6 | 1 | 7.2 |
| water | 5 | 0 | 4.2 |
| toxic | 4 | 1 | 7.0 |
| rock | 3 | 0 | 3.3 |
| duck | 2 | 0 | 4.0 |
| flying | 2 | 0 | 2.5 |

## Kill times by day (last generation, all ladder fights)

| day | team HP | fights | median time | under 6s | over 30s (sudden death) | smart win % |
|---|---|---|---|---|---|---|
| 1 | 300 | 128 | 20.0s | 0% | 16% | 82% |
| 2 | 400 | 128 | 16.0s | 0% | 9% | 77% |
| 3 | 500 | 128 | 13.0s | 0% | 1% | 82% |
| 4 | 700 | 128 | 14.0s | 0% | 4% | 65% |
| 5 | 1000 | 128 | 12.0s | 0% | 0% | 64% |
| 6 | 1500 | 124 | 13.0s | 1% | 0% | 53% |
| 7 | 2300 | 117 | 14.0s | 1% | 0% | 39% |
| 8 | 3600 | 100 | 14.0s | 0% | 0% | 32% |
| 9 | 5700 | 82 | 16.0s | 0% | 0% | 31% |
| 10 | 9100 | 67 | 17.5s | 0% | 0% | 32% |
| 11 | 14600 | 47 | 18.8s | 0% | 2% | 39% |
| 12 | 23500 | 29 | 19.0s | 0% | 0% | 28% |
| 13 | 37900 | 21 | 23.5s | 0% | 14% | 57% |
| 14 | 61200 | 12 | 11.5s | 0% | 8% | 25% |

## Elite vs elite: does Fibonacci HP hold up?

The 10 strongest library teams of each day fight each other (both directions, 90 fights per day).

| day | team HP | median time | over 30s | over 45s |
|---|---|---|---|---|
| 1 | 300 | 24.0s | 31% | 0% |
| 2 | 400 | 16.0s | 10% | 0% |
| 3 | 500 | 12.0s | 0% | 0% |
| 4 | 700 | 16.0s | 0% | 0% |
| 5 | 1000 | 12.0s | 0% | 0% |
| 6 | 1500 | 13.0s | 0% | 0% |
| 7 | 2300 | 10.6s | 0% | 0% |
| 8 | 3600 | 12.0s | 1% | 0% |
| 9 | 5700 | 9.0s | 0% | 0% |
| 10 | 9100 | 11.7s | 0% | 0% |
| 11 | 14600 | 16.4s | 7% | 0% |
| 12 | 23500 | 18.3s | 8% | 0% |
| 13 | 37900 | 20.5s | 17% | 0% |
| 14 | 61200 | 24.6s | 27% | 0% |

## Strongest teams per day (library, top 3 by strength)

**Day 1**
- Grasshopper L1, Possum Kit L1, Wombat L1, Bowerbird Chick L1 · 0 trinkets · 0W 0L · beats 100% of the day's teams
- Leveret L1, Leveret L1, Armadillo L1 · 0 trinkets · 0W 0L · beats 100% of the day's teams
- Wombat L1, Wombat L1 · 1 trinkets · 0W 0L · beats 100% of the day's teams

**Day 2**
- Duckling L2, Squirrel L1, Duckling L1, Squirrel L1 · 1 trinkets · 1W 0L · beats 100% of the day's teams
- Stonefish L2★, Wombat L1, Tortoise L1 · 2 trinkets · 1W 0L · beats 100% of the day's teams
- Armadillo L2★, Stonefish L2, Stonefish L1 · 1 trinkets · 1W 0L · beats 100% of the day's teams

**Day 3**
- Wombat L2, Duckling L1, Grasshopper L1, Wombat L1, Wombat L1, Wasp L1 · 1 trinkets · 2W 0L · beats 100% of the day's teams
- Duckling L2, Wombat L1, Grasshopper L1, Baboon L2, Wombat L1 · 2 trinkets · 2W 0L · beats 100% of the day's teams
- Grasshopper L2, Armadillo L1, Wombat L1★, Mantis Shrimp L2, Leveret L1, Duckling L2 · 2 trinkets · 2W 0L · beats 100% of the day's teams

**Day 4**
- Grasshopper L2★, Leveret L1, Wombat L1, Wasp L3★, Wombat L1, Grasshopper L1 · 3 trinkets · 3W 0L · beats 100% of the day's teams
- Tadpole L1, Tadpole L2, Wombat L1★, Grasshopper L1, Wombat L1, Wombat L2 · 3 trinkets · 3W 0L · beats 100% of the day's teams
- Grasshopper L2, Grasshopper L1, Wombat L1★, Mantis Shrimp L3, Barn Owl L1, Duckling L2 · 2 trinkets · 3W 0L · beats 100% of the day's teams

**Day 5**
- Armadillo L3, Wombat L3, Possum Kit L1, Tortoise L1, Stonefish L2, Duckling L1 · 6 trinkets · 4W 0L · beats 100% of the day's teams
- Duckling L2, Wombat L2, Baboon L3, Baboon L1, Grasshopper L1, Barn Owl L1 · 4 trinkets · 4W 0L · beats 100% of the day's teams
- Duckling L2, Wombat L2★, Wombat L1, Mantis Shrimp L4, Barn Owl L1, Grasshopper L2 · 4 trinkets · 4W 0L · beats 100% of the day's teams

**Day 6**
- Duckling L3, Wombat L1, Wombat L3★, Mantis Shrimp L5, Barn Owl L1, Grasshopper L2 · 6 trinkets · 5W 0L · beats 100% of the day's teams
- Cone Snail L2, Wasp L1, Wasp L1, Wombat L3, Cone Snail L1, Wasp L1 · 5 trinkets · 3W 2L · beats 100% of the day's teams
- Magpie L2, Wombat L2, Duckling L3, Vampire Bat L3, Wombat L1, Leveret L3⇧ · 9 trinkets · 4W 1L · beats 100% of the day's teams

**Day 7**
- Fire Ant L2, Secretary Bird L1, Grasshopper L2, Wombat L3, Fire Ant L1, Wasp L2 · 6 trinkets · 6W 0L · beats 100% of the day's teams
- Leveret L3★⇧, Black Cat L2, Wombat L3, Duckling L2, Stonefish L3, Wasp L3 · 12 trinkets · 5W 1L · beats 100% of the day's teams
- Wombat L3, Dragonfly L1, Golden Scarab L1, Red Fox L1, Red Fox L1, Squirrel L3★ · 8 trinkets · 4W 2L · beats 100% of the day's teams

**Day 8**
- Cone Snail L1, Rhinoceros L1, Cone Snail L1, Cone Snail L1, Cone Snail L1, Cone Snail L1 · 8 trinkets · 7W 0L · beats 100% of the day's teams
- Duckling L3, Tortoise L2★, Mountain Goat L1, Duckling L2, Mountain Goat L1, Duckling L2 · 8 trinkets · 6W 1L · beats 100% of the day's teams
- Wombat L3, Dragonfly L1, Golden Scarab L1, Red Fox L2, Squirrel L2, Squirrel L3★ · 10 trinkets · 5W 2L · beats 100% of the day's teams

**Day 9**
- Duckling L2, Tortoise L2★, Pit Viper L1, Mountain Goat L2, Duckling L3, Duckling L2 · 10 trinkets · 7W 1L · beats 100% of the day's teams
- Wombat L3★, Dragonfly L1★, Dragonfly L1, Mantis Shrimp L8, Golden Eagle L2, Golden Eagle L1 · 8 trinkets · 8W 0L · beats 100% of the day's teams
- Red Fox L3, Dragonfly L2★, Dragonfly L1, Stonefish L1, Squirrel L2, Squirrel L3★ · 12 trinkets · 6W 2L · beats 100% of the day's teams

**Day 10**
- Tortoise L1, Tortoise L2★, Pit Viper L2, Mountain Goat L2, Water Dragon L1, Pit Viper L1 · 11 trinkets · 8W 1L · beats 100% of the day's teams
- Peachick L3, Peachick L1, Baboon L3, Secretary Bird L1, Peachick L1, Secretary Bird L1 · 8 trinkets · 6W 3L · beats 100% of the day's teams
- Wombat L3★, Snow Monkey L2, Duckling L2, Mantis Shrimp L9, Golden Eagle L2, Golden Eagle L1 · 9 trinkets · 9W 0L · beats 100% of the day's teams

**Day 11**
- Peachick L3⇧, Peachick L1⇧, Baboon L3, Secretary Bird L1, Peachick L1⇧, Secretary Bird L1 · 8 trinkets · 7W 3L · beats 100% of the day's teams
- Pit Viper L2, Golden Eagle L1, Cone Snail L3★, Pit Viper L2, Mountain Goat L2, Wasp L3 · 9 trinkets · 7W 3L · beats 100% of the day's teams
- King Cobra L1, Fire-bellied Toad L2, Pit Viper L1, King Cobra L1, Pit Viper L1, Cone Snail L2★ · 8 trinkets · 9W 1L · beats 100% of the day's teams

**Day 12**
- Wasp L3, Wasp L3, Rhinoceros L2★, Leveret L3★⇧, Wasp L3, Pistol Shrimp L1 · 18 trinkets · 7W 4L · beats 100% of the day's teams
- Mountain Goat L1, Tortoise L2★, Golden Eagle L1, Mountain Goat L2, Water Dragon L1, Pit Viper L2 · 11 trinkets · 9W 2L · beats 90% of the day's teams
- Secretary Bird L1, Peachick L1⇧, Peachick L3⇧, Secretary Bird L1, Baboon L3, Peachick L1⇧ · 9 trinkets · 8W 3L · beats 90% of the day's teams

**Day 13**
- Mountain Goat L2, Red Panda Cub L1, Tortoise L3, Leafy Sea Dragon L1, Mountain Goat L1, Red Panda Cub L2 · 12 trinkets · 8W 4L · beats 100% of the day's teams
- Pit Viper L1, Pit Viper L1, King Cobra L2, Pit Viper L1, Pit Viper L2, Golden Eagle L2 · 14 trinkets · 8W 4L · beats 100% of the day's teams
- Duckling L4, Pistol Shrimp L2, Pistol Shrimp L1, Dragonfly L3★, Leveret L3★⇧, Pistol Shrimp L1 · 29 trinkets · 9W 3L · beats 90% of the day's teams

**Day 14**
- Vulture L1, Vulture L1, Vulture L2, Golden Eagle L2, Vulture L1, Vulture L1 · 15 trinkets · 9W 4L · beats 100% of the day's teams
- Wombat L3, Grizzly Bear L2, King Cobra L2, Grizzly Bear L1, Pit Viper L2, Golden Eagle L2 · 15 trinkets · 9W 4L · beats 100% of the day's teams
- Red Panda Cub L1, Mountain Goat L2, Leafy Sea Dragon L1, Tortoise L3, Red Panda Cub L2, Mountain Goat L1 · 12 trinkets · 9W 4L · beats 80% of the day's teams

**Day 15**
- Dragonfly L3★, Fire Ant L2, Fire Ant L2, Fire Ant L2, Dragonfly L3★, Fire Ant L3 · 18 trinkets · 9W 5L · beats 50% of the day's teams

## Animals

Pick rate = share of strong library teams (top 30% of each day, 252 teams) that field the animal. Win rate = ladder fights won when the animal was on the team (last generation). Champion = on the final team of a last-generation champion (15 champions).

| animal | tier | pick rate (strong) | pick rate (all) | win rate | fights | champion teams |
|---|---|---|---|---|---|---|
| Wombat | T1 | 67% | 50% | 60% | 631 | 7 |
| Grasshopper | T1 | 37% | 38% | 53% | 465 | 0 |
| Duckling | T1 | 34% | 26% | 62% | 341 | 3 |
| Wasp | T1 | 25% | 27% | 47% | 361 | 3 |
| Armadillo | T1 | 21% | 19% | 69% | 272 | 2 |
| Leveret | T1 | 18% | 16% | 60% | 224 | 2 |
| Stonefish | T1 | 18% | 13% | 66% | 206 | 0 |
| Cone Snail | T2 | 15% | 12% | 53% | 133 | 3 |
| Dragonfly | T3 | 13% | 11% | 52% | 113 | 3 |
| Golden Eagle | T4 | 13% | 10% | 49% | 87 | 8 |
| Tortoise | T2 | 11% | 11% | 45% | 131 | 1 |
| Pit Viper | T3 | 11% | 7% | 52% | 71 | 3 |
| Secretary Bird | T3 | 9% | 8% | 41% | 79 | 3 |
| Rhinoceros | T3 | 9% | 7% | 46% | 79 | 0 |
| Squirrel | T2 | 8% | 5% | 59% | 59 | 1 |
| Mantis Shrimp | T2 | 8% | 11% | 43% | 134 | 1 |
| Tadpole | T1 | 8% | 7% | 65% | 92 | 0 |
| Bowerbird Chick | T1 | 7% | 8% | 47% | 115 | 0 |
| Vampire Bat | T1 | 7% | 12% | 39% | 173 | 0 |
| Pistol Shrimp | T4 | 6% | 7% | 30% | 57 | 3 |
| Possum Kit | T1 | 6% | 9% | 51% | 126 | 0 |
| Baboon | T2 | 6% | 5% | 52% | 63 | 1 |
| Jellyfish | T3 | 6% | 4% | 55% | 40 | 3 |
| Mountain Goat | T4 | 6% | 3% | 46% | 28 | 2 |
| Snow Monkey | T3 | 5% | 6% | 31% | 59 | 2 |
| Fire-bellied Toad | T2 | 5% | 8% | 40% | 92 | 3 |
| Barn Owl | T3 | 4% | 8% | 25% | 79 | 0 |
| Fire Ant | T3 | 4% | 5% | 29% | 55 | 0 |
| Raccoon | T1 | 4% | 10% | 41% | 143 | 0 |
| Hamster | T2 | 4% | 8% | 30% | 88 | 0 |
| Red Fox | T2 | 3% | 5% | 31% | 62 | 1 |
| Golden Scarab | T2 | 3% | 6% | 23% | 71 | 0 |
| King Cobra | T5 | 3% | 2% | 50% | 16 | 3 |
| Water Dragon | T3 | 3% | 3% | 18% | 40 | 1 |
| Komodo Dragon | T4 | 3% | 2% | 35% | 20 | 1 |
| Goldfish | T2 | 2% | 4% | 35% | 46 | 0 |
| Black Cat | T2 | 2% | 7% | 30% | 76 | 0 |
| Peachick | T5 | 2% | 1% | 75% | 8 | 2 |
| Firefly | T1 | 2% | 3% | 62% | 53 | 0 |
| Magpie | T3 | 2% | 2% | 14% | 21 | 0 |
| Vulture | T5 | 2% | 1% | 67% | 12 | 3 |
| Centipede | T2 | 1% | 4% | 23% | 56 | 0 |
| Blue Whale | T4 | 1% | 3% | 4% | 23 | 0 |
| Leafy Sea Dragon | T5 | 1% | 1% | 33% | 6 | 1 |
| Poison Dart Frog | T4 | 1% | 2% | 33% | 18 | 0 |
| Red Panda Cub | T4 | 1% | 2% | 17% | 18 | 0 |
| Jewel Beetle | T4 | 1% | 2% | 35% | 17 | 0 |
| Bearded Dragon | T2 | 0% | 3% | 27% | 45 | 0 |
| Zombie Ant | T3 | 0% | 3% | 18% | 40 | 0 |
| Pangolin | T4 | 0% | 1% | 25% | 12 | 0 |
| Gorilla | T4 | 0% | 1% | 0% | 11 | 0 |
| Grizzly Bear | T5 | 0% | 0% | 0% | 4 | 0 |
| Rock Python | T3 | 0% | 1% | 0% | 16 | 0 |
| Cockroach | T3 | 0% | 3% | 12% | 33 | 0 |
| Raven | T4 | 0% | 1% | 11% | 9 | 0 |
| Hyena | T4 | 0% | 0% | 0% | 5 | 0 |
| Koala | T4 | 0% | 1% | 25% | 8 | 0 |
| Hermit Crab | T4 | 0% | 0% | 0% | 7 | 0 |
| Elephant | T5 | 0% | 0% | 0% | 1 | 0 |
| Crocodile | T5 | 0% | 0% | - | 0 | 0 |
| Platypus | T5 | 0% | 0% | - | 0 | 0 |
| Chameleon | T5 | 0% | 0% | - | 0 | 0 |
| Fire Salamander | T5 | 0% | 0% | 0% | 2 | 0 |
| Horned Lizard | T5 | 0% | 1% | 17% | 6 | 0 |

**Never in the library:** Crocodile, Platypus, Chameleon.

**Almost never (under 1% of teams):** Peachick, Leafy Sea Dragon, Grizzly Bear, Hyena, Koala, Hermit Crab, Elephant, Fire Salamander, Horned Lizard.

## Trinkets on strong teams (top 15)

Sharp Stick 60% · Hay Bale 47% · Pacing Charm 27% · Prism Collar 25% · Trail Marker 25% · Acorn Stash 23% · Iron Feed 23% · Blue Ribbon 23% · Feed Coupon 17% · Dewdrop Ring 16% · Wind Chime 15% · Big Branch 13% · Leader's Feather 12% · Salt Lick 11% · Sparring Pad 10%

