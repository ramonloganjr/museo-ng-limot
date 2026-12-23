/**
 * Sa Panahon Mo. The server prints the whole ledger, so it reads without a script.
 * With one, the visitor's age is written into its empty column. The year stays in this
 * component's memory: it is not stored, not put in the address, and not sent anywhere.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { lifetime, parseBirthYear, FIRST_YEAR, type LifetimeCase } from '../../data/lifetime.ts';
import type { Total } from '../../data/money.ts';
import { formatNumber, howMany, peso } from '../../i18n/format.ts';
import { AMOUNT } from '../../i18n/ui.ts';
import type { Lang } from '../../i18n/text.ts';

/** Four icons, handed over as drawings. Importing the icon set here would send all of it to the phone. */
type Marks = Record<'private' | 'warning' | 'share' | 'next', string>;
type Props = { lang: Lang; cases: LifetimeCase[]; marks: Marks; thisYear: number; initial?: number | null };
const Mark = ({ art, class: name = 'icon icon--s' }: { art: string; class?: string }) => <svg class={name} viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />;
const link = (path: string, lang: Lang) => (lang === 'en' ? `/en${path}` : path);

const ERRORS = {
  empty: { fil: 'Isulat muna ang taon.', en: 'Write a year first.' },
  format: { fil: 'Apat na numero ang kailangan, halimbawa 1998.', en: 'Use four digits, for example 1998.' },
  early: { fil: `Nagsisimula sa ${FIRST_YEAR} ang librong ito.`, en: `This book starts in ${FIRST_YEAR}.` },
  future: { fil: 'Hindi pa dumarating ang taong iyan.', en: 'That year has not happened yet.' },
};

function amountText(t: Total, fil: boolean): string {
  if (t.counted === 0) return fil ? 'Hindi alam' : 'Unknown';
  return t.min === t.max ? peso(t.min) : `${peso(t.min)} ${fil ? 'hanggang' : 'to'} ${peso(t.max)}`;
}

function amountNote(t: Total, fil: boolean): string {
  const parts: string[] = [];
  if (t.counted) parts.push(fil ? `Galing sa ${t.counted} tala.` : `From ${t.counted} ${t.counted === 1 ? 'record' : 'records'}.`);
  if (t.unknown) parts.push(fil ? `May ${t.unknown} talang hindi alam ang halaga.` : `${t.unknown} more ${t.unknown === 1 ? 'record has' : 'records have'} an unknown amount.`);
  if (t.overlapping) parts.push(fil ? `Hindi idinagdag ang ${t.overlapping} talang bahagi na ng nabilang na pera.` : `${t.overlapping} ${t.overlapping === 1 ? 'record was' : 'records were'} not added, because the same money is already counted.`);
  return parts.join(' ');
}

/** Every result is listed, in the same words and size. A conviction is not singled out. */
function fate(c: LifetimeCase, lang: Lang): string {
  const fil = lang === 'fil';
  const n = (test: (x: LifetimeCase['charges'][number]) => boolean) => c.charges.filter(test).length;
  const filed = n((x) => x.status !== 'accused');
  const parts = [
    [n((x) => x.status === 'convicted' && x.final), 'pinal na may-sala', 'final conviction'],
    [n((x) => x.status === 'convicted' && !x.final), 'may-sala, inaapela', 'convicted, not final'],
    [n((x) => x.status === 'acquitted'), 'napawalang-sala', 'acquitted'],
    [n((x) => x.status === 'dismissed'), 'ibinasura', 'dismissed'],
    [n((x) => x.status === 'charged'), 'wala pang desisyon', 'no decision yet'],
  ].filter(([k]) => k) as [number, string, string][];
  return `${filed} ${filed === 1 || fil ? 'charge' : 'charges'}: ${parts.map(([k, f, e]) => `${k} ${fil ? f : e}`).join(', ')}.`;
}

export default function Ledger({ lang, cases, marks, thisYear, initial = null }: Props) {
  const fil = lang === 'fil';
  const [born, setBorn] = useState<number | null>(initial);
  const [error, setError] = useState<keyof typeof ERRORS | null>(null);
  const [shared, setShared] = useState<'copied' | 'manual' | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const result = useRef<HTMLHeadingElement>(null);
  const jump = useRef(false);

  useEffect(() => {
    if (!jump.current) return;
    jump.current = false;
    result.current?.focus();
  }, [born]);

  const write = (e: Event) => {
    e.preventDefault();
    const parsed = parseBirthYear(input.current?.value ?? '', thisYear);
    if (!parsed.ok) {
      setError(parsed.reason);
      input.current?.focus();
      return;
    }
    setError(null);
    setShared(null);
    if (parsed.year === born) result.current?.focus();
    else {
      jump.current = true;
      setBorn(parsed.year);
    }
  };

  const life = born === null ? null : lifetime(born, cases);
  const firstCase = Math.min(...cases.map((c) => c.from));
  const start = Math.max(born ?? firstCase, firstCase);
  const years = Array.from({ length: Math.max(0, thisYear - start + 1) }, (_, i) => start + i);
  const shareUrl = born === null ? '' : link(`/panahon/${born}/`, lang);

  const share = async () => {
    const url = new URL(shareUrl, location.href).href;
    try {
      if (navigator.share) {
        await navigator.share({ url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShared('copied');
    } catch (e) {
      // Closing the share sheet is a choice, not a failure.
      if ((e as Error).name !== 'AbortError') setShared('manual');
    }
  };

  // A case keeps one track down the side of the book, from its first year to its last.
  const tracks: LifetimeCase[][] = [];
  for (const c of cases) {
    const free = tracks.find((t) => { const last = t.at(-1)!.to; return last !== null && last < c.from; });
    if (free) free.push(c);
    else tracks.push([c]);
  }
  const during = (c: LifetimeCase, y: number) => c.from <= y && (c.to === null || c.to >= y);

  return (
    <div class="life" data-born={born !== null ? '' : undefined}>
      <div class="panel life__ask">
        <form class="life__form" action="#libro" onSubmit={write} noValidate>
          <label for="taon">{fil ? 'Taon ng kapanganakan mo' : 'Your year of birth'}</label>
          <input ref={input} id="taon" class="field years" type="text" inputMode="numeric" autoComplete="bday-year" maxLength={4} defaultValue={initial ? String(initial) : undefined} aria-describedby="taon-tala" aria-invalid={error ? 'true' : undefined} />
          <button class="btn" type="submit">{fil ? 'Isulat ang edad ko sa libro' : 'Write my age in the book'}</button>
          <p id="taon-tala" class={error ? 'wrong' : 'promise'} role={error ? 'alert' : undefined}>
            <Mark art={error ? marks.warning : marks.private} />
            <span>{error ? ERRORS[error][lang] : fil ? 'Sa phone mo lang ito binibilang. Hindi ito ipinapadala o itinatago.' : 'It is counted on your phone only. It is never sent or saved.'}</span>
          </p>
        </form>
        <p class="life__byhand strong">{fil ? 'Hanapin sa libro ang taon ng kapanganakan mo. Lahat ng nasa ibaba nito ay nangyari habang buhay ka.' : 'Find your year of birth in the book. Everything below it happened in your lifetime.'}</p>
      </div>

      {life && born !== null && (
        <section class="life__sum" aria-labelledby="buod">
          <h2 id="buod" tabIndex={-1} ref={result}>{fil ? `Ipinanganak noong ${born}` : `Born in ${born}`}</h2>
          {life.cases.length === 0 ? (
            <p>{fil ? `Wala pang kaso sa museo mula noong ${born}. Hindi ibig sabihin nito na walang nangyari.` : `The museum has no case yet from ${born} onward. That does not mean nothing happened.`}</p>
          ) : (
            <>
              {life.charges > 0 && (
                <p class="life__big">
                  <span class="figure">{life.finalConvictions} {fil ? 'sa' : 'of'} {life.charges}</span>
                  <span class="strong">{fil ? <><span lang="en">charge</span> ang nauwi sa pinal na hatol na may-sala.</> : <>charges ended in a final conviction.</>}</span>
                </p>
              )}
              <p>
                {fil
                  ? `${life.cases.length} sa ${cases.length} kaso sa museo ang nangyari sa panahong ito.`
                  : `${life.cases.length} of the ${howMany(cases.length, 'case')} in the museum happened in this lifetime.`}
                {life.startedBefore > 0 && (fil ? ` ${life.startedBefore} ang nagsimula na bago ang ${born}.` : ` ${life.startedBefore} had already begun before ${born}.`)}
                {life.complaints > 0 && (fil ? ` May ${life.complaints} pang reklamong wala pa sa hukuman, kaya hindi kasama sa bilang.` : ` ${life.complaints} more ${life.complaints === 1 ? 'complaint has' : 'complaints have'} not reached a court, so ${life.complaints === 1 ? 'it is' : 'they are'} not in the count.`)}
              </p>
              <div class="card life__money">
                <h3>{fil ? 'Magkano ang pinag-uusapan' : 'The money involved'}</h3>
                <dl class="sums">
                  {life.totals.filter((t) => t.counted + t.unknown > 0).map((t) => (
                    <div key={t.type}>
                      <dt>{AMOUNT[t.type].word[lang]}</dt>
                      <dd class="figure">{amountText(t, fil)}</dd>
                      <dd class="sums__note note">{AMOUNT[t.type].means[lang]} {amountNote(t, fil)}</dd>
                    </div>
                  ))}
                </dl>
                <p class="small"><strong>{fil ? 'Huwag pagsamahin ang mga halagang ito.' : 'Do not add these together.'}</strong> {fil ? 'Iisang pera ang tinutukoy ng ilan sa mga ito, sa magkaibang antas ng patunay.' : 'Some of them describe the same money at different levels of proof.'}</p>
              </div>
            </>
          )}
          <div class="life__share">
            <button type="button" class="btn btn--quiet" onClick={share}><Mark art={marks.share} />{fil ? `Ibahagi ang taong ${born}` : `Share the year ${born}`}</button>
            <p class="note">{fil ? `Nakasulat sa link ang ${born}. Makikita iyon ng papadalhan mo.` : `The link has ${born} written in it. Anyone you send it to will see that.`}</p>
            {/* Always here, and empty until there is news. A screen reader announces changes in a box it already knows. */}
            <p class="small" role="status">
              {shared === 'copied' && <strong>{fil ? 'Nakopya ang link.' : 'Link copied.'}</strong>}
              {shared === 'manual' && <>{fil ? 'Hindi makopya ng phone. Heto ang link:' : 'The phone could not copy it. Here is the link:'} <a href={shareUrl}>{shareUrl}</a></>}
            </p>
          </div>
        </section>
      )}

      <div class="life__book" id="libro">
        <table>
          <caption>{born === null ? (fil ? 'Libro ng mga taon' : 'The book of years') : fil ? `Libro ng mga taon mula ${born}` : `The book of years from ${born}`}</caption>
          <thead>
            <tr><th scope="col">{fil ? 'Taon' : 'Year'}</th><th scope="col">{fil ? 'Edad mo' : 'Your age'}</th><th scope="col">{fil ? 'Kaso sa museo' : 'Case in the museum'}</th></tr>
          </thead>
          <tbody>
            {born !== null && (
              <tr class="is-birth">
                <th scope="row">{born}</th>
                <td class="age">0</td>
                <td><p><strong>{fil ? 'Ipinanganak ka.' : 'You were born.'}</strong>{born < firstCase - 1 && ` ${fil ? `Walang kaso sa museo bago ang ${firstCase}.` : `The museum has no case before ${firstCase}.`}`}</p></td>
              </tr>
            )}
            {years.map((y) => {
              const now = cases.filter((c) => during(c, y));
              if (y === born && now.length === 0) return null;
              return (
                <tr key={y}>
                  <th scope="row">{y}</th>
                  <td class="age">{born === null ? '' : y - born}</td>
                  <td>
                    <div class="life__cell">
                      <span class="runs" aria-hidden="true">{tracks.map((t, i) => {
                        const c = t.find((x) => during(x, y));
                        return <i key={i} class={c ? `run${c.from === y ? ' run--first' : ''}${c.to === y ? ' run--last' : ''}` : undefined} />;
                      })}</span>
                      <div class="life__now">
                        {now.map((c) => {
                          const opens = c.from === y || (born !== null && y === start);
                          if (opens) return (
                            <div key={c.slug} class="life__case">
                              <a class="open strong" href={link(`/kaso/${c.slug}/`, lang)}>{c.title}<Mark art={marks.next} class="icon icon--next" /></a>
                              <p class="small">{c.from < y && `${fil ? `Mula noong ${c.from}` : `Since ${c.from}`}. `}{fate(c, lang)}</p>
                            </div>
                          );
                          return c.to === y
                            ? <p key={c.slug} class="meta">{fil ? 'Huling taon' : 'Last year'}: {c.title}</p>
                            : <span key={c.slug} class="hidden">{fil ? 'Tuloy pa' : 'Still going'}: {c.title}. </span>;
                        })}
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p class="note">{fil ? 'Edad mo = ang edad na inabot mo sa taong iyon.' : 'Your age = the age you turned that year.'} {fil ? `${formatNumber(cases.length)} kaso lang ang nasa museo. Hindi ito bilang ng lahat ng korapsyon.` : `The museum holds only ${howMany(cases.length, 'case')}. This is not a count of all corruption.`}</p>
      </div>
    </div>
  );
}
