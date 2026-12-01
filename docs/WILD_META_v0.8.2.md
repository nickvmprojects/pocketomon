# Wildlands meta report, v0.8.2

Made by `tools/wild_evolve.mjs` (evolving smart bots on a ladder) and `tools/wild_meta.mjs`. The numbers are bot play, so treat them as a strong-player estimate, not gospel.

## Mode difficulty (shipped library, game's own pickOpponent)

Average wins and champion rate over 40 runs per cell (20 for smart). Casual and tryhard are the old v0.8.1 bots; smart is the evolved top 32. Knobs: `RANK_TARGET`, `NORMAL_FLOOR` (0.3) and `NORMAL_CEIL` (0.65) in js/wild/run.js.

| mode | casual avg wins | casual champ | tryhard avg wins | tryhard champ | smart avg wins | smart champ |
|---|---|---|---|---|---|---|
| normal | 2.4 | 0% | 3.0 | 0% | 7.2 | 25% |
| ranked Egg | 4.0 | 3% | 5.2 | 10% | 9.2 | 65% |
| ranked Hatchling | 3.0 | 3% | 3.8 | 0% | 8.3 | 35% |
| ranked Cub | 2.3 | 0% | 3.0 | 0% | 6.6 | 25% |
| ranked Hunter | 1.6 | 0% | 1.8 | 0% | 5.4 | 5% |
| ranked Alpha | 1.4 | 0% | 1.6 | 0% | 4.0 | 5% |
| ranked Apex | 1.1 | 0% | 1.2 | 0% | 3.5 | 5% |
| ranked Legend | 0.6 | 0% | 0.6 | 0% | 1.7 | 0% |
| ranked Mythic | 0.2 | 0% | 0.2 | 0% | 1.0 | 0% |

## Evolution, generation by generation

Smart bots: 96 per generation, evolved. Casual bots: 32 per generation, the old v0.8.1 bots (half of them "tryhard"), kept as a yardstick. Every bot climbs a ladder: each win makes the next opponent stronger (target strength percentile 30% + 7% per win).

| gen | smart champion % | casual champion % | smart avg wins | casual avg wins | archetypes of the top 25% |
|---|---|---|---|---|---|
| 1 | 36% | 9% | 8.2 | 4.6 | fire 5, water 4, dragon 2, none 2, duck 2, grass 2, ghost 2, rock 2, hoarder 1, flying 1, bug 1 |
| 2 | 14% | 0% | 6.0 | 2.3 | brawler 4, dragon 4, fire 3, none 3, grass 2, ghost 2, rock 2, duck 2, flying 1, water 1 |
| 3 | 14% | 0% | 5.8 | 2.8 | dragon 5, fire 3, rock 3, brawler 3, duck 3, flying 2, none 2, grass 1, water 1, ghost 1 |
| 4 | 9% | 0% | 5.5 | 2.9 | dragon 5, none 4, rock 3, flying 3, fire 3, ghost 2, brawler 2, duck 1, grass 1 |
| 5 | 9% | 0% | 6.0 | 3.0 | dragon 6, none 4, fire 4, duck 3, rock 3, water 2, flying 1, brawler 1 |
| 6 | 18% | 0% | 6.6 | 3.0 | dragon 6, duck 5, rock 4, fire 2, flying 2, water 2, hoarder 1, none 1, grass 1 |
| 7 | 14% | 0% | 5.7 | 2.5 | water 6, dragon 5, flying 3, duck 2, fire 2, none 2, hoarder 2, rock 1, ghost 1 |
| 8 | 1% | 0% | 4.9 | 2.0 | water 7, dragon 6, rock 4, fire 4, brawler 1, duck 1, flying 1 |
| 9 | 8% | 0% | 5.9 | 2.5 | fire 6, water 6, rock 3, dragon 3, duck 3, none 1, grass 1, flying 1 |
| 10 | 5% | 0% | 5.5 | 2.8 | water 8, duck 4, fire 3, rock 3, flying 3, dragon 3 |
| 11 | 4% | 0% | 5.5 | 2.9 | water 7, duck 6, dragon 4, flying 3, fire 2, brawler 1, hoarder 1 |
| 12 | 7% | 0% | 6.3 | 3.0 | water 8, dragon 6, duck 4, fire 3, flying 1, rock 1, grass 1 |
| 13 | 7% | 0% | 5.3 | 2.7 | water 6, duck 5, fire 5, dragon 4, flying 1, grass 1, rock 1, hoarder 1 |
| 14 | 5% | 0% | 5.6 | 2.3 | dragon 5, duck 4, fire 4, water 4, flying 3, grass 1, bug 1, rock 1, none 1 |
| 15 | 8% | 0% | 5.6 | 2.6 | duck 7, fire 5, water 4, bug 2, flying 2, dragon 2, toxic 2 |
| 16 | 6% | 0% | 5.7 | 2.3 | fire 7, duck 5, water 5, dragon 3, rock 1, bug 1, toxic 1, none 1 |
| 17 | 14% | 0% | 6.0 | 2.8 | fire 7, dragon 5, duck 4, water 3, bug 2, flying 1, ghost 1, brawler 1 |
| 18 | 10% | 0% | 5.3 | 2.4 | fire 9, dragon 4, bug 3, water 2, none 1, duck 1, flying 1, hoarder 1, grass 1, toxic 1 |
| 19 | 5% | 0% | 5.7 | 2.3 | fire 7, dragon 6, water 3, bug 3, brawler 1, hoarder 1, rock 1, duck 1, none 1 |
| 20 | 11% | 0% | 5.3 | 2.0 | fire 9, dragon 6, bug 3, water 2, rock 2, none 1, duck 1 |
| 21 | 8% | 0% | 6.0 | 2.4 | dragon 6, fire 5, water 3, bug 2, rock 2, duck 2, none 2, hoarder 1, brawler 1 |
| 22 | 13% | 0% | 5.9 | 2.5 | fire 6, dragon 4, bug 4, water 4, duck 2, none 2, hoarder 1, brawler 1 |
| 23 | 4% | 0% | 5.7 | 1.9 | fire 8, dragon 6, none 4, water 4, bug 1, duck 1 |
| 24 | 13% | 0% | 5.9 | 2.4 | bug 6, fire 6, water 6, dragon 3, none 3 |

## Last generation by starting plan

The plan is only the seed: genomes drift a lot by mutation and crossover, so the label is where the bot started, not what it ended up building.

| plan | bots | champions | avg wins |
|---|---|---|---|
| fire | 29 | 4 | 6.1 |
| dragon | 17 | 1 | 5.9 |
| none | 14 | 2 | 5.7 |
| water | 13 | 2 | 6.4 |
| bug | 10 | 3 | 7.0 |
| hoarder | 4 | 0 | 4.3 |
| duck | 3 | 0 | 5.3 |
| flying | 2 | 0 | 3.0 |
| toxic | 2 | 0 | 5.5 |
| brawler | 1 | 0 | 5.0 |
| rock | 1 | 0 | 2.0 |

## Kill times by day (last generation, all ladder fights)

| day | team HP | fights | median time | under 6s | over 30s (sudden death) | smart win % |
|---|---|---|---|---|---|---|
| 1 | 300 | 128 | 20.0s | 0% | 16% | 79% |
| 2 | 400 | 128 | 13.5s | 0% | 3% | 78% |
| 3 | 500 | 128 | 15.4s | 0% | 11% | 69% |
| 4 | 700 | 128 | 14.0s | 0% | 9% | 57% |
| 5 | 1000 | 128 | 14.9s | 0% | 0% | 60% |
| 6 | 1500 | 124 | 14.0s | 1% | 0% | 58% |
| 7 | 2300 | 116 | 15.4s | 0% | 0% | 53% |
| 8 | 3600 | 98 | 15.5s | 0% | 0% | 47% |
| 9 | 5700 | 83 | 14.0s | 1% | 1% | 43% |
| 10 | 9100 | 70 | 17.5s | 0% | 3% | 34% |
| 11 | 14600 | 52 | 14.6s | 0% | 0% | 42% |
| 12 | 23500 | 36 | 19.5s | 0% | 6% | 28% |
| 13 | 37900 | 21 | 21.0s | 10% | 24% | 33% |
| 14 | 61200 | 10 | 6.5s | 40% | 0% | 10% |

## Elite vs elite: does Fibonacci HP hold up?

The 10 strongest library teams of each day fight each other (both directions, 90 fights per day).

| day | team HP | median time | over 30s | over 45s |
|---|---|---|---|---|
| 1 | 300 | 20.0s | 22% | 0% |
| 2 | 400 | 20.0s | 18% | 0% |
| 3 | 500 | 13.0s | 4% | 0% |
| 4 | 700 | 12.0s | 0% | 0% |
| 5 | 1000 | 11.7s | 0% | 0% |
| 6 | 1500 | 13.5s | 0% | 0% |
| 7 | 2300 | 11.8s | 0% | 0% |
| 8 | 3600 | 11.6s | 0% | 0% |
| 9 | 5700 | 9.4s | 0% | 0% |
| 10 | 9100 | 9.5s | 0% | 0% |
| 11 | 14600 | 12.2s | 0% | 0% |
| 12 | 23500 | 14.5s | 2% | 0% |
| 13 | 37900 | 18.1s | 9% | 0% |
| 14 | 61200 | 8.2s | 4% | 0% |

## Strongest teams per day (library, top 3 by strength)

**Day 1**
- Grasshopper L1, Possum Kit L1, Wombat L1, Bowerbird Chick L1 · 0 trinkets · 0W 0L · beats 100% of the day's teams
- Wombat L1, Wombat L1 · 1 trinkets · 0W 0L · beats 100% of the day's teams
- Wombat L1, Wombat L1 · 1 trinkets · 0W 0L · beats 100% of the day's teams

**Day 2**
- Bowerbird Chick L1, Armadillo L1, Stonefish L1, Tortoise L1, Tortoise L1 · 0 trinkets · 1W 0L · beats 100% of the day's teams
- Duckling L2, Armadillo L1, Wombat L1, Wombat L1, Leveret L1 · 1 trinkets · 1W 0L · beats 100% of the day's teams
- Duckling L1, Armadillo L1, Grasshopper L1, Armadillo L1, Stonefish L1, Grasshopper L1 · 0 trinkets · 1W 0L · beats 100% of the day's teams

**Day 3**
- Squirrel L2, Tadpole L1, Raccoon L1, Duckling L4 · 4 trinkets · 2W 0L · beats 100% of the day's teams
- Wombat L2, Wombat L1, Wasp L1, Stonefish L1, Wombat L1, Duckling L1 · 1 trinkets · 2W 0L · beats 100% of the day's teams
- Tortoise L1, Stonefish L1, Armadillo L2, Goldfish L1, Leveret L1, Duckling L2 · 1 trinkets · 2W 0L · beats 100% of the day's teams

**Day 4**
- Duckling L5, Raccoon L1, Fire-bellied Toad L1, Squirrel L2, Tadpole L1, Vampire Bat L1 · 6 trinkets · 3W 0L · beats 100% of the day's teams
- Wombat L2, Grasshopper L1, Grasshopper L1, Baboon L2, Duckling L2, Baboon L1 · 3 trinkets · 3W 0L · beats 100% of the day's teams
- Armadillo L2, Wasp L1, Wombat L1, Wombat L1★, Grasshopper L2, Wasp L1 · 2 trinkets · 3W 0L · beats 100% of the day's teams

**Day 5**
- Fire Ant L1, Armadillo L3, Dragonfly L1, Grasshopper L2, Duckling L5 · 10 trinkets · 3W 1L · beats 100% of the day's teams
- Wombat L1, Wombat L2★, Grasshopper L3★, Baboon L1, Mantis Shrimp L3, Mantis Shrimp L4 · 4 trinkets · 4W 0L · beats 100% of the day's teams
- Duckling L4★, Raccoon L2, Magpie L1, Grasshopper L1, Grasshopper L3 · 15 trinkets · 2W 2L · beats 100% of the day's teams

**Day 6**
- Squirrel L2, Dragonfly L1, Fire-bellied Toad L1, Cockroach L1, Fire-bellied Toad L1, Duckling L5 · 9 trinkets · 5W 0L · beats 100% of the day's teams
- Grasshopper L2, Hamster L1, Duckling L4★, Baboon L2, Armadillo L2, Fire Ant L2★ · 8 trinkets · 5W 0L · beats 100% of the day's teams
- Zombie Ant L1, Wombat L1, Fire Ant L2, Duckling L2, Duckling L3, Wombat L2 · 5 trinkets · 5W 0L · beats 100% of the day's teams

**Day 7**
- Grasshopper L2, Dragonfly L1, Pistol Shrimp L1, Koala L1, Duckling L6, Snow Monkey L1 · 9 trinkets · 4W 2L · beats 100% of the day's teams
- Wombat L2, Hamster L1, Golden Eagle L1, Wombat L1, Duckling L3, Fire Ant L2 · 5 trinkets · 6W 0L · beats 100% of the day's teams
- Wasp L3, Wasp L2, Grasshopper L3, Wombat L2, Pit Viper L2, Centipede L1 · 9 trinkets · 6W 0L · beats 100% of the day's teams

**Day 8**
- Zombie Ant L1, Wombat L2, Golden Eagle L1, Secretary Bird L1, Duckling L3, Fire Ant L2 · 5 trinkets · 7W 0L · beats 100% of the day's teams
- Komodo Dragon L1★, Dragonfly L2, Armadillo L3, Secretary Bird L1, Pistol Shrimp L1, Duckling L7 · 13 trinkets · 6W 1L · beats 100% of the day's teams
- Cone Snail L1, Pit Viper L1★, Cone Snail L1, Cone Snail L1, Cone Snail L1, Cone Snail L3★ · 9 trinkets · 5W 2L · beats 100% of the day's teams

**Day 9**
- Rhinoceros L2, Cone Snail L2, Cone Snail L1, Cone Snail L1, Cone Snail L1, Cone Snail L1 · 18 trinkets · 6W 2L · beats 100% of the day's teams
- Armadillo L3, Dragonfly L2, Komodo Dragon L2★, Secretary Bird L1, Pistol Shrimp L1, Duckling L10★ · 17 trinkets · 7W 1L · beats 100% of the day's teams
- Grasshopper L3★, Mantis Shrimp L7, Wombat L2★, Golden Eagle L3, Golden Eagle L1, Mantis Shrimp L8 · 5 trinkets · 8W 0L · beats 100% of the day's teams

**Day 10**
- Duckling L6★, Pistol Shrimp L1, Pit Viper L1, Baboon L3, Grasshopper L3, Fire Ant L3★ · 18 trinkets · 7W 2L · beats 100% of the day's teams
- Koala L1, Dragonfly L1, Golden Eagle L3, Water Dragon L1, Tortoise L3 · 8 trinkets · 8W 1L · beats 100% of the day's teams
- Golden Eagle L1, Golden Eagle L1, Golden Eagle L1, Golden Eagle L1, Golden Eagle L1, Golden Eagle L1 · 40 trinkets · 5W 4L · beats 100% of the day's teams

**Day 11**
- Hamster L2, Platypus L1, Jewel Beetle L1, Golden Eagle L3, Golden Eagle L2, Rhinoceros L1 · 43 trinkets · 6W 4L · beats 100% of the day's teams
- Grasshopper L3, Pistol Shrimp L1, Duckling L7, Zombie Ant L3, Secretary Bird L2, Golden Eagle L2 · 22 trinkets · 6W 4L · beats 100% of the day's teams
- Dragonfly L1, Koala L2, Golden Eagle L3, Water Dragon L1, Tortoise L3 · 8 trinkets · 9W 1L · beats 90% of the day's teams

**Day 12**
- Platypus L1, Platypus L1, Hamster L2, Barn Owl L1, Golden Eagle L2, Golden Eagle L3 · 46 trinkets · 7W 4L · beats 100% of the day's teams
- King Cobra L2, Pit Viper L2, Vulture L1, Golden Eagle L2★, Snow Monkey L2, Grasshopper L3 · 9 trinkets · 9W 2L · beats 100% of the day's teams
- Duckling L15★, Pistol Shrimp L2, Komodo Dragon L1, Grasshopper L3, Mantis Shrimp L6, Pistol Shrimp L1 · 28 trinkets · 7W 4L · beats 100% of the day's teams

**Day 13**
- Zombie Ant L3, Pistol Shrimp L1, Secretary Bird L3, Duckling L7, Secretary Bird L2, Golden Eagle L3 · 26 trinkets · 8W 4L · beats 100% of the day's teams
- Duckling L15★, Pistol Shrimp L2, Komodo Dragon L1, Mantis Shrimp L7, Pistol Shrimp L1, Grasshopper L3 · 28 trinkets · 8W 4L · beats 100% of the day's teams
- Golden Eagle L3, Platypus L1, Golden Eagle L2, Pit Viper L2, Hamster L2, Platypus L1 · 55 trinkets · 8W 4L · beats 90% of the day's teams

**Day 14**
- Pangolin L3, Pangolin L3, Blue Whale L1, Blue Whale L1, Blue Whale L3, Hamster L3 · 78 trinkets · 9W 4L · beats 100% of the day's teams
- Peachick L2, Red Panda Cub L1, Hamster L3, Golden Eagle L3, Golden Eagle L2, Blue Whale L1 · 31 trinkets · 9W 4L · beats 100% of the day's teams
- Elephant L1, Leafy Sea Dragon L1, Mountain Goat L2, Duckling L11, Elephant L2, Vulture L2 · 23 trinkets · 9W 4L · beats 90% of the day's teams

## Animals

Pick rate = share of strong library teams (top 30% of each day, 260 teams) that field the animal. Win rate = ladder fights won when the animal was on the team (last generation). Champion = on the final team of a last-generation champion (12 champions).

| animal | tier | pick rate (strong) | pick rate (all) | win rate | fights | champion teams |
|---|---|---|---|---|---|---|
| Duckling | T1 | 58% | 44% | 59% | 528 | 6 |
| Wombat | T1 | 47% | 46% | 59% | 597 | 1 |
| Grasshopper | T1 | 38% | 37% | 58% | 504 | 3 |
| Wasp | T1 | 19% | 21% | 51% | 314 | 0 |
| Golden Eagle | T4 | 18% | 13% | 52% | 115 | 8 |
| Armadillo | T1 | 18% | 15% | 66% | 218 | 0 |
| Fire Ant | T3 | 18% | 12% | 57% | 130 | 4 |
| Leveret | T1 | 15% | 12% | 60% | 177 | 0 |
| Stonefish | T1 | 13% | 11% | 61% | 178 | 1 |
| Cone Snail | T2 | 12% | 12% | 50% | 146 | 3 |
| Pistol Shrimp | T4 | 12% | 7% | 42% | 62 | 2 |
| Mantis Shrimp | T2 | 10% | 10% | 49% | 116 | 1 |
| Dragonfly | T3 | 10% | 6% | 53% | 66 | 3 |
| Rhinoceros | T3 | 10% | 10% | 45% | 96 | 2 |
| Snow Monkey | T3 | 8% | 10% | 41% | 99 | 3 |
| Pit Viper | T3 | 8% | 7% | 54% | 71 | 5 |
| Hamster | T2 | 8% | 11% | 38% | 125 | 0 |
| Baboon | T2 | 8% | 6% | 52% | 87 | 0 |
| Tortoise | T2 | 7% | 8% | 56% | 98 | 1 |
| Tadpole | T1 | 7% | 7% | 58% | 89 | 0 |
| Possum Kit | T1 | 7% | 11% | 53% | 158 | 0 |
| Raccoon | T1 | 7% | 11% | 44% | 163 | 0 |
| Fire-bellied Toad | T2 | 7% | 8% | 42% | 91 | 0 |
| Bowerbird Chick | T1 | 6% | 7% | 41% | 93 | 0 |
| Vampire Bat | T1 | 6% | 13% | 35% | 199 | 0 |
| Zombie Ant | T3 | 6% | 6% | 43% | 63 | 0 |
| Goldfish | T2 | 5% | 5% | 45% | 69 | 0 |
| Secretary Bird | T3 | 5% | 4% | 47% | 47 | 0 |
| Barn Owl | T3 | 5% | 5% | 30% | 57 | 1 |
| Koala | T4 | 5% | 3% | 48% | 33 | 1 |
| Water Dragon | T3 | 5% | 3% | 41% | 41 | 1 |
| Mountain Goat | T4 | 4% | 4% | 29% | 41 | 1 |
| Squirrel | T2 | 3% | 4% | 49% | 49 | 0 |
| Komodo Dragon | T4 | 3% | 4% | 29% | 34 | 1 |
| Centipede | T2 | 3% | 6% | 26% | 77 | 0 |
| Magpie | T3 | 3% | 2% | 36% | 22 | 0 |
| Blue Whale | T4 | 3% | 4% | 31% | 29 | 1 |
| Red Fox | T2 | 2% | 5% | 26% | 53 | 0 |
| Golden Scarab | T2 | 2% | 4% | 24% | 49 | 0 |
| Jellyfish | T3 | 2% | 3% | 33% | 39 | 0 |
| Vulture | T5 | 2% | 2% | 36% | 11 | 3 |
| Black Cat | T2 | 2% | 3% | 49% | 35 | 0 |
| Raven | T4 | 2% | 4% | 19% | 37 | 0 |
| Platypus | T5 | 2% | 1% | 80% | 5 | 1 |
| Red Panda Cub | T4 | 1% | 2% | 31% | 13 | 0 |
| Pangolin | T4 | 1% | 1% | 13% | 8 | 0 |
| Hermit Crab | T4 | 1% | 2% | 29% | 17 | 0 |
| King Cobra | T5 | 1% | 1% | 43% | 7 | 1 |
| Firefly | T1 | 1% | 2% | 50% | 38 | 0 |
| Elephant | T5 | 1% | 1% | 0% | 8 | 0 |
| Fire Salamander | T5 | 1% | 1% | 50% | 4 | 1 |
| Leafy Sea Dragon | T5 | 1% | 1% | 25% | 4 | 1 |
| Bearded Dragon | T2 | 0% | 4% | 17% | 35 | 0 |
| Cockroach | T3 | 0% | 2% | 29% | 28 | 0 |
| Jewel Beetle | T4 | 0% | 1% | 11% | 18 | 0 |
| Horned Lizard | T5 | 0% | 0% | 67% | 3 | 0 |
| Peachick | T5 | 0% | 0% | 0% | 2 | 0 |
| Rock Python | T3 | 0% | 1% | 7% | 15 | 0 |
| Hyena | T4 | 0% | 0% | 0% | 3 | 0 |
| Poison Dart Frog | T4 | 0% | 0% | 0% | 3 | 0 |
| Gorilla | T4 | 0% | 1% | 13% | 8 | 0 |
| Crocodile | T5 | 0% | 0% | - | 0 | 0 |
| Chameleon | T5 | 0% | 0% | 50% | 2 | 0 |
| Grizzly Bear | T5 | 0% | 0% | 0% | 2 | 0 |

**Never in the library:** Crocodile.

**Almost never (under 1% of teams):** Platypus, Pangolin, King Cobra, Fire Salamander, Leafy Sea Dragon, Horned Lizard, Peachick, Rock Python, Hyena, Poison Dart Frog, Gorilla, Chameleon, Grizzly Bear.

## Trinkets on strong teams (top 15)

Sharp Stick 56% · Hay Bale 52% · Acorn Stash 43% · Blue Ribbon 41% · Pacing Charm 38% · Trail Marker 36% · Wind Chime 32% · Dewdrop Ring 22% · Feed Coupon 22% · Shiny Collar 21% · Salt Lick 19% · Tusk Club 18% · Big Branch 18% · Pebble Ring 17% · Sparring Pad 17%

