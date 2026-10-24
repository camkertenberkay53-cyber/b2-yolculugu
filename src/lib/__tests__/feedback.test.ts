import { feedbackReport, screenLabel } from '../feedback';

describe('feedback report', () => {
  it('names screens', () => {
    expect(screenLabel('/session/grammar?week=1&day=2')).toBe('Gramer bloğu (/session/grammar?week=1&day=2)');
    expect(screenLabel('/')).toBe('Bugün (/)');
    expect(screenLabel('/unknown')).toBe('/unknown');
  });
  it('lists notes oldest first with screen and version', () => {
    const r = feedbackReport(
      [
        { id: 2, at: '2026-10-26T09:30:00.000Z', screen: '/lesson/g01.1', text: 'Tablo taşıyor', version: '0.9.0' },
        { id: 1, at: '2026-10-25T20:00:00.000Z', screen: '/', text: 'Bildirim gelmedi', version: '0.9.0' },
      ],
      { version: '0.9.0', platform: 'android', os: '14' },
    );
    expect(r).toContain('Not sayısı: 2');
    expect(r.indexOf('Bildirim gelmedi')).toBeLessThan(r.indexOf('Tablo taşıyor'));
    expect(r).toContain('Ekran: Ders (/lesson/g01.1)');
  });
});
