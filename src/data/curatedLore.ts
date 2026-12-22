export interface CuratedLoreQuestion {
  id: string;
  topic: 'factions' | 'relationships' | 'species' | 'events';
  difficulty: 'easy' | 'normal' | 'hard';
  prompt: string;
  options: string[];
  correctAnswer: string;
  hints: [string, string, string];
  canonStatus: 'canonical';
  sourceAttribution: string;
}

export const CURATED_LORE_QUESTIONS: readonly CuratedLoreQuestion[] = [
  {
    id: 'lore-curated-01',
    topic: 'relationships',
    difficulty: 'easy',
    prompt: 'Which two champions are sisters separated between Piltover and Zaun?',
    options: ['Vi and Jinx', 'Lux and Morgana', 'Kayle and Shyvana', 'Caitlyn and Camille'],
    correctAnswer: 'Vi and Jinx',
    hints: [
      'Both grew up in Zaun before taking very different paths.',
      'One became a Piltover Enforcer with Atlas Gauntlets.',
      'The other is the Loose Cannon.',
    ],
    canonStatus: 'canonical',
    sourceAttribution: 'Riot Universe — Vi & Jinx Canonical Biographies',
  },
  {
    id: 'lore-curated-02',
    topic: 'relationships',
    difficulty: 'easy',
    prompt: 'Which champion is Luxanna Crownguard\'s older brother in Demacia?',
    options: ['Garen', 'Jarvan IV', 'Xin Zhao', 'Sylas'],
    correctAnswer: 'Garen',
    hints: [
      'He serves in the Dauntless Vanguard.',
      'He wields a massive broadsword and shouts "Demacia!".',
      'Known as the Might of Demacia.',
    ],
    canonStatus: 'canonical',
    sourceAttribution: 'Riot Universe — Garen & Lux Canonical Biographies',
  },
  {
    id: 'lore-curated-03',
    topic: 'events',
    difficulty: 'normal',
    prompt: 'Which Shuriman emperor\'s betrayal by Xerath led to the fall of ancient Shurima?',
    options: ['Azir', 'Nasus', 'Renekton', 'Sivir'],
    correctAnswer: 'Azir',
    hints: [
      'He sought to abolish slavery just before his Ascension ritual.',
      'He later returned as an Ascended sand-wielding emperor.',
      'Known as the Emperor of the Sands.',
    ],
    canonStatus: 'canonical',
    sourceAttribution: 'Riot Universe — Azir & Xerath Canonical Biographies',
  },
  {
    id: 'lore-curated-04',
    topic: 'species',
    difficulty: 'normal',
    prompt: 'What ancient corrupted Ascended warriors are Aatrox, Rhaast, and Varus?',
    options: ['Darkin', 'Vastaya', 'Voidborn', 'Yordles'],
    correctAnswer: 'Darkin',
    hints: [
      'They were once Shuriman Ascended twisted by the Void war.',
      'Their spirits were sealed inside weapons.',
      'Begins with the letter D.',
    ],
    canonStatus: 'canonical',
    sourceAttribution: 'Riot Universe — Darkin Canonical Lore',
  },
  {
    id: 'lore-curated-05',
    topic: 'events',
    difficulty: 'normal',
    prompt: 'Which Shadow Isles king triggered the Ruination while trying to revive his queen Isolde?',
    options: ['Viego', 'Thresh', 'Mordekaiser', 'Hecarim'],
    correctAnswer: 'Viego',
    hints: [
      'He was once the ruler of Camavor.',
      'He wields the Blade of the Ruined King.',
      'Known as the Ruined King.',
    ],
    canonStatus: 'canonical',
    sourceAttribution: 'Riot Universe — Viego Canonical Biography',
  },
  {
    id: 'lore-curated-06',
    topic: 'factions',
    difficulty: 'easy',
    prompt: 'Which Ionian order did Zed found after breaking away from the Kinkou Order?',
    options: ['Order of Shadow', 'Navori Brotherhood', 'Solari', 'Black Rose'],
    correctAnswer: 'Order of Shadow',
    hints: [
      'It embraces forbidden shadow magic.',
      'Shen remained behind to lead the Kinkou Order.',
      'Named after the Shadow techniques Zed mastered.',
    ],
    canonStatus: 'canonical',
    sourceAttribution: 'Riot Universe — Zed & Shen Canonical Biographies',
  },
  {
    id: 'lore-curated-07',
    topic: 'relationships',
    difficulty: 'normal',
    prompt: 'Which two champions are twin Aspect sisters of Justice on Mount Targon?',
    options: ['Kayle and Morgana', 'Leona and Diana', 'Xayah and Rakan', 'Kindred'],
    correctAnswer: 'Kayle and Morgana',
    hints: [
      'Their mother Mihira became the Aspect of Justice.',
      'One embraced celestial fire, the other bound her wings in Demacia.',
      'One is the Righteous, the other is the Fallen.',
    ],
    canonStatus: 'canonical',
    sourceAttribution: 'Riot Universe — Kayle & Morgana Canonical Biographies',
  },
  {
    id: 'lore-curated-08',
    topic: 'factions',
    difficulty: 'hard',
    prompt: 'Which secretive Noxian cabal is led by LeBlanc?',
    options: ['The Black Rose', 'The Trifarix', 'The Grey Legion', 'The Winter\'s Claw'],
    correctAnswer: 'The Black Rose',
    hints: [
      'It has manipulated Noxian politics from the shadows for centuries.',
      'Vladimir is also an ancient member.',
      'Named after a dark flower.',
    ],
    canonStatus: 'canonical',
    sourceAttribution: 'Riot Universe — LeBlanc Canonical Biography',
  },
  {
    id: 'lore-curated-09',
    topic: 'species',
    difficulty: 'easy',
    prompt: 'What magical diminutive species do Tristana, Teemo, and Lulu belong to?',
    options: ['Yordles', 'Vastaya', 'Brackern', 'Minotaurs'],
    correctAnswer: 'Yordles',
    hints: [
      'Their ancestral home is Bandle City.',
      'Heimerdinger and Poppy are also members.',
      'Begins with Y.',
    ],
    canonStatus: 'canonical',
    sourceAttribution: 'Riot Universe — Bandle City Canonical Lore',
  },
  {
    id: 'lore-curated-10',
    topic: 'relationships',
    difficulty: 'hard',
    prompt: 'Which Freljordian Warmother is the adoptive mother figure / sister-rival to Ashe and Lissandra\'s tribe?',
    options: ['Sejuani', 'Braum', 'Trundle', 'Olaf'],
    correctAnswer: 'Sejuani',
    hints: [
      'She leads the Winter\'s Claw tribe.',
      'She rides a giant drüvask boar named Bristle.',
      'Known as Fury of the North.',
    ],
    canonStatus: 'canonical',
    sourceAttribution: 'Riot Universe — Sejuani & Ashe Canonical Biographies',
  },
  {
    id: 'lore-curated-11',
    topic: 'relationships',
    difficulty: 'normal',
    prompt: 'Which champion was imprisoned inside Thresh\'s lantern before escaping as the Redeemer?',
    options: ['Senna', 'Lucian', 'Gwen', 'Kalista'],
    correctAnswer: 'Senna',
    hints: [
      'She is married to Lucian.',
      'She wields a massive relic cannon.',
      'A Sentinel of Light.',
    ],
    canonStatus: 'canonical',
    sourceAttribution: 'Riot Universe — Senna & Lucian Canonical Biographies',
  },
  {
    id: 'lore-curated-12',
    topic: 'factions',
    difficulty: 'hard',
    prompt: 'What are the three pillars of Noxian strength represented by the Trifarix?',
    options: [
      'Vision, Might, and Guile',
      'Honor, Duty, and Justice',
      'Progress, Wealth, and Order',
      'Balance, Harmony, and Spirit',
    ],
    correctAnswer: 'Vision, Might, and Guile',
    hints: [
      'Swain represents Vision.',
      'Darius represents Might.',
      'The Faceless represents Guile.',
    ],
    canonStatus: 'canonical',
    sourceAttribution: 'Riot Universe — Noxus Trifarix Canonical Lore',
  },
];
