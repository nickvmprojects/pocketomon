// Pocketomon · Region 2 "Wildlands": plain animals. Mechanics and numbers follow the user's region-2 sheet
// (Pocketomon Region 2 – Mon & Trinket Reference). Names, art and flavor are original.
// Text templates: {n} scales with level (n × level), {=n} is fixed, {%n} is n × level percent.
export const VERSION = '0.8.6';
export const REGION = { id: 'wild', name: 'Wildlands', tag: 'PLAIN ANIMALS · GRID BRAWLS' };

export const RULES = {
  battleSeconds: 30,
  hardCapSeconds: 60,
  suddenDeathRamp: 0.02,   // drain = maxHp × ramp × seconds into sudden death, every second
  teamSlots: 6,
  benchSlots: 4,
  shopSlots: 5,
  startLives: 5,
  winsToChampion: 10,
  rerollCost: 3,
  copyBias: 0.15,          // chance a shop slot shows an animal you already own
  shinyChance: 0.03,
  burnTick: 0.5,           // burn deals its stacks every 0.5s, then loses 1 stack
  poisonTick: 1,           // poison deals its stacks every 1s and never decays
  giftOptions: 3,
};

// team HP = 200 + 100 × Fibonacci(day): 300, 400, 500, 700, 1000, 1500, 2300, 3600, 5700, 9100...
const FIB = [1, 2]; while (FIB.length < 60) FIB.push(FIB[FIB.length - 1] + FIB[FIB.length - 2]);
export const teamHp = (day) => 200 + 100 * FIB[Math.max(0, Math.min(FIB.length, day) - 1)];
export const income = (day) => Math.min(25 + 7 * day, 80);

// Shop odds by day (in %): every day each unlocked tier above 1 gains 5% (cap 35%), taken from tier 1 (floor 5%),
// then from the next-lowest tier (floor 5%). Tier 2 unlocks on day 1, tier 3 on day 4, tier 4 on day 7, tier 5 on day 10.
// Day 1: 95/5 · day 4: 75/20/5 · day 7: 40/35/20/5 · day 10: 5/35/35/20/5 · day 16+: 5/5/20/35/35
const ODDS = [null];
{
  let o = [100, 0, 0, 0, 0];
  for (let d = 1; d <= 40; d++) {
    for (let t = 1; t < 5; t++) {
      const unlock = 1 + 3 * (t - 1);
      if (d < unlock) continue;
      const add = Math.min(5, 35 - o[t]);
      if (add <= 0) continue;
      let need = add;
      for (let k = 0; k < t && need > 0; k++) { const take = Math.min(need, o[k] - 5 > 0 ? o[k] - 5 : 0); o[k] -= take; need -= take; }
      o[t] += add - need;
    }
    ODDS.push(o.slice());
  }
}
export const oddsForDay = (day) => ODDS[Math.max(1, Math.min(ODDS.length - 1, day))].slice();
export const maxTierForDay = (day) => { const o = oddsForDay(day); let t = 1; o.forEach((v, i) => { if (v > 0) t = i + 1; }); return t; };

export const TYPES = {
  brawler: { name: 'Brawler', icon: '🥊', color: '#ff8f6b', dark: '#7a2f1c', voice: 'martial' },
  grass:   { name: 'Grass',   icon: '🌿', color: '#7bd389', dark: '#1f5a2c', voice: 'elven' },
  water:   { name: 'Water',   icon: '💧', color: '#4cc9f0', dark: '#0f4a66', voice: 'abyss' },
  fire:    { name: 'Fire',    icon: '🔥', color: '#ff9a3d', dark: '#7a3300', voice: 'fallen' },
  hoarder: { name: 'Hoarder', icon: '🧺', color: '#ffd166', dark: '#6b5210', voice: 'junk' },
  bug:     { name: 'Bug',     icon: '🐞', color: '#b5e48c', dark: '#3e5a1c', voice: 'clock' },
  ghost:   { name: 'Ghost',   icon: '👻', color: '#a29bfe', dark: '#34307a', voice: 'dream' },
  toxic:   { name: 'Toxic',   icon: '☠️', color: '#c77dff', dark: '#4a1f6e', voice: 'necro' },
  rock:    { name: 'Rock',    icon: '🪨', color: '#c9b79c', dark: '#5a4b33', voice: 'giants' },
  flying:  { name: 'Flying',  icon: '🪶', color: '#9ad7ff', dark: '#1f4f73', voice: 'zodiac' },
  dragon:  { name: 'Dragon',  icon: '🐉', color: '#ff5d8f', dark: '#6e1533', voice: 'zodiac' },
};
export const TYPE_KEYS = Object.keys(TYPES);
// the Legendary Egg's own type: not a real type (no synergies, not counted by Prism Collar, not in TYPE_KEYS)
TYPES.egg = { name: 'Egg', icon: '🥚', color: '#f3e6c4', dark: '#5c5240', voice: 'dream' };

const M = (id, name, tier, types, cost, cd, cast, text, o = {}) => ({ id, name, tier, types, cost, cd, cast, text, ...o });
// o: evo { name, when, text }, shiny { k: stats|cd|unique, text }, flavor, art, tags (UI marks)
export const MONS = [
  // ---------------- Tier 1 (Common)
  M('leveret', 'Leveret', 1, ['brawler', 'grass'], 10, 4.5, { dmg: 35 }, 'Evolves at level 3.',
    { evo: { name: 'Jackrabbit', when: 'lvl3', text: '**On Victory**: +{=120} Damage permanently.' }, shiny: { k: 'cd' }, flavor: 'All legs, no plan. Grows into its kick.' }),
  M('wombat', 'Wombat', 1, ['brawler'], 15, 4.0, { dmg: 50 }, '**Ongoing**: your team has +{50} HP. **On Victory**: this HP bonus grows by +{50}.',
    { shiny: { k: 'stats' }, flavor: 'Square, stubborn, and built like a door.', tags: ['ongoing', 'victory'] }),
  M('tadpole', 'Tadpole', 1, ['water'], 10, 4.0, { dmg: 10, heal: 10 }, 'Evolves at level 3.',
    { evo: { name: 'Bullfrog', when: 'lvl3', text: 'When any of your animals levels up from a merge, this gains +{=50} Damage and +{=50} Heal permanently.' }, shiny: { k: 'cd' }, flavor: 'Mostly tail. Wait for it.' }),
  M('bowerchick', 'Bowerbird Chick', 1, ['fire', 'hoarder'], 10, 5.0, { burn: 4 }, 'Evolves after you collect 5 more trinkets.',
    { evo: { name: 'Bowerbird', when: 'trinkets', need: 5, text: 'Its cast adds **Burn** equal to its level × the number of different trinkets you hold.' }, shiny: { k: 'unique', text: 'Evolves after 3 trinkets instead of 5.' }, flavor: 'Decorates its nest with anything that glints, especially embers.' }),
  M('firefly', 'Firefly', 1, ['bug', 'fire'], 5, 4.0, { burn: 1 }, 'Merging gives it +1 **Multicast** per level instead of bigger numbers.',
    { lvlMulti: 1, scale: { burn: 0 }, shiny: { k: 'unique', text: '+1 Burn per cast.' }, flavor: 'A small light with big intentions.' }),
  M('grasshopper', 'Grasshopper', 1, ['bug', 'grass'], 15, 4.0, { dmg: 40 }, '**On Bought**: animals in the shop get +{5} Damage for the rest of the run.',
    { shiny: { k: 'unique', text: 'On Bought also gives your team +5 Damage permanently.' }, flavor: 'Tells every other bug in the meadow you are coming.', tags: ['bought'] }),
  M('possumkit', 'Possum Kit', 1, ['ghost'], 10, 4.0, { dmg: 20 }, 'Evolves after it is **Knocked Out** 3 times.',
    { evo: { name: 'Possum', when: 'ko', need: 3, text: 'When this is **Knocked Out**, it gains +{1} **Multicast** permanently.' }, shiny: { k: 'unique', text: 'Evolves after 2 knockouts instead of 3.' }, flavor: 'Plays dead. Practices a lot.' }),
  M('vampbat', 'Vampire Bat', 1, ['ghost', 'toxic'], 15, 3.5, { poison: 1 }, '**Battle Start**: **Knock Out** adjacent allies, and gain +{4} **Poison** this battle for each one.',
    { shiny: { k: 'stats' }, flavor: 'Friends are just snacks that haven\'t met it yet.', tags: ['start'] }),
  M('raccoon', 'Raccoon', 1, ['hoarder'], 15, 6.5, { dmg: 40 }, '**Battle Start**: gain {1} **Junk** trinket.',
    { shiny: { k: 'unique', text: '25% chance each Junk is a random Common trinket instead.' }, flavor: 'Calls it recycling.', tags: ['start'] }),
  M('stonefish', 'Stonefish', 1, ['rock', 'toxic'], 10, 5.0, { shield: 30, poison: 2 }, '',
    { shiny: { k: 'stats' }, flavor: 'Looks like a rock. Stings like a decision you regret.' }),
  M('armadillo', 'Armadillo', 1, ['rock'], 10, 6.5, { shield: 120 }, '**On Cast**: −{=20} Shield this battle.',
    { shiny: { k: 'unique', text: 'Only loses 10 Shield per cast.' }, flavor: 'Rolls up. Rolls out. Gets a little tired.', tags: ['cast'] }),
  M('duckling', 'Duckling', 1, ['water', 'flying'], 10, 6.5, { dmg: 30, heal: 30 }, 'Merges with a copy of its own level (1+1 → 2, 2+2 → 3, ...). No level cap. Each level gives +1 **Multicast** instead of bigger numbers.',
    { lvlMulti: 1, scale: { dmg: 0, heal: 0 }, shiny: { k: 'cd' }, flavor: 'Follows the leader. Then becomes the leader. Then keeps going.' }),
  M('wasp', 'Wasp', 1, ['bug', 'toxic'], 15, 3.5, { dmg: 2, poison: 2 }, '**On Bought**: **Toxic** animals in the shop get +{1} **Poison** for the rest of the run.',
    { shiny: { k: 'stats' }, flavor: 'Not angry. Just efficient.', tags: ['bought'] }),
  // ---------------- Tier 2 (Uncommon)
  M('squirrel', 'Squirrel', 2, ['grass'], 20, 4.5, { dmg: 50 }, 'At the start of each day, animals in your shop get +{50} Damage.',
    { shiny: { k: 'unique', text: 'The daily buff also hits Grass animals on your team.' }, flavor: 'Buries acorns everywhere. Forgets half. Forests happen.', tags: ['day'] }),
  M('tortoise', 'Tortoise', 2, ['rock', 'grass'], 20, 7.0, { shield: 100 }, '**On Cast**: +{70} Damage and +{70} Shield this battle.',
    { shiny: { k: 'cd' }, flavor: 'Slow start, unstoppable finish.', tags: ['cast'] }),
  M('beardragon', 'Bearded Dragon', 2, ['dragon'], 30, 7.0, { dmg: 40 }, '**On Cast**: the ally behind gets +{%3} Cooldown Speed permanently.',
    { shiny: { k: 'unique', text: 'Also gives the ally in front the speed.' }, flavor: 'Puffs up its beard and cheers from the back.', tags: ['cast'] }),
  M('firetoad', 'Fire-bellied Toad', 2, ['fire', 'toxic'], 30, 6.0, { burn: 1, poison: 1 }, '**Battle Start**: +{4} **Burn** and +{4} **Poison** permanently.',
    { shiny: { k: 'stats' }, flavor: 'Flashes its belly. You should take the hint.', tags: ['start'] }),
  M('conesnail', 'Cone Snail', 2, ['rock', 'toxic'], 20, 4.0, { poison: 5 }, '**Ongoing**: has extra Shield equal to {%100} of the **Poison** stacks on the enemy.',
    { shiny: { k: 'stats' }, flavor: 'Pretty shell. Do not pick it up.', tags: ['ongoing'] }),
  M('redfox', 'Red Fox', 2, ['fire', 'ghost'], 30, 6.0, { burn: 6 }, 'When this or an ally is **Knocked Out**, this gains +{3} **Burn** permanently.',
    { shiny: { k: 'cd' }, flavor: 'Vanishes into the brush, leaves smoke behind.', tags: ['react'] }),
  M('scarab', 'Golden Scarab', 2, ['bug'], 25, 2.0, { dmg: 1 }, 'At the start of each day, this gains +{20} Sell Value permanently if it is on your team.',
    { shiny: { k: 'unique', text: 'Sells for double its Sell Value.' }, flavor: 'Rolls dung into gold, somehow.', tags: ['day'] }),
  M('mantis', 'Mantis Shrimp', 2, ['water', 'brawler'], 20, 5.5, { dmg: 50 }, '**On Victory**: this levels up. No level cap.',
    { shiny: { k: 'cd' }, flavor: 'Punches at the speed of a bullet. Every win makes it worse.', tags: ['victory'] }),
  M('blackcat', 'Black Cat', 2, ['hoarder', 'ghost'], 20, 13.0, { dmg: 200 }, 'When this is **Knocked Out**: gain {1} random Common trinket.',
    { shiny: { k: 'unique', text: 'Its trinket is Uncommon instead of Common.' }, flavor: 'Nine lives, each with a souvenir.', tags: ['react'] }),
  M('hamster', 'Hamster', 2, ['brawler', 'hoarder'], 25, 6.5, { dmg: 100 }, '**On Victory**: gain {1} random Common trinket.',
    { shiny: { k: 'stats' }, flavor: 'Cheeks full of loot. Fists full of fury.', tags: ['victory'] }),
  M('baboon', 'Baboon', 2, ['brawler'], 15, 6.0, { dmg: 75 }, '**On Battle Lost**: activate the **On Victory** abilities of adjacent allies {1} time(s).',
    { shiny: { k: 'cd' }, flavor: 'Loses gracefully. Then throws things.', tags: ['react'] }),
  M('centipede', 'Centipede', 2, ['bug', 'toxic'], 30, 5.0, { poison: 6 }, 'When you buy a **Bug** animal, this gets +{%10} Cooldown Speed permanently.',
    { shiny: { k: 'stats' }, flavor: 'A hundred legs, and it uses every one to hurry.', tags: ['shop'] }),
  M('goldfish', 'Goldfish', 2, ['water'], 20, 9.0, { heal: 80 }, 'On its first cast each battle, the ally above levels up by {lv} this battle (max level 3).',
    { shiny: { k: 'unique', text: 'Also levels up the ally below.' }, flavor: 'Forgets everything except how to help.', tags: ['cast'] }),
  // ---------------- Tier 3 (Rare)
  M('dragonfly', 'Dragonfly', 3, ['bug', 'flying'], 30, 3.5, { dmg: 20, multi: 2 }, '**On Bought**: the next **Flying** animal you buy gets +{1} **Multicast**. Lost if this is sold first.',
    { shiny: { k: 'stats' }, flavor: 'Four wings, two strikes, zero hesitation.', tags: ['bought'] }),
  M('zombieant', 'Zombie Ant', 3, ['toxic', 'bug'], 25, 4.0, { poison: 8 }, '**On Bought**: the next animal you buy becomes **Toxic** and gets +{8} **Poison**. Lost if this is sold first.',
    { shiny: { k: 'unique', text: 'Infects the next 2 animals you buy.' }, flavor: 'It isn\'t in charge. The mushroom is.', tags: ['bought'] }),
  M('magpie', 'Magpie', 3, ['hoarder'], 40, 6.0, {}, 'When you gain a trinket: +{50} Damage permanently.',
    { shiny: { k: 'unique', text: 'When bought, also counts every trinket you already own.' }, flavor: 'Steals shiny things and gets meaner about it.', tags: ['react'] }),
  M('waterdragon', 'Water Dragon', 3, ['dragon'], 40, 3.0, { dmg: 5 }, '**On Cast**: **Charge** the ally behind by {1}s. (Water Dragons can\'t be charged.)',
    { shiny: { k: 'unique', text: 'Charges both the ally behind and in front.' }, flavor: 'Drums on the water to wake the others.', tags: ['cast'] }),
  M('secbird', 'Secretary Bird', 3, ['brawler', 'flying'], 40, 4.5, { dmg: 30, multi: 2 }, '**On Victory**: this and all your allies get +{20} Damage permanently.',
    { shiny: { k: 'stats' }, flavor: 'Kicks snakes for a living. Takes notes after.', tags: ['victory'] }),
  M('jellyfish', 'Jellyfish', 3, ['water'], 35, 5.0, { dmg: 20, heal: 30 }, '**Battle Start**: allies of level 3 or higher get +{15} Damage and +{15} Heal permanently.',
    { shiny: { k: 'unique', text: 'Buffs allies of level 2 or higher.' }, flavor: 'No brain, all mentor.', tags: ['start'] }),
  M('python', 'Rock Python', 3, ['rock', 'ghost'], 40, 8.5, { dmg: 80 }, '**On Cast**: **Knock Out** adjacent allies and gain +{32} Shield permanently for each one.',
    { shiny: { k: 'cd' }, flavor: 'Hugs are its love language. Unfortunately.', tags: ['cast'] }),
  M('fireant', 'Fire Ant', 3, ['fire'], 25, 4.0, { burn: 5 }, '**On Cast**: +{10} **Burn** this battle.',
    { shiny: { k: 'cd' }, flavor: 'One ant is a nuisance. It never comes alone.', tags: ['cast'] }),
  M('rhino', 'Rhinoceros', 3, ['rock'], 30, 15.0, { dmg: 200 }, 'Also casts whenever an ally gives Shield. (Not other Rhinoceroses.) Merging gives it +1 **Multicast** per level instead of bigger numbers.',
    { lvlMulti: 1, scale: { dmg: 0 }, shiny: { k: 'unique', text: 'Also casts when an ally Heals.' }, flavor: 'Charges at anything that clanks.', tags: ['react'] }),
  M('barnowl', 'Barn Owl', 3, ['ghost'], 35, 3.0, { dmg: 50 }, '**On Cast**: **Knocked Out** allies come back and get +{%15} Cooldown Speed this battle.',
    { shiny: { k: 'stats' }, flavor: 'A pale face in the rafters. The fallen get back up.', tags: ['cast'] }),
  M('cockroach', 'Cockroach', 3, ['bug', 'grass'], 40, 6.0, {}, '**On Bought**: +{30} Damage permanently for each life you have lost this run.',
    { shiny: { k: 'stats' }, flavor: 'Survived everything. Holds grudges about all of it.', tags: ['bought'] }),
  M('snowmonkey', 'Snow Monkey', 3, ['fire', 'water'], 40, 3.5, { heal: 30, burn: 5 }, '**On Cast**: **Charge** adjacent **Fire** and **Water** allies by {1}s. (Snow Monkeys can\'t be charged.)',
    { shiny: { k: 'unique', text: 'Charges all Fire and Water allies, not just adjacent ones.' }, flavor: 'Soaks in hot springs. Splashes everyone.', tags: ['cast'] }),
  M('pitviper', 'Pit Viper', 3, ['toxic', 'hoarder'], 35, 6.5, { poison: 5, multi: 2 }, 'When you gain a trinket: +{4} **Poison** permanently.',
    { shiny: { k: 'cd' }, flavor: 'Senses heat, hoards fangs.', tags: ['react'] }),
  // ---------------- Tier 4 (Super Rare)
  M('raven', 'Raven', 4, ['flying', 'ghost'], 50, 5.5, { dmg: 50, multi: 2 }, 'When any animal is **Knocked Out**, this gains +{60} Damage permanently.',
    { shiny: { k: 'stats' }, flavor: 'Always shows up right after something goes wrong.', tags: ['react'] }),
  M('komodo', 'Komodo Dragon', 4, ['dragon'], 30, 6.5, { dmg: 130 }, '**Battle Start**: switches off the abilities of every **Ongoing** animal in its row (both teams).',
    { shiny: { k: 'unique', text: 'Switches off Ongoing animals in every row.' }, flavor: 'One bite and everything just... stops.', tags: ['start'] }),
  M('hyena', 'Hyena', 4, ['ghost'], 45, 6.0, { dmg: 40 }, 'When an ally is **Knocked Out**, this gains {%85} of its Damage this battle. (Not from other Hyenas.)',
    { shiny: { k: 'cd' }, flavor: 'Laughs at funerals. Takes the leftovers.', tags: ['react'] }),
  M('dartfrog', 'Poison Dart Frog', 4, ['toxic'], 45, 8.0, { poison: 20 }, 'When a **Toxic** ally casts, it gets +{%5} Cooldown Speed this battle.',
    { shiny: { k: 'stats' }, flavor: 'Tiny, neon, and the reason nobody licks frogs twice.', tags: ['react'] }),
  M('pandacub', 'Red Panda Cub', 4, ['fire'], 50, 6.0, { dmg: 50, burn: 5 }, 'Evolves after your team applies **Burn** 20 times.',
    { evo: { name: 'Red Panda', when: 'burns', need: 20, text: '**On Cast**: +{=2} **Burn** permanently.' }, shiny: { k: 'unique', text: 'Evolves after 12 Burns instead of 20.' }, flavor: 'Fluffy tail, ember heart.' }),
  M('jewelbeetle', 'Jewel Beetle', 4, ['bug'], 50, 6.0, { dmg: 150 }, '**On Cast**: activate the **On Bought** ability of the ally above {1} time(s).',
    { shiny: { k: 'unique', text: 'Also activates the ally below.' }, flavor: 'Its shell shows every color you\'ve ever bought.', tags: ['cast'] }),
  M('koala', 'Koala', 4, ['grass'], 50, 7.0, { dmg: 150 }, '**Battle Start**: adjacent **Grass** allies get +{%7} Cooldown Speed permanently.',
    { shiny: { k: 'unique', text: 'Buffs every Grass ally, not just adjacent ones.' }, flavor: 'Sleeps 20 hours a day so the others don\'t have to.', tags: ['start'] }),
  M('pangolin', 'Pangolin', 4, ['hoarder', 'rock'], 45, 8.0, { dmg: 100, shield: 100 }, '**Battle Start**: +{4} Damage and +{4} Shield permanently for each trinket you own.',
    { shiny: { k: 'stats' }, flavor: 'Wears its savings as armor.', tags: ['start'] }),
  M('gorilla', 'Gorilla', 4, ['grass', 'brawler'], 50, 4.0, { dmg: 50 }, '**On Victory**: this and your **Grass** allies get +{%10} Cooldown Speed permanently.',
    { shiny: { k: 'cd' }, flavor: 'Gentle with the troop. Not with anyone else.', tags: ['victory'] }),
  M('goat', 'Mountain Goat', 4, ['rock'], 50, 6.5, { shield: 90 }, '**On Cast**: make {=1} random **Rock** ally cast too. (Not other Mountain Goats.) Merging gives it +1 **Multicast** per level and +50% Shield per level.',
    { lvlMulti: 1, scale: { shield: 0.5 }, shiny: { k: 'unique', text: 'Picks your strongest Rock ally instead of a random one.' }, flavor: 'Sure-footed. Yells encouragement from cliffs.', tags: ['cast'] }),
  M('whale', 'Blue Whale', 4, ['water'], 45, 8.0, { heal: 200 }, '**Ongoing**: +{160} Damage and +{160} Heal for each ally of level 3 or higher.',
    { shiny: { k: 'unique', text: 'Counts allies of level 2 or higher.' }, flavor: 'Sings to the strongest of the pod.', tags: ['ongoing'] }),
  M('hermitcrab', 'Hermit Crab', 4, ['hoarder'], 55, 8.0, { dmg: 160 }, '**Ongoing**: the ally behind gets +{%0.5} Cooldown Speed for each trinket you own.',
    { shiny: { k: 'stats' }, flavor: 'Trades up shells. Shares the hurry.', tags: ['ongoing'] }),
  M('pistolshrimp', 'Pistol Shrimp', 4, ['fire', 'water'], 50, 9.0, { heal: 40, burn: 6 }, 'Also casts whenever an ally of level 3 or higher casts. (Not other Pistol Shrimps.)',
    { shiny: { k: 'unique', text: 'Reacts to allies of level 2 or higher.' }, flavor: 'Snaps so hard the water boils.', tags: ['react'] }),
  M('eagle', 'Golden Eagle', 4, ['brawler', 'flying'], 45, 4.5, { dmg: 50, multi: 2 }, '**Ongoing**: +{50} Damage for each win this run.',
    { shiny: { k: 'cd' }, flavor: 'Every victory is another feather.', tags: ['ongoing'] }),
  // ---------------- Tier 5 (Legendary)
  M('elephant', 'Elephant', 5, ['rock'], 55, 5.5, { shield: 500 }, '**On Cast**: allies gain Damage this battle equal to {x0.8} their Shield.',
    { shiny: { k: 'stats' }, flavor: 'Never forgets who stood behind it.', tags: ['cast'] }),
  M('crocodile', 'Crocodile', 5, ['dragon'], 60, 5.0, { dmg: 100 }, '**On Cast**: activate the **Battle Start** abilities of adjacent allies {1} time(s), and this battle its Cooldown is {=6}s longer.',
    { shiny: { k: 'unique', text: 'Its cooldown only grows by 3s.' }, flavor: 'Two hundred million years of ambush practice.', tags: ['cast'] }),
  M('platypus', 'Platypus', 5, ['hoarder'], 60, 6.0, { dmg: 100 }, 'Whenever this casts: gain {1} random trinket, then the next one this battle is one rarity higher.',
    { shiny: { k: 'unique', text: 'Its first trinket is already Uncommon.' }, flavor: 'Nobody knows what it is. It knows exactly what it wants.', tags: ['cast'] }),
  M('cobra', 'King Cobra', 5, ['toxic'], 55, 3.0, { poison: 10 }, '**Battle Start**: gain **Poison** this battle equal to {%100} of your allies\' total Poison. (Not from other King Cobras.)',
    { shiny: { k: 'cd' }, flavor: 'Rises up and collects everyone\'s venom.', tags: ['start'] }),
  M('chameleon', 'Chameleon', 5, ['dragon'], 50, 4.0, { dmg: 100 }, 'The ally behind applies its **Ongoing** abilities {1} extra time(s).',
    { shiny: { k: 'unique', text: 'Works on both adjacent allies, not just the one behind.' }, flavor: 'Becomes whatever its friends need it to be.', tags: ['ongoing'] }),
  M('salamander', 'Fire Salamander', 5, ['dragon', 'fire'], 55, 8.0, { dmg: 400 }, '**Ongoing**: has extra **Burn** equal to {%50} of the Burn stacks on the enemy.',
    { shiny: { k: 'stats' }, flavor: 'Was said to live in flames. It just prefers them.', tags: ['ongoing'] }),
  M('grizzly', 'Grizzly Bear', 5, ['brawler'], 55, 6.0, { dmg: 300 }, '**On Cast**: activate the **On Victory** ability of the ally above {1} time(s).',
    { shiny: { k: 'unique', text: 'Also activates the ally below.' }, flavor: 'Celebrates early. Usually right.', tags: ['cast'] }),
  M('hornlizard', 'Horned Lizard', 5, ['dragon'], 60, 8.0, { dmg: 100 }, '**On Cast**: the ally in front gets +{1} **Multicast** this battle, and this battle its Cooldown is {=8}s longer.',
    { shiny: { k: 'unique', text: 'Its cooldown only grows by 4s.' }, flavor: 'Lends its horns to whoever stands in front.', tags: ['cast'] }),
  M('peachick', 'Peachick', 5, ['flying', 'grass'], 60, 7.0, { dmg: 50, multi: 2 }, 'Evolves after your team deals 10000 non-status damage.',
    { evo: { name: 'Peacock', when: 'damage', need: 10000, text: '**Ongoing**: your **Flying** and **Grass** allies have +{=1} **Multicast**.' }, shiny: { k: 'unique', text: 'Evolves after 6000 damage instead of 10000.' }, flavor: 'Plain now. Just wait for the tail.' }),
  M('seadragon', 'Leafy Sea Dragon', 5, ['dragon', 'water'], 55, 7.0, { heal: 400 }, '**On Cast**: adjacent allies level up by {lv} this battle (max level 3).',
    { shiny: { k: 'cd' }, flavor: 'Drifts like seaweed. Lifts everyone it touches.', tags: ['cast'] }),
  M('vulture', 'Vulture', 5, ['ghost'], 45, 7.5, {}, '**On Cast**: **Knock Out** the enemy opposite this and take {%100} of its stats this battle (except Cooldown).',
    { shiny: { k: 'cd' }, flavor: 'Patient. Then very, very not.', tags: ['cast'] }),
];
// The Legendary Egg (day 5 event): fights as a weak egg, then hatches into the tier 5 animal it carries (inst.hatch).
export const EGG = M('legegg', 'Legendary Egg', 5, ['egg'], 0, 10.0, { dmg: 1 }, 'Hatches into a tier 5 animal at the start of a later day. Sells for 0 gold while it is an egg.',
  { shiny: { k: 'cd' }, flavor: 'Warm, heavy, and humming.' });
export const MON = Object.fromEntries([...MONS, EGG].map(x => [x.id, x]));
export const SHINY_TEXT = { stats: '+25% to all its numbers.', cd: 'Cooldown 1s shorter.' };
export const shinyText = (def) => def.shiny.k === 'unique' ? def.shiny.text : SHINY_TEXT[def.shiny.k];
export const price = (def) => def.cost;
export const sellPerCopy = (def) => Math.floor(def.cost / 2);

// level multiplier for cast numbers: +100% per level (×1, ×2, ×3 ... no cap for animals that level forever)
export const lvMult = (lvl) => Math.max(1, lvl);
// per-number level scaling: +100% per level by default; some animals scale a number differently (Goat Shield +50%)
export const castMult = (def, key, lvl) => 1 + (Math.max(1, lvl) - 1) * ((def.scale && def.scale[key]) ?? 1);
// 'lv' token: battle level-ups granted (Goldfish, Sea Dragon): 1 at level 1, 2 from level 2
export const lvGrant = (lvl) => (lvl >= 2 ? 2 : 1);

export const KEYWORDS = {
  Burn: 'Every 0.5s the enemy team takes damage equal to its Burn stacks, then loses 1 stack. Hits Shield first.',
  Poison: 'Every second the enemy team takes damage equal to its Poison stacks. Poison never wears off. Hits Shield first.',
  Multicast: 'The whole cast happens this many times in a row, including its On Cast ability.',
  Charge: 'Fills a cooldown by that many seconds right away.',
  'Knock Out': 'The animal leaves the battle: it stops casting and its Ongoing ability stops.',
  'Knocked Out': 'The animal leaves the battle: it stops casting and its Ongoing ability stops.',
  Ongoing: 'Always active while the animal is in the battle.',
  'Battle Start': 'Happens once when the battle begins, in slot order.',
  'On Cast': 'Happens every time this animal casts.',
  'On Victory': 'Happens after your team wins a battle.',
  'On Battle Lost': 'Happens after your team loses a battle.',
  'On Bought': 'Happens when you buy this animal from the shop.',
  Junk: 'A trinket with no effect. It still counts as a trinket.',
  Toxic: 'An animal type. Toxic animals usually stack Poison.',
  Flying: 'An animal type.',
  Grass: 'An animal type.',
  Rock: 'An animal type.',
  Bug: 'An animal type.',
  Fire: 'An animal type.',
  Water: 'An animal type.',
};

// grid: slot = row × 3 + column. Column 2 (rightmost) is the front, facing the enemy. Row 0 is the top.
export const colOf = (p) => p % 3, rowOf = (p) => Math.floor(p / 3);
export const AT = {
  front: (p) => (colOf(p) < 2 ? p + 1 : -1),
  behind: (p) => (colOf(p) > 0 ? p - 1 : -1),
  above: (p) => (rowOf(p) > 0 ? p - 3 : -1),
  below: (p) => (rowOf(p) < 1 ? p + 3 : -1),
};
export const adjacent = (p) => [AT.front(p), AT.behind(p), AT.above(p), AT.below(p)].filter(x => x >= 0);
export const TOP_MIDDLE = 1;

// ------------------------------------------------------------------ trinkets
// tier 0 = junk. u: unique (max 1). fx keys are read by the engine / run logic.
const T = (id, name, tier, icon, desc, fx = {}, u = false) => ({ id, name, tier, icon, desc, fx, unique: u });
export const TRINKETS = [
  // junk (no effect)
  T('j_cap', 'Bottle Cap', 0, '🧢', 'Junk. No effect, but it counts as a trinket.'),
  T('j_pebble', 'Shiny Pebble', 0, '🪨', 'Junk. No effect, but it counts as a trinket.'),
  T('j_spoon', 'Bent Spoon', 0, '🥄', 'Junk. No effect, but it counts as a trinket.'),
  T('j_button', 'Lost Button', 0, '🔘', 'Junk. No effect, but it counts as a trinket.'),
  T('j_feather', 'Old Feather', 0, '🪶', 'Junk. No effect, but it counts as a trinket.'),
  // tier 1 (Common)
  T('coupon', 'Feed Coupon', 1, '🎟️', 'The first tier 1 animal you buy each day is free.', { freeT1: 1 }, true),
  T('pad', 'Sparring Pad', 1, '🥊', 'On Victory: your team gets +5 Damage permanently.', { winDmg: 5 }),
  T('collar', 'Shiny Collar', 1, '📿', 'At the start of each day, a random animal you own gets +8 Sell Value.', { daySell: 8 }),
  T('acorns', 'Acorn Stash', 1, '🌰', '+3 gold income each day.', { income: 3 }),
  T('ribbon', 'Blue Ribbon', 1, '🎗️', 'On Victory: +8 gold.', { winGold: 8 }),
  T('bone', 'Buried Bone', 1, '🦴', 'The next time you lose a battle, gain a random trinket of the highest tier your shop can roll. Then it\'s used up.', { lossGift: 1 }),
  T('twinseed', 'Twin Seeds', 1, '🌱', 'Your next gift trinket (not unique) comes with 1 extra copy. Then it\'s used up.', { dupNext: 1 }),
  T('saltlick', 'Salt Lick', 1, '🧂', 'Tier 1 animals show up twice as often in your shop.', { lureT1: 1 }, true),
  T('chime', 'Wind Chime', 1, '🎐', 'Animals in your shop have +4% Cooldown Speed.', { shopSpd: 4 }),
  T('marker', 'Trail Marker', 1, '🚩', 'Your animals in the back column (leftmost) have +4% Cooldown Speed.', { backSpd: 4 }),
  T('dewring', 'Dewdrop Ring', 1, '💍', 'Animals in your shop have +10% Heal.', { shopHealP: 10 }),
  T('whistle', 'Dog Whistle', 1, '📯', 'The next animal you buy gets +12% Cooldown Speed. Then it\'s used up.', { nextSpd: 12 }),
  T('pacing', 'Pacing Charm', 1, '⏳', 'Battle Start: a random animal on your team gets +4% Cooldown Speed permanently.', { startSpd: 4 }, true),
  T('pebring', 'Pebble Ring', 1, '⭕', 'Animals in your shop have +10% Shield.', { shopShieldP: 10 }),
  T('haybale', 'Hay Bale', 1, '🌾', '+100 team HP.', { hp: 100 }),
  T('oldmap', 'Old Map', 1, '🗺️', 'Your next gift offers trinkets one rarity higher. Then it\'s used up.', { mapNext: 1 }),
  T('stick', 'Sharp Stick', 1, '🪵', 'Your animals have +5 Damage.', { dmg: 5 }),
  // tier 2 (Uncommon)
  T('bugnet', 'Butterfly Net', 2, '🦋', 'Bug animals in the shop cost 3 gold less.', { bugOff: 3 }, true),
  T('turtlecrest', 'Turtle Crest', 2, '🛡️', 'Battle Start: your front column (rightmost) gets +10% Shield permanently.', { startFrontShieldP: 10 }),
  T('echoshell', 'Echo Shell', 2, '🐚', 'Your animals\' On Bought abilities happen one extra time.', { echoBought: 1 }, true),
  T('emberbell', 'Ember Bell', 2, '🔔', 'Fire animals in your shop have +5 Burn.', { shopFireBurn: 5 }),
  T('emberstone', 'Ember Stone', 2, '🔥', 'Your Fire animals have +3 Burn.', { fireBurn: 3 }),
  T('mitts', 'Bear Paw Mitts', 2, '🧤', 'Take every choice from your next gift. Then it\'s used up.', { greedyNext: 1 }),
  T('permit', 'Market Permit', 2, '📜', 'Your shop odds are 1 day ahead (higher tiers sooner).', { rank: 1 }),
  T('cache', 'Squirrel Cache', 2, '🐿️', 'At the end of each day, +1 gold for every 10 gold you have.', { interest: 1 }, true),
  T('venombell', 'Venom Bell', 2, '🛎️', 'Toxic animals in your shop have +6 Poison.', { shopToxicPoison: 6 }),
  T('venomsac', 'Venom Sac', 2, '🧪', 'Your Toxic animals have +3 Poison.', { toxicPoison: 3 }),
  T('headband', 'Head Start Band', 2, '🎽', 'The first animal you buy each day gets +20 Damage.', { firstDmg: 20 }),
  T('feather', 'Leader\'s Feather', 2, '🪶', 'Your top middle animal has +20 Damage.', { topDmg: 20 }),
  T('banner', 'Rally Banner', 2, '🏳️', 'Battle Start: your back column (leftmost) gets +12 Damage permanently.', { startBackDmg: 12 }),
  T('seacrest', 'Seashell Crest', 2, '🔰', 'Battle Start: your front column (rightmost) gets +10% Heal permanently.', { startFrontHealP: 10 }),
  T('branch', 'Big Branch', 2, '🌳', 'Your animals with a cooldown of 5s or more have +20% Damage.', { slowDmgP: 20 }),
  T('honeylure', 'Honey Lure', 2, '🍯', 'Tier 1 and 2 animals show up more often in your shop.', { lureT12: 1 }, true),
  // tier 3 (Rare)
  T('herdbell', 'Herd Bell', 3, '🐄', 'All your animals count as adjacent to each other.', { allAdj: 1 }, true),
  T('bluepher', 'Blue Pheromone', 3, '💙', 'Your next 5 shops only stock tier 3 animals.', { onlyTier: 3 }),
  T('clover', 'Four-leaf Clover', 3, '🍀', 'Gain 10 free rerolls.', { rerolls: 10 }, true),
  T('wolffang', 'Lone Wolf Fang', 3, '🐺', 'Battle Start: if you only have 1 animal, it gets +1 Multicast permanently and this breaks.', { lone: 1 }, true),
  T('tripseed', 'Triplet Seeds', 3, '🌻', 'Your next gift trinket (not unique) comes with 2 extra copies. Then it\'s used up.', { dupNext: 2 }),
  T('tusk', 'Tusk Club', 3, '🦣', 'Battle Start: your animal with the longest cooldown gets +50% Damage this battle.', { tusk: 50 }, true),
  T('thunderbell', 'Thunder Bell', 3, '⚡', 'Animals in your shop have +25 Damage.', { shopDmg: 25 }),
  T('dice', 'Loaded Dice', 3, '🎲', 'The first shop each day only stocks the highest tier your shop can roll.', { rigged: 1 }, true),
  T('moss', 'Healing Moss', 3, '🍃', 'Your team receives 25% more Heal.', { healRecv: 25 }),
  T('hide', 'Thick Hide', 3, '🐘', 'Your team receives 25% more Shield.', { shieldRecv: 25 }),
  T('scrapclaw', 'Scrap Claw', 3, '🦀', 'Your animals have +2 Damage for each Common trinket you own.', { perCommon: 2 }),
  T('molt', 'Molting Shell', 3, '🦞', 'When an animal levels up from a merge, it gets +12% Cooldown Speed permanently.', { mergeSpd: 12 }),
  T('swiftcrest', 'Swift Crest', 3, '💨', 'Your front column (rightmost) has +15% Cooldown Speed.', { frontSpd: 15 }),
  T('bugjar', 'Bug Jar', 3, '🫙', 'Your Bug animals have +20% Damage.', { bugDmgP: 20 }),
  T('horn', 'Howling Horn', 3, '📣', 'Battle Start: your animals get +10 Damage permanently.', { startDmg: 10 }),
  // tier 4 (Super Rare)
  T('stormbell', 'Storm Bell', 4, '🌩️', 'Animals in your shop have +25% Cooldown Speed.', { shopSpd: 25 }),
  T('sunlamp', 'Sun Lamp', 4, '☀️', 'Your Grass animals only need 2 copies to reach level 2.', { grassTwo: 1 }, true),
  T('falcon', 'Falcon Crown', 4, '👑', 'Your top middle animal has +20% Cooldown Speed.', { topSpd: 20 }),
  T('talon', 'Razor Talon', 4, '🦅', 'Your Flying animals have +1 Multicast.', { flyMulti: 1 }),
  T('purplepher', 'Purple Pheromone', 4, '💜', 'Your next 5 shops only stock tier 4 animals.', { onlyTier: 4 }),
  T('trwhistle', 'Trainer\'s Whistle', 4, '😗', 'Choose another trainer and gain their perk too.', { mask: 1 }),
  T('stampede', 'Stampede Flag', 4, '🏁', 'Battle Start: your back column (leftmost) gets +8% Cooldown Speed permanently.', { startBackSpd: 8 }),
  T('quickfeather', 'Quick Feather', 4, '🕊️', 'Your animals have +10% Cooldown Speed.', { spd: 10 }),
  T('chorus', 'Dawn Chorus', 4, '🌅', 'Your animals\' Battle Start abilities happen one extra time.', { echoStart: 1 }, true),
  T('glider', 'Glider Wings', 4, '🪽', 'Animals in your shop gain the Flying type.', { shopFly: 1 }, true),
  T('tonic', 'Growth Tonic', 4, '🧃', 'The next animal you buy levels up. Then it\'s used up.', { tonic: 1 }),
  T('pass', 'Members\' Pass', 4, '🎫', 'Your shop no longer stocks tier 1 or 2 animals.', { vip: 1 }, true),
  // tier 5 (Legendary)
  T('boulder', 'Boulder', 5, '🗿', '+5000 team HP.', { hp: 5000 }),
  T('drumlog', 'Drumming Log', 5, '🥁', 'Whenever your animals cast, they get +10 Damage this battle.', { castDmg: 10 }),
  T('goldpher', 'Gold Pheromone', 5, '💛', 'Your next 5 shops only stock tier 5 animals.', { onlyTier: 5 }),
  T('mammoth', 'Mammoth Tusk', 5, '🐘', 'Your animals with a cooldown of 5s or more have +70% to all their numbers (not Cooldown or Multicast).', { slowAllP: 70 }),
  T('fangneck', 'Fang Necklace', 5, '📿', 'Your animals have +3% Damage for each trinket you own.', { perTrinketDmgP: 3 }),
  T('jelly', 'Royal Jelly', 5, '🍯', 'Battle Start: your tier 1 and 2 animals permanently become level 3 (if lower).', { jelly: 1 }, true),
  T('avalanche', 'Avalanche Bell', 5, '🏔️', 'Animals in your shop have +300 Damage.', { shopDmg: 300 }),
  T('burrow', 'Treasure Burrow', 5, '🕳️', 'On Battle Lost: gain a random Legendary trinket (not unique).', { lossLegend: 1 }, true),
  T('eaglecrown', 'Eagle Crown', 5, '🦅', 'Your top middle animal has +1 Multicast.', { topMulti: 1 }, true),
  T('primal', 'Primal Stone', 5, '💎', 'Whenever your animals gain flat numbers, they gain 80% more (not Multicast or % bonuses).', { primal: 80 }),
  // tier 6 (Mythical)
  T('alphacrown', 'Pack Leader\'s Crown', 6, '🌟', 'Battle Start: every animal\'s Damage becomes your top middle animal\'s Damage this battle.', { alpha: 1 }, true),
  T('ancientfang', 'Ancient Fang', 6, '🦷', 'Your animals have +350 Damage.', { dmg: 350 }),
  T('goldnest', 'Golden Nest', 6, '🪺', 'On Victory: +100 gold.', { winGold: 100 }),
  T('mane', 'Lion\'s Mane', 6, '🦁', 'Your top middle animal has +80% to all its numbers (not Cooldown or Multicast).', { topAllP: 80 }),
  T('elixir', 'Elixir of Growth', 6, '⚗️', 'When an animal reaches level 3, it levels up again. Then it\'s used up.', { elixir: 1 }),
  T('rainbowpher', 'Rainbow Pheromone', 6, '🌈', 'Your next shop has a shiny tier 5 animal.', { shinyLegend: 1 }),
  T('rainbowscale', 'Rainbow Scale', 6, '✨', 'Every animal in your shop is shiny.', { allShiny: 1 }, true),
  T('endless', 'Endless Seeds', 6, '🌳', 'Every gift trinket (not unique) comes with 1 extra copy.', { dupAll: 1 }, true),
];
TRINKETS.push(T('laststand', 'Last Stand', 4, '🫀', '+25% team HP. (Only from the comeback event.)', { hpP: 25 }, true));
TRINKETS[TRINKETS.length - 1].special = true;
// v0.8.5 day 5 event uniques (only from events)
for (const t of [
  T('prismcollar', 'Prism Collar', 3, '🌈', 'Your animals have +5 Damage for each different type on your team.', { typeDmg: 5 }, true),
  T('ironfeed', 'Iron Feed', 3, '🥩', 'Your animals have +20 Damage.', { dmg: 20 }, true),
  T('pocketwatch', 'Pocket Watch', 3, '⏱️', 'Your animals have +5% Cooldown Speed.', { spd: 5 }, true),
]) { t.special = true; TRINKETS.push(t); }
export const TRINKET = Object.fromEntries(TRINKETS.map(t => [t.id, t]));
export const JUNK = TRINKETS.filter(t => t.tier === 0).map(t => t.id);
export const TIER_NAMES = ['Junk', 'Common', 'Uncommon', 'Rare', 'Super Rare', 'Legendary', 'Mythical'];
export const trinketBonus = (ids) => {
  const b = {};
  for (const id of ids || []) { const t = TRINKET[id]; if (!t) continue; for (const [k, v] of Object.entries(t.fx)) b[k] = (b[k] || 0) + v; }
  return b;
};
// one-shot trinkets: removed when used
export const CONSUMED = ['bone', 'twinseed', 'tripseed', 'whistle', 'oldmap', 'mitts', 'tonic', 'elixir', 'rainbowpher', 'wolffang'];

// ------------------------------------------------------------------ trainers (the first event of every run)
export const TRAINERS = [
  { id: 'ranger', name: 'Ranger Rosa', face: '🧢', perk: '+1 free reroll every day.' },
  { id: 'keeper', name: 'Zookeeper Zed', face: '🧑‍🌾', perk: 'Start with 2 random tier 1 animals.' },
  { id: 'farmer', name: 'Farmer Fern', face: '👩‍🌾', perk: '+5 gold income every day.' },
  { id: 'vet', name: 'Vet Vera', face: '🩺', perk: 'Start with 1 extra life.' },
  { id: 'collector', name: 'Collector Cole', face: '🧐', perk: 'Start with a random tier 2 trinket.' },
  { id: 'breeder', name: 'Breeder Bea', face: '🐣', perk: 'Animals that level up from a merge get +10% Cooldown Speed permanently.' },
  { id: 'gambler', name: 'Gambler Gus', face: '🎩', perk: 'Gifts offer 4 trinkets instead of 3.' },
  { id: 'scout', name: 'Scout Sami', face: '🔭', perk: 'Your shop shows 6 animals instead of 5.' },
];
export const TRAINER = Object.fromEntries(TRAINERS.map(t => [t.id, t]));

export const RANKS = [
  { name: 'Egg', icon: '🥚', color: '#efe9dc' },
  { name: 'Hatchling', icon: '🐣', color: '#ffe066' },
  { name: 'Cub', icon: '🐻', color: '#c08a5a' },
  { name: 'Hunter', icon: '🐺', color: '#9aa4ad' },
  { name: 'Alpha', icon: '🦁', color: '#ffb347' },
  { name: 'Apex', icon: '🦅', color: '#ffd54a' },
  { name: 'Legend', icon: '🐉', color: '#ff5d8f' },
  { name: 'Mythic', icon: '🦄', color: '#c77dff' },
];
export const RANK_RULE = { up: 6, stay: 5 };
export const rankDelta = (wins) => wins >= RANK_RULE.up ? 1 : wins === RANK_RULE.stay ? 0 : -1;

export const BOT_NAMES = ['Ranger Rick', 'Birdwatcher Bo', 'Farmer Fran', 'Keeper Kai', 'Vet Vince', 'Hiker Hana', 'Angler Abe', 'Beekeeper Bea', 'Trapper Tom', 'Shepherd Sol', 'Falconer Fay',
  'Herder Hal', 'Botanist Bree', 'Tracker Tess', 'Diver Dot', 'Camper Cam', 'Poacher Pete (reformed)', 'Safari Sue', 'Zoo Intern Zoe', 'Scout Sam', 'Old Man Ozzie', 'Pond Kid Pip', 'Mushroom Mo',
  'Llama Lady Lin', 'Duck Whisperer Dee', 'Mud Racer Max', 'Night Owl Nia', 'Goat Yoga Gil', 'Fisher Fitz', 'Hedgehog Hugh', 'Ferret Fiona', 'Possum Paul', 'Crab Queen Cora', 'Gecko Greg'];

export const CHANGELOG = [
  { v: '0.8.6', date: 'Dec 2026', notes: [
    'Game Boy Color look: the whole game sits in a purple GBC with a POWER LED and the rainbow POCKETOMON label. Pixel font, ink borders, white dialogue boxes, patterned screens, and every sprite redrawn in 3 shades + ink.',
    'Cleaner cards: the colour is the animal\'s type, the inner band is its tier (grey, green, blue, purple, gold). Team cards show the name, level and one main number; shop cards show the name and price. Everything else is on the tap card.',
    'Tap cards look like trading cards: the ability reads like an attack, with tabs for Now, the next levels and the evolved form.',
    'Live totals: animals that grow "for each" win, trinket or ally (Golden Eagle, Hermit Crab, Pangolin, Blue Whale, Vampire Bat, Rock Python, Cockroach, Bowerbird, King Cobra, Cone Snail, Salamander) show their current total in the shop, on the team and in battle.',
    'Shiny animals get a slow rainbow sheen over their type colour.',
    'STEP mode: watch battles one action at a time with NEXT (hold to fast-forward). Repeats are condensed, burn and poison ticks are bundled. A narrator box tells what happens in both LIVE and STEP. Your choice is remembered.',
    'Big moments (biggest hit, K.O.s, evolutions, comebacks, sudden death, final blow) get a ★, a flash and a short pause. The result screen lists them: tap one to replay from there, or replay the whole battle.',
    'The Lab keeps running while you play (LAB pill at the top), saves its progress and picks up again after a reload, keeps the screen awake on the Lab screen, and can run 10,000 runs. Tap an animal in a report to see its card.',
  ] },
  { v: '0.8.5', date: 'Dec 2026', notes: [
    'One action, one trinket: a buy or event pick that sets off a chain of merges gives a single trinket (of the animal\'s tier). Every Duckling merge counts.',
    'Evolutions happen mid-battle the moment their goal is met (Bowerbird Chick, Possum Kit, Panda Cub, Peachick), with an EVOLVED pop.',
    'Rhinoceros and Firefly gain +1 Multicast per level instead of bigger numbers. Shiny Firefly: +1 Burn per cast.',
    'New day 5 events: Sparkle Spring (make an animal shiny), Mysterious Nest (a Legendary Egg that hatches into a tier 5 animal two days later), Old Trainer (train a level 1 to level 2). Each has a unique trinket or 20 gold.',
    'Days 9, 13, 17...: a mystery top-tier animal, a trinket pick, or gold (30, 40, then +10).',
    'Selling gives back half of what the animal\'s level is worth (level 2 = 3 copies, level 3 = 6).',
    'Battle cards show what each cast puts out (damage, heal, shield, burn, poison, Multicast). Multicast repeats are shown one by one, and the result screen counts casts.',
  ] },
  { v: '0.8.4', date: 'Dec 2026', notes: [
    'Duckling: merges only with a copy of its own level (1+1 → 2, 2+2 → 3, ...), no cap. Each level gives +1 Multicast instead of bigger numbers, and a common trinket the first time it reaches each level.',
    'Animal cards have preview tabs: see the next levels and the evolved form before you commit.',
    'Shinies are recoloured and wear a shimmering foil border.',
    'The lock now locks the whole shop for the next day. Reroll on a locked shop unlocks it first, so you never reroll by accident.',
    'Smoother battles: lighter animations, and effects turn down on their own if your phone struggles (switch in the menu).',
    'The Lab (small link on the title screen): simulate hundreds of runs with casual, tryhard or evolved players and see which builds win.',
  ] },
  { v: '0.8.3', date: 'Dec 2026', notes: [
    'Golden Eagle: +50 Damage per win (was +60).',
  ] },
  { v: '0.8.2', date: 'Dec 2026', notes: [
    'Multicast now repeats the whole cast, On Cast ability included.',
    'Mountain Goat: merging gives +1 Multicast per level and +50% Shield per level (90 / 135 / 180). Each cast wakes up 1 Rock ally, so a level 3 Goat makes its Rock friend cast 3 times.',
    'Smarter opponents: a population of bots evolved over many generations, testing every buy and layout in simulation and climbing a ladder of ever stronger teams.',
    'Ranked matches you against stronger evolved teams as your rank rises. Normal runs never meet the weakest 30% of teams anymore.',
  ] },
  { v: '0.8.1', date: 'Dec 2026', notes: [
    'Shop odds now climb a little every day (tier 1: 95% on day 1). Tier 3 appears on day 4, tier 4 on day 7, tier 5 on day 10.',
    'Team HP is 200 + 100 × Fibonacci(day). Income is 25 + 7 per day (max 80). Rerolls cost 3.',
    'Events only on days 1, 5, 9, 13...: a trinket (tier 2, then 3, 4, 5), gold (day × 4), or a unique trinket one tier higher.',
    'No more gift after every battle: merges give the trinket now (pick 1 of 3 of the animal\'s tier). The Duckling gets one every level.',
    'Lose 4 times and a comeback event appears: a mystery level 2 tier 4 animal, 1 of 3 tier 4 trinkets, or Last Stand (+25% team HP).',
    'Smaller sprites with more room around them.',
  ] },
  { v: '0.8.0', date: 'Dec 2026', notes: [
    'New region: Wildlands. Pick it from the region switch on the title screen. Its saves, rank and opponents are separate from the Rift.',
    '64 plain animals across 5 tiers and 11 types, on a 3×2 grid where the right column faces the enemy.',
    'Burn ticks every 0.5s and fades, Poison ticks every second and never fades, and both hit Shield first.',
    'Knockouts, revives, multicast, charge, battle-only level ups, and evolutions for a few animals.',
    'Shiny animals (3% of shop offers): +25% numbers, 1s faster, or a unique twist.',
    'A trinket gift after every battle (pick 1 of 3), 77 trinkets in 6 rarities, and 8 trainers.',
  ] },
];
