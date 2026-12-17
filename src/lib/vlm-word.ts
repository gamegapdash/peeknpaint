import { CORE_WORD_COUNT, WORDS, makeVlmWordId } from '@/data/words';

export type VlmWordMatch = {
  wordId: string;
  raw: string;
  matched: boolean;
};

const INHERENT_PLURALS = new Set([
  'glasses',
  'sunglasses',
  'scissors',
  'headphones',
  'earphones',
  'pants',
  'jeans',
  'shorts',
  'trousers',
  'stairs',
  'binoculars',
  'pliers',
  'tweezers',
  'chopsticks',
  'clothes',
  'pajamas',
  'goggles',
  'mittens',
  'gloves',
  'socks',
  'shoes',
]);

const LEADING_FILLER = [
  /^(?:the\s+)?(?:main\s+)?object(?:\s+in\s+the\s+(?:center|middle|image|photo|picture))?\s+is\s+/i,
  /^(?:this|that|it)\s+is\s+/i,
  /^there\s+is\s+/i,
  /^i\s+see\s+/i,
  /^(?:a|an|the)\s+(?:photo|picture|image|close[-\s]?up|view)\s+of\s+/i,
  /^(?:a|an|the)\s+pair\s+of\s+/i,
  /^(?:a|an|the)\s+/i,
];

const LEADING_ADJECTIVES = new Set([
  'white',
  'black',
  'red',
  'blue',
  'green',
  'yellow',
  'orange',
  'pink',
  'purple',
  'brown',
  'gray',
  'grey',
  'silver',
  'gold',
  'golden',
  'beige',
  'clear',
  'transparent',
  'dark',
  'light',
  'bright',
  'colorful',
  'small',
  'big',
  'large',
  'little',
  'tiny',
  'tall',
  'short',
  'round',
  'square',
  'flat',
  'long',
  'mini',
  'portable',
  'electric',
  'electronic',
  'digital',
  'wireless',
  'cordless',
  'plastic',
  'wooden',
  'wood',
  'metal',
  'metallic',
  'glass',
  'ceramic',
  'paper',
  'fabric',
  'leather',
  'rubber',
  'steel',
  'stainless',
  'old',
  'new',
  'modern',
  'vintage',
  'open',
  'closed',
  'empty',
  'full',
  'folded',
  'hanging',
  'standing',
  'mounted',
  'wall-mounted',
  'desktop',
  'tabletop',
  'handheld',
]);

const REFUSALS = new Set([
  'none',
  'nothing',
  'unknown',
  'unclear',
  'blurry',
  'sorry',
  'cannot',
  'empty',
  'background',
  'wall',
  'ceiling',
  'floor',
  'object',
  'thing',
  'item',
  'image',
  'photo',
  'picture',
]);

const ALIASES: Record<string, string> = {
  'electric fan': 'fan',
  'desk fan': 'fan',
  'table fan': 'fan',
  'wall fan': 'fan',
  'wall mounted fan': 'fan',
  'standing fan': 'fan',
  'pedestal fan': 'fan',
  'floor fan': 'fan',
  'ceiling fan': 'fan',
  'box fan': 'fan',
  'tower fan': 'fan',
  'oscillating fan': 'fan',
  'cooling fan': 'fan',
  'mini fan': 'fan',
  'handheld fan': 'fan',
  'tv': 'television',
  'tv screen': 'television',
  'television set': 'television',
  'sofa': 'couch',
  'smartphone': 'phone',
  'mobile phone': 'phone',
  'cell phone': 'phone',
  'cellphone': 'phone',
  'iphone': 'phone',
  'telephone': 'phone',
  'water bottle': 'bottle',
  'plastic bottle': 'bottle',
  'drink bottle': 'bottle',
  'thermos': 'bottle',
  'coffee cup': 'cup',
  'teacup': 'cup',
  'tea cup': 'cup',
  'coffee mug': 'mug',
  'remote control': 'remote',
  'tv remote': 'remote',
  'eyeglasses': 'glasses',
  'spectacles': 'glasses',
  'reading glasses': 'glasses',
  'wristwatch': 'watch',
  'smartwatch': 'watch',
  'laptop computer': 'laptop',
  'notebook computer': 'laptop',
  'computer mouse': 'mouse',
  'computer keyboard': 'keyboard',
  'handbag': 'bag',
  'purse': 'bag',
  'tote bag': 'bag',
  'school bag': 'backpack',
  'rucksack': 'backpack',
  'sneaker': 'shoe',
  'sneakers': 'shoe',
  'running shoe': 'shoe',
  'ballpoint pen': 'pen',
  'teddy': 'teddy_bear',
  'stuffed bear': 'teddy_bear',
  'plush bear': 'teddy_bear',
  'potted plant': 'plant',
  'houseplant': 'plant',
  'house plant': 'plant',
  'desk lamp': 'lamp',
  'table lamp': 'lamp',
  'floor lamp': 'lamp',
  'wall clock': 'clock',
  'alarm clock': 'clock',
  'air conditioner': 'air_conditioner',
  'ac unit': 'air_conditioner',
  'hair dryer': 'hair_dryer',
  'blow dryer': 'hair_dryer',
  'rice cooker': 'rice_cooker',
  'electric kettle': 'kettle',
  'tea kettle': 'kettle',
  'frying pan': 'pan',
  'skillet': 'pan',
  'cooking pot': 'pot',
  'trash can': 'trash_can',
  'garbage can': 'trash_can',
  'wastebasket': 'trash_can',
};

type Lookup = {
  byId: Map<string, string>;
  byName: Map<string, string>;
};

let cachedLookup: Lookup | null = null;

function normalizeKey(value: string) {
  return value
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function singularize(word: string) {
  if (INHERENT_PLURALS.has(word) || word.length <= 3) return word;
  if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`;
  if (/(?:ches|shes|xes|zes|ses)$/.test(word) && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss') && !word.endsWith('us') && !word.endsWith('is')) {
    return word.slice(0, -1);
  }
  return word;
}

function getLookup(): Lookup {
  if (cachedLookup) return cachedLookup;
  const byId = new Map<string, string>();
  const byName = new Map<string, string>();
  // Register core words first so they win any name collision.
  for (let i = 0; i < WORDS.length; i++) {
    const word = WORDS[i]!;
    const isCore = i < CORE_WORD_COUNT;
    if (!byId.has(word.id) || isCore) byId.set(word.id, word.id);
    const key = normalizeKey(word.en);
    if (key && (!byName.has(key) || isCore)) byName.set(key, word.id);
    const idKey = normalizeKey(word.id);
    if (idKey && (!byName.has(idKey) || isCore)) byName.set(idKey, word.id);
  }
  cachedLookup = { byId, byName };
  return cachedLookup;
}

function cleanRaw(raw: string) {
  const firstLine =
    raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line.length > 0) ?? '';
  let text = firstLine.replace(/^["'`*•\-\s]+|["'`*.,!?:;\s]+$/g, '');
  let changed = true;
  while (changed) {
    changed = false;
    for (const pattern of LEADING_FILLER) {
      const next = text.replace(pattern, '').trim();
      if (next !== text) {
        text = next;
        changed = true;
      }
    }
  }
  // Cut trailing clause after comma/parenthesis/preposition ("fan on a table" -> "fan").
  text = text.split(/[,;(]/)[0] ?? text;
  text = text.replace(/\s+(?:on|in|with|near|next to|against|by|from|of)\s+.*$/i, '').trim();
  return normalizeKey(text);
}

function lookupExact(phrase: string, lookup: Lookup): string | null {
  if (!phrase) return null;
  const alias = ALIASES[phrase];
  if (alias && lookup.byId.has(alias)) return alias;
  const direct = lookup.byName.get(phrase);
  if (direct) return direct;

  const words = phrase.split(' ');
  const last = words[words.length - 1]!;
  const singularLast = singularize(last);
  if (singularLast !== last) {
    const singularPhrase = [...words.slice(0, -1), singularLast].join(' ');
    const singularAlias = ALIASES[singularPhrase];
    if (singularAlias && lookup.byId.has(singularAlias)) return singularAlias;
    const singularDirect = lookup.byName.get(singularPhrase);
    if (singularDirect) return singularDirect;
  }
  return null;
}

export function parseVlmWord(raw: string): VlmWordMatch | null {
  const cleaned = cleanRaw(raw);
  if (!cleaned) return null;
  const lookup = getLookup();

  // 1. Direct / alias match on the full cleaned phrase.
  const full = lookupExact(cleaned, lookup);
  if (full) return { wordId: full, raw, matched: true };

  // 2. Strip leading descriptive adjectives ("white plastic desk fan" -> "desk fan").
  const tokens = cleaned.split(' ').filter(Boolean);
  let start = 0;
  while (start < tokens.length - 1 && LEADING_ADJECTIVES.has(tokens[start]!)) {
    start++;
  }
  const stripped = tokens.slice(start);
  const strippedPhrase = stripped.join(' ');
  const strippedHit = lookupExact(strippedPhrase, lookup);
  if (strippedHit) return { wordId: strippedHit, raw, matched: true };

  // 3. Try trailing 2-word noun phrase, then head noun (last word).
  if (stripped.length >= 2) {
    const tail2 = lookupExact(stripped.slice(-2).join(' '), lookup);
    if (tail2) return { wordId: tail2, raw, matched: true };
  }
  if (stripped.length >= 1) {
    const head = lookupExact(stripped[stripped.length - 1]!, lookup);
    if (head) return { wordId: head, raw, matched: true };
  }

  // 4. Scan remaining tokens from right to left.
  for (let i = stripped.length - 2; i >= 0; i--) {
    const hit = lookupExact(stripped[i]!, lookup);
    if (hit) return { wordId: hit, raw, matched: true };
  }

  // 5. Accept a clean 1–3 word English noun outside the lexicon as a dynamic VLM word.
  const candidateTokens = stripped.slice(-3);
  if (candidateTokens.length === 0) return null;
  if (candidateTokens.length === 1 && REFUSALS.has(candidateTokens[0]!)) return null;
  if (candidateTokens.every((tok) => REFUSALS.has(tok))) return null;
  const normalized = candidateTokens
    .map((tok, idx) => (idx === candidateTokens.length - 1 ? singularize(tok) : tok))
    .join(' ');
  if (!/^[a-z][a-z\s]{1,28}$/.test(normalized)) return null;

  return { wordId: makeVlmWordId(normalized), raw, matched: false };
}
