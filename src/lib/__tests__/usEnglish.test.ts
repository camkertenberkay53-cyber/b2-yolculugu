import { usEnglishIssues, usIpaIssues } from '../usEnglish';

const errors = (t: string) => usEnglishIssues(t).filter((i) => i.level === 'error').map((i) => i.match.toLowerCase());

describe('usEnglishIssues', () => {
  it('flags British spellings', () => {
    expect(errors('My favourite colour is grey.')).toEqual(expect.arrayContaining(['favourite', 'colour', 'grey']));
    expect(errors('We travelled to the city centre to organise it.')).toEqual(expect.arrayContaining(['travelled', 'centre', 'organise']));
    expect(errors('I learnt it whilst I practised.')).toEqual(expect.arrayContaining(['learnt', 'whilst', 'practised']));
  });
  it('flags British usage', () => {
    expect(errors('We visit them at the weekend.')).toContain('at the weekend');
    expect(errors('She is in hospital.')).toContain('in hospital');
    expect(errors('Mr Brown teaches maths.')).toEqual(expect.arrayContaining(['mr ', 'maths']));
  });
  it('accepts American English', () => {
    expect(errors('My favorite color is gray. We traveled downtown on the weekend to organize a party. Mr. Brown is in the hospital.')).toEqual([]);
    expect(errors('Please exercise, advertise and compromise. The analyses are ready. I excelled.')).toEqual([]);
  });
  it('skips lines that talk about British English', () => {
    expect(errors('İngiliz İngilizcesinde "colour" yazılır.')).toEqual([]);
  });
  it('checks IPA', () => {
    expect(usIpaIssues('/ɡəʊ/').length).toBe(1);
    expect(usIpaIssues('/hɒt/').length).toBe(1);
    expect(usIpaIssues('/ɡoʊ/ /hɑːt/ /bɝːd/ /hɪr/')).toEqual([]);
  });
});
