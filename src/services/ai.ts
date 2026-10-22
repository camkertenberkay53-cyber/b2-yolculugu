// Optional AI writing feedback with the user's own Claude API key.
// The key lives only in the device's secure store (expo-secure-store); it is never
// written to the database, backups, logs or the repository.
import Anthropic from '@anthropic-ai/sdk';
import * as SecureStore from 'expo-secure-store';

import type { WritingTask } from '@/content/types';

const KEY_NAME = 'claude_api_key';
const MODEL = 'claude-opus-5-5';

export async function getApiKey(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(KEY_NAME);
  } catch {
    return null;
  }
}

export async function setApiKey(key: string | null): Promise<void> {
  if (key && key.trim()) await SecureStore.setItemAsync(KEY_NAME, key.trim(), { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
  else await SecureStore.deleteItemAsync(KEY_NAME);
}

export async function hasApiKey(): Promise<boolean> {
  return !!(await getApiKey());
}

export function maskKey(k: string): string {
  return k.length <= 12 ? '••••' : `${k.slice(0, 7)}…${k.slice(-4)}`;
}

const SYSTEM = `Sen Türk yetişkin öğrencilere İngilizce öğreten deneyimli bir öğretmensin.
Öğrencinin yazısını, verilen görev ve hedef CEFR seviyesine göre değerlendir.
Yanıtını TÜRKÇE ver (İngilizce örnek ve düzeltmeler hariç) ve şu başlıkları kullan:

## Genel değerlendirme
2-3 cümle; görevin karşılanıp karşılanmadığı ve seviyeye uygunluk.

## Puan
Görev yerine getirme, Düzen ve bağlaçlar, Kelime çeşitliliği, Gramer doğruluğu — her biri 0-5 arası, tek satırda.

## Düzeltmeler
En önemli en fazla 8 hata: "❌ hatalı ifade → ✅ doğru ifade — kısa Türkçe açıklama".

## Daha iyi ifade önerileri
Seviyeye uygun 2-4 öneri (kalıp, bağlaç ya da kelime).

## Düzeltilmiş metin
Öğrencinin metninin anlamı korunmuş, düzeltilmiş tam hâli (İngilizce).

Kısa ve cesaretlendirici ol; öğrencinin seviyesinin çok üstünde yapılar önerme.`;

export class AiFeedbackError extends Error {}

export async function writingFeedback(task: WritingTask, level: string, text: string): Promise<string> {
  const apiKey = await getApiKey();
  if (!apiKey) throw new AiFeedbackError('Önce Ayarlar’dan Claude API anahtarını gir.');
  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 120_000 });
  const prompt = `Hedef seviye: ${level}
Görev (${task.minWords}-${task.maxWords} kelime): ${task.task}

Öğrencinin metni:
"""
${text}
"""`;
  try {
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      output_config: { effort: 'medium' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM,
      messages: [{ role: 'user', content: prompt }],
    });
    if (res.stop_reason === 'refusal') throw new AiFeedbackError('Yapay zekâ bu metin için geri bildirim veremedi.');
    const out = res.content
      .map((b) => (b.type === 'text' ? b.text : ''))
      .join('')
      .trim();
    if (!out) throw new AiFeedbackError('Boş yanıt alındı, tekrar dene.');
    return out;
  } catch (e) {
    if (e instanceof AiFeedbackError) throw e;
    if (e instanceof Anthropic.AuthenticationError) throw new AiFeedbackError('API anahtarı geçersiz. Ayarlar’dan kontrol et.');
    if (e instanceof Anthropic.PermissionDeniedError) throw new AiFeedbackError('Bu API anahtarının modele erişimi yok.');
    if (e instanceof Anthropic.RateLimitError) throw new AiFeedbackError('Çok fazla istek gönderildi. Biraz sonra tekrar dene.');
    if (e instanceof Anthropic.BadRequestError) throw new AiFeedbackError(`İstek reddedildi: ${e.message}`);
    if (e instanceof Anthropic.APIConnectionError) throw new AiFeedbackError('İnternet bağlantısı yok. Geri bildirim için bağlantı gerekir.');
    if (e instanceof Anthropic.APIError) throw new AiFeedbackError(`API hatası (${e.status ?? '?'}). Daha sonra tekrar dene.`);
    throw new AiFeedbackError('Beklenmeyen bir hata oluştu.');
  }
}

/** Cheap key check used by Ayarlar → "Anahtarı test et". */
export async function testApiKey(key: string): Promise<{ ok: boolean; message: string; offline?: boolean }> {
  const client = new Anthropic({ apiKey: key.trim(), maxRetries: 0, timeout: 30_000 });
  try {
    await client.models.retrieve(MODEL);
    return { ok: true, message: 'Anahtar çalışıyor ✅' };
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return { ok: false, message: 'Anahtar geçersiz.' };
    if (e instanceof Anthropic.APIConnectionError) return { ok: false, offline: true, message: 'İnternet bağlantısı yok.' };
    if (e instanceof Anthropic.APIError) return { ok: false, message: `Hata (${e.status ?? '?'}).` };
    return { ok: false, message: 'Beklenmeyen hata.' };
  }
}
