import { File, Paths } from 'expo-file-system';

import { CORE_WORD_COUNT, WORDS, type Word } from '@/data/words';

export type ClipBank = {
  ids: string[];
  dim: number;
  vectors: number[];
  /** 1 when the vector belongs to a common/core vocabulary word. */
  core: number[];
};

const CACHE = 'clip-words-v1.json';

export function wordSignature() {
  return WORDS.map((word) => `${word.en}|${word.clip ?? ''}|${(word.clips ?? []).join('^')}`).join('\n');
}

export function clipPrompt(en: string) {
  const article = /^[aeiou]/i.test(en) ? 'an' : 'a';
  return `a close-up photo of ${article} ${en}`;
}

export function clipPrompts(word: Word) {
  const tidy = (prompt: string) => prompt.replace(/^a photo of\b/i, 'a close-up photo of');
  if (word.clips?.length) {
    const list = word.clips.map(tidy);
    if (word.clip) {
      const main = tidy(word.clip);
      if (!list.includes(main)) list.unshift(main);
    }
    return list;
  }
  return [tidy(word.clip ?? clipPrompt(word.en))];
}

export function unitVector(vector: ArrayLike<number>) {
  let sum = 0;
  for (let i = 0; i < vector.length; i++) sum += vector[i]! * vector[i]!;
  const norm = Math.sqrt(sum) || 1;
  const out: number[] = [];
  for (let i = 0; i < vector.length; i++) out.push(vector[i]! / norm);
  return out;
}

export async function readWordBank(): Promise<ClipBank | null> {
  try {
    const file = new File(Paths.document, CACHE);
    if (!file.exists) return null;
    const parsed = JSON.parse(await file.text()) as {
      version?: number;
      signature?: string;
      ids?: string[];
      dim?: number;
      vectors?: number[];
      core?: number[];
    };
    if (parsed.version !== 5 || parsed.signature !== wordSignature()) return null;
    if (!parsed.ids?.length || !parsed.dim || !parsed.vectors || !parsed.core) return null;
    if (parsed.vectors.length !== parsed.ids.length * parsed.dim) return null;
    if (parsed.core.length !== parsed.ids.length) return null;
    return { ids: parsed.ids, dim: parsed.dim, vectors: parsed.vectors, core: parsed.core };
  } catch {
    return null;
  }
}

export async function writeWordBank(bank: ClipBank) {
  const file = new File(Paths.document, CACHE);
  if (file.exists) file.delete();
  file.create();
  await file.write(
    JSON.stringify({
      version: 5,
      signature: wordSignature(),
      ids: bank.ids,
      dim: bank.dim,
      vectors: bank.vectors,
      core: bank.core,
    }),
  );
}

export function isCoreWordIndex(wordIndex: number) {
  return wordIndex < CORE_WORD_COUNT;
}
