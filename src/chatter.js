// What the three dwarves say. Edit the text freely, up to 48 characters a line.
// The lines under "Astro Beards" are Vicente's own (data/crew/chatter.cfg there), without
// those about gas, charges, lava, tunnels and planets. The ones under "Beardsweeper" are
// for this game. Ask Vicente before adding new ones.
//   leader   white beard. The oldest: careful, and worried about the citadel.
//   blaster  orange braids. Loves explosions, a bit of a joker.
//   grumpy   horned helmet. Complains the most and holds every grudge against the elves.

/** Small talk, now and then. */
export const TALK = {
  everyone: [
    // Astro Beards
    "Rock and Stone!", "Dig deep, dig fast!", "Mind your beard!", "Lamps up, eyes sharp!", "Down we go!", "Rock and Stone, to the last star!", "Rock! And! STONE!",
    "By the Citadel and all her reactors!", "Rich or not at all!", "I've dug through worse.", "No sun, no problem.", "One more row. Always one more.",
    "Good beer needs no gravity.", "Hammer of my mothers, that's heavy!", "Beard first, helmet second.", "By my beard and both its batteries!",
  ],
  leader: [
    // Astro Beards
    "Home is counting on us!", "Stone listens. Stone remembers.", "Born under three gravities, lad.", "My boots are older than you.", "The citadel needs a new roof.",
    "Good rock, this. Honest rock.", "My knees say rain. In space!", "A cold reactor feeds no one.", "Even a dead star was a forge once.", "Gravity is just stone asking nicely.",
    "He who digs last digs alone.", "The void is only a badly dug hole.", "The deeper the hole, the more home.", "Steel remembers who struck it.", "I miss the old moon. We ate well.",
    "My great-gran invented the hole.", "I've got rocks older than your sun.", "Thin hull, thick skull. We'll live.", "Never dig on an empty stomach.",
    "Elves live forever. Our tools live forever.", "Artificial gravity, real back pain.", "A pick never runs out of fuel.", "I was forged, not born. Ask my mum.",
    // Beardsweeper
    "Rubies for the citadel. Don't chip them.", "Count the numbers twice. I always do.", "My father marked every gem. So do I.", "That ruby has waited ages. It can wait.", "I'd sell one ruby and fix the whole roof.",
  ],
  blaster: [
    // Astro Beards
    "My beard's singing!", "I left the oven on at home.", "If it glows, don't lick it.", "I'd dig for free. Don't tell them.", "An asteroid is a planet that quit.",
    "Weld it once, brag about it forever.", "Can't bribe a black hole. I tried.", "Sparks and slag!", "Great smoking boosters!", "Oh, for the love of plasma!", "Go kiss a comet!",
    "Elven steel! Good for salad forks.", "My scanner says rock. Good scanner.", "Suit says I'm hungry. Smart suit.", "My jetpack only pulls left.", "Autopilot? I like being in charge.",
    "Is it lunch on any planet?", "My cousin married an asteroid.", "Grandad dug a moon with a spoon!", "Aunt Dagna punched a comet once.", "Three moons ago I had both eyebrows.",
    "I'll sleep when the sun goes nova.", "Warm core, cold ale. That's a life.", "I'd give it two stars. It has one.",
    // Beardsweeper
    "They took my charges away. For rubies!", "Can I use one tiny charge? Just one?", "I'm being so careful. It's killing me!", "This rock would look great in pieces.", "I gave every gem a name. They're all Ruby.",
  ],
  grumpy: [
    // Astro Beards
    "This rock owes me money.", "Soft rock, soft dwarves!", "The elves can't dig. They fear hard work.", "Never trust a clean dwarf.", "Bad rock, this. Shifty rock.",
    "Somebody oil that jetpack.", "A bent pick still beats a sharp elf.", "Light's fast. Debts are faster.", "Stars burn out. Grudges don't.", "Oxygen's free. Air costs extra.",
    "Rust and ruin!", "An asteroid has better manners!", "Elves name warships after flowers.", "An elf calls it nature. It's a mess.", "An elf fleet! All shine, no rivets.",
    "They grow their ships. GROW them!", "Who set my helmet to elvish?", "No one hears you snore in space? Ha!", "Signed for a year. Ninety ago.",
    // Beardsweeper
    "Who makes a rock out of cubes?", "You spin the rock and I get dizzy.", "An elf would ask the ruby to come out.", "We dig up rubies and I'm paid in stew.", "So many rubies are going to make them worthless.",
  ],
};

/** One line for each rock, said only there. */
export const HERE = {
  ferrox: { leader: "Under every shell there's more work.", blaster: "There's a cube inside the cube! Peel it!", grumpy: "I finish one cube and they hand me another." },
  prisma: { leader: "Every colour hides the same. That's fair.", blaster: "What does the blue one taste like?", grumpy: "Who painted my rock? I blame the elves." },
  riverdale: { leader: "It's an elven rock, but it counts well.", blaster: "We're digging up some elf's garden!", grumpy: "It smells of flowers. I want to go home." },
  onyx: { leader: "There's a picture in here. Go slowly.", blaster: "I hope it's a picture of me!", grumpy: "They sent me all this way to dig up art." },
  glacia: { leader: "The numbers look straight ahead. Like me.", blaster: "I can see right through it! Hello!", grumpy: "All this ice, and nobody brought ale." },
};

/** What he says when something happens. */
export const WORD = {
  ice: { // Astro Beards
    leader: ["Clear, cold ice.", "Like glass. Cool.", "Blue light. Nice and cold."], blaster: ["Who left ice here?", "Ice! For the drinks!", "Minty!"], grumpy: ["Cold. Boring.", "Brr! Boring but nice.", "Ice! Down my boots!", "Smells like winter."],
  },
  // The rest is for Beardsweeper.
  broke: { // A gem broke.
    leader: ["That was a ruby. Let's count again.", "Don't tell my father about that one."], blaster: ["It went boom! Oh, we wanted that one.", "So many pieces! Do they count as more?"], grumpy: ["There goes my bonus, in a hundred bits.", "I saw that coming. Nobody asks me."],
  },
  gem: { // A gem came loose.
    leader: ["That one came out whole. Well done.", "That's one more for the citadel."], blaster: ["It popped right out! Do it again!", "Ooh, shiny! Can I carry this one?"], grumpy: ["One ruby. My back says it was ten.", "Nobody tell the elves about this one."],
  },
  cracked: { // A block of the nonogram was dug.
    leader: ["We cracked the picture. Slower now."], blaster: ["Now it's modern art!"], grumpy: ["Somebody will blame me for that crack."],
  },
  hint: { // A hint was asked for.
    leader: ["There's no shame in asking."], blaster: ["Aw, I wanted to guess!"], grumpy: ["I knew that one. Nobody asked me."],
  },
  found: { // The nonogram is found.
    leader: ["So that's what was hiding in there."], blaster: ["I knew it all along! I didn't."], grumpy: ["All that work for a picture. It's nice."],
  },
};
