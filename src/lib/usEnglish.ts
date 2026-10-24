// American English consistency: finds British spellings, vocabulary, usage and IPA.
// Used by the content QC script (and its unit tests).

export interface UsIssue {
  match: string;
  suggestion: string;
  /** 'error' = clearly British; 'warn' = British-leaning, check the context. */
  level: 'error' | 'warn';
}

type Rule = [RegExp, string, 'error' | 'warn'];

const SPELLING: Rule[] = [
  [/\b(colo|favo|hono|labo|neighbo|behavio|humo|flavo|harbo|rumo|vapo|odo|armo|parlo|endeavo|savo)ur(s|ed|ing|ite|ites|able|ful|hood|less)?\b/gi, '-our → -or (color, favorite, neighbor…)', 'error'],
  [/\b(cent|thea|met|lit|fib|calib|somb|spect|kilomet|centimet|millimet)re(s|d)?\b/gi, '-re → -er (center, theater, meter…)', 'error'],
  [
    /\b(organ|real|recogn|apolog|critic|memor|summar|priorit|special|sympath|minim|maxim|final|util|normal|social|visual|categor|character|custom|modern|mobil|optim|global|author|emphas|harmon|familiar|general|standard|computer|personal|legal|national|internation|urban|civil|central|tour|fertil|steril|vandal|terror|patron|jeopard|agon|fantas|monopol|subsid|scrutin|stabil|symbol|revolution|hospital|western|natural|neutral|capital|commercial|digital|human|ideal|industrial|local|material|moral|polar|popular|rational|regular|sanit|special|spiritual|subsid|synthes|hypothes|theor|trivial|vocal)is(e|ed|es|ing|ation|ations|er|ers)\b/gi,
    '-ise → -ize (organize, realize, recognize…)',
    'error',
  ],
  [/\b(analy|paraly|cataly|breathaly)s(e|ed|ing)\b/gi, '-yse → -yze (analyze, paralyze)', 'error'],
  [/\b(travel|cancel|label|model|fuel|quarrel|signal|level|marvel|tunnel|channel|counsel|dial|duel|equal|jewel|total|shovel|snorkel|yodel)l(ed|ing|er|ers)\b/gi, 'AmE tek l: traveled, canceled, labeled…', 'error'],
  [/\b(catalogue|analogue|prologue|epilogue)s?\b/gi, '-ogue → -og (catalog, analog)', 'warn'],
  [/\bjewellery\b/gi, 'jewelry', 'error'],
  [/\bprogrammes?\b/gi, 'program', 'error'],
  [/\b(licence|defence|offence|pretence)s?\b/gi, '-ence → -ense (license, defense, offense)', 'error'],
  [/\bgrey(s|er|est|ish)?\b/gi, 'gray', 'error'],
  [/\btyres?\b/gi, 'tire', 'error'],
  [/\bkerbs?\b/gi, 'curb', 'error'],
  [/\bcheques?\b/gi, 'check', 'error'],
  [/\bpyjamas\b/gi, 'pajamas', 'error'],
  [/\baluminium\b/gi, 'aluminum', 'error'],
  [/\bploughs?\b/gi, 'plow', 'error'],
  [/\bmoulds?\b|\bmouldy\b/gi, 'mold', 'error'],
  [/\bstoreys\b|\bstorey\b/gi, 'story (kat)', 'error'],
  [/\bsceptic(al|ism)?\b/gi, 'skeptic', 'error'],
  [/\bmanoeuvres?\b/gi, 'maneuver', 'error'],
  [/\b(enrol|fulfil|instil|distil)(s|ment)?\b/gi, 'enroll / fulfill (AmE çift l)', 'error'],
  [/\b(skil|wil)ful(ly)?\b/gi, 'skillful / willful', 'error'],
  [/\binstalments?\b/gi, 'installment', 'error'],
  [/\bpractis(e|ed|es|ing)\b/gi, 'practice (AmE fiil de -ce)', 'error'],
  [/\b(learnt|dreamt|spelt|leant|spoilt|smelt)\b/gi, '-t → -ed (learned, dreamed, spelled)', 'error'],
  [/\b(whilst|amongst|amidst)\b/gi, 'while / among / amid', 'error'],
  [/\bageing\b/gi, 'aging', 'error'],
  [/\b(judge|acknowledge|abridge)ments?\b/gi, 'judgment / acknowledgment', 'error'],
  [/\bdoughnuts?\b/gi, 'donut', 'warn'],
  [/\bcosy\b|\bcosier\b|\bcosiest\b/gi, 'cozy', 'error'],
  [/\bmoustaches?\b/gi, 'mustache', 'error'],
  [/\bspeciality\b|\bspecialities\b/gi, 'specialty', 'error'],
  [/\b(towards|afterwards|forwards|backwards|upwards|downwards)\b/gi, 'AmE genelde -s olmadan: toward, afterward…', 'warn'],
];

const VOCAB: Rule[] = [
  [/\bat the weekend\b|\bat weekends\b/gi, 'on the weekend / on weekends', 'error'],
  [/\bin hospital\b/gi, 'in the hospital', 'error'],
  [/\bmaths\b/gi, 'math', 'error'],
  [/\bmums?\b|\bmummy\b/gi, 'mom', 'error'],
  [/\bpetrol\b/gi, 'gas / gasoline', 'error'],
  [/\blorr(y|ies)\b/gi, 'truck', 'error'],
  [/\bmotorways?\b/gi, 'highway / freeway', 'error'],
  [/\brubbish\b/gi, 'trash / garbage', 'error'],
  [/\bqueue(s|d|ing)?\b/gi, 'line / wait in line', 'error'],
  [/\bmobile phones?\b|\b(?:my|your|his|her|our|their|the) mobile\b(?! (?:app|apps|device|devices|game|games|data|network|version|banking|home|unit))/gi, 'cell phone / cellphone', 'error'],
  [/\bfortnights?\b/gi, 'two weeks', 'error'],
  [/\bpostcodes?\b/gi, 'zip code', 'error'],
  [/\bcar parks?\b/gi, 'parking lot', 'error'],
  [/\bchemist'?s\b/gi, 'pharmacy / drugstore', 'error'],
  [/\btrousers\b/gi, 'pants', 'error'],
  [/\bbiscuits?\b/gi, 'cookie(s)', 'error'],
  [/\bpavements?\b/gi, 'sidewalk', 'error'],
  [/\b(aubergines?|courgettes?|crisps)\b/gi, 'eggplant / zucchini / chips', 'error'],
  [/\bnapp(y|ies)\b/gi, 'diaper', 'error'],
  [/\bdustbins?\b/gi, 'trash can', 'error'],
  [/\bflatmates?\b/gi, 'roommate', 'error'],
  [/\bholidaymakers?\b/gi, 'vacationer / tourist', 'error'],
  [/\bshop assistants?\b/gi, 'salesclerk / sales associate', 'error'],
  [/\bhigh streets?\b/gi, 'main street', 'error'],
  [/\btakeaways?\b/gi, 'takeout', 'error'],
  [/\b(?:the|by|on the) underground\b(?! \w)|\bthe tube\b/gi, 'subway', 'warn'],
  [/\bcinemas?\b/gi, 'movie theater', 'warn'],
  [/\bfilms?\b/gi, 'movie', 'warn'],
  [/(?<!\b(?:national|public|federal|religious|bank) )\bholidays?\b(?! (?:season|party|parties|sales?|card|cards|shopping|weekend|lights|decorations))/gi, 'vacation (AmE’de holiday = resmî tatil)', 'warn'],
  [/\b(?:a|the|my|our|your|his|her|their|new|small|rented) flats?\b(?! (?:tire|screen|fee|rate|surface|shoes?))/gi, 'apartment', 'warn'],
  [/\bautumn\b/gi, 'fall', 'warn'],
  [/\btimetables?\b/gi, 'schedule', 'warn'],
  [/\bfootball\b/gi, 'soccer (AmE’de football = Amerikan futbolu)', 'warn'],
  [/(?<!\b(?:gift|coffee|repair|barber|thrift|pawn|body|auto|print|tailor|bike|flower|souvenir|pet|donut|candy|antique) )\bshops?\b(?! (?:for|around))/gi, 'store', 'warn'],
  [/\bpost(ed|ing)? (a |the )?(letter|parcel|card)s?\b/gi, 'mail', 'warn'],
  [/\bparcels?\b/gi, 'package', 'warn'],
  [/\bterm(s)? (time|starts|begins)\b/gi, 'semester', 'warn'],
  [/\b(Mr|Mrs|Ms|Dr) (?=[A-Z])/g, 'AmE’de noktayla: Mr. / Mrs. / Dr.', 'error'],
  [/£/g, 'dolar ($)', 'warn'],
  [/\bhave got\b|\bhas got\b|\bhaven't got\b|\bhasn't got\b/gi, 'AmE: have / don’t have (have got sadece gündelik)', 'warn'],
  [/\bshall\b/gi, 'AmE’de nadir: should / will / let’s', 'warn'],
];

/** British IPA symbols that American transcriptions do not use. */
const IPA_RULES: Rule[] = [
  [/ɒ/g, 'AmE: ɑ (hot /hɑːt/)', 'error'],
  [/əʊ/g, 'AmE: oʊ (go /ɡoʊ/)', 'error'],
  [/(?<![aɔ])ɪə|eə|(?<!a)ʊə/g, 'AmE: ɪr / er / ʊr (here /hɪr/)', 'error'],
  [/ɜː(?!r)/g, 'AmE: ɝ (bird /bɝːd/)', 'error'],
];

function run(rules: Rule[], text: string): UsIssue[] {
  const out: UsIssue[] = [];
  for (const [re, suggestion, level] of rules) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) out.push({ match: m[0], suggestion, level });
  }
  return out;
}

/**
 * Checks English text. Lines that intentionally talk about British English (they
 * mention "İngiliz" or "BrE") are skipped.
 */
/** Turkish words that look like British spellings (metre, litre…) — fine inside Turkish text. */
const TURKISH_WORDS = new Set(['metre', 'kilometre', 'santimetre', 'milimetre', 'litre', 'mililitre', 'santimetre', 'tiyatro']);

export function usEnglishIssues(text: string, opts: { vocab?: boolean; turkish?: boolean } = {}): UsIssue[] {
  const lines = text.split('\n').filter((l) => !/İngiliz|BrE\b/.test(l));
  const t = lines.join('\n');
  const all = [...run(SPELLING, t), ...(opts.vocab === false ? [] : run(VOCAB, t))];
  return opts.turkish ? all.filter((i) => !TURKISH_WORDS.has(i.match.toLowerCase())) : all;
}

export function usIpaIssues(ipa: string): UsIssue[] {
  return run(IPA_RULES, ipa);
}
