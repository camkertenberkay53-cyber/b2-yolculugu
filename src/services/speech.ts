// Text-to-speech (expo-speech) with the user's speed and voice preferences.
import * as Speech from 'expo-speech';

import { getSettings } from '@/db/repo';
import { SPEECH_RATE, type SpeechSpeed } from '@/db/settings';

let cachedVoices: Speech.Voice[] | null = null;

export async function englishVoices(): Promise<Speech.Voice[]> {
  if (cachedVoices) return cachedVoices;
  try {
    const all = await Speech.getAvailableVoicesAsync();
    // The app teaches American English: only en-US voices (any English voice as a fallback).
    const isUs = (v: Speech.Voice) => /^en[-_]us$/i.test(v.language ?? '');
    const english = all.filter((v) => v.language?.toLowerCase().startsWith('en'));
    const us = english.filter(isUs);
    cachedVoices = (us.length ? us : english).sort(
      (a, b) => (b.quality === Speech.VoiceQuality.Enhanced ? 1 : 0) - (a.quality === Speech.VoiceQuality.Enhanced ? 1 : 0),
    );
  } catch {
    cachedVoices = [];
  }
  return cachedVoices;
}

export interface SpeakOptions {
  speed?: SpeechSpeed;
  onDone?: () => void;
  onStart?: () => void;
}

export async function speak(text: string, opts: SpeakOptions = {}) {
  const s = await getSettings();
  const speed = opts.speed ?? s.speechSpeed;
  Speech.stop();
  Speech.speak(text, {
    language: 'en-US',
    voice: s.voiceId ?? undefined,
    rate: SPEECH_RATE[speed],
    pitch: 1.0,
    onStart: opts.onStart,
    onDone: opts.onDone,
    onStopped: opts.onDone,
    onError: opts.onDone,
  });
}

/** Speaks paragraphs one after another (Speech has a max input length per call). */
export async function speakLong(paragraphs: string[], opts: SpeakOptions & { onParagraph?: (i: number) => void } = {}) {
  const s = await getSettings();
  const speed = opts.speed ?? s.speechSpeed;
  Speech.stop();
  let i = 0;
  const next = () => {
    if (i >= paragraphs.length) {
      opts.onDone?.();
      return;
    }
    const idx = i++;
    opts.onParagraph?.(idx);
    // Dialogue lines start with a speaker label ("Sam: …"); the label is not read aloud.
    Speech.speak(paragraphs[idx].replace(/^[A-Z][A-Za-z.' ]{0,18}:\s+/, ''), {
      language: 'en-US',
      voice: s.voiceId ?? undefined,
      rate: SPEECH_RATE[speed],
      onStart: idx === 0 ? opts.onStart : undefined,
      onDone: next,
      onStopped: () => opts.onDone?.(),
      onError: () => opts.onDone?.(),
    });
  };
  next();
}

export function stopSpeaking() {
  Speech.stop();
}
