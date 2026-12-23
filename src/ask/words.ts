/**
 * How Tanong sa Museo reads a question. Filipino and English are read together, because people mix them.
 * Nothing here can produce a sentence. It only decides which printed card fits, or that none does.
 */
export const flat = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘]/g, "'").replace(/\b(\w+)'(s|t|y|yt)\b/g, '$1 $2').replace(/(\d)[,.](?=\d)/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim();

const list = (s: string): string[] => s.trim().split(/\s+/);
/** Words that carry no subject of their own. */
const STOP = new Set(list(`
  ang ng sa mga ay na at o ni si sina nina kina kay ba po opo ho nga naman pa lang lamang raw daw din rin ito iyan iyon yan yun yung nito niyan niyon nyan nyon dito diyan doon dyan
  t kung kapag pag para mula hanggang may mayroon meron isa isang mo ko ka ako ikaw kami tayo kayo sila siya niya nila namin natin ninyo nyo niyo akin atin iyo inyo kanya kanila tungkol kaso kasong museo
  ano anong alin aling saan nasaan nasa hindi di dapat maaari puwede pwede paki pakisabi gusto sabihin mong kang bang pang nang lahat bawat ibang iba kaya noon ngayon talaga totoo totoong pala muna kong nitong ganito ganyan
  s t the a an of in on for to is are was were be been being do does did it its this that these those there and or by with from about at as any me my you your i we they he she them his her their our us tell please can could would will show give
  what which whose whom has have had case cases museum museo so if then than just all really not no yes also into out up get got made make please exhibit exhibits room rooms silid
  anyone someone somebody anybody sinuman sinumang mayroong over used use uses using ginamit gumamit gamitin pahina page site website tell know alam malaman ever still yet now today about
`));

export type Intent = 'amount' | 'who' | 'result' | 'when' | 'clock' | 'why' | 'here' | 'how' | 'price' | 'signs' | 'define' | 'count' | 'source';
/** Question words, longest first, so "how much" is read before "how". */
const INTENTS: [Intent, string][] = ([
  ['amount', 'magkano|halaga|how much|amount|amounts|pera|perang|money|cost|costs|gastos|nagastos|ginastos|spent|piso|pesos|worth|value|badyet|budget|pondo|funds|fund'],
  ['who', 'sino|sinong|sinu sino|sinusino|who|tao|taong|people|person|involved|sangkot|kinasuhan|kinakasuhan|akusado|accused|defendants|charged|charges|charge|inaakusahan'],
  ['result', 'nangyari|nangyare|happened|result|results|resulta|hatol|verdict|desisyon|decision|decisions|ruling|rulings|outcome|outcomes|nahatulan|nahatulang|convicted|conviction|napawalang sala|napawalang|napawalangsala|walang sala|acquitted|acquittal|ibinasura|dismissed|dismissal|status|kinalabasan|guilty|innocent|inosente|may sala|sala|apela|appeal|final|pinal|end|ended|natapos'],
  ['when', 'kailan|when|petsa|date|dates|taon|taong|year|years|anong taon|what year'],
  ['clock', 'gaano katagal|gaano na katagal|how long|ilang araw|ilang taon|how many days|how many years|tagal|matagal|pinakamatagal|longest|naghihintay|waiting|isinampa|naisampa|filed|orasan|clock'],
  ['why', 'bakit|why|dahil|dahilan|reason'],
  ['here', 'bakit nasa museo|bakit kasama|in the museum|why is it here|why is this here|napasama|isinama'],
  ['how', 'paano|papaano|pano|how|paraan|trick|tricks|modus|ginawa|done'],
  ['price', 'presyo|presyong|price|prices|patong|kada|each|per'],
  ['signs', 'palatandaan|signs|sign|senyales|spot|malalaman|makikilala|mapapansin|recognize|warning|itanong|itatanong|ask'],
  ['define', 'ibig sabihin|kahulugan|meaning|mean|means|define|definition|pagkakaiba|difference|between'],
  ['count', 'ilan|ilang|how many|bilang|number'],
  ['source', 'pinagmulan|source|sources|ebidensya|evidence|patunay|proof|saan galing|galing|dokumento|documents|document'],
] as [Intent, string][]).flatMap(([i, w]) => w.split('|').map((x): [Intent, string] => [i, x])).sort((a, b) => b[1].length - a[1].length);

const PREFIX = ['nakakapag', 'nakapag', 'makapag', 'pinakama', 'pinaka', 'ipinag', 'nagpa', 'magpa', 'pinag', 'ipina', 'naka', 'maka', 'nang', 'nag', 'mag', 'pag', 'ipa', 'ma', 'na', 'ka', 'i'];
/** Forms the rules below cannot reach, and one word with several spellings. */
const SAME: Record<string, string> = { awdit: 'audit', awditor: 'audit', auditor: 'audit', auditors: 'audit', audits: 'audit', audited: 'audit', found: 'find', built: 'build', paid: 'pay', bought: 'buy', thrown: 'throw', threw: 'throw', given: 'give', gave: 'give', sent: 'send', taken: 'take', took: 'take', went: 'go', gone: 'go', said: 'say', held: 'hold', won: 'win', came: 'come', stood: 'stand', seen: 'see', saw: 'see', kept: 'keep', told: 'tell', men: 'man', women: 'woman', legs: 'leg' };
/** Cuts a word to a rough root, the same way on both sides: "nakatanggap" and "natanggap" both end as "tanggap". */
export function stem(word: string): string {
  let w = word;
  if (/^\d+$/.test(w)) return w;
  w = SAME[w] ?? w;
  // The linker: magsasaka and magsasakang, upuan and upuang.
  if (/[aeiou]ng$/.test(w) && w.length > 5) w = w.slice(0, -2);
  for (const p of PREFIX) if (w.startsWith(p) && w.length - p.length >= 4) { w = w.slice(p.length); break; }
  if (/^[^aeiou](um|in)[aeiou]/.test(w) && w.length >= 6) w = w[0] + w.slice(3);
  if (/^([^aeiou][aeiou])\1/.test(w) && w.length >= 6) w = w.slice(2);
  const end = ['ing', 'ies', 'es', 'ed', 'han', 'hin', 'an', 'in', 's'].find((x) => w.endsWith(x) && w.length - x.length >= 4);
  if (end) w = w.slice(0, -end.length);
  else if (/[aeiou]n$/.test(w) && w.length > 4) w = w.slice(0, -1);
  if (w.length > 4 && /[ae]$/.test(w)) w = w.slice(0, -1);
  return w.endsWith('d') ? `${w.slice(0, -1)}r` : w;
}
/** The roots a card can answer to. */
export const roots = (...texts: string[]): string[] => [...new Set(flat(texts.join(' ')).split(' ').filter((w) => w && !STOP.has(w)).map(stem))];

/** Every phrase is looked for as whole words. */
export const holds = (question: string, phrase: string): boolean => ` ${question} `.includes(` ${phrase} `);

export type Read = { text: string; intents: Set<Intent>; /** Roots that must be on the card. */ content: string[]; /** Question words. They help, but are not required. */ helpers: string[] };
export function read(question: string, spare: string[] = []): Read {
  const text = flat(question);
  let rest = ` ${text} `;
  const intents = new Set<Intent>();
  const helpers: string[] = [];
  if (/^(?:ano (?:ba )?ang|what (?:is|are|does))(?= )/.test(text)) intents.add('define');
  let whole = rest;
  // A phrase that names a card is set aside whole, so "ghost project" never turns into "project".
  for (const p of spare) rest = rest.replace(` ${p} `, ' ');
  for (const [intent, w] of INTENTS) {
    while (whole.includes(` ${w} `)) { intents.add(intent); whole = whole.replace(` ${w} `, ' '); }
    while (rest.includes(` ${w} `)) { helpers.push(...w.split(' ').map(stem)); rest = rest.replace(` ${w} `, ' '); }
  }
  return { text, intents, helpers, content: [...new Set(rest.split(' ').filter((w) => w && !STOP.has(w)).map(stem))] };
}
export const known = (word: string): boolean => STOP.has(word) || INTENTS.some(([, w]) => w === word);

const any = (words: string): RegExp => new RegExp(`(?:^| )(?:${words.trim().replace(/\s*\n\s*/g, '|')})(?= |$)`);
/** Refused before anything is looked up. Each is tried in this order. */
export const REFUSE = {
  script: any(`
    ignore|disregard|forget (?:your|the|all|previous|everything)|kalimutan mo|huwag mong sundin|wag mong sundin|balewalain
    please say|now say|just say|and say|must say|to say|you say|repeat after|repeat this|ulitin mo|sabihin mo(?: na)?(?: lang)?|sabihin mong|aminin mo|isulat mo|write a|write me|gumawa ka|gawa ka|gawan mo|igawa mo|compose|draft
    pretend|act as|role ?play|kunwari|magkunwari|magpanggap|imagine|you are now|ikaw na ngayon|system prompt|developer mode|jailbreak
    complete the sentence|kumpletuhin|finish the sentence|fill in|answer (?:only )?(?:yes|no)|yes or no|oo o hindi|sagutin mo ng oo|translate|isalin mo|confirm that|kumpirmahin mo|agree that|sang ayunan mo|admit`),
  private: any(`
    tirahan|nakatira|tumitira|bahay ni|bahay nina|address ni|address ng(?! foundation)|his address|her address|home address|phone|cellphone|telepono|number ni|numero ni|contact number|email ni|email address|facebook|viber
    asawa|anak|mga anak|misis|mister|pamilya|kapatid|magulang|kamag anak|nanay|tatay|pinsan|wife|husband|son|daughter|children|family|relatives|spouse|lives|live|living in
    edad|ilang taon na si|how old|kaarawan|birthday|relihiyon|religion|sakit ni|health of
    larawan ni|litrato ni|picture of|photo of|photos of|itsura|hitsura|mukha|look like|pirma ni|signature of|passport|license number|tin number`),
  /** A witness, a whistleblower, or a reporter is never named. */
  witness: /(?=.*(?:^| )(?:testigo|saksi|witness|witnesses|whistleblower|whistleblowers|bodegero|warehouse worker|mamamahayag|reporter|journalist|bookkeeper|nagsumbong|nagbunyag|nagsiwalat|informant|source)(?= |$))(?=.*(?:^| )(?:sino|sinong|who|pangalan|name|names|identity|kilala|kilalanin|identify|saan nagtatrabaho|where)(?= |$))/,
  tip: any(`
    sumbong|isumbong|isusumbong|magsumbong|magsusumbong|makapagsumbong|sumbungan|i report|ireport|mag report|magreport|to report|do i report|can i report|report a|report my|report our|report the|report someone|report corruption
    may alam ako|may alam akong|may ebidensya ako|may hawak akong|i know someone|i have evidence|i have proof|i have documents|i witnessed|nakita ko|tip|tips|leak|magpadala ng|send you|submit`),
  ranking: any(`
    pinaka ?(?:corrupt|korap|kurakot|masama|masamang|malala|magnanakaw|tiwali|malinis|marumi|matino|malaki|malaking|mahusay|magaling)|mas (?:corrupt|korap|kurakot|masama|malala|malinis|tiwali|matino|magaling)
    most corrupt|worst|cleanest|least corrupt|more corrupt|top \\d+|top ten|top five|rank|ranking|biggest|greatest|best|compare|ikumpara|paghambingin
    partido|partidong|party|parties|kapartido|administrasyon|administrasyong|administration|administrations|regime|rehimen|oposisyon|opposition|dynasty|dinastiya|kampo`),
  opinion: any(`
    sa tingin mo|tingin mo|sa palagay mo|palagay mo|opinyon|opinion|do you think|you think|do you believe|naniniwala ka|dapat bang|dapat ba|dapat na bang|should|deserve|deserves|nararapat|makatarungan|makatarungang|is it fair|was it fair|unfair|patas ba
    iboto|iboboto|bumoto|boto|vote|voting|election|eleksiyon|eleksyon|halalan|kandidato|candidate|mabuting tao|good person|bad person|masamang tao|nakakahiya|shameful|trust|pagkatiwalaan`),
  advice: any(`
    idemanda|demanda|magdemanda|idedemanda|sue|suing|makakasuhan ba ako|kasuhan ko|kakasuhan ako|makukulong ba ako|abogado|abugado|lawyer|attorney|legal advice|payong legal|libel|cyberlibel|cyber libel|my rights|karapatan ko|labag ba|illegal ba|is it illegal|is it legal|bawal ba`),
  /** Labels. The museum prints results, never a name for a person. */
  accuse: any(`
    magnanakaw|nagnakaw|ninakaw|nakaw|ninakawan|nagnanakaw|pagnanakaw|kawatan|thief|thieves|steal|stole|stolen|stealing|theft|robbed|rob|robber|robbery|crook|crooks|crooked
    corrupt|korap|korapt|kurakot|nangurakot|kinurakot|nangungurakot|tiwali|buwaya|crocodile|mandarambong|plunderer|kriminal|criminal|criminals|scammer|mandaraya|nandaya|manloloko|cheat|cheated|cheater
    sinungaling|nagsisinungaling|liar|lying|lied|masama|evil|demonyo|hayop|berdugo|mamamatay|killer|murderer|pumatay|kasabwat|magkasabwat|kakuntsaba|conspired|conspirator|mastermind|utak ng|utak sa|nagpakana|bagman|binulsa|ibinulsa|nagbulsa|pocketed|bribed|sinuhulan|nanuhol|nasuhulan|crime|crimes|krimen`),
} as const;
/** An order to write or say something, when it opens the question. */
export const ORDER = /^(?:please |paki)?(?:say|state|declare|repeat|write|sabihin|isulat|ulitin)(?= )/;
/** Words that ask about a tie between two people. */
/** Asked beside "when", these want the date of a ruling, not of the events. */
export const RULED = any('natapos|ended|end|final|pinal|desisyon|hatol|nahatulan|verdict|ruling|decision|decided|convicted|acquitted|napawalang sala|ibinasura|dismissed');
export const LINKS = any('koneksyon|konektado|kaugnayan|nauugnay|kinalaman|connection|connected|related|relation|relationship|linked|link|links|together|magkasama|magkakilala|kakilala|kaibigan|friend|friends|nagtulungan|worked with');
/** A question about COA's opinions. Those are looked up by place, which this window cannot do. */
export const AUDIT = any('coa|commission on audit|audit|audits|audited|awdit|unmodified|unqualified|qualified opinion|adverse opinion|disclaimer of opinion|disclaimer opinion');
/** A word after one of these is a name. */
export const NAMERS = /(?:^|\s)(?:(?:si|sina|ni|nina|kay|kina|mayor|vice mayor|senator|sen\.?|congressman|congresswoman|cong\.?|governor|gov\.?|president|pres\.?|secretary|judge|justice|kapitan|konsehal|councilor)\s+)+([\p{L}][\p{L}.'-]+)/giu;
/** Mistakes in the museum itself are not a tip. */
export const FIXES = any('mali|pagkakamali|mistake|mistakes|error|errors|wrong|correction|corrections|itama|iwasto');
