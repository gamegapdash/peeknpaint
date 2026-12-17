import * as Speech from 'expo-speech';

import { wordById } from '@/data/words';

let ticket = 0;

export function speakWord(id: string, slow = false) {
  const word = wordById(id);
  const mine = ++ticket;
  Speech.stop();
  // stop() on Android clears the queue after speak() is posted, so the word
  // never starts. Wait until that stop has finished, then speak.
  setTimeout(() => {
    if (mine !== ticket) return;
    Speech.speak(word.en, {
      language: 'en-US',
      pitch: 1,
      rate: slow ? 0.55 : 0.95,
      volume: 1,
      onError: (error) => console.warn('Speech', error.message),
    });
  }, 180);
}
