import { lemmaCandidates, matches, normalize, similarity, typedVerdict, wordCount } from '../text';

describe('text', () => {
  test('normalize expands contractions and strips punctuation', () => {
    expect(normalize("She doesn't like it.")).toBe('she does not like it');
    expect(normalize('I won’t go!')).toBe('i will not go');
  });
  test('matches accepts contracted and full forms', () => {
    expect(matches("isn't working", ['is not working'])).toBe(true);
    expect(matches('works', ['work'])).toBe(false);
  });
  test('lemma candidates', () => {
    expect(lemmaCandidates('studies')).toContain('study');
    expect(lemmaCandidates('stopped')).toContain('stop');
    expect(lemmaCandidates('making')).toContain('make');
    expect(lemmaCandidates('went')).toContain('go');
    expect(lemmaCandidates('bigger')).toContain('big');
    expect(lemmaCandidates("Elif's")).toContain('elif');
  });
  test('similarity and typed verdicts', () => {
    expect(similarity('I usually get up at seven', 'I usually get up at seven')).toBe(1);
    expect(similarity('I usually get up at seven', 'I get up at seven')).toBeCloseTo(5 / 6);
    expect(typedVerdict('neighbour', ['neighbour'])).toBe('correct');
    expect(typedVerdict('neighbor', ['neighbour'])).toBe('almost');
    expect(typedVerdict('cat', ['neighbour'])).toBe('wrong');
  });
  test('word count', () => {
    expect(wordCount("Hi Tom, I'm at home now.")).toBe(6);
  });
});
