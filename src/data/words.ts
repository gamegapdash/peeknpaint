import { glyphParts } from '@/data/glyphs';
import { LEXICON } from '@/data/lexicon';
import { LVIS_LEXICON } from '@/data/lvis-lexicon';

export type Part = {
  id: string;
  magic: string;
  detail?: boolean;
  d?: string;
  cx?: number;
  cy?: number;
  rx?: number;
  ry?: number;
  r?: number;
};

export type Word = {
  id: string;
  en: string;
  ipa: string;
  vi: string;
  example: string;
  /** CLIP prompt when the English name is a poor search phrase. */
  clip?: string;
  /** Extra CLIP prompts for the same word (desk vs wall fan, etc.). Match uses the best score. */
  clips?: string[];
  parts: Part[];
};

const head = (id: string, magic: string, cx: number, cy: number, rx: number, ry: number, detail?: boolean): Part => ({
  id, magic, cx, cy, rx, ry, detail,
});

const CURATED: Word[] = [
  {
    id: 'tiger',
    en: 'tiger',
    ipa: '/ˈtaɪ.ɡər/',
    vi: 'con hổ',
    example: 'The tiger has orange fur and black stripes.',
    parts: [
      head('earL', '#F6C7AD', 52, 48, 26, 28),
      head('earR', '#F6C7AD', 148, 48, 26, 28),
      head('face', '#F39A3D', 100, 104, 78, 68),
      { id: 'stripes', magic: '#2B2622', detail: true, d: 'M100 42 L90 70 H110 Z M72 58 L68 82 L84 76 Z M128 58 L132 82 L116 76 Z' },
      head('muzzle', '#FFF5E4', 100, 132, 40, 28),
      head('nose', '#C95A6E', 100, 122, 10, 8),
      head('eyeL', '#1D1D1D', 74, 96, 8, 8),
      head('eyeR', '#1D1D1D', 126, 96, 8, 8),
    ],
  },
  {
    id: 'apple',
    en: 'apple',
    ipa: '/ˈæp.əl/',
    vi: 'quả táo',
    example: 'The apple is red and sweet.',
    parts: [
      head('fruit', '#E85D4A', 100, 112, 62, 58),
      { id: 'leaf', magic: '#6FBF73', d: 'M108 52 C130 40 150 58 128 74 C118 66 112 60 108 52 Z' },
      { id: 'stem', magic: '#A9743F', d: 'M96 58 C98 40 108 36 112 48' },
    ],
  },
  {
    id: 'ball',
    en: 'ball',
    ipa: '/bɔːl/',
    vi: 'quả bóng',
    example: 'The ball is blue and round.',
    parts: [
      head('ball', '#4AA3DF', 100, 100, 70, 70),
      { id: 'band', magic: '#FFFFFF', detail: true, d: 'M36 78 C70 98 130 98 164 78 M36 122 C70 102 130 102 164 122' },
    ],
  },
  {
    id: 'cup',
    en: 'cup',
    ipa: '/kʌp/',
    vi: 'cái tách',
    example: 'The cup is on the table.',
    parts: [
      { id: 'body', magic: '#F6A23C', d: 'M58 48 H132 V112 A28 28 0 0 1 104 140 H86 A28 28 0 0 1 58 112 Z' },
      { id: 'handle', magic: '#F6A23C', detail: true, d: 'M132 64 H150 A22 22 0 0 1 150 108 H132' },
    ],
  },
  {
    id: 'tree',
    en: 'tree',
    ipa: '/triː/',
    vi: 'cái cây',
    example: 'The tree has green leaves.',
    parts: [
      head('leaves', '#6FBF73', 100, 78, 70, 58),
      { id: 'trunk', magic: '#A9743F', d: 'M86 112 H114 V168 H86 Z' },
    ],
  },
  {
    id: 'sun',
    en: 'sun',
    ipa: '/sʌn/',
    vi: 'mặt trời',
    example: 'The sun is bright and yellow.',
    parts: [
      { id: 'rays', magic: '#FFD166', detail: true, d: 'M100 8 V36 M100 164 V192 M8 100 H36 M164 100 H192 M32 32 L52 52 M148 148 L168 168 M168 32 L148 52 M52 148 L32 168' },
      head('center', '#FFD166', 100, 100, 48, 48),
    ],
  },
  {
    id: 'cat',
    en: 'cat',
    ipa: '/kæt/',
    vi: 'con mèo',
    example: 'The cat sits in the sun.',
    parts: [
      { id: 'earL', magic: '#F08AA0', d: 'M48 78 L70 28 L92 78 Z' },
      { id: 'earR', magic: '#F08AA0', d: 'M108 78 L130 28 L152 78 Z' },
      head('face', '#F6C7AD', 100, 112, 64, 56),
      head('nose', '#E85D4A', 100, 118, 8, 6),
      head('eyeL', '#1D1D1D', 78, 104, 6, 6),
      head('eyeR', '#1D1D1D', 122, 104, 6, 6),
    ],
  },
  {
    id: 'flower',
    en: 'flower',
    ipa: '/ˈflaʊ.ər/',
    vi: 'bông hoa',
    example: 'The flower is pink.',
    parts: [
      head('petal', '#F08AA0', 100, 78, 58, 58),
      head('center', '#FFD166', 100, 78, 22, 22),
      { id: 'stem', magic: '#6FBF73', d: 'M100 136 V180' },
      { id: 'leaf', magic: '#6FBF73', detail: true, d: 'M100 156 C130 146 138 168 100 170 Z' },
    ],
  },
  {
    id: 'car',
    en: 'car',
    ipa: '/kɑːr/',
    vi: 'xe hơi',
    example: 'The car is red.',
    parts: [
      { id: 'body', magic: '#E85D4A', d: 'M28 110 H172 A16 16 0 0 1 172 142 H28 A16 16 0 0 1 28 110 Z' },
      { id: 'cabin', magic: '#D7EEF8', d: 'M62 110 L82 74 H128 L146 110 Z' },
      head('wheelL', '#3A3531', 62, 146, 16, 16),
      head('wheelR', '#3A3531', 142, 146, 16, 16),
    ],
  },
  {
    id: 'house',
    en: 'house',
    ipa: '/haʊs/',
    vi: 'ngôi nhà',
    example: 'The house has a red roof.',
    parts: [
      { id: 'wall', magic: '#FFF5E4', d: 'M40 96 H160 V168 H40 Z' },
      { id: 'roof', magic: '#E85D4A', d: 'M28 100 L100 40 L172 100 Z' },
      { id: 'door', magic: '#A9743F', d: 'M86 118 H114 V168 H86 Z' },
      head('window', '#4AA3DF', 138, 124, 12, 12),
    ],
  },
  {
    id: 'book',
    en: 'book',
    ipa: '/bʊk/',
    vi: 'quyển sách',
    example: 'I read a book.',
    parts: [
      { id: 'cover', magic: '#8E6BD1', d: 'M36 40 H100 V160 H36 A12 12 0 0 1 36 40 Z' },
      { id: 'pages', magic: '#FFFCF7', d: 'M100 44 H156 A10 10 0 0 1 156 156 H100 Z' },
    ],
  },
  {
    id: 'fish',
    en: 'fish',
    ipa: '/fɪʃ/',
    vi: 'con cá',
    example: 'The fish swims.',
    parts: [
      head('body', '#4AA3DF', 96, 100, 62, 36),
      { id: 'tail', magic: '#F6A23C', d: 'M150 100 L186 68 L186 132 Z' },
      { id: 'fin', magic: '#F08AA0', detail: true, d: 'M90 66 L110 40 L120 72 Z' },
      head('eye', '#1D1D1D', 62, 96, 6, 6),
    ],
  },
  {
    id: 'dog',
    en: 'dog',
    ipa: '/dɒɡ/',
    vi: 'con chó',
    example: 'The dog wags its tail.',
    parts: [
      { id: 'earL', magic: '#C9843A', d: 'M48 88 L62 28 L92 78 Z' },
      { id: 'earR', magic: '#C9843A', d: 'M152 88 L138 28 L108 78 Z' },
      head('face', '#E8A15A', 100, 112, 68, 58),
      head('muzzle', '#FFF1D6', 100, 128, 28, 20),
      head('nose', '#1C1A17', 100, 122, 8, 6),
      head('eyeL', '#1C1A17', 76, 104, 6, 6),
      head('eyeR', '#1C1A17', 124, 104, 6, 6),
    ],
  },
  {
    id: 'banana',
    en: 'banana',
    ipa: '/bəˈnɑː.nə/',
    vi: 'quả chuối',
    example: 'The banana is yellow and sweet.',
    parts: [
      { id: 'fruit', magic: '#FFD23F', d: 'M58 150 C36 96 62 40 128 34 C108 72 96 112 118 162 C96 154 74 154 58 150 Z' },
      { id: 'tip', magic: '#6FBF73', d: 'M118 36 C132 24 146 30 140 46 C128 42 122 40 118 36 Z' },
    ],
  },
  {
    id: 'bird',
    en: 'bird',
    ipa: '/bɜːd/',
    vi: 'con chim',
    example: 'The bird can fly.',
    parts: [
      head('body', '#4AA3DF', 96, 110, 58, 42),
      { id: 'wing', magic: '#7A5CFF', d: 'M70 100 C40 78 48 130 92 124 C84 112 80 106 70 100 Z' },
      { id: 'beak', magic: '#FF8A1E', d: 'M146 100 L178 112 L146 124 Z' },
      head('eye', '#1C1A17', 128, 104, 5, 5),
    ],
  },
  {
    id: 'bottle',
    en: 'bottle',
    ipa: '/ˈbɒt.əl/',
    vi: 'cái chai',
    example: 'The bottle is full of water.',
    parts: [
      { id: 'body', magic: '#79D2FF', d: 'M78 72 H122 V168 H78 Z' },
      { id: 'neck', magic: '#79D2FF', d: 'M88 36 H112 V72 H88 Z' },
      { id: 'cap', magic: '#FF5A45', d: 'M84 22 H116 V40 H84 Z' },
    ],
  },
  {
    id: 'clock',
    en: 'clock',
    ipa: '/klɒk/',
    vi: 'cái đồng hồ',
    example: 'The clock tells the time.',
    parts: [
      head('face', '#FFFDF8', 100, 100, 72, 72),
      { id: 'hands', magic: '#1C1A17', d: 'M94 100 H106 V46 H94 Z M94 94 H142 V106 H94 Z' },
    ],
  },
  {
    id: 'orange',
    en: 'orange',
    ipa: '/ˈɒr.ɪndʒ/',
    vi: 'quả cam',
    example: 'The orange is round and juicy.',
    parts: [
      head('fruit', '#FF8A1E', 100, 108, 64, 64),
      { id: 'leaf', magic: '#2ED389', d: 'M108 48 C132 34 150 52 126 68 C116 58 112 52 108 48 Z' },
    ],
  },
  {
    id: 'chair',
    en: 'chair',
    ipa: '/tʃeə/',
    vi: 'cái ghế',
    example: 'The chair is by the table.',
    parts: [
      { id: 'back', magic: '#7A5CFF', d: 'M52 28 H148 V96 H52 Z' },
      { id: 'seat', magic: '#FF8CB3', d: 'M40 90 H160 V118 H40 Z' },
      { id: 'legs', magic: '#1C1A17', d: 'M52 118 H68 V172 H52 Z M132 118 H148 V172 H132 Z' },
    ],
  },
  {
    id: 'scissors',
    en: 'scissors',
    clip: 'a photo of a pair of scissors',
    ipa: '/ˈsɪz.ərz/',
    vi: 'cái kéo',
    example: 'The scissors cut the paper.',
    parts: [
      { id: 'bladeL', magic: '#D7EEF8', d: 'M76 16 L112 98 L68 104 Z' },
      { id: 'bladeR', magic: '#C5D0DA', d: 'M124 16 L88 98 L132 104 Z' },
      head('pivot', '#F6A23C', 100, 102, 9, 9),
      head('loopL', '#3A3531', 68, 150, 26, 20),
      head('holeL', '#FFFCF7', 68, 150, 14, 10),
      head('loopR', '#3A3531', 132, 150, 26, 20),
      head('holeR', '#FFFCF7', 132, 150, 14, 10),
    ],
  },
  {
    id: 'fan',
    en: 'fan',
    clip: 'a close-up photo of an electric room fan for cooling air',
    clips: [
      'a close-up photo of a white Xiaomi desk fan with a round plastic front grille',
      'a close-up photo of a wall-mounted electric fan with three bare plastic blades and no safety cage',
      'a close-up photo of a wall fan mounted on a white wall with exposed spinning blades',
      'a close-up photo of an industrial wall cooling fan with a motor hub and three paddles',
      'a close-up photo of a standing pedestal fan used to blow cool air in a room',
    ],
    ipa: '/fæn/',
    vi: 'cái quạt',
    example: 'The fan keeps the room cool.',
    parts: [
      head('head', '#79D2FF', 100, 78, 64, 64),
      { id: 'blades', magic: '#FFFCF7', d: 'M100 78 L100 24 L118 78 Z M100 78 L154 112 L100 92 Z M100 78 L46 112 L100 92 Z' },
      head('hub', '#F6A23C', 100, 78, 12, 12),
      { id: 'neck', magic: '#7A8494', d: 'M92 138 H108 V160 H92 Z' },
      { id: 'base', magic: '#3A3531', d: 'M46 158 H154 L140 178 H60 Z' },
    ],
  },
  {
    id: 'backpack',
    en: 'backpack',
    ipa: '/ˈbæk.pæk/',
    vi: 'cái balo',
    example: 'The backpack is on the chair.',
    parts: [
      { id: 'body', magic: '#7A5CFF', d: 'M52 62 H148 V168 H52 Z' },
      { id: 'pocket', magic: '#5B46C8', d: 'M68 108 H132 V148 H68 Z' },
      { id: 'strapL', magic: '#3A3531', d: 'M52 74 H38 V148 H52 Z' },
      { id: 'strapR', magic: '#3A3531', d: 'M148 74 H162 V148 H148 Z' },
    ],
  },
  {
    id: 'bag',
    en: 'bag',
    ipa: '/bæɡ/',
    vi: 'cái túi',
    example: 'The bag has a long strap.',
    parts: [
      { id: 'body', magic: '#FF8CB3', d: 'M48 78 H152 L140 168 H60 Z' },
      { id: 'handle', magic: '#C95A6E', d: 'M78 78 C78 40 122 40 122 78' },
    ],
  },
  {
    id: 'umbrella',
    en: 'umbrella',
    ipa: '/ʌmˈbrel.ə/',
    vi: 'cái ô',
    example: 'The umbrella keeps the rain off.',
    parts: [
      { id: 'canopy', magic: '#4AA3DF', d: 'M28 96 C60 40 140 40 172 96 Z' },
      { id: 'shaft', magic: '#3A3531', d: 'M94 96 H106 V168 H94 Z' },
      { id: 'handle', magic: '#F6A23C', d: 'M106 160 C130 160 130 184 106 184' },
    ],
  },
  {
    id: 'phone',
    en: 'phone',
    ipa: '/fəʊn/',
    vi: 'điện thoại',
    example: 'The phone is in my hand.',
    parts: [
      { id: 'body', magic: '#3A3531', d: 'M62 28 H138 V168 H62 Z' },
      { id: 'screen', magic: '#79D2FF', d: 'M72 46 H128 V142 H72 Z' },
    ],
  },
  {
    id: 'laptop',
    en: 'laptop',
    ipa: '/ˈlæp.tɒp/',
    vi: 'máy tính',
    example: 'The laptop is on the desk.',
    parts: [
      { id: 'screen', magic: '#79D2FF', d: 'M48 36 H152 V112 H48 Z' },
      { id: 'base', magic: '#7A8494', d: 'M32 112 H168 L156 148 H44 Z' },
    ],
  },
  {
    id: 'spoon',
    en: 'spoon',
    ipa: '/spuːn/',
    vi: 'cái thìa',
    example: 'The spoon is in the bowl.',
    parts: [
      head('bowl', '#D7EEF8', 78, 58, 28, 22),
      { id: 'handle', magic: '#C5D0DA', d: 'M96 70 L150 160' },
    ],
  },
  {
    id: 'bowl',
    en: 'bowl',
    ipa: '/bəʊl/',
    vi: 'cái bát',
    example: 'The bowl is full of rice.',
    parts: [
      { id: 'rim', magic: '#F6A23C', d: 'M36 78 H164 L148 150 H52 Z' },
      { id: 'inside', magic: '#FFF5E4', d: 'M52 78 H148 L138 108 H62 Z' },
    ],
  },
  {
    id: 'fork',
    en: 'fork',
    ipa: '/fɔːk/',
    vi: 'cái nĩa',
    example: 'The fork is next to the spoon.',
    parts: [
      { id: 'handle', magic: '#C5D0DA', d: 'M92 78 H108 V168 H92 Z' },
      { id: 'tines', magic: '#D7EEF8', d: 'M70 28 H84 V78 H70 Z M92 28 H108 V78 H92 Z M116 28 H130 V78 H116 Z' },
    ],
  },
  {
    id: 'knife',
    en: 'knife',
    ipa: '/naɪf/',
    vi: 'con dao',
    example: 'The knife cuts the apple.',
    parts: [
      { id: 'blade', magic: '#D7EEF8', d: 'M48 48 H128 L118 78 H48 Z' },
      { id: 'handle', magic: '#3A3531', d: 'M128 48 H168 V78 H128 Z' },
    ],
  },
  {
    id: 'teddy',
    en: 'teddy',
    ipa: '/ˈted.i/',
    vi: 'gấu bông',
    example: 'The teddy bear is soft.',
    parts: [
      head('earL', '#C9843A', 52, 48, 22, 22),
      head('earR', '#C9843A', 148, 48, 22, 22),
      head('face', '#E8A15A', 100, 108, 62, 58),
      head('snout', '#FFF1D6', 100, 124, 24, 16),
      head('nose', '#1C1A17', 100, 116, 7, 6),
    ],
  },
  {
    id: 'remote',
    en: 'remote',
    ipa: '/rɪˈməʊt/',
    vi: 'cái điều khiển',
    example: 'The remote changes the channel.',
    parts: [
      { id: 'body', magic: '#3A3531', d: 'M74 24 H126 V170 H74 Z' },
      head('button', '#E85D4A', 100, 58, 10, 10),
      head('pad', '#7A8494', 100, 110, 16, 22),
    ],
  },
  {
    id: 'keyboard',
    en: 'keyboard',
    ipa: '/ˈkiː.bɔːd/',
    vi: 'bàn phím',
    example: 'The keyboard has many keys.',
    parts: [
      { id: 'board', magic: '#7A8494', d: 'M24 58 H176 V140 H24 Z' },
      { id: 'keys', magic: '#FFFCF7', d: 'M36 72 H164 V96 H36 Z M36 108 H164 V126 H36 Z' },
    ],
  },
  {
    id: 'toothbrush',
    en: 'toothbrush',
    ipa: '/ˈtuːθ.brʌʃ/',
    vi: 'bàn chải đánh răng',
    example: 'The toothbrush is blue.',
    parts: [
      { id: 'handle', magic: '#4AA3DF', d: 'M48 88 H150 V112 H48 Z' },
      { id: 'bristles', magic: '#FFFCF7', d: 'M150 70 H176 V130 H150 Z' },
    ],
  },
  {
    id: 'couch',
    en: 'couch',
    ipa: '/kaʊtʃ/',
    vi: 'cái ghế sofa',
    example: 'The couch is soft and blue.',
    parts: [
      { id: 'back', magic: '#4AA3DF', d: 'M36 48 H164 V108 H36 Z' },
      { id: 'seat', magic: '#79D2FF', d: 'M28 100 H172 V148 H28 Z' },
      { id: 'armL', magic: '#2E7EAF', d: 'M28 78 H48 V148 H28 Z' },
      { id: 'armR', magic: '#2E7EAF', d: 'M152 78 H172 V148 H152 Z' },
    ],
  },
];

function fromLexeme(item: (typeof LEXICON)[number], index: number): Word {
  return {
    id: item.id,
    en: item.en,
    ipa: item.ipa,
    vi: item.vi,
    example: item.example,
    clip: item.clip,
    parts: glyphParts(item.glyph, index),
  };
}

export const CORE_WORD_COUNT = CURATED.length + LEXICON.length;

export const WORDS: Word[] = [
  ...CURATED,
  ...LEXICON.map(fromLexeme),
  ...LVIS_LEXICON.map((item, index) => fromLexeme(item, LEXICON.length + index)),
];

const VLM_WORD_PREFIX = 'vlm:';

function hashWord(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(hash);
}

export function makeVlmWordId(label: string) {
  const slug = label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '_');
  return `${VLM_WORD_PREFIX}${slug}`;
}

export function wordById(id: string): Word {
  const found = WORDS.find((word) => word.id === id);
  if (found) return found;
  if (id.startsWith(VLM_WORD_PREFIX)) {
    const en = id.slice(VLM_WORD_PREFIX.length).replace(/_/g, ' ').trim();
    if (en) {
      const article = /^[aeiou]/i.test(en) ? 'an' : 'a';
      return {
        id,
        en,
        ipa: '',
        vi: '',
        example: `Look! This is ${article} ${en}.`,
        parts: glyphParts('tool', hashWord(en)),
      };
    }
  }
  return WORDS[0]!;
}
