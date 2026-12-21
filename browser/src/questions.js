// Local selection only: no lookup, player answer or opponent input.
const Questions = (() => {
  'use strict';
  const { idOk, titleOk, difficulties, words, matching, safeLink, pageUrl, revisionUrl } = Wiki;
  const segmenter =
    typeof Intl.Segmenter === 'function'
      ? new Intl.Segmenter('en', { granularity: 'sentence' })
      : null;
  const stop =
    /^(?:The|This|That|These|Those|Its|His|Her|Their|In|At|From|By|After|Before|During|When|On|For|As|It|He|She|They|According|However|Some|Many|There|Other|Also|See|English|American|British|French|German|Spanish|Australian)$/;
  const backMatter =
    /^(?:references|sources|citations|works cited|further reading|external links|see also|notes|footnotes|bibliography|publications|selected works|discography|filmography)\b/i;
  const censusHeading = /^(?:[12]\d{3} (?:United States )?census|census of [12]\d{3})$/i;
  const timeSensitive =
    /\b(?:median age|population|inhabitants|households?|housing units|poverty|residents|density|income|ancestry|gender makeup|racial makeup|families|GDP|unemployment)\b/i;
  const yearInText = /\b(?:1\d{3}|20\d{2})\b/;
  const event =
    /\b(?:founded|opened|closed|published|incorporated|established|built|platted|settled|completed|named|renamed|born|died|discovered|launched|invented|graduated|introduced|released|won|designed|constructed|created|joined|attended|married|admitted|became|awarded|signed|adopted|organized|elected|listed|formed|appointed|arrived)\b/i;
  const verb = /\b(?:is|are|was|were|has|have|had|became|reported|grew|published|renovated|closed|listed|renamed|consisted|provided|included|changed|adopted|organized|elected|signed|awarded|appeared|serves|reopened|crosses|originates|includes|contains|uses|repeated|demonstrated|described|observed|paired|accepted|proposed|identified|represents|flows|runs|lies|stands|consists|borders|extends|owes|appears|attended|moved|joined|married|received|served|returned|studied|completed|graduated|constructed|begins|ends|comes|originated|arrived|dates|operates|hosts|built|created|named|platted|settled|established|incorporated|designed|operated|approved|survives|located|connects|passed|agreed|won|formed|reached|made|discovered|founded|opened|entered|died|born|developed|began|ended|takes|launched|released|known|situated|held|played|recorded|wrote|started|owned|lived|worked|introduced)\b/i;
  // Both Intl and the fallback can split a name at "St." or "J. J.".
  // Join only within one line and keep the original parts for saved games.
  function splitLine(line) {
    return segmenter
      ? [...segmenter.segment(line)].map((s) => s.segment)
      : line.split(/(?<=[.!?])\s+(?=[A-Z])/);
  }

  function sentenceSpans(line, hard) {
    const spans = [];
    for (const part of splitLine(line)) {
      const previous = spans.at(-1);
      const last = hard && previous?.at(-1)?.trimEnd();
      if (
        last && previous.length < 5 &&
        /(?:^|\s)(?:Dr|Mrs?|Ms|Prof|Rev|Gen|Mt|St|Ft|Capt|[A-Z])\.$/.test(last) &&
        !/\b[A-Z][a-z]+ St\.$/.test(last) &&
        /^\s*\p{Lu}[\p{L}.'’-]/u.test(part) &&
        !/^\s*(?:The|In|On|At|When|During|By|After|Before|He|She|It|They|This|That|His|Her|Its|Their)\b/.test(part)
      ) {
        previous.push(part);
      } else spans.push([part]);
    }
    return spans;
  }

  function sentences(str, hard = false) {
    let skipDepth = 0;
    const out = [];
    let section = 'Overview';
    for (const line of str.split('\n')) {
      const h = line.match(/^(={2,6})\s*(.*?)\s*\1$/);
      if (h) {
        if (skipDepth && h[1].length > skipDepth) continue;
        section = h[2].slice(0, 75);
        skipDepth = backMatter.test(section) ? h[1].length : 0;
        continue;
      }
      if (skipDepth || !line.trim()) continue;
      const paragraph = line.split(/\s+/).length;
      for (const parts of sentenceSpans(line, hard)) {
        let s = parts.join(' ');
        // Intl can join consecutive sentences when the next starts with a digit.
        // Only retain the first full sentence, never two clues from one segment.
        s = s
          .replace(/([a-z]{3,})\.\s+\d+\b.*$/, '$1.')
          .replace(/\[\d+(?:,\s*\d+)*\]/g, '')
          .replace(/\s+/g, ' ')
          .trim();
        const census = censusHeading.test(section);
        const population =
          (yearInText.test(s) || census) && (timeSensitive.test(s) || /\bcensus\b/i.test(s));
        const compact =
          population ||
          /\b(?:in|after|for) \d+ (?:hours|days)\b/i.test(s) ||
          (event.test(s) && yearInText.test(s)) ||
          /\b(?:located|situated|lies|borders|is a|is an|known as|named after|served by)\b/i.test(
            s,
          );
        if (
          s.length < (compact ? 26 : 44) ||
          s.length > 190 ||
          s.split(/\s+/).length > 32 ||
          /[;:_{}|]|\.{3}|\b(?:figure|diagram|table) (?:above|below|shows)|\b[A-Z]\.$/.test(s) ||
          /^(?:he|she|they|his|her|their|it|its|this|that|these|those|such|however|for example|the decision|the same)\b/i.test(
            s,
          ) ||
          /\b(?:in the (?:figure|diagram)|as (?:noted|mentioned) (?:above|below)|that day|this period|the latter|the former|these events|an? (?:eminent )?example of|one example|among others)\b/i.test(
            s,
          ) ||
          (!population && /\bas of\b/i.test(s)) ||
          (s.match(/,/g) || []).length >= 4 ||
          (!compact && paragraph < 9) ||
          !/[\p{L}\p{N}][.)”’"]*$/u.test(s) ||
          !/\.(?:[)”’"])?$/.test(s) ||
          /\b(?:citation needed|may refer to|pronounced|the following|ibid)\b/i.test(s)
        )
          continue;
        if (!verb.test(s)) continue;
        out.push({ s, section, parts: parts.length > 1 ? parts : null });
        if (out.length >= 430) return out;
      }
    }
    return out;
  }
  // Unicode boundaries avoid clipping the first or last letter of accented names.
  const entityRe =
    /(?<![\p{L}\p{N}’'–-])\p{Lu}[\p{L}’'–-]{1,24}(?: (?:of |de |la |van |and |the )?\p{Lu}[\p{L}’'–-]{1,24})*(?![\p{L}\p{N}’'–-])/gu;
  const fullDate =
    /\b(?:(?:\d{1,2} (?:January|February|March|April|May|June|July|August|September|October|November|December) (?:1[0-9]{3}|20[0-9]{2}))|(?:(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, (?:1[0-9]{3}|20[0-9]{2})))\b/g;
  const yearRe = /\b(?:1[0-9]{3}|20[0-9]{2})(?![–-]\d|\s*(?:m|km|kg|mi|ft)\b)\b/g;
  const numberRe =
    /\b\d[\d,]*(?:\.\d+)?(?=\s*(?:million|billion|thousand|metres|meters|kilometres|kilometers|miles|feet|km|kg|years|months|days|hours|people|inhabitants|percent)\b|%)/gi;
  const baseTitle = (title) => title.replace(/\s*\([^)]*\)\s*$/, '');
  const organization =
    /\b(?:Board|University|College|Association|Society|Committee|Council|Office|Department|Ministry|Bank|Institute|Museum)$/;
  function clipsOrganization(before, answer, after) {
    const prefix = before.replace(/ (?:of|on|for|and|or) (?:the )?$/, '');
    return (
      (prefix !== before && organization.test(prefix)) ||
      (organization.test(answer) && /^ (?:of|on|for|and|or) (?:the )?\p{Lu}/u.test(after))
    );
  }

  // An introductory date doesn't identify the actor or date a relative claim.
  const dependentSubject =
    /^(?:(?:in|by|on|during|after|before|until|since) [^,]{1,55}(?:, \d{4})?,\s*|(?:in|by) \d{4} )(?:he|she|it(?!(?: is| was) estimated that\b)|they|his|her|their|this|that|these|those)\b|\b(?:this theory|this (?:local )?co-moving frame|this frame|that style|this style|the new law|the session|the festival|the painting|the lighting|the (?:district|railroad) (?:was|had|has|opened|renamed|built|surveyed|closed|began)|the previous year|either competition|this subspecies|that advantage|that distinction|that success|that position|that role|that change|the aforementioned|the same year|that same year|this success|the latter two|the following month)\b/i;
  const relativeTime =
    /\b(?:a (?:year|month|decade|week)|one year) (?:later|earlier)\b|\b(?:most recent(?:ly)?|currently|last (?:year|month)|since then|from then|until then|by that time|today|as recently as|have since|has since|by late|by early|in recent years)\b/i;
  const changingStatistic =
    /\b(?:survey|study|laboratory testing|participants|visitors|attendance|survival rate|success rate|surveyed|deaths|mortality|birth rate|recorded population|occupied nests|predicted|projected|unemployment|enrollment|enrolment|employees|subscribers|ridership|market share|respondents|recorded cases|registered voters|reported sales|approval rating|annual growth|estimates?|estimated|samples?|observations?)\b/i;

  // Keep the sentence intact for citation. Reject dependent or open-ended
  // frames rather than trying to infer missing context from a nearby paragraph.
  function unclear(s, section) {
    if ((s.match(/"/g) || []).length % 2 || s.includes('“') !== s.includes('”')) return true;
    if (/\.\s+\d+\b|\d%\s*[-–]\s*\d|\b(?:St|Dr|Mr|Mrs|Prof|tr)\.$/.test(s)) return true;
    if (/\p{Ll}{3,}\.\s+(?:until|after|before|while|during)\b/u.test(s)) return true;
    if (dependentSubject.test(s) || relativeTime.test(s)) return true;
    // A date doesn't identify an unnamed speaker or a group from earlier prose.
    if (
      /\b(?:I|we|our|my|me|your|you)\b/.test(s) ||
      /\b(?:the (?:band|company|firm|contract|device|apparatus|titles|dam|chief|rate|exceptions|decade|previous|new object)|its previous|of that time|the first to be|[a-z]+ years later|after (?:he|she|they)|before (?:he|she|they))\b/i.test(
        s,
      ) ||
      /^(?:although its|nonetheless|further investigation|one revealing|the second symbol)\b/i.test(
        s,
      )
    )
      return true;
    // Do not borrow a year from another paragraph or a neighbouring section.
    if (timeSensitive.test(s) && !yearInText.test(s) && !censusHeading.test(section)) return true;
    if (
      censusHeading.test(section) &&
      yearInText.test(s) &&
      [...s.matchAll(/\b(?:1\d{3}|20\d{2})\b/g)].some((m) => !section.includes(m[0]))
    )
      return true;
    return (
      /\b(?:this method|this way|that method|this team|the agency|the spacecraft|the incident|the mission|the latter|the next|the former|that same|that month|at the time|this combination|the two|the device|this process|the experiment|the event|this discovery|this research|the proposal|the organization|recently|nowadays)\b/i.test(
        s,
      ) ||
      /^(?:popularized by|despite this|following this|by the time|at that|subsequently|meanwhile|originally named|additionally|the family|the resulting)\b/i.test(
        s,
      ) ||
      /^(?:the (?:group|message|quality|project|line|offer|team|company|child|name|barrier|game|service|players|track|study|method|result|latter)|soon afterward|accordingly|in an alternate version|by this time|in recent decades)\b/i.test(
        s,
      ) ||
      /\b(?:these|those|their respective|the new park|that original|the requested|one of the largest|several|significant efforts|said to have|the most distant|the future of|for example)\b/i.test(
        s,
      ) ||
      /\(\s*[,)]|\b(?:as well|among them|the following year|that year|at the time|in this|in these|by then|at this time|all of these|that original|the other|in turn|in the same|in question|this problem|this article|these are|these were|by this time|this event|this time|this point)\b/i.test(
        s,
      ) ||
      /^(?:instead|together|another|as a result|like many|in addition|in contrast|then|later|therefore|also|for instance|perhaps|similarly|more recently)\b/i.test(
        s,
      ) ||
      /\b(?:it was (?:noted|reported|thought|found)|becoming more|is popular in|were popular in|widely used in|are organized in)\b/i.test(
        s,
      )
    );
  }

  function looseName(before, answer, after) {
    return (
      /\b(?:exception of|such as many|all of these|or even) $/i.test(before) ||
      /^, or (?:even )?/i.test(after) ||
      /^(?:,? and others| ["“]|\s+(?:al|el|wa|della|da|i) )/i.test(after) ||
      /(?:\b\p{Lu}\p{L}+ (?:al|el|wa|della|da|i) |, the |, a )$/u.test(before) ||
      /[–-](?:the|and|of)$/i.test(answer) ||
      /\b(?:includes?|including|especially|such as|among|like|throughout|across|other|one of|several|various) (?:the )?$/i.test(
        before,
      ) ||
      // Conjoined options, examples and lists don't identify a single member.
      /^, (?:and |or )?\p{Lu}[\p{L}-]*(?: \p{Lu}[\p{L}-]*)*,? (?:and|or) /u.test(after) ||
      /, (?:and|or) $/i.test(before) ||
      (/, $/.test(before) && /^,? (?:and|or) \p{Lu}/u.test(after)) ||
      (/^,/.test(after) && /^(?:A|An|The) $/.test(before)) ||
      (/\b(?:in|from|on|at|to|as|by) (?:the )?$/i.test(before) &&
        /^,? (?:and|or) \p{Lu}/u.test(after)) ||
      /^(?:Western|Eastern|Northern|Southern|Ancient|Modern|Early|Late|Former|Old|Traditional|Local|Major|Another|Together|Instead|Perhaps|Various)$/i.test(
        answer,
      ) ||
      /^[A-Z]-[A-Z]$/.test(answer) ||
      (/^ \p{Ll}/u.test(after) &&
        !answer.includes(' ') &&
        !/^ (?:is|was|are|were|has|had|have|in|on|at|during|by|near|to|from|with|as|for|after|before|and|who|which|where|when|that|through|under|over|published|became|wrote|designed|founded|created|until|between|began|won|died|played|while|built|named|served|discovered|also|later|first|opened|led|called|along)\b/.test(
          after,
        )) ||
      (/\b(?:in|from|to|by|through|towards|of|at) (?:the )?$/i.test(before) &&
        /^[.?!]$/.test(after) &&
        !/\b(?:Creek|River|Bridge|Lake|Park|Stadium|Station|University|College|Museum|Hall|Airport|County|Island|Bay)$/.test(
          answer,
        ) &&
        !/\b(?:first|only|last|nearest|largest|smallest|born|named|founded|established|opened|located|designed|written|church|built|developed|invented|published|created|originated|won|released|capital|headquarters|discovered|died|married|directed|part of|seat of|border|between|north|south|east|west)\b/i.test(
          before,
        ))
    );
  }

  const frame = (question) => matching(question.replace('_____', ' BLANK '));
  // Different census years or percentages alone don't make a new question.
  const template = (s) => matching(s.replace(/\d+(?:[.,]\d+)*/g, ' NUMBER '));

  function candidates(title, list, hard = false) {
    const sourceWords = new Set(words(baseTitle(title)));
    const topic = [...sourceWords].filter(
      (t) => t.length > 2 && !['the', 'and', 'for'].includes(t),
    );
    const rows = [];
    list.forEach(({ s, section, parts }, i) => {
      // A relative clause can refer to an explicit organization in the
      // same sentence. Ignore only that connector for the context check.
      const check = hard
        ? s.replace(/(\b[A-Z][\p{L}-]+ was (?:established|created|founded|formed), which) in turn /u, '$1 ')
        : s;
      if (unclear(check, section)) return;
      const terms = new Set(words(s));
      const relevant = topic.some((t) => terms.has(t));
      const dates = [...s.matchAll(fullDate)];
      const suggest = (answer, pos, kind) => {
        const a = matching(answer);
        if (!a || answer.length > 24 || words(answer).length > 4 || stop.test(answer)) return;
        if ((' ' + matching(title) + ' ').includes(' ' + a + ' ')) return;
        if (words(answer).every((w) => sourceWords.has(w))) return;
        if (matching(s).split(a).length - 1 > 1) return;
        if (/^(?:name|find|calendar|date|number|year|word|section|looking|starts)$/i.test(answer))
          return;
        const before = s.slice(0, pos);
        const after = s.slice(pos + answer.length);
        // Don't hide part of an identifier, range, name list or a number with
        // its own sign. Keep dates whole and avoid pronunciation/initial blanks.
        if (before.lastIndexOf('(') > before.lastIndexOf(')') || /^ *[)]/.test(after)) return;
        if (kind === 'entity') {
          if (
            /\b(?:I['’]ve|I['’]m|We['’]re)\b/.test(answer) ||
            /(?:\b\p{Lu} |["”] |\/)$/u.test(before) ||
            /^(?:\/| countries\b| ones\b)/.test(after)
          )
            return;
          if (
            /^(?:State|Empire|King|Queen|President|Board|Government|Company|University|College|River|War|National|International|General|Central|Public|Order|Society|Party|Committee)$/i.test(
              answer,
            )
          )
            return;
          if (/-(?:winning|based|born|owned|led)$/i.test(answer)) return;
          if (clipsOrganization(before, answer, after) || looseName(before, answer, after)) return;
          if (/^[A-Z]-[a-z]/.test(answer) || /\p{Lu}\p{L}+ (?:of|de|la|van) $/u.test(before))
            return;
          if (/\b(?:and|or)\b|^[’'–-]|[’'–-]$|[’']s\b/i.test(answer)) return;
          if (/^\s*(?:\d|\p{Lu})/u.test(after) || /(?:\b\p{Lu}\.|\d|\p{Lu}\p{L}+) $/u.test(before))
            return;
          if (
            /^(?:[A-Z] )|^(?:North|South|East|West|United|New|First|Second|Third|Other|Later|Many|Although|Several|Following|Most|When|Some|While|During|After|Each|Both|Since|Also|Only)$/i.test(
              answer,
            )
          )
            return;
          if (dates.some((d) => pos >= d.index && pos < d.index + d[0].length)) return;
        } else {
          if (/\b(?:[A-Z][a-z]+ [0-9]{1,2}[–-][0-9]{1,2}, |[0-9]{1,2}[–-])$/.test(before)) return;
          if (/^(?:[a-z%]+|\s+\w+)\s*\(\d/i.test(after)) return;
          if (
            /\b(?:up to|at least|more than|less than|over|under|or about|by around) $/i.test(before)
          )
            return;
          if (
            kind === 'year' &&
            !/first (?:reported|appeared) (?:on|in) the $/i.test(before) &&
            !/\b(?:in|on|during|since|until|by|from|after|before|of|around|early|late|circa|January|February|March|April|May|June|July|August|September|October|November|December) $/i.test(
              before,
            )
          )
            return;
          if (kind === 'year' && /\bpopulation (?:of|was) $/i.test(before)) return;
          if (kind === 'date' && !dateAliases(answer).length) return;
          if (
            /[\p{L}\p{N}−–—+-]$|\d[.,/]$|\d\s+(?:to|or|and|[–—-])\s*$/u.test(before) ||
            /^(?:[\p{L}\p{N}/–—-]|[.,]\d|\s+(?:BC|BCE|CE|AD)\b|\s*(?:to|or|and|[–—-])\s*\d)/u.test(
              after,
            )
          )
            return;
          if (
            kind === 'year' &&
            /^(?:\s*(?:million|billion|thousand|metres|meters|kilometres|kilometers|miles|feet|km|kg|years|months|days|hours|people|inhabitants|percent)\b|%)/i.test(
              after,
            )
          )
            return;
          if (kind === 'number' && !/^(?:\d{1,4}|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(answer))
            return;
        }
        // Prefer a named event or a diagnostic attribute to an arbitrary slot.
        const visible = before + ' ' + after;
        const anchor =
          /\b(?:first|only|last|nearest|largest|smallest|capital|seat|birthplace|name[ds]?|founded|established|built|opened|graduated|discovered|born|died|invented|won|introduced|published|married|released|launched|created|completed|originated|became|incorporated|designed|located|lies|border|appointed|platted)\b/i.test(
            visible,
          );
        const dated = yearInText.test(visible) || censusHeading.test(section);
        // A statistic must keep its reference year visible, unlike an event date.
        if (
          !dated &&
          changingStatistic.test(s) &&
          (kind !== 'entity' || /%|\bpercent\b/i.test(s))
        )
          return;
        if (
          (kind === 'year' || kind === 'date') &&
          /\b(?:increasingly|gradually|popularity|emergence|eventually|until then|improve|since then|estimated|predicted|tourists)\b/i.test(s)
        )
          return;
        if (kind === 'entity' && censusHeading.test(section) && timeSensitive.test(s)) return;
        if (kind === 'year' && timeSensitive.test(s) && !event.test(s)) return;
        if (
          kind === 'year' &&
          /^ (?:people|acres|households|housing units|families|residents|students|visitors|dollars|employees)\b/i.test(
            after,
          )
        )
          return;
        if (
          kind === 'number' &&
          !dated &&
          /\b(?:population|households|residents|census|median|claims|distribution|at least|occasionally|occasional)\b/i.test(
            s,
          )
        )
          return;
        if (
          kind === 'entity' &&
          !anchor &&
          !(hard && relevant && /\b(?:evolved|originated|emerged) in (?:the )?$/i.test(before)) &&
          !/^(?:Route|Interstate|Highway) \d+$/.test(answer) &&
          !event.test(visible) &&
          !dated &&
          !/^[A-Z]{3,5}$/.test(answer) &&
          !/\b(?:north|south|east|west|along|near|county|river|church|city|town|village|road|school|district|archive|park|stadium|street|capital)\b/i.test(
            visible,
          ) &&
          !/\b(?:Creek|River|Museum|Hall|Bridge|University|Park|Road|Station|Library|County)$/.test(
            answer,
          )
        )
          return;
        if (
          kind === 'year' &&
          /\b(?:population|median age|census)\b/i.test(s) &&
          !/\bfirst (?:reported|appeared)\b/i.test(s)
        )
          return;
        // Section labels are optional context, never an answer key or a guessed date.
        const context =
          section !== 'Overview' &&
          !(' ' + matching(section) + ' ').includes(' ' + a + ' ') &&
          !/[\[\]{}<>_]/.test(section)
            ? section
            : '';
        if (censusHeading.test(section) && !context) return;
        if (
          kind === 'entity' &&
          /^(?:\s+(?:agreement|retirement|satellite|computing|system|forces|region|population|people|area|influence|theory|style|territory|period|tradition|artist|program|music)\b)/i.test(
            after,
          )
        )
          return;
        if (
          kind === 'entity' &&
          /\b(?:after|before|off|near|north of|south of|east of|west of|northwestern|southeastern|southwestern|northeastern|in the) $/i.test(
            before,
          ) &&
          /^[.,]/.test(after) &&
          !dated &&
          !anchor
        )
          return;
        const named = /\b\p{Lu}[\p{L}-]{2,} (?:of |the )?\p{Lu}[\p{L}-]{2,}\b/u.test(visible);
        const precise =
          event.test(visible) ||
          /\b(?:highest|largest|only|first|smallest|nearest|last|capital|seat|birthplace|located|situated|named after)\b/i.test(
            visible,
          );
        const type = {
          year: 'a four-digit year',
          date: 'a calendar date',
          number: 'a number',
          entity: 'a name',
        }[kind];
        const first =
          answer
            .match(/[\p{L}\p{N}]+/u)?.[0]
            ?.slice(0, 1)
            ?.toUpperCase() ?? '';
        rows.push({
          answer,
          terms,
          pattern: template(s),
          context,
          named,
          precise,
          anchor,
          dated,
          relevant: relevant && topic.some((t) => words(before + ' ' + after).includes(t)),
          question: before + '_____' + after,
          kind,
          i,
          section,
          source: s,
          parts,
          type,
          first,
        });
      };
      for (const m of dates) suggest(m[0], m.index, 'date');
      for (const m of s.matchAll(yearRe)) {
        if (dates.some((d) => m.index >= d.index && m.index < d.index + d[0].length)) continue;
        if (/[.,\d]/.test(s[m.index - 1] ?? '')) continue;
        suggest(m[0], m.index, 'year');
      }
      if (/\b[12]\d{3}\b/.test(s)) {
        const population =
          /\bpopulation (?:of (?:\p{Lu}[\p{L}-]+ )?was|was|of) (?:approximately )?(\d[\d,]*)\b/u.exec(
            s,
          );
        if (population)
          suggest(
            population[1],
            population.index + population[0].length - population[1].length,
            'number',
          );
      }
      // A named classification, not a bare number or a year from a list.
      for (const m of s.matchAll(
        /\b(\d{1,3}) (?:extant species|subspecies|species in the genus)\b/g,
      ))
        suggest(m[1], m.index, 'number');
      if (censusHeading.test(section) || yearInText.test(s)) {
        // Only quantities with an explicit unit or a narrowly scoped label.
        for (const m of s.matchAll(
          /\b\d[\d,]*(?:\.\d+)?(?= (?:housing units|households|families|residents|students|visitors|employees)\b)/gi,
        ))
          suggest(m[0], m.index, 'number');
        const size =
          /\b(?:average (?:family|household) size|median age|population density) (?:was|is) (\d+(?:\.\d+)?)\b/i.exec(
            s,
          );
        if (size) suggest(size[1], size.index + size[0].length - size[1].length, 'number');
      }
      for (const m of s.matchAll(numberRe)) suggest(m[0], m.index, 'number');
      // Preserve the whole road identifier, never blank only its number.
      for (const m of s.matchAll(/\b(?:Route|Interstate|Highway) \d{1,3}(?![\p{L}\d/–-]|\.\d)/gu))
        suggest(m[0], m.index, 'entity');
      for (const m of s.matchAll(entityRe)) {
        if (m.index === 0) {
          // A named actor of a dated event, not the article title or a lead-in.
          if (
            !/^\p{Lu}[\p{L}-]+ \p{Lu}[\p{L}-]+$/u.test(m[0]) ||
            !yearInText.test(s) ||
            !/^ (?:invented|founded|established|designed|discovered|opened|created|published|won|built|wrote)\b/.test(
              s.slice(m[0].length),
            )
          )
            continue;
        }
        if (
          /^(?:January|February|March|April|May|June|July|August|September|October|November|December)$/.test(
            m[0],
          )
        )
          continue;
        if (words(m[0]).length < 2 && m[0].length < 4) continue;
        if (/^(?:The|In|At|On|It|During|After|Before|From|For)\s/.test(m[0])) continue;
        suggest(m[0], m.index, 'entity');
      }
    });
    // The same visible blank may have two distinct answers in one article.
    const keys = new Map();
    for (const row of rows) {
      const key = frame(row.question);
      const answer = row.answer.toLowerCase();
      row.frame = key;
      if (!keys.has(key)) keys.set(key, answer);
      else if (keys.get(key) !== answer) keys.set(key, null);
    }
    return rows.filter((row) => keys.get(row.frame));
  }
  function overlap(a, b) {
    let common = 0;
    for (const t of a) if (b.has(t)) common++;
    return common / (a.size + b.size - common);
  }

  function clarityScore(r, level) {
    const q = r.question;
    const census = censusHeading.test(r.context);
    const subject = r.relevant || r.named || census;
    const location =
      r.kind === 'entity' &&
      /\b(?:in|near|from|to|off|at|across|outside of|towards) (?:the )?_____[., ]/i.test(q) &&
      !/\b(?:Park|Hall|Bridge|County|Island|Station|Stadium|Airport|Museum|University)$/.test(r.answer) &&
      !/\b(?:county|city|state|province|headquarters|capital|seat|district|island)\b/i.test(q);
    const indefinite =
      /^(?:the (?:word|road|hospital|song|original|artist|author|composer|singer|railway|film|novel|work|album|event|building|park|ship|river|school|line|bridge|village corporation)|an? new |in _____,? an? )\b/i.test(q);
    const vagueTime =
      /\b(?:around|approximately|about|roughly|by|since|until|before|after) _____\b/i.test(q) &&
      (r.kind === 'year' || r.kind === 'date');

    if (
      /\b(?:continued (?:its|his|her|their)|the previous|the last of|at this point|that season|that period|the remaining|for the first time since)\b/i.test(q)
    )
      return -75;
    if (level === 'Medium') {
      const eventDate = (r.kind === 'year' || r.kind === 'date') && r.precise && subject;
      return (
        (r.dated ? 30 : eventDate ? 12 : -20) -
        (vagueTime ? 60 : 0) -
        (indefinite || !subject ? 25 : 0)
      );
    }
    if (level === 'Hard') {
      const dependent =
        /\b(?:one of their|his results|its capital|the award|the record|the competition|the country|the tournament|the team|the author|the album|the song|the building|the station|the first gold medal|the species|the show|the design|the city|the first to make|both are|a similar scenario)\b/i.test(q);
      return (subject ? 12 : -30) - (indefinite || dependent ? 65 : 0) - (location ? 25 : 0);
    }

    // Prefer a unique event to a bare location, a partial title or a loose date.
    const specific = r.precise && (r.named || r.relevant || r.dated);
    return (
      (specific ? 28 : 0) +
      (r.kind === 'date' || (r.kind === 'year' && specific) ? 26 : 0) +
      (r.kind === 'number' && r.dated ? 22 : 0) -
      (subject ? 0 : 24) -
      (location ? 58 : 0) -
      (indefinite || vagueTime ? 50 : 0) -
      (r.kind === 'entity' &&
      /["“]_____|_____ (?:of|on|and|in) (?:the |a )?[A-Z]|\b\d+(?:st|nd|rd|th) _____|_____["”]/.test(q)
        ? 36
        : 0)
    );
  }

  // A verb in a modifier isn't evidence for the main clause. Use only
  // the visible blank and section, never the answer or a previous sentence.
  function completeClause(q) {
    const main = q
      .replace(/\([^()]*\)/g, '')
      .replace(/, (?:who|which|where|whose)\b[^,]*,/gi, ' ')
      .replace(/^(?:although|while|when|because|if|since|after|before|as)\b[^,]*, /i, '')
      .split(/, (?:and (?=(?:was|were|has|had|is|are)\b)|but\b|(?:who|which|whose|where|when|that)\b)/i)[0]
      .trim();
    if (/^(?:and|but|who|which|whose|where|that|including)\b/i.test(main)) return false;
    if (/^[^,]{1,30}, (?:_____|\d+) years (?:after|before) /i.test(main)) return false;
    const predicate = verb.exec(main) ?? /\b(?:took|burned|burnt|brought|found|sent|went|sold|ran|rose|made|won|lost|led|set|saw|came|became|[a-z]{3,}ed)\b/i.exec(main);
    if (!predicate) return false;
    const subject = main.slice(0, predicate.index).trim();
    if (!subject || /^(?:in|on|by|at|from|during) (?:\d{4}|_____),?$/i.test(subject)) return false;
    // "X, who opened ...", or "X from Y and was later ...".
    return !/\b(?:who|which|whose|and|but|to)\s*$/i.test(subject);
  }

  function connectedReferences(q, visible) {
    // Relative ordering needs its starting event, not just a later year.
    if (/\b(?:shortly|soon|immediately) (?:afterwards?|thereafter|beforehand)\b/i.test(q))
      return false;
    for (const m of q.matchAll(/\b(?:during|following|since|after|before|until|throughout) the ([a-z-]+)\b/gi)) {
      const noun = m[1].toLowerCase();
      if (!/^(?:war|conflict|battle|ban|revolution|invasion|crash|election|strike|disaster|occupation|siege|trial|expedition|reign|tour|race|season|fire|flood|storm|closure|merger|split|move)$/.test(noun))
        continue;
      const end = m.index + m[0].length;
      if (!visible.has(noun) && !words(q.slice(0, m.index)).includes(noun) &&
          !/^ (?:destroyed|damaged|struck|swept through) the \w+/i.test(q.slice(end)) &&
          !/^ (?:of|in|at|against|between|with|on) (?:the )?(?:\p{Lu}|_____)/u.test(q.slice(end)))
        return false;
    }
    if (/\b(?:this|that) (?:kind|type|sort) of\b/i.test(q)) return false;
    for (const m of q.matchAll(/\b(?:this|its|their|them|it|he|she|they|his|her)\b/gi)) {
      const left = q.slice(0, m.index);
      const right = q.slice(m.index + m[0].length);
      if (/^this$/i.test(m[0]) && /^(?: to | was | is | as |,)/.test(right) &&
          !verb.test(left)) return false;
      if (/^(?:its|their)$/i.test(m[0]) && /^ (?:use|existence|origin|discovery|release|construction|invention|development)\b/i.test(right)) {
        // People reporting on an object don't identify the object.
        const target = left.split(/\b(?:that|described|describing|reported|discussed|documented|explained|describes)\b/i).at(-1);
        const priorObject = /\b(?:studied|tested|designed|built|examined|observed|created|invented) (?:the |an? )?[\p{L}-]+ and /iu.test(left);
        if (
          !priorObject &&
          !/\b(?:the|a|an) [\p{L}-]+/iu.test(target) &&
          !words(target).some((w) => w.length > 3 && visible.has(w))
        )
          return false;
      }
      if (/(?:^|, |(?:because|when|where|while|although) )$/i.test(left) &&
          !/\b(?:[Tt]he|[Aa]n?) [\p{L}-]+|\p{Lu}\p{Ll}+ \p{Lu}|_____/u.test(left) &&
          !words(left).some((w) => w.length > 2 && visible.has(w))) return false;
    }
    return true;
  }

  function dependsOnPriorSubject(r, title) {
    const q = r.question;
    // Prefer subjects that can be identified without a preceding list,
    // comparison or family history. Keep scarce facts in the fallback pool.
    if (
      /^The (?:first|second|third|last|former|latter|other|largest|smallest) (?:is|was|of these)\b/i.test(q) ||
      /^(?:At |With |After |During |In |By )[^,]+, (?:it|they|he|she|the (?:other|surviving|remaining))\b/i.test(q) ||
      /\b(?:also|even) (?:\w+ ){0,6}(?:longer|shorter|larger|smaller|higher|lower)\b(?! than)/i.test(q) ||
      /^An? (?:second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|additional) [a-z-]+ was (?:also )?(?:found|detected|discovered)\b/.test(q)
    ) return true;
    const actor = /^(?:(?:In|On|After|By) [^,]+, )?(\p{Lu}\p{Ll}+)(?:, (?:along with|together with)| (?:and \p{Lu}|discovered|invented|founded|established|developed|built|designed|died|opened|proposed|published)\b)/u.exec(q);
    const initials = /\b([A-Z]{2,5})['’]s\b/.exec(q);
    if (actor || initials) {
      const context = words(title + ' ' + r.context);
      if ([actor, initials].some((m) => m && !context.includes(matching(m[1]))))
        return true;
    }
    return false;
  }

  // Prefer an explicit actor and a bounded fact to a sentence that
  // depends on the previous paragraph. Uncertain parses are not vetoes.
  function clausePreference(r, title) {
    const q = r.question;
    if (censusHeading.test(r.context)) return 0;
    // A different type of blank may retain the complete name in view.
    if (r.kind === 'entity' && (
      /\b(?:\p{Lu}|St|Mt|Dr|Mr|Mrs|Prof|Rev)\. _____/u.test(q) ||
      /(?:["“][^"”]{1,28}_____|_____[^"”]{1,28}["”])/.test(q) ||
      /\b(?:off|in|near|into|from) _____[.,]/i.test(q) && !r.relevant && !r.precise
    )) return -95;
    // A title shared by many individuals does not resolve a specific
    // occurrence. Prefer a locally identified subject to a bare category.
    if (/^(?:In (?:\d{4}|_____), )?The [a-z-]+ (?:was|is|had|has|became|made|began|opened)\b/.test(q) &&
        !r.relevant && !r.named && !/^(?:The )?(?:town|city|village|population)\b/.test(q))
      return -95;
    if (/\b(?:such a|the above|the previous|this|its use|his first|her first|their first|there)\b/i.test(q) && !r.relevant)
      return -105;
    const subject = q.slice(0, verb.exec(q)?.index).replace(/^(?:In|On|By) [^,]+, /, '');
    // A definite but unnamed actor cannot borrow a name from a later
    // clause. Leave otherwise well-formed facts in their prior order.
    const unresolved = /^The (?:[a-z-]+ ){0,2}(?:goal|group|couple|society|site|association|organization|committee|club|party|material|system|process|effect|device|view|movement|passage|facility|campaign|proposal|company|recording|performance)\b/i.exec(subject);
    if (unresolved && !words(title + ' ' + r.context).includes(matching(unresolved[0]).split(' ').at(-1)))
      return -130;
    if (/\b(?:such an? |this |its (?:use|place)|afterwards?|previously|now |the latest |their (?:use|place))\b/i.test(q))
      return -95;
    if (/\b(?:he|she|they|him|his|her|its|their)\b/i.test(q) && !r.relevant && !r.named)
      return -60;
    if (r.kind !== 'entity') return 0;
    // Avoid blanking a fragment of a proper name or a person's name
    // together with a nationality qualifier.
    if (/\b(?:van|von|de|of|and|or) _____\b|_____ (?:and|or|of)\b/i.test(q) ||
        /\bof \p{Lu}/u.test(r.answer) || /^(?:[A-Z]\w+ )?_____/.test(q) && !r.dated)
      return -45;
    return 0;
  }

  function specificSubject(q, visible) {
    // No antecedent is supplied by an introductory participle or date.
    if (/(?:^|, )this (?:requires?|means?|led|resulted|caused|allowed|enabled|made|was|is)\b/i.test(q))
      return false;
    if (/\b(?:the|this) (?:word|term|phrase|expression|symbol|technique|principle|concept|method|formula|equation)\b(?=[,.]| (?:was|is|has|had|in|for|by|to)\b)/i.test(q))
      return false;
    if ((q.match(/\(/g) || []).length !== (q.match(/\)/g) || []).length) return false;
    if (/\b(?:the above|such a|one of their)\b|^(?:Here|There), /i.test(q)) return false;
    // A species or class is not an individual in a particular incident.
    if (/^The (?:[a-z-]+ ){0,2}[a-z-]+ (?:died|was killed|was rescued|was injured|was found dead|survived|disappeared)\b/.test(q))
      return false;
    // "Distances are shorter than in ..." names only the comparison group.
    if (/^\p{Lu}\p{Ll}+ (?:are|were|is|was) \w+ than (?:in|on|for|at) /u.test(q))
      return false;
    const actor = /^(\p{Lu}\p{Ll}+) (?:is|was|were) (?:featured|appointed|selected|inducted|awarded|born|elected|introduced|buried)\b/u.exec(q);
    if (actor && !visible.has(matching(actor[1]))) return false;
    return !/^\p{Lu}\.,|\b(?:Mt|St|Vol|Dr|Prof|Rev|Capt|Ft)\.$/u.test(q);
  }

  // Evaluate the visible blank, not the sentence with the answer filled in.
  // A named speaker, a date or a generic "History" label isn't an antecedent.
  function hardReferent(r, title) {
    const q = r.question;
    const visible = new Set(words(baseTitle(title)));
    const section = words(r.context);
    if (section.length > 1) for (const word of section) visible.add(word);
    if (!completeClause(q) || !connectedReferences(q, visible) || !specificSubject(q, visible)) return false;
    // Two possible objects before a bare pronoun (for example, a song and an album).
    if (/\b(?:a|an|the) \w+ (?:for|from|in|on) (?:a|an|the) \w+\b.*\b(?:but|and) it (?:is|was)\b/i.test(q))
      return false;
    if (/\bthere (?:in|on|until|during|from|after|before)\b/i.test(q)) return false;
    const object = /\b(?:it|them|these|those|this|that)\b/gi;
    for (const m of q.matchAll(object)) {
      const before = q.slice(0, m.index);
      // "discovered that X was ..." introduces a clause, not an object.
      if (m[0].toLowerCase() === 'that' && verb.test(q.slice(m.index + 4))) continue;
      if (
        !/\b(?:describe[ds]?|identify|identified|called|portrayed|painted|played|recorded|published|built|designed|released|named|developed|introduced|created|discovered|invented|founded|opened|about|within|of|for)\s+$/i.test(before)
      )
        continue;
      // "observed the rings ... identified them" has its object in the clue.
      const prior = before.replace(/\b(?:the|an?) (?:first|last|only|person|man|woman|scientist|artist|author|researcher|engineer)\b/gi, '');
      if (!/\b(?:the|a|an) [a-z-]+\b/.test(prior) && !/["“][^"”]+["”]/.test(before))
        return false;
    }
    // A cut-off credit can start with the article title instead of the work.
    if (/^[^,]+,\s+(?:starred|featured)\b/i.test(q)) return false;
    if (/\b(?:formation|establishment|creation|construction|founding) of (?:a|an) [a-z]+[.,]$/i.test(q))
      return false;
    if (/\b(?:miles|km|kilometers) (?:north|south|east|west)(?:east|west)?\.$/i.test(q)) return false;

    // A comparison needs both sides. An article about a group doesn't
    // identify which subset "other" or "remaining" excludes.
    if (
      /\b(?:other|remaining|such) [a-z-]+s\b/i.test(q) &&
      !/\b(?:than|except) \p{Lu}/u.test(q) &&
      !(/\b(?:racial|ethnic) makeup\b/i.test(q) && /\bother races\b/i.test(q))
    )
      return false;
    if (/\b(?:this|that) (?:new |first |second )?(?:attack|event|market|site|incident|decision|period|venue|show|work|project|place)\b/i.test(q))
      return false;
    // A lone surname is not identified by a later award, date or pronoun.
    const actor = /^(\p{Lu}\p{Ll}+) (?:has|had|won|worked|began|moved|recorded|released|wrote|joined|became)\b/u.exec(q);
    if (actor && !visible.has(matching(actor[1])))
      return false;
    if (/^The [a-z]+ (?:involved|associated|connected) with _____\b.*\b(?:she|he|they)\b/i.test(q))
      return false;

    // Require the referent in the title, section or another named mention.
    const genericNoun =
      /\bthe (?:(?:first|last|major|new|original|second|main) ){0,2}(undertaking|plan|inscription|attack|proposal|note|report|initiative|venue|campaign|ceremony|exhibition|concert|performance|district|festival|album|song|film|novel|book|award|session|event|tournament|competition|building|company|team|project|station|museum|record|park|bridge|island|river|mission|road|hospital|painting|theory|experiment)\b/gi;
    for (const m of q.matchAll(genericNoun)) {
      const noun = m[1].toLowerCase();
      if (visible.has(noun)) continue;
      const following = q.slice(m.index + m[0].length);
      if (/^ (?:at |of |called |named |titled )?(?:["“]|\p{Lu}|_____)/u.test(following))
        continue;
      const elsewhere = q.slice(0, m.index) + following;
      if (!words(elsewhere).includes(noun)) return false;
    }
    return true;
  }

  function hardQuality(r) {
    // Strongest: a named event with a visible participant, place or year.
    const time = r.dated || r.kind === 'date' || r.kind === 'year';
    const subject = r.relevant || r.named;
    if (
      r.kind === 'entity' &&
      /\b(?:a|an|the|after|before) _____ [a-z]+/i.test(r.question) &&
      !r.dated
    )
      return -35;
    if (
      r.kind === 'entity' &&
      /\b(?:off|near|after|before|in|from|towards|at|of|southeastern|northwestern) (?:the )?_____[.,]/i.test(
        r.question,
      ) &&
      !r.named
    )
      return -36;
    if (
      /\b(?:off (?:the |north|south)|around|near|along|over|across|after|before|by|from) _____[.,]/i.test(
        r.question,
      ) &&
      !r.precise
    )
      return -24;
    if (!subject && !r.precise && !time) return -45;
    if (!subject && !censusHeading.test(r.section)) return -25;
    if (
      /\b(?:in|near|from|off) _____[.,]/i.test(r.question) &&
      r.kind === 'entity' &&
      !/\b(?:city|state|town|province|county|capital|seat|headquarters|located)\b/i.test(r.question)
    )
      return -25;
    return (
      (r.kind === 'date' || r.kind === 'year' ? 18 : 0) +
      (subject ? 18 : -20) +
      (time ? 13 : 0) +
      (r.precise ? 24 : -8) +
      (r.named ? 22 : 0) -
      (r.source.includes('(') ? 15 : 0)
    );
  }

  // The same census fact can occur in the lead and again in different prose.
  const answerKey = (value) => matching(value.replace(/(\d),(?=\d{3}\b)/g, '$1')).replace(/^the /, '');

  function sameFact(a, b) {
    return a.i === b.i || a.pattern === b.pattern || matching(a.question) === matching(b.question) ||
      overlap(a.terms, b.terms) >= 0.72;
  }

  // A bare location can invite a city, region or country. Keep explicit
  // scales ("state of ___") and named features ("___ River") in play.
  function openLocation(r) {
    if (r.kind !== 'entity') return false;
    const [left, right] = r.question.split('_____');
    if (/^ (?:River|Bay|County|Island|Lake|Mountains|Province|State)\b/.test(right)) return false;
    return /\b(?:coast|shore|bank|edge|end|tip|region|side|north|south|east|west) of (?:the )?$/i.test(left) ||
      /\b(?:located|situated|based|headquartered|born|held|found|built|buried|opened|lived|settled|arrived|landed) (?:in|near|at|on) (?:the )?$/i.test(left) ||
      /\b(?:near|off|outside|across|throughout|northwestern|northeastern|southwestern|southeastern|northern|southern|western|eastern) (?:the )?$/i.test(left) ||
      /\b(?:town|city|village|island|capital|country|county|district) in (?:the )?$/i.test(left);
  }

  function incompleteReference(r, title) {
    const q = r.question;
    const context = words(baseTitle(title) + ' ' + r.context);
    // Check the subject, not a proper name elsewhere in the sentence.
    const actor = /(?:^|, | that | when | while | and |^(?:In|By|On|After|During|Before|Following|From) (?:_____|\d{4}) )(?:the )?(\p{Lu}[\p{L}’'-]+)(?=['’]s | )/gu;
    for (const match of q.matchAll(actor)) {
      const name = match[1];
      if (stop.test(name) || context.includes(matching(name))) continue;
      const after = q.slice(match.index + match[0].length);
      if (/^['’]s (?:work|instrument|painting|bridge|trial|career|first|second|book|album|invention)\b/.test(after) ||
          /^ (?:signed|renamed|returned|ordered|stated|learned|spent|met|continued|completed|succeeded|replaced|presented|used|introduced|began|discussed|designed|developed|wrote|published|invented|discovered|founded|argued|suggested|reported|claimed|described|said|led|served|took|gave|proposed|announced|recorded|joined|married|received|played|performed|moved|visited|noted|observed|became|was|had|made)\b/.test(after))
        return true;
    }
    // A name in a passive credit can be incomplete even with a fully
    // identified work. Leave full names and locally introduced people alone.
    const credit = /\b(?:written|named|designed|invented|proposed|discovered|led|published|created|released|composed|performed|recorded|built|directed|painted|opened) by (\p{Lu}\p{Ll}+)(?=[.,]| [a-z])/u.exec(q);
    if (credit && !context.includes(matching(credit[1])) &&
        !q.match(/\p{Lu}[\p{L}-]+ \p{Lu}[\p{L}-]+/gu)?.some((name) => name.endsWith(' ' + credit[1])))
      return true;
    const owner = /\b(?:of|by|from|with) (\p{Lu}\p{Ll}+)['’]s\b/u.exec(q);
    if (owner && !context.includes(matching(owner[1]))) return true;
    if (r.kind === 'entity' && /^\p{Lu}\p{Ll}+$/u.test(r.answer) &&
        /\b(?:(?:named|renamed) after|(?:written|named|designed|invented|proposed|discovered|led|published|created|released|composed|performed|recorded|built|directed|painted|opened) by) _____\b|_____ was (?:commissioned|appointed|elected)\b/i.test(q))
      return true;
    // Naming the owner alone doesn't specify which work is meant.
    if (/['’]s (?:cover|album|recording|composition|work|book|painting|novel) (?:was |won |became |sold |reached )/.test(q))
      return true;
    const object = /^(?:In (?:_____|\d{4}), )?[Tt]he (?:[a-z-]+ )?(mask|watch|model|instrument|lens|score|figurine|statues|sculptures|exhibit|hall|telescope|vessel|ship|craft)(?=,| (?:was|were|sold|opened|had|became|returned)\b)/.exec(q);
    if (object && !context.includes(object[1])) return true;
    return /\bthe (?:new|previous|original) (?:rhythms|techniques|approach|arrangement|version|style|design|rules)\b/i.test(q);
  }

  // Only the text a player can see. A title can identify one spouse, but
  // it does not identify the other spouse or an unspecified work.
  function referenceGap(q, title, section = '') {
    const context = new Set(words(title + ' ' + section));
    const named = (name, before) =>
      context.has(matching(name)) || words(before).includes(matching(name));

    const pair = /\b(?:they|the (?:couple|pair|two|duo)) (?:were |had |first )?(?:met|married|wed|divorced|separated|formed|recorded|released|won|began|joined|moved|became|toured|was|performed)\b/i.exec(q);
    const namedPair = /(?:\p{Lu}[\p{L}’-]+|_____) (?:and|with|met(?: with)?) (?:\p{Lu}|_____)/u;
    if (pair && ![title, section, q.slice(0, pair.index)].some((text) => namedPair.test(text)))
      return 'unnamed-pair';

    // A nearby date, other speaker or another person's name is not an introduction.
    const role = /^(?:assistant|secretary|manager|doctor|captain|advisor|adviser|deputy|president|wife|husband|partner|daughter|son|brother|sister|mother|father|family|life|career|work|instrument|paintings?|design|recordings?|album|book|novel|film|song|performance|theory|suit|testimony|paper|research|discovery|invention|analysis|bridge|death|birth|successor|friend|teacher|student|band|music|first (?:wife|husband|book|album))\b/i;
    for (const m of q.matchAll(/\b(\p{Lu}[\p{L}’-]+?)['’]s /gu)) {
      if (!role.test(q.slice(m.index + m[0].length))) continue;
      const before = q.slice(0, m.index);
      if (stop.test(m[1]) || /^(?:Men|Women|Children|People|World|Earth|Sun|Moon)$/.test(m[1])) continue;
      if (named(m[1], before) || /(?:^| )\p{Lu}[\p{L}-]*\.? $/u.test(before) &&
          !stop.test(before.trim().split(' ').at(-1))) continue;
      if (/\b(?:singer|artist|composer|writer|director|actor|architect|scientist|author|inventor|pianist|poet|engineer|astronomer|president|guitarist|drummer|king|queen) $/i.test(before)) continue;
      return 'possessive';
    }
    const actor = /(?:^|, | that | when | while | and | whom? | where | before | after |^After |^Before |^(?:In|By|After|Before) (?:_____|\d{4}) )(\p{Lu}\p{Ll}[\p{L}’-]*)(?= (?:(?:had |later |then |never )?(?:[a-z]{2,}ed|took|wrote|saw|built|found|became|was|said|made|led|spent|won|ran|went|gave|left|began|came|met|lost|sent|drew|grew|bought|sang|held|sold|told|kept|put|got|set)\b))/gu;
    for (const m of q.matchAll(actor)) {
      if (/^(?:A|An|Work|Construction|Research|Parliament|Government|Congress|Production|Filming|Recording|Development|Operation|Competition|Training|Excavation|Testing)$/.test(m[1])) continue;
      if (m[0].startsWith(' and ') && /\p{Lu}[\p{L}-]*$/u.test(q.slice(0, m.index))) continue;
      if (!stop.test(m[1]) && !named(m[1], q.slice(0, m.index))) return 'actor';
    }
    if (/\b(?:copied it from|(?:after|before) that[.,])/i.test(q) ||
        (/\bthey (?:had been|were (?:kept|taken|sent|moved))\b/i.test(q) && !namedPair.test(q)))
      return 'prior-event';
    const prior = /\bthe (object|series|tune|song|war|target|reservation)(?=[.,]| (?:to|in|was|at|had|after|before)\b)/i.exec(q);
    if (prior && !named(prior[1], q.slice(0, prior.index))) return 'prior-event';
    const credit = /\b(?:led|released|written|recorded|designed|built|directed|painted|proposed|created|discovered|published) by (\p{Lu}\p{Ll}+)(?=[.,]| [a-z])/gu;
    for (const m of q.matchAll(credit))
      if (!named(m[1], q.slice(0, m.index)) &&
          !/^ (?:company|architect|engineer|artist|scientist|inventor|author|writer|producer|singer|composer)\b/.test(q.slice(m.index + m[0].length)))
        return 'credit';

    if (/\b(?:this|that|these|those) (?:collision|discovery|incident|terminology|event|attack|change|decision|object|theory|experiment|works?|findings?)\b|\b(?:first|second|last|only) such\b/i.test(q) ||
        /^(?:Similar (?:experiments|studies|investigations)|The first contact with)\b/i.test(q))
      return 'prior-event';

    if (/\bthe (?:song|book|album|film|single) and (?:song|book|album|film|single)\b/i.test(q) ||
        /\b(?:new|previous) (?:rhythms|techniques|rules)\b/i.test(q) ||
        /\b(?:proposed|developed|rejected) the theory (?:before|after|in)\b/i.test(q))
      return 'unnamed-subject';
    // Check the head noun rather than borrowing a name from a later clause.
    const subject = /^(?:(?:In|On|By|After|Before|During) [^,]{1,40}, )?(?:[Tt]he|[Tt]his) (?:[a-z-]+ ){0,2}?([a-z-]+)(?=,| (?:is|was|were|had|has|opened|began|became|sold|won|moved|took|ended|returned)\b)/.exec(q);
    if (subject && /^(?:line|landmark|lodge|duo|codex|manuscript|inventory|sequel|ironwork|collection|painting|proposal|plan|mission|discovery|event|site|incident|fort|expedition|score|mask|watch|model|lens|exhibit|statue|building|institution|organization|group|band|team|project|program|documentary|song|recording|work|instrument|vessel|craft|theory|award|device|experiment|company|society|union|facility|sculpture|structure|venue|tournament|competition|treaty|agreement)$/.test(subject[1]) &&
        !context.has(subject[1]) && !/\b(?:called|titled|known as) (?:\p{Lu}|["“]|_____)/u.test(q))
      return 'unnamed-subject';
    if (/\b(?:the (?:following|previous|aforementioned) (?:day|year|month|century)|the (?:other|surviving) (?:brother|sister|member)|the (?:former|latter) (?:was|had|went))\b/i.test(q))
      return 'prior-event';
    if (/\bthe (?:patented|proposed|newly invented|previously mentioned) [a-z-]+ (?:was|is|were)\b|\b(?:the three|the pair|the others) as\b/i.test(q))
      return 'unnamed-subject';
    if (/['’]s (?:cover|recording|album|book|novel|film|painting|song) (?:was|won|sold|became|reached)\b/.test(q))
      return 'unnamed-work';
    return null;
  }

  // Keep the original five intact unless one slot has a stronger alternative.
  // A swap is not a new fill pass: the four retained clues stay binding.
  function improveHard(picked, ranked, title, used, previousAnswers, observe) {
    const weak = (r) => openLocation(r) || incompleteReference(r, title);
    const targets = [
      ...picked.filter((r) => incompleteReference(r, title)),
      ...picked.filter((r) => openLocation(r) && !incompleteReference(r, title)),
    ];
    const gap = (r) => referenceGap(r.question, title, r.context);
    if (!targets.length && !picked.some(gap) && !observe) return;
    const datedFallback = [];
    const alternatives = ranked.map(({ r }) => r).filter((r) => {
      if (used.has(matching(r.source)) || previousAnswers.has(answerKey(r.answer))) return false;
      if (weak(r) || dependsOnPriorSubject(r, title)) return false;
      if ((r.clauseScore ?? clausePreference(r, title)) !== 0) return false;
      const q = r.question;
      if (!/^[\p{Lu}_]/u.test(q) || /\bthe (?:inaugural|original|new) (?:show|production|work)\b/i.test(q))
        return false;
      // Some fully identified events lack one of the original ranking
      // anchors. Keep them separate so the earlier selection stays stable.
      if (r.kind === 'year' && r.relevant && r.named && !r.precise &&
          /\b(?:performed|appeared|appearances|hosted|attended|competed|participated|recorded|returned|visited|played|sold|announced|released|conducted|toured|broadcast|debut|debuted|premiered|signed|became|presented|died|born|took place|held|closed)\b/i.test(q) &&
          !/\b(?:this|those|these|others|another|its|their|he|she|they|there|that year)\b/i.test(q))
        datedFallback.push(r);
      if (/\b(?:this|those|these|others|another|also|its|their|his|her|he|she|they)\b/i.test(q) &&
          !/^(?:In (?:\d{4}|_____), )?\p{Lu}\p{Ll}+ \p{Lu}\p{Ll}+ (?:wrote|published|designed|founded|created|released) /u.test(q))
        return false;
      if (r.kind === 'number' && /^The (?:oldest|youngest|largest|smallest) [a-z -]+ ever recorded was _____/.test(q))
        return true;
      if (!(r.relevant || r.named) || !(r.precise || r.dated)) return false;
      return r.kind !== 'entity' || (words(r.answer).length >= 2 && r.dated &&
        !/[&] _____|_____ [&]/.test(q) &&
        !/\b(?:in|on|at|from|to|of|into|along with) (?:the )?(?:[a-z-]+ )?_____/i.test(q));
    });
    const fits = (target, r) => r.i !== target.i && picked.every((other) =>
      other === target || (!sameFact(other, r) && answerKey(other.answer) !== answerKey(r.answer)));
    for (const target of targets) {
      const next = alternatives.find((r) => fits(target, r));
      if (next) picked[picked.indexOf(target)] = next;
    }

    // This point reproduces the 2H selection. Measure every original slot
    // before an earlier repair can claim its only suitable alternative.
    const reasons = picked.map(gap);
    if (!reasons.some(Boolean) && !observe) return;
    const clear = alternatives.concat(datedFallback).filter((r) => !gap(r) &&
      !/\b(?:equivalent to|adjusted for inflation)\b/i.test(r.question) &&
      !/\b(?:by _____ by|the (?:new |first )?(?:treaty|order|agreement|competition|exhibition|role|series|proposal) (?:was|is|began|ended))\b/i.test(r.question));
    const available = observe && picked.map((target) => clear.some((r) => fits(target, r)));
    for (const [i, reason] of reasons.entries()) {
      const target = picked[i];
      const next = reason && clear.find((r) => fits(target, r));
      if (next) picked[i] = next;
      observe?.({
        question: target.question, heading: 'Find ' + target.type, section: target.context,
        reason, available: available[i], swapped: !!next,
      });
    }
  }

  function select(rows, level, used, previousAnswers, recentQuestions, reserved, hardTitle, observe) {
    const weights = {
      Easy: { year: 23, date: 0, entity: 22, number: 10 },
      Medium: { year: 12, date: 20, entity: 25, number: 10 },
      Hard: { year: 8, date: 15, entity: 20, number: 25 },
    }[level];
    const ranked = [];
    for (const r of rows) {
      if (recentQuestions.has(r.frame) || recentQuestions.has(r.pattern)) continue;
      if (recentQuestions.size && previousAnswers.has(answerKey(r.answer))) continue;
      const overview = r.section === 'Overview';
      if (
        level === 'Hard' &&
        (' ' + matching(r.section) + ' ').includes(' ' + matching(r.answer) + ' ')
      )
        continue;
      const position = Math.min(120, r.i) / 12;
      const depth =
        level === 'Easy'
          ? (overview ? 20 : 0) - position
          : level === 'Hard'
            ? (overview ? -8 : 4) + position
            : 0;
      const score =
        (r.clauseScore ?? 0) +
        weights[r.kind] +
        clarityScore(r, level) +
        (level === 'Hard' ? hardQuality(r) : reserved.has(r.source) ? -105 : 0) +
        depth +
        (r.relevant ? 24 : 0) +
        (r.anchor ? 25 : 0) +
        (r.dated ? 10 : 0) -
        (/\b(?:about|around|roughly|approximately|thought to|some|many|several|various|also|known for)\b/i.test(
          r.source,
        )
          ? 16
          : 0) -
        (r.kind === 'entity' && r.answer.length < 5 ? 7 : 0) -
        r.source.length / 12 -
        r.answer.length / 3 -
        (r.source.includes('(') ? 16 : 0) -
        (/^(As a result|At the time|According to|In contrast|Conversely)\b/.test(r.source)
          ? 25
          : 0) -
        (previousAnswers.has(answerKey(r.answer)) ? 20 : 0);
      ranked.push({ r, score });
    }
    ranked.sort((a, b) => b.score - a.score || a.r.i - b.r.i);
    const picked = [],
      seenAnswers = new Set(),
      sections = new Map(),
      counts = new Map();
    function fill(limit, allowReuse) {
      for (const { r } of ranked) {
        if (picked.length === 5) break;
        if (!allowReuse && used.has(matching(r.source))) continue;
        const count = sections.get(r.section) ?? 0;
        const kindCount = counts.get(r.kind) ?? 0;
        if (
          limit &&
          (count >= (level === 'Easy' ? 4 : 2) || kindCount >= (r.kind === 'entity' ? 4 : 2))
        )
          continue;
        const answer = answerKey(r.answer);
        if (seenAnswers.has(answer) || picked.some((p) => sameFact(p, r))) continue;
        picked.push(r);
        seenAnswers.add(answer);
        sections.set(r.section, count + 1);
        counts.set(r.kind, kindCount + 1);
      }
    }
    fill(true, false);
    fill(false, false);
    // Only hypothetical prior levels may reuse passages. Real history is binding.
    if (used.size && !recentQuestions.size) {
      fill(true, true);
      fill(false, true);
    }
    // One sentence may offer both a shared year and a unique name. If greedy
    // selection fell short, try scarce keys first under the same exclusions.
    if (level === 'Hard' && picked.length < 5 && ranked.length >= 5) {
      const frequency = new Map();
      for (const { r } of ranked) {
        const key = answerKey(r.answer);
        frequency.set(key, (frequency.get(key) ?? 0) + 1);
      }
      ranked.sort(
        (a, b) => frequency.get(answerKey(a.r.answer)) - frequency.get(answerKey(b.r.answer)),
      );
      picked.length = 0;
      seenAnswers.clear();
      fill(false, false);
      if (used.size && !recentQuestions.size) fill(false, true);
    }
    if (hardTitle && picked.length === 5) improveHard(picked, ranked, hardTitle, used, previousAnswers, observe);
    return picked;
  }

  const months =
    'January February March April May June July August September October November December'.split(
      ' ',
    );
  function dateAliases(answer) {
    const [a, b, year] = answer.replace(',', '').split(' ');
    const dayFirst = /^\d/.test(a);
    const month = dayFirst ? b : a;
    const day = Number(dayFirst ? a : b);
    const index = months.indexOf(month);
    const date = new Date(Date.UTC(Number(year), index, day));
    if (date.getUTCMonth() !== index) return [];
    const pad = (n) => String(n).padStart(2, '0');
    return [
      ...new Set(
        [
          day + ' ' + month + ' ' + year,
          month + ' ' + day + ' ' + year,
          year + '-' + pad(index + 1) + '-' + pad(day),
          day + ' ' + month.slice(0, 3) + ' ' + year,
          month.slice(0, 3) + ' ' + day + ' ' + year,
        ].filter((a) => matching(a) !== matching(answer)),
      ),
    ].slice(0, 4);
  }
  function generate(article, level, completed = [], observe) {
    if (
      article?.disambig ||
      !idOk(article?.id) ||
      !titleOk(article?.title) ||
      !difficulties.includes(level)
    )
      return null;
    const recentEvidence = [];
    const recentQuestions = new Set(),
      used = new Set(),
      previousAnswers = new Set();
    for (const pack of completed) {
      if (!pack?.custom || pack.source.id !== article.id) continue;
      for (const [i, clue] of pack.clues.entries()) {
        recentQuestions.add(frame(clue[1]));
        recentQuestions.add(template(pack.evidence[i][2]));
        // A saved Hard sentence can be two legacy Easy/Medium fragments.
        const passage = pack.evidence[i][2];
        used.add(matching(passage));
        if (pack.level === 'Hard')
          for (const part of splitLine(passage)) used.add(matching(part));
        recentEvidence.push(new Set(words(pack.evidence[i][2])));
        for (const alias of clue[4]) previousAnswers.add(answerKey(alias));
      }
    }
    // The same statistic can recur in a different census section with a slightly different lead-in.
    const rows = candidates(article.title, sentences(article.extract ?? '', level === 'Hard'), level === 'Hard');
    if (recentEvidence.length) {
      const checked = new Set();
      for (const r of rows) {
        if (checked.has(r.source)) continue;
        checked.add(r.source);
        if (
          r.parts?.some((part) => used.has(matching(part))) ||
          recentEvidence.some((terms) => overlap(terms, r.terms) >= 0.72)
        )
          used.add(matching(r.source));
      }
    }
    // Reserve a playable spread, not five variants of one answer or section.
    // This is a preference, never a reason to refuse a short page.
    const reserved = new Set();
    if (
      (!recentQuestions.size || level !== 'Hard') &&
      new Set(rows.map((r) => r.source)).size >= 15
    ) {
      const deep = select(rows, 'Hard', used, previousAnswers, recentQuestions, reserved);
      for (const r of deep) reserved.add(r.source);
    }
    let picked;
    // With real history, prioritize those games instead of simulating earlier levels.
    for (const difficulty of recentQuestions.size ? [level] : difficulties) {
      // Keep the reservation and Easy/Medium order stable. Filter the actual
      // Hard pool before either fill pass, including hypothetical history.
      if (difficulty === 'Hard') {
        const pool = rows.filter((r) => hardReferent(r, article.title));
        const preferred = pool.map((r) => ({ ...r, clauseScore: clausePreference(r, article.title) }));
        const independent = preferred.filter((r) => !dependsOnPriorSubject(r, article.title));
        picked = select(independent, difficulty, used, previousAnswers, recentQuestions, reserved, article.title, observe);
        if (picked.length < 5 && independent.length !== preferred.length)
          picked = select(preferred, difficulty, used, previousAnswers, recentQuestions, reserved, article.title, observe);
        if (picked.length < 5)
          picked = select(pool, difficulty, used, previousAnswers, recentQuestions, reserved, article.title, observe);
      } else {
        picked = select(rows, difficulty, used, previousAnswers, recentQuestions, reserved);
      }
      if (difficulty === level) break;
      if (picked.length === 5)
        for (const r of picked) {
          used.add(matching(r.source));
          previousAnswers.add(answerKey(r.answer));
        }
    }
    if (picked.length !== 5) return null;
    const source = {
      id: article.id,
      title: article.title,
      revision: idOk(article.revision) ? article.revision : null,
    };
    const ids = picked.map((_, i) => 'wiki-' + article.id + '-' + level.toLowerCase() + '-' + i);
    const clues = picked.map((r, i) => {
      const parts = r.answer.split(' ').length;
      const detail =
        r.kind === 'entity'
          ? parts === 1
            ? 'One word.'
            : parts + ' words.'
          : r.kind === 'date'
            ? 'Day, month and year.'
            : 'Use digits.';
      const hint =
        level === 'Easy'
          ? r.answer.length === 1
            ? 'Looking for a single digit.'
            : 'Looking for ' + r.type + '. Starts with ' + r.first + '.'
          : level === 'Medium'
            ? 'Looking for ' + r.type + '. ' + detail
            : 'Section: ' +
              r.section +
              (r.context && r.section.length + detail.length < 89 ? '. ' + detail : '.');
      const aliases = [r.answer];
      if (r.kind === 'number' && r.answer.includes(',')) aliases.push(r.answer.replaceAll(',', ''));
      if (r.kind === 'entity' && /[’']/u.test(r.answer))
        aliases.push(r.answer.replace(/[’']/gu, ''));
      if (r.kind === 'entity' && /^[A-Z]{3,5}$/.test(r.answer))
        aliases.push([...r.answer].join('.'));
      if (r.kind === 'date') aliases.push(...dateAliases(r.answer));
      const clue = ['Find ' + r.type, r.question, hint, r.answer, aliases, ids[i], r.section];
      if (r.context) clue.push(r.context);
      return clue;
    });
    const evidence = picked.map((r, i) => [
      ids[i],
      r.answer,
      r.source,
      source.revision ? revisionUrl(source.revision) : pageUrl(article.id),
    ]);
    // Search can surface a competing topic, but the generated answers are intentionally
    // not used as a retrieval corpus: that would make the computer know the blanks.
    return { label: level + ' · ' + article.title, custom: true, level, source, clues, evidence };
  }
  function validPack(p) {
    const small = (s, len) => typeof s === 'string' && s.length > 0 && s.length <= len;
    return !!(
      p?.custom &&
      difficulties.includes(p.level) &&
      idOk(p.source?.id) &&
      titleOk(p.source?.title) &&
      (p.source.revision === null || idOk(p.source.revision)) &&
      small(p.label, 260) &&
      p.clues?.length === 5 &&
      Array.isArray(p.clues) &&
      Array.isArray(p.evidence) &&
      p.evidence.length === 5 &&
      p.clues.every(
        (q, i) =>
          Array.isArray(q) &&
          small(q[0], 45) &&
          small(q[1], 260) &&
          small(q[2], 100) &&
          small(q[3], 65) &&
          Array.isArray(q[4]) &&
          q[4].length > 0 &&
          q[4].length < 6 &&
          q[4].every((a) => small(a, 65)) &&
          small(q[5], 60) &&
          small(q[6], 80) &&
          (q[7] === undefined || (small(q[7], 75) && q[7] === q[6])) &&
          p.evidence[i]?.[0] === q[5] &&
          p.evidence[i]?.[1] === q[3] &&
          small(p.evidence[i]?.[2], 250) &&
          q[4].includes(q[3]) &&
          safeLink(p.evidence[i]?.[3]) ===
            (p.source.revision ? revisionUrl(p.source.revision) : pageUrl(p.source.id)),
      )
    );
  }

  return { generate, validPack, referenceGap };
})();
