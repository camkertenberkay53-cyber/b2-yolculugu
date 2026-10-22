// Speech recognition (expo-speech-recognition) wrapped as a hook with Turkish error texts.
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useCallback, useRef, useState } from 'react';

const ERRORS: Record<string, string> = {
  'not-allowed': 'Mikrofon / konuşma tanıma izni verilmedi. Ayarlardan izin verebilirsin.',
  'no-speech': 'Ses algılanmadı. Biraz daha yüksek sesle tekrar dene.',
  'speech-timeout': 'Ses algılanmadı. Tekrar dene.',
  network: 'Konuşma tanıma için internet gerekebilir. Bağlantını kontrol et.',
  'service-not-allowed': 'Cihazda konuşma tanıma hizmeti yok. (Android: Google uygulaması, iOS: Dikte açık olmalı.)',
  'language-not-supported': 'Cihaz İngilizce konuşma tanımayı desteklemiyor.',
  busy: 'Tanıma meşgul, bir saniye sonra tekrar dene.',
};

export function recognitionAvailable(): boolean {
  try {
    return ExpoSpeechRecognitionModule.isRecognitionAvailable();
  } catch {
    return false;
  }
}

export function useRecognizer() {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [final, setFinal] = useState('');
  const [error, setError] = useState<string | null>(null);
  const finalRef = useRef('');

  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => {
    setListening(false);
    setInterim('');
  });
  useSpeechRecognitionEvent('result', (ev) => {
    const t = ev.results[0]?.transcript ?? '';
    if (ev.isFinal) {
      const prev = finalRef.current;
      // iOS reports cumulative transcripts, Android reports segments.
      const next = !prev ? t : t.toLowerCase().startsWith(prev.toLowerCase()) ? t : `${prev} ${t}`;
      finalRef.current = next.trim();
      setFinal(finalRef.current);
      setInterim('');
    } else setInterim(t);
  });
  useSpeechRecognitionEvent('error', (ev) => {
    if (ev.error === 'aborted') return;
    setError(ERRORS[ev.error] ?? `Konuşma tanıma hatası (${ev.error}).`);
    setListening(false);
  });

  const start = useCallback(async (opts: { continuous?: boolean; hints?: string[] } = {}) => {
    setError(null);
    setInterim('');
    finalRef.current = '';
    setFinal('');
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) {
      setError(ERRORS['not-allowed']);
      return;
    }
    ExpoSpeechRecognitionModule.start({
      lang: 'en-US',
      interimResults: true,
      maxAlternatives: 1,
      continuous: opts.continuous ?? false,
      contextualStrings: opts.hints?.slice(0, 50),
      iosTaskHint: 'dictation',
      androidIntentOptions: { EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: opts.continuous ? 4000 : 1500 },
    });
  }, []);

  const stop = useCallback(() => {
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch {
      // ignore
    }
  }, []);

  const reset = useCallback(() => {
    finalRef.current = '';
    setFinal('');
    setInterim('');
    setError(null);
  }, []);

  return { listening, interim, final, transcript: (final + (interim ? ` ${interim}` : '')).trim(), error, start, stop, reset };
}
