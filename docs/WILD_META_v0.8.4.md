# Wildlands meta report, v0.8.2

Made by `tools/wild_evolve.mjs` (evolving smart bots on a ladder) and `tools/wild_meta.mjs`. The numbers are bot play, so treat them as a strong-player estimate, not gospel.

## Evolution, generation by generation

Smart bots: 96 per generation, evolved. Casual bots: 32 per generation, the old v0.8.1 bots (half of them "tryhard"), kept as a yardstick. Every bot climbs a ladder: each win makes the next opponent stronger (target strength percentile 30% + 7% per win).

| gen | smart champion % | casual champion % | smart avg wins | casual avg wins | archetypes of the top 25% |
|---|---|---|---|---|---|
| 1 | 0% | 0% | 5.2 | 3.2 | water 4, duck 3, rock 3, fire 2, flying 2, brawler 2, dragon 2, bug 1, none 1, hoarder 1, ghost 1, toxic 1, grass 1 |
| 2 | 8% | 0% | 5.6 | 2.1 | water 6, brawler 4, rock 3, none 3, dragon 3, duck 1, flying 1, hoarder 1, fire 1, toxic 1 |
| 3 | 10% | 0% | 6.2 | 2.9 | rock 5, brawler 4, water 4, dragon 3, flying 2, fire 2, none 2, hoarder 1, grass 1 |
| 4 | 13% | 0% | 5.4 | 2.6 | water 6, rock 6, brawler 5, none 3, dragon 2, flying 1, fire 1 |
| 5 | 5% | 0% | 5.0 | 2.7 | water 5, brawler 5, rock 5, none 4, fire 2, hoarder 1, dragon 1, toxic 1 |
| 6 | 8% | 0% | 5.9 | 2.9 | rock 8, water 6, brawler 5, none 4, toxic 1 |
| 7 | 7% | 0% | 5.8 | 3.0 | rock 9, brawler 6, water 5, grass 2, fire 1, toxic 1 |
| 8 | 7% | 0% | 5.6 | 2.7 | rock 7, water 6, brawler 5, grass 3, dragon 2, fire 1 |
| 9 | 4% | 0% | 5.9 | 2.4 | water 9, rock 5, grass 2, brawler 2, dragon 1, duck 1, toxic 1, none 1, ghost 1, fire 1 |
| 10 | 9% | 0% | 5.7 | 2.9 | water 9, rock 9, brawler 2, ghost 1, grass 1, none 1, toxic 1 |
| 11 | 3% | 0% | 5.5 | 2.9 | water 7, rock 6, grass 5, brawler 3, hoarder 1, ghost 1, duck 1 |
| 12 | 9% | 0% | 5.8 | 2.7 | water 7, rock 5, grass 4, brawler 3, none 2, hoarder 2, duck 1 |
| 13 | 4% | 0% | 5.4 | 2.8 | brawler 6, water 4, hoarder 3, rock 3, grass 2, ghost 2, none 2, duck 1, bug 1 |
| 14 | 9% | 0% | 5.8 | 2.2 | brawler 7, hoarder 5, rock 3, ghost 3, none 2, water 2, fire 1, grass 1 |
| 15 | 10% | 0% | 5.9 | 2.7 | hoarder 7, brawler 6, none 3, water 2, fire 2, ghost 1, rock 1, duck 1, grass 1 |
| 16 | 3% | 0% | 6.1 | 2.5 | brawler 9, hoarder 5, fire 3, grass 2, toxic 2, flying 1, water 1, duck 1 |
| 17 | 11% | 0% | 5.8 | 2.9 | brawler 10, toxic 3, hoarder 3, flying 2, grass 2, fire 2, none 1, water 1 |
| 18 | 18% | 0% | 5.9 | 2.6 | brawler 12, fire 3, toxic 3, hoarder 3, flying 2, water 1 |
| 19 | 3% | 0% | 5.2 | 2.4 | brawler 12, flying 3, hoarder 3, fire 2, duck 1, grass 1, none 1, toxic 1 |
| 20 | 16% | 0% | 6.5 | 2.1 | brawler 12, hoarder 3, none 3, fire 2, toxic 2, grass 1, flying 1 |
| 21 | 8% | 0% | 5.3 | 1.7 | brawler 12, grass 3, none 3, toxic 2, hoarder 2, fire 1, duck 1 |
| 22 | 5% | 0% | 5.7 | 2.3 | brawler 10, toxic 5, fire 2, hoarder 2, none 2, duck 1, dragon 1, grass 1 |
| 23 | 6% | 0% | 5.7 | 2.0 | brawler 10, toxic 6, hoarder 3, grass 3, fire 1, none 1 |
| 24 | 4% | 0% | 5.9 | 2.2 | brawler 9, toxic 4, none 3, grass 3, hoarder 2, bug 1, fire 1, dragon 1 |

## Last generation by starting plan

The plan is only the seed: genomes drift a lot by mutation and crossover, so the label is where the bot started, not what it ended up building.

| plan | bots | champions | avg wins |
|---|---|---|---|
| brawler | 40 | 2 | 6.0 |
| toxic | 19 | 0 | 5.9 |
| grass | 10 | 0 | 5.2 |
| none | 8 | 1 | 6.6 |
| hoarder | 7 | 1 | 5.6 |
| fire | 4 | 0 | 6.0 |
| bug | 2 | 0 | 7.0 |
| duck | 2 | 0 | 3.5 |
| flying | 2 | 0 | 5.0 |
| dragon | 1 | 0 | 8.0 |
| rock | 1 | 0 | 5.0 |

## Kill times by day (last generation, all ladder fights)

| day | team HP | fights | median time | under 6s | over 30s (sudden death) | smart win % |
|---|---|---|---|---|---|---|
| 1 | 300 | 128 | 22.0s | 0% | 21% | 84% |
| 2 | 400 | 128 | 16.0s | 0% | 2% | 75% |
| 3 | 500 | 128 | 15.0s | 0% | 4% | 78% |
| 4 | 700 | 128 | 13.0s | 0% | 2% | 63% |
| 5 | 1000 | 128 | 13.5s | 0% | 0% | 75% |
| 6 | 1500 | 123 | 16.0s | 0% | 1% | 60% |
| 7 | 2300 | 114 | 15.4s | 0% | 0% | 45% |
| 8 | 3600 | 107 | 15.9s | 0% | 0% | 31% |
| 9 | 5700 | 91 | 16.0s | 0% | 2% | 33% |
| 10 | 9100 | 79 | 15.0s | 0% | 4% | 24% |
| 11 | 14600 | 52 | 17.0s | 0% | 0% | 27% |
| 12 | 23500 | 35 | 14.1s | 3% | 0% | 23% |
| 13 | 37900 | 24 | 16.0s | 13% | 4% | 21% |
| 14 | 61200 | 7 | 12.5s | 0% | 14% | 29% |

## Elite vs elite: does Fibonacci HP hold up?

The 10 strongest library teams of each day fight each other (both directions, 90 fights per day).

| day | team HP | median time | over 30s | over 45s |
|---|---|---|---|---|
| 1 | 300 | 24.0s | 29% | 0% |
| 2 | 400 | 16.0s | 2% | 0% |
| 3 | 500 | 16.0s | 0% | 0% |
| 4 | 700 | 12.0s | 0% | 0% |
| 5 | 1000 | 12.0s | 0% | 0% |
| 6 | 1500 | 14.0s | 0% | 0% |
| 7 | 2300 | 13.5s | 0% | 0% |
| 8 | 3600 | 15.0s | 9% | 0% |
| 9 | 5700 | 12.3s | 2% | 0% |
| 10 | 9100 | 13.4s | 0% | 0% |
| 11 | 14600 | 13.9s | 0% | 0% |
| 12 | 23500 | 14.5s | 0% | 0% |
| 13 | 37900 | 14.4s | 0% | 0% |
| 14 | 61200 | 11.5s | 2% | 0% |

## Strongest teams per day (library, top 3 by strength)

**Day 1**
- Grasshopper L1, Possum Kit L1, Wombat L1, Bowerbird Chick L1 · 0 trinkets · 0W 0L · beats 100% of the day's teams
- Leveret L1, Leveret L1, Armadillo L1 · 0 trinkets · 0W 0L · beats 100% of the day's teams
- Wombat L1, Wombat L1 · 1 trinkets · 0W 0L · beats 100% of the day's teams

**Day 2**
- Duckling L2, Squirrel L1, Duckling L1, Squirrel L1 · 1 trinkets · 0W 1L · beats 100% of the day's teams
- Duckling L1, Baboon L1, Baboon L1, Duckling L2, Stonefish L1, Leveret L1 · 1 trinkets · 1W 0L · beats 100% of the day's teams
- Tortoise L1, Armadillo L1, Tortoise L1, Armadillo L1 · 1 trinkets · 1W 0L · beats 100% of the day's teams

**Day 3**
- Wombat L1, Raccoon L1, Hamster L1, Wombat L1, Hamster L1, Stonefish L2 · 3 trinkets · 1W 1L · beats 100% of the day's teams
- Stonefish L1, Leveret L1, Wombat L2, Squirrel L1, Wombat L1, Wombat L1 · 1 trinkets · 1W 1L · beats 100% of the day's teams
- Hamster L1, Grasshopper L1★, Wombat L2, Leveret L1, Raccoon L1, Possum Kit L1 · 2 trinkets · 2W 0L · beats 100% of the day's teams

**Day 4**
- Wasp L1, Vampire Bat L1, Wombat L1, Cone Snail L2, Wombat L1, Vampire Bat L1★ · 1 trinkets · 3W 0L · beats 100% of the day's teams
- Wombat L3★, Stonefish L2, Grasshopper L1, Duckling L2, Leveret L1, Leveret L1 · 5 trinkets · 2W 1L · beats 100% of the day's teams
- Leveret L1, Leveret L3⇧, Wombat L2, Squirrel L1, Wombat L1, Wombat L1 · 4 trinkets · 2W 1L · beats 100% of the day's teams

**Day 5**
- Hamster L2, Tortoise L2, Wombat L1, Wombat L2, Squirrel L1, Tortoise L1 · 5 trinkets · 3W 1L · beats 100% of the day's teams
- Wombat L2, Duckling L3★, Possum Kit L3, Bowerbird Chick L3⇧, Armadillo L2, Wombat L1 · 12 trinkets · 3W 1L · beats 100% of the day's teams
- Wombat L1★, Grasshopper L3, Mantis Shrimp L4, Grasshopper L3, Mantis Shrimp L1 · 6 trinkets · 4W 0L · beats 100% of the day's teams

**Day 6**
- Wombat L2, Red Fox L1, Vampire Bat L3★, Wasp L2, Cone Snail L2, Centipede L1 · 7 trinkets · 4W 1L · beats 100% of the day's teams
- Wombat L1, Duckling L3★, Wombat L2, Bowerbird Chick L3⇧, Possum Kit L3, Jellyfish L1 · 12 trinkets · 4W 1L · beats 100% of the day's teams
- Tortoise L2★, Tortoise L1★, Hamster L2, Tortoise L3★, Tortoise L1, Wombat L3 · 16 trinkets · 4W 1L · beats 100% of the day's teams

**Day 7**
- Golden Scarab L1, Golden Scarab L2, Fire Ant L2, Duckling L4, Leveret L1, Wombat L3 · 11 trinkets · 6W 0L · beats 100% of the day's teams
- Tortoise L2★, Hamster L2, Komodo Dragon L1, Tortoise L3★, Gorilla L1, Wombat L3 · 18 trinkets · 5W 1L · beats 100% of the day's teams
- Wombat L3★, Rhinoceros L2, Stonefish L1, Stonefish L3, Stonefish L1, Stonefish L1 · 15 trinkets · 5W 1L · beats 100% of the day's teams

**Day 8**
- Secretary Bird L2★, Wombat L3★, Stonefish L3, Golden Eagle L1, Rhinoceros L2, Stonefish L1 · 15 trinkets · 6W 1L · beats 100% of the day's teams
- Wombat L3, Poison Dart Frog L1, Cone Snail L2★, Mountain Goat L1★, Poison Dart Frog L1, Goldfish L1 · 7 trinkets · 6W 1L · beats 100% of the day's teams
- Cone Snail L1, Cone Snail L2, Cone Snail L2, Cone Snail L2, Cone Snail L2, Cone Snail L1 · 11 trinkets · 4W 3L · beats 100% of the day's teams

**Day 9**
- Rhinoceros L2, Stonefish L1, Golden Eagle L1, Wombat L3★, Secretary Bird L2★, Stonefish L3 · 15 trinkets · 7W 1L · beats 100% of the day's teams
- Golden Eagle L1, Grasshopper L3★, Raven L1, Golden Eagle L2, Water Dragon L1, Raven L1 · 7 trinkets · 6W 2L · beats 100% of the day's teams
- Centipede L2★, Centipede L1★, Tadpole L3⇧, Grasshopper L3, Golden Eagle L3★, Hermit Crab L1 · 11 trinkets · 6W 2L · beats 100% of the day's teams

**Day 10**
- Wombat L2, Wasp L3, Pit Viper L3, Tadpole L3⇧, Wombat L3, Pit Viper L2★ · 16 trinkets · 7W 2L · beats 100% of the day's teams
- Golden Eagle L1, Wasp L3, Pistol Shrimp L2★, Duckling L4★, Secretary Bird L1, Possum Kit L3★ · 12 trinkets · 5W 4L · beats 100% of the day's teams
- Tortoise L2, Golden Eagle L3, Rhinoceros L1, Wombat L2, Mountain Goat L2 · 13 trinkets · 9W 0L · beats 100% of the day's teams

**Day 11**
- Golden Eagle L1, Golden Eagle L1, Golden Eagle L2, Pit Viper L3, Golden Eagle L1, Tadpole L3⇧ · 20 trinkets · 6W 4L · beats 100% of the day's teams
- Tortoise L3★, Hamster L3, Gorilla L2, Komodo Dragon L2, Elephant L2, Tortoise L3★ · 28 trinkets · 7W 3L · beats 100% of the day's teams
- Golden Eagle L1, Golden Eagle L2★, Golden Eagle L1, Golden Eagle L1, Elephant L2, Elephant L2 · 20 trinkets · 7W 3L · beats 100% of the day's teams

**Day 12**
- Golden Eagle L2, Golden Eagle L2, Golden Eagle L2, Golden Eagle L2, Golden Eagle L2, Golden Eagle L2 · 16 trinkets · 7W 4L · beats 100% of the day's teams
- Tortoise L3★, Komodo Dragon L2, Elephant L2, Tortoise L3★, Hamster L3, Gorilla L2 · 31 trinkets · 8W 3L · beats 100% of the day's teams
- Elephant L2, Elephant L3, Leveret L3⇧, Golden Eagle L2★, Wombat L3, Squirrel L3 · 22 trinkets · 8W 3L · beats 100% of the day's teams

**Day 13**
- Mountain Goat L1, Mountain Goat L1, Mountain Goat L1, Mountain Goat L1, Tortoise L3★, Elephant L2 · 32 trinkets · 8W 4L · beats 100% of the day's teams
- Elephant L3, Elephant L3, Leveret L3⇧, Golden Eagle L2★, Elephant L1, Squirrel L3 · 24 trinkets · 9W 3L · beats 100% of the day's teams
- Golden Eagle L3★, Hermit Crab L1, Pistol Shrimp L2, Centipede L2★, Centipede L1, Tadpole L3⇧ · 15 trinkets · 8W 4L · beats 90% of the day's teams

**Day 14**
- Leveret L3⇧, Leveret L3⇧, Leveret L3⇧, Pistol Shrimp L3, Leveret L3⇧, Leveret L3⇧ · 24 trinkets · 9W 4L · beats 100% of the day's teams
- Mountain Goat L1, Mountain Goat L1, Tortoise L3★, Mountain Goat L1, Mountain Goat L1, Elephant L2 · 32 trinkets · 9W 4L · beats 90% of the day's teams
- Mountain Goat L3, Golden Eagle L1, Mountain Goat L1, Rhinoceros L1, Tortoise L3, Rhinoceros L2 · 22 trinkets · 9W 4L · beats 80% of the day's teams

**Day 15**
- Secretary Bird L2★, Golden Eagle L2, Golden Eagle L1, Golden Eagle L1, Golden Eagle L1, Golden Eagle L1 · 17 trinkets · 9W 5L · beats 50% of the day's teams

## Animals

Pick rate = share of strong library teams (top 30% of each day, 260 teams) that field the animal. Win rate = ladder fights won when the animal was on the team (last generation). Champion = on the final team of a last-generation champion (4 champions).

| animal | tier | pick rate (strong) | pick rate (all) | win rate | fights | champion teams |
|---|---|---|---|---|---|---|
| Wombat | T1 | 58% | 51% | 57% | 687 | 1 |
| Grasshopper | T1 | 29% | 34% | 51% | 477 | 0 |
| Duckling | T1 | 22% | 20% | 59% | 285 | 0 |
| Leveret | T1 | 21% | 18% | 60% | 243 | 1 |
| Wasp | T1 | 20% | 22% | 45% | 308 | 0 |
| Armadillo | T1 | 17% | 17% | 66% | 225 | 0 |
| Stonefish | T1 | 16% | 18% | 61% | 274 | 0 |
| Golden Eagle | T4 | 14% | 12% | 32% | 102 | 3 |
| Cone Snail | T2 | 13% | 10% | 51% | 120 | 0 |
| Tortoise | T2 | 12% | 12% | 53% | 140 | 2 |
| Tadpole | T1 | 12% | 9% | 52% | 120 | 0 |
| Rhinoceros | T3 | 11% | 9% | 48% | 97 | 1 |
| Mantis Shrimp | T2 | 10% | 12% | 37% | 143 | 0 |
| Vampire Bat | T1 | 10% | 16% | 43% | 220 | 0 |
| Possum Kit | T1 | 9% | 10% | 52% | 143 | 0 |
| Hamster | T2 | 9% | 10% | 48% | 118 | 0 |
| Mountain Goat | T4 | 8% | 6% | 38% | 52 | 2 |
| Dragonfly | T3 | 8% | 8% | 33% | 89 | 0 |
| Squirrel | T2 | 8% | 6% | 56% | 75 | 1 |
| Goldfish | T2 | 7% | 8% | 44% | 94 | 0 |
| Pistol Shrimp | T4 | 7% | 4% | 31% | 42 | 0 |
| Pit Viper | T3 | 7% | 6% | 34% | 62 | 0 |
| Raccoon | T1 | 7% | 12% | 42% | 166 | 0 |
| Fire Ant | T3 | 6% | 6% | 37% | 62 | 0 |
| Centipede | T2 | 6% | 6% | 27% | 85 | 0 |
| Secretary Bird | T3 | 6% | 8% | 30% | 80 | 0 |
| Bowerbird Chick | T1 | 5% | 6% | 48% | 82 | 0 |
| Elephant | T5 | 5% | 2% | 53% | 15 | 2 |
| Snow Monkey | T3 | 4% | 8% | 24% | 87 | 0 |
| Golden Scarab | T2 | 4% | 5% | 32% | 57 | 0 |
| Baboon | T2 | 4% | 5% | 52% | 73 | 0 |
| Zombie Ant | T3 | 3% | 4% | 40% | 40 | 0 |
| Komodo Dragon | T4 | 3% | 3% | 31% | 29 | 0 |
| Water Dragon | T3 | 3% | 3% | 16% | 31 | 0 |
| Jellyfish | T3 | 3% | 3% | 24% | 38 | 0 |
| Firefly | T1 | 2% | 3% | 54% | 37 | 0 |
| Fire-bellied Toad | T2 | 2% | 6% | 25% | 61 | 0 |
| Raven | T4 | 2% | 2% | 37% | 19 | 0 |
| King Cobra | T5 | 2% | 1% | 33% | 9 | 0 |
| Gorilla | T4 | 2% | 1% | 27% | 15 | 0 |
| Hermit Crab | T4 | 2% | 2% | 16% | 19 | 0 |
| Leafy Sea Dragon | T5 | 2% | 1% | 36% | 11 | 0 |
| Red Fox | T2 | 2% | 5% | 21% | 56 | 0 |
| Magpie | T3 | 2% | 2% | 23% | 26 | 0 |
| Blue Whale | T4 | 2% | 3% | 11% | 27 | 0 |
| Vulture | T5 | 2% | 2% | 63% | 8 | 1 |
| Barn Owl | T3 | 1% | 2% | 31% | 32 | 0 |
| Poison Dart Frog | T4 | 1% | 2% | 15% | 20 | 0 |
| Koala | T4 | 1% | 2% | 43% | 23 | 0 |
| Pangolin | T4 | 1% | 1% | 9% | 11 | 0 |
| Black Cat | T2 | 1% | 3% | 39% | 31 | 0 |
| Cockroach | T3 | 1% | 2% | 18% | 17 | 0 |
| Jewel Beetle | T4 | 0% | 1% | 7% | 14 | 0 |
| Bearded Dragon | T2 | 0% | 2% | 14% | 29 | 0 |
| Rock Python | T3 | 0% | 1% | 0% | 13 | 0 |
| Hyena | T4 | 0% | 0% | 0% | 6 | 0 |
| Red Panda Cub | T4 | 0% | 1% | 0% | 5 | 0 |
| Crocodile | T5 | 0% | 0% | 0% | 1 | 0 |
| Platypus | T5 | 0% | 0% | 0% | 1 | 0 |
| Chameleon | T5 | 0% | 0% | 50% | 2 | 0 |
| Fire Salamander | T5 | 0% | 0% | 0% | 1 | 0 |
| Grizzly Bear | T5 | 0% | 0% | - | 0 | 0 |
| Horned Lizard | T5 | 0% | 0% | - | 0 | 0 |
| Peachick | T5 | 0% | 0% | 0% | 1 | 0 |

**Never in the library:** Grizzly Bear.

**Almost never (under 1% of teams):** Rock Python, Hyena, Red Panda Cub, Crocodile, Platypus, Chameleon, Fire Salamander, Horned Lizard, Peachick.

## Trinkets on strong teams (top 15)

Hay Bale 48% · Sharp Stick 47% · Blue Ribbon 40% · Acorn Stash 37% · Trail Marker 36% · Pacing Charm 31% · Feed Coupon 27% · Sparring Pad 19% · Big Branch 19% · Pebble Ring 18% · Rally Banner 18% · Leader's Feather 17% · Dewdrop Ring 16% · Salt Lick 14% · Tusk Club 14%

