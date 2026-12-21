import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { article } from './wiki-fixture.mjs';

const code = ['engine', 'wiki', 'questions']
  .map((name) => readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8'))
  .join('\n');
const { Questions, Trivia } = vm.runInNewContext(code + '\n;({Questions,Trivia})', { Intl, URL });
const lines = [
  'The research archive was opened to the public on March 4, 1981.',
  'The first regional warehouse was designed by Émilie Durand near the southern docks.',
  'A permanent summer festival has been held at O’Brien Park every year.',
  'Scientists on the expedition worked with NASA during the original field survey.',
  'The new stadium was built for 32,000 people after the fire destroyed the original arena.',
];
const generate = (rows, level = 'Medium') =>
  Questions.generate({ ...article, extract: rows.join('\n') }, level);
function grade(answer, yes, no) {
  const pack = generate(lines);
  assert.ok(Questions.validPack(pack));
  const q = pack.clues.find((row) => row[3] === answer);
  assert.ok(q, answer);
  for (const guess of [answer, ...yes])
    assert.equal(Trivia.finalize(guess, q, { answer: null }).player, 100, guess);
  for (const guess of no)
    assert.equal(Trivia.finalize(guess, q, { answer: null }).player, 0, guess);
}
test('complete calendar dates, month abbreviations and unambiguous ISO only', () => {
  grade(
    'March 4, 1981',
    ['4 March 1981', '1981-03-04', 'Mar. 4, 1981', '4 Mar 1981'],
    ['1981', 'March', '4/3/1981', '1981-04-03', '1981/03/04', 'April 4 1981'],
  );
});
test('grouping is explicit, signs and changed decimals are not lost', () => {
  grade('32,000', ['32000'], ['-32000', '−32,000', '32.000', '32 000', '32,00', '32000 or 33000']);
  assert.equal(Trivia.correct('3,4', ['3.4']), false);
  assert.equal(Trivia.correct('-1969', ['1969']), false);
  assert.equal(Trivia.correct('What is 1969?', ['1969']), true);
});
test('full names, Unicode, apostrophes and dotted initialisms without fuzzy grading', () => {
  grade('Émilie Durand', ['Emilie Durand'], ['Durand', 'Émilie D', 'Emilie Durant']);
  grade('O’Brien Park', ["O'Brien Park", 'Obrien Park'], ['OBrien', 'Brian Park']);
  grade('NASA', ['N.A.S.A.'], ['NSA', 'NASA or ESA']);
});
test('ranges, units, identifiers, joined names, pronunciation and invalid dates cannot pad a game', () => {
  for (const sentence of [
    'Between 1971 and 1974 the research facility was moved to the coast.',
    'A major museum was opened on 31 February 1988 near the coastal village.',
    'The final phase of the project was designed by Simon Jones and Mary Clark.',
    'The first model in the series was named Meridian 24 by the engineering company.',
    'The historic observatory was built during the 1932–1936 construction period.',
    'The main route was extended by 21–24 miles beyond the original border.',
    'A notable exception was the name of the village (ZY-ziks) along the shore.',
    'The area was officially named by the National Board on Geographic Names last spring.',
    'The region has many popular team sports, especially Croquet.',
    'She was the director of the institute when it closed down in 2008.',
    'The community archive was founded by the Royal Western Historical Conservation Association.',
  ])
    assert.equal(generate([...lines.slice(0, 4), sentence]), null, sentence);
});
test('duplicate, near duplicate and nested bibliography lines cannot supply a fifth clue', () => {
  const four = lines.slice(0, 4);
  for (const last of [
    four[0],
    four[0].replace('1981', '1982'),
    four[1].replace('southern', 'northern'),
    '== References ==\n=== Books ===\n' + lines[4],
  ]) {
    assert.equal(generate([...four, last]), null);
  }
  assert.ok(generate([...four, '== References ==', '=== Books ===', '== Growth ==', lines[4]]));
});
test('hard hints cannot reveal the answer and existing saved packs keep their original evidence', () => {
  assert.equal(generate([...lines.slice(0, 4), '== Population 32,000 ==', lines[4]], 'Hard'), null);
  const old = generate(lines);
  old.clues[0][4] = [old.clues[0][3]];
  assert.equal(Questions.validPack(old), true);
});
test('levels use fresh sentences when there is enough material and keep the required hints', () => {
  const more = [
    'The public library was reopened on June 7, 1945 after an extensive renovation.',
    'Households in the northern suburbs received their first electricity supply in 1923 when the cable was completed.',
    'Before railway construction, the town had a weekly market in Greenfield during summer.',
    'To the south, the capital was linked to a harbour via the 75 miles of inland waterways.',
    'The new ferry route was established by community leaders in 1920.',
    'The winter program includes a series of lectures held at River Hall every weekend.',
    'Downstream from the centre, a school was founded for local children in 1938.',
    'The local football team won its first championship at Hillside Stadium after a difficult season.',
    'During spring, the farm owners worked together to rebuild the bridge at Valley Creek.',
    'A small brewery opened in 1985 and produced cider from the nearby orchards.',
  ];
  const passages = new Set();
  for (const level of ['Easy', 'Medium', 'Hard']) {
    const pack = generate([...lines, '== Community ==', ...more], level);
    assert.ok(pack);
    for (const [i, q] of pack.clues.entries()) {
      assert.match(
        q[2],
        level === 'Easy' ? /Starts with/ : level === 'Medium' ? /^Looking for/ : /^Section:/,
      );
      assert.equal(q[1].split('_____').join(q[3]), pack.evidence[i][2]);
      passages.add(pack.evidence[i][2]);
    }
  }
  assert.equal(passages.size, 15);
});

test('do not choose one of two supported completions of the same visible blank', () => {
  const four = lines.slice(1);
  const date = lines[0];
  assert.ok(generate([...four, date, date]));
  assert.equal(generate([...four, date, date.replace('1981', '1992')]), null);
});

test('vague limits, lists, dangling context and empty parentheses are not evidence', () => {
  for (const sentence of [
    'The sport is popular in many cities, including Seattle in the northwest.',
    'The summer festival has been held for over 200 years in the coastal district.',
    'The charity was also active in Rome, Vienna, and Lisbon.',
    'The main railway was built the following year near Edmonton.',
    'The port ( ) was established on the coast of the peninsula in 1865.',
    'The new sport is becoming more popular in Argentina as well.',
    'The median age in the village was 46 years after the new housing was completed.',
    'The statement was released in 1986 and read "our town will prevail.',
    'The project was launched in 1980 after a formal planning process.',
    'The occupation was opposed by several Western powers.',
  ])
    assert.equal(generate([...lines.slice(0, 4), sentence]), null, sentence);
});

test('a fresh game can start at any level but cannot recycle a recent quiz', () => {
  const page = { ...article, extract: lines.join('\n') };
  for (const level of ['Easy', 'Medium', 'Hard']) {
    const saved = Questions.generate(page, level);
    assert.ok(
      saved.clues.every((q) => /^Find a (name|calendar date|four-digit year|number)$/.test(q[0])),
    );
    const before = JSON.stringify(saved);
    for (const next of ['Easy', 'Medium', 'Hard']) {
      assert.equal(Questions.generate({ ...page, revision: 554 }, next, [saved]), null);
      assert.ok(Questions.generate({ ...page, id: 48 }, next, [saved]));
    }
    assert.equal(JSON.stringify(saved), before);
  }
});

test('never reblank a played passage even with four new passages', () => {
  const first = Questions.generate(article, 'Hard');
  const prior = new Set(first.evidence.map((e) => e[2]));
  const newLines = lines.filter((line) => !prior.has(line));
  const from = (n) =>
    Questions.generate(
      {
        ...article,
        extract: [...prior, ...newLines.slice(0, n)].join('\n'),
      },
      'Easy',
      [first],
    );
  assert.equal(from(2), null);
  assert.equal(from(3), null);
  assert.equal(from(4), null);
  assert.ok(from(5).evidence.every((e) => !prior.has(e[2])));
});

test('population counts need a visible date and cannot be mistaken for a year', () => {
  const four = lines.slice(0, 4);
  assert.equal(
    generate([...four, 'The population was 1980 people in the village near the river.']),
    null,
  );
  const game = generate([...four, 'As of the 2010 census, the population was 1980.']);
  assert.ok(game);
  const clue = game.clues.find((q) => q[3] === '1980');
  assert.equal(clue[0], 'Find a number');
  assert.match(clue[1], /2010 census/);
});

test('a single digit cannot be disclosed by the Easy first-character hint', () => {
  const game = generate(
    [...lines.slice(0, 4), 'As of the 2010 census, the population was 7.'],
    'Easy',
  );
  const clue = game.clues.find((q) => q[3] === '7');
  assert.equal(clue[2], 'Looking for a single digit.');
  assert.ok(Trivia.correct('7', clue[4]));
  assert.equal(Trivia.correct('8', clue[4]), false);
});

test('Hard rejects unresolved subjects and undated quantities even when a section is available', () => {
  for (const bad of [
    'The spacecraft completed its first major expedition in 1932.',
    'The engineer accepted a position at the agency in 1941.',
    'The longest lifespan determined this way was 114 years.',
    'The city has 250,000 inhabitants within the boundaries of the historic district.',
  ])
    assert.equal(generate([...lines.slice(0, 4), '== History ==', bad], 'Hard'), null);
});

test('census counts need a verifiable, visible section, never a neighbouring date', () => {
  const fact = 'The median age in the village was 46 years.';
  const start = [...lines.slice(0, 4), '=== 2010 census ==='];
  const p = generate([...start, fact], 'Hard');
  const q = p.clues.find((q) => q[3] === '46');
  assert.equal(q[7], '2010 census');
  assert.equal(q[1].replace('_____', q[3]), fact);
  assert.equal(generate([...start, '=== Education ===', fact]), null);
  assert.equal(generate([...start, fact.replace('village', 'village in 2017')]), null);
  assert.equal(generate([...start, fact.replace('46', '2010')]), null);
  assert.equal(generate([...start, '== References ==', '=== 2010 census ===', fact]), null);
});

test('year and numeric substitutions alone cannot bypass a completed passage', () => {
  const old = generate(lines);
  const modified = lines.map((s) => s.replace('1981', '1988').replace('32,000', '36,000'));
  const page = {
    ...article,
    extract: [
      ...modified,
      'The harbour station was reopened after a refurbishment in 1961.',
      'The city hosted its annual music competition at Northgate Hall in 1977.',
      'The woodland area was designated a nature reserve in 1995.',
      'A public bridge near the village was completed in 1999.',
    ].join('\n'),
  };
  assert.ok(Questions.generate(page, 'Medium'));
  assert.equal(Questions.generate(page, 'Medium', [old]), null);
});

test('short dated events provide five distinct passages without a long paragraph', () => {
  const compact = [
    'The town was incorporated in 1905.',
    'The library opened in 1921.',
    'The rail station closed in 1993.',
    'The first school was built in 1874.',
    'The north bridge was completed in 1908.',
  ];
  const pack = generate(compact, 'Hard');
  assert.ok(Questions.validPack(pack));
  assert.equal(new Set(pack.evidence.map((e) => e[2])).size, 5);
  assert.equal(generate(compact.slice(1), 'Hard'), null);
});

test('an explicit year cannot rescue an unnamed speaker or group', () => {
  for (const bad of [
    'In 1988, I founded a new society for urban research.',
    'In 1964, the band released its first record at the fair.',
    'The invention was completed in 1925 after he returned to the laboratory.',
    'The American director began to work for the company in 1927.',
  ])
    assert.equal(generate([...lines.slice(0, 4), bad], 'Hard'), null, bad);
});

test('a paraphrased census total cannot fill a follow-up game on the same page', () => {
  const first = generate([...lines.slice(0, 4), 'The population was 1,432 at the 2020 census.']);
  assert.ok(first.clues.some((q) => q[3] === '1,432'));
  const page = {
    ...article,
    extract: [
      'The town was incorporated in 1905.',
      'The library opened in 1921.',
      'The first school was built in 1874.',
      'The north bridge was completed in 1908.',
      'As of the 2020 census, the village had a population of 1432.',
    ].join('\n'),
  };
  assert.ok(Questions.generate(page, 'Hard'));
  assert.equal(Questions.generate(page, 'Hard', [first]), null);
  assert.ok(Questions.generate({ ...page, id: 123456 }, 'Hard', [first]));
});

test('Hard refuses an orphan subject even behind an introductory date or transition', () => {
  for (const bad of [
    'In 1979, it was also used to describe a new style of music.',
    'On November 4, 1930, he opened a recording studio in the village.',
    'After the spring festival, they opened a recording studio in 1983.',
    'Yet even that advantage disappeared when the bypass was built in 1977.',
  ])
    assert.equal(generate([...lines.slice(0, 4), bad], 'Hard'), null, bad);
});

test('Medium keeps the survey year visible and rejects floating time references', () => {
  const from = (s) => generate([...lines.slice(0, 4), s], 'Medium');
  const stat = 'The survey reported that 63% of participants owned a bicycle';
  assert.equal(from(stat + '.'), null);
  const pack = from(stat + ' in 2007.');
  const q = pack.clues.find((q) => q[3] === '63');
  assert.match(q[1], /2007/);
  assert.equal(from('A year later, the village opened a public park in 1936.'), null);
  assert.equal(from('The bridge was most recently renovated in 2001.'), null);
  assert.ok(from('The local birds have a diet that is 75% plant material.'));
});

test('Easy favors a dated founding over an unconstrained place when five facts fit', () => {
  const place = 'The first village railway station was opened in Northland.';
  const dated = 'Orchard Relay was established by local residents in 1868.';
  const pack = generate([...lines.slice(0, 4), place, dated], 'Easy');
  assert.ok(generate([...lines.slice(0, 4), place], 'Easy'));
  assert.ok(pack.evidence.some((e) => e[2] === dated));
  assert.ok(!pack.evidence.some((e) => e[2] === place));
});

test('short articles can use whole route names, never bare or clipped numbers', () => {
  const fact = 'The small town survives as a popular Route 67 stop for travellers.';
  const from = (s) => generate([...lines.slice(0, 4), s], 'Hard');
  const q = from(fact).clues.find((q) => q[3] === 'Route 67');
  assert.equal(q[1].replace('_____', q[3]), fact);
  assert.equal(Trivia.correct('67', q[4]), false);
  for (const suffix of ['A', '-B', '/70', '90'])
    assert.equal(from(fact.replace('67', '67' + suffix)), null);
});

test('relative claims and unnamed events are not rescued by incidental dates', () => {
  for (const bad of [
    'Laboratory testing of the engine showed that 21% of its energy was lost.',
    'In 1926 the physicist calculated that this theory explained 34% of the data.',
    'Since then, a cat named Ginger has been the unofficial mayor.',
    'In 1962, the festival opened with a performance of classical music.',
    'The session remained unreleased until 2017, when Blue Road released it.',
    'The party became increasingly popular since 1983 among urban voters.',
    'Overall performance was around 15%-20% for the oldest motors.',
    'Of 125 recorded deaths in New York, 25% were from undisclosed causes.',
  ])
    assert.equal(generate([...lines.slice(0, 4), bad], 'Medium'), null, bad);
});

test('compact quantities keep their units and never append a second sentence', () => {
  for (const [fact, answer] of [
    ['The seed is fully germinated in 37 hours.', '37'],
    ['The wildcat is one of 12 extant species in the genus Felis.', '12'],
  ]) {
    const p = generate([...lines.slice(0, 4), fact + ' 15 more were counted nearby.']);
    assert.ok(p.evidence.some((e) => e[1] === answer && e[2] === fact));
  }
});

test('a railroad is allowed as background to a named event, not as an unknown actor', () => {
  const from = (s) => generate([...lines.slice(0, 4), s], 'Hard');
  assert.ok(from('Freemont was platted in 1887 on the railroad.'));
  assert.equal(from('In 1887, the railroad surveyed the original site of the new town.'), null);
});

test('slightly reworded statistics cannot return at a different level or revision', () => {
  const old = '31.3% of all households were made up of individuals and 16.3% had someone living alone who was 65 years of age or older.';
  const first = generate([...lines.slice(0, 4), '== 2000 census ==', old], 'Easy');
  const next = {
    ...article,
    revision: 995,
    extract: [
      'The town was incorporated in 1905.',
      'The library opened in 1921.',
      'The first school was built in 1874.',
      'The north bridge was completed in 1908.',
      '== 2020 census ==',
      old.replace('31.3', 'About 23.8').replace('16.3', '9.3'),
    ].join('\n'),
  };
  assert.ok(Questions.generate(next, 'Medium'));
  assert.equal(Questions.generate(next, 'Medium', [first]), null);
  assert.ok(Questions.generate({ ...next, id: 8123 }, 'Hard', [first]));
});

test('Hard does not treat a visible actor or year as a missing object or place', () => {
  for (const fact of [
    'In 1856, Emma Rivers was the first person to describe them as a bright disk.',
    'Ada Brown recorded a song for an album called "Amber" but it was released in 1955.',
    'Orchard Relay, starred Emma Rivers and was released in 2002.',
    'Gold, the main product from the district, was discovered in 1875.',
    'In the fall of 1893 discussions began about the formation of a town.',
    'In 1950, North River Station was constructed 23 miles northwest.',
    'Producer Fred Allen first heard the popular singer there in early 1945.',
  ]) {
    const rows = [...lines.slice(0, 4), '== History ==', fact];
    assert.equal(generate(rows, 'Hard'), null, fact);
  }
});

test('Hard can use a specific visible section or a locally identified object', () => {
  const fact = 'Gold, the main product from the district, was discovered in 1875.';
  assert.equal(generate([...lines.slice(0, 4), '== District ==', fact], 'Hard'), null);
  const game = generate([...lines.slice(0, 4), '== North Mining District ==', fact], 'Hard');
  assert.equal(game.clues.find((q) => q[3] === '1875')[7], 'North Mining District');
  assert.ok(generate([
    ...lines.slice(0, 4),
    'Emma Rivers observed the rings in 1856 and identified them as a disk.',
  ], 'Hard'));
});

test('Hard can reassign a competing year without duplicating a fact or answer', () => {
  const pack = generate([
    'The town was incorporated in 1905.',
    'The library opened in 1921.',
    'The school was built in 1874.',
    'The local summer festival has been on hiatus since 2024.',
    'Orchard Relay was the setting of the game "Pax Nova", released in 2024.',
  ], 'Hard');
  assert.ok(Questions.validPack(pack));
  assert.equal(new Set(pack.clues.map((q) => q[3])).size, 5);
  assert.ok(pack.clues.some((q) => q[3] === 'Pax Nova'));
  assert.ok(pack.clues.some((q) => q[3] === '2024'));
});

test('Hard requires a specific event or work, not a date, honor or unrelated name', () => {
  const from = (s, heading = 'History') =>
    generate([...lines.slice(0, 4), '== ' + heading + ' ==', s], 'Hard');
  for (const fact of [
    'The first major undertaking was the River Hall, designed by James White in 1877.',
    'The inscription was removed in 1875 by the mayor of Orchard Relay.',
    'Wilson has won the West Coast Award for music in 1978.',
    'After this attack, John Smith wrote a book in 1875 about the invasion.',
    'The other towns became part of Orchard Relay in 1924.',
  ])
    assert.equal(from(fact), null, fact);
  assert.ok(from('The inscription was removed in 1875 by the mayor of Orchard Relay.', 'Memorial inscription'));
  assert.ok(from('Wilson has won the West Coast Award for music in 1978.', 'John Wilson'));
});

test('Hard retains named categories in a dated census breakdown', () => {
  const fact = 'The racial makeup of the village was 90% White, 5% Native American, and 5% from other races.';
  const game = generate([...lines.slice(0, 4), '== 2010 census ==', fact], 'Hard');
  assert.ok(game.evidence.some((e) => e[2] === fact));
});

test('Hard requires a main clause outside modifiers and an identifiable object', () => {
  for (const fragment of [
    'Allen from Toronto, Canada, and was subsequently adopted by River Company in 1973.',
    'The inventor from London, who opened the new laboratory in 1878.',
    'The musical style emerged shortly afterwards in Brazil in 1976.',
    'John Brown interprets this to be a reference to the West Canal built in 1976.',
    'Jones and Smith suggest that Laura described its use in 1967.',
    'An airfield built in Orchard Relay during the war later became North Station.',
    'After the ban came into force in 1980, annual imports grew by 25%.',
  ]) {
    assert.equal(generate([...lines.slice(0, 4), fragment], 'Hard'), null, fragment);
  }
});

test('Hard accepts qualified events, compound subjects and that clauses', () => {
  for (const fact of [
    'Orchard Relay was founded during the War of Independence in 1878.',
    'The Spring Fair previously took place every June, but has been on hiatus since 1984.',
    'High Ridge as a settlement, and Golden River as a water feature, were named in 1878.',
    'Ada Smith discovered that the water was contaminated in 1878.',
    'The council studied the telescope and documented its use in 1878.',
  ]) {
    const pack = generate([...lines.slice(0, 4), fact], 'Hard');
    assert.ok(pack?.evidence.some((e) => e[2] === fact), fact);
  }
  const fact = 'The local airfield became a military base during the war in 1941.';
  assert.ok(generate([...lines.slice(0, 4), '== Second World War ==', fact], 'Hard'));
});

test('Hard can use a complete founding clause with a linked relative clause', () => {
  const linked = 'In 1943, the River Society was established, which in turn began the Harbor Awards in 1950.';
  const pack = generate([...lines.slice(0, 4), linked], 'Hard');
  assert.ok(pack.evidence.some((e) => e[2] === linked));
  for (const fragment of [
    'The 1943 book, "Bright Harbor" (which was published in 1945).',
    'Final, 32 years after the first race was held at Riverside Park in 1966.',
    'In 1976, Samuel Miller designed the instrument using this kind of glass.',
  ])
    assert.equal(generate([...lines.slice(0, 4), fragment], 'Hard'), null, fragment);
});

test('Hard retains initials and place names in the exact cited sentence with either splitter', () => {
  const fallback = vm.runInNewContext(code + '\n;Questions', { Intl: {}, URL });
  for (const engine of [Questions, fallback]) {
    for (const fact of [
      'The oldest church in the region, St. Rose of Lima, was established on May 4, 1879.',
      'The local zoologist, J. J. Watson, opened the wildlife shelter in 1975.',
      'A. B. White founded the regional wildlife center in 1973.',
      'Dr. Emma Rivers founded the research center in 1918.',
    ]) {
      const page = { ...article, extract: [...lines.slice(0, 4), fact].join('\n') };
      const pack = engine.generate(page, 'Hard');
      const row = pack?.clues.find((q) => q[1].replace('_____', q[3]) === fact);
      assert.ok(row, fact);
      assert.equal(pack.evidence.find((e) => e[0] === row[5])[2], fact);
    }
    const fact = 'A new courthouse was built in the town in 1916.';
    const page = { ...article, extract: [...lines.slice(0, 4), 'The address was Main St. ' + fact].join('\n') };
    assert.ok(engine.generate(page, 'Hard').evidence.some((e) => e[2] === fact));
  }
});

test('Hard refuses unsupported individuals, terms, subtypes and conclusions', () => {
  for (const fact of [
    'The whale died within 12 hours, sinking while heading out to sea.',
    'The principle was patented in 1957 by a local scientist.',
    'The researcher was the first to use the word, publishing his findings in 1595.',
    'Distances are shorter than in track racing, with the longest race being 1500 meters.',
    'Combined with the assumed size, this requires an impactor of diameter 13 km.',
  ])
    assert.equal(generate([...lines.slice(0, 4), fact], 'Hard'), null, fact);
  assert.ok(generate([...lines.slice(0, 4), 'The first published use of the term "regional racing" appeared in 1874.'], 'Hard'));
});

test('history blocks both the full name and a previously playable suffix', () => {
  const suffix = 'Rose of Lima, was established in the village on May 4, 1879.';
  const fact = 'The first church in the region, St. ' + suffix;
  const page = { ...article, extract: [...lines.slice(0, 4), fact].join('\n') };
  const replacement = [
    'The city library opened in 1913.',
    'The railway was constructed in 1934.',
    'The town was incorporated in 1876.',
    'The football stadium was built in 1908.',
    'A school was founded for local children in 1938.',
  ];
  for (const [old, next, passage] of [['Hard', 'Easy', fact], ['Easy', 'Hard', suffix]]) {
    const saved = generate(replacement, old);
    saved.evidence[0][2] = passage;
    assert.ok(Questions.generate(page, next));
    assert.equal(Questions.generate(page, next, [saved]), null);
  }
});

test('Hard prefers a named subject over a list position or a surname without context', () => {
  for (const fact of [
    'The second is the Wilson Tower, designed by Thomas Johnson in 1961.',
    'Jackson, along with William Ford, established the River Club in 1976.',
    'After Gus died in 1985, the surviving brother renamed the business.',
    'A sixth moon was also detected in 1990, but it could not be observed again.',
  ]) {
    const facts = [...lines.slice(0, 4), fact];
    const scarce = generate(facts, 'Hard');
    assert.ok(scarce?.evidence.some((e) => e[2] === fact), fact);
    const choice = generate([...facts, 'The town was incorporated in 1937.'], 'Hard');
    assert.ok(choice?.evidence.every((e) => e[2] !== fact), fact);
  }
});

const replacementFacts = [
  'The town was founded in 1841.',
  'West River Library was opened for public use in 1852.',
  'Orchard Relay was incorporated in 1917.',
  'The old North Stadium in Orchard Relay was constructed in 1929.',
];
const recordFact = 'The oldest iron bridge ever recorded was 95 years old.';
const coast = 'Orchard Relay was first established along the western coast of the United States.';

function followUp(facts, prior = generate(lines, 'Easy'), heading = '') {
  const page = { ...article, extract: [heading, ...replacementFacts, ...facts].join('\n') };
  const pack = Questions.generate(page, 'Hard', [prior]);
  assert.ok(Questions.validPack(pack));
  return Array.from(pack.evidence, (e) => e[2]);
}

test('Hard swaps just the ambiguous slot, keeping scarce games and evidence intact', () => {
  for (const weak of [
    coast,
    'The research team was located in West River.',
    'Wilson signed the local development plan in 1975.',
    'The painted portraits of Wilson’s family were published in 1964.',
    'The town hall was named after Wilson in 1977.',
    'The town council reported that Wilson signed the local development plan in 1975.',
    'In 1932, a new gallery was opened by Jackson with public funding.',
  ]) {
    const scarce = followUp([weak]);
    assert.ok(scarce.includes(weak), weak);
    assert.deepEqual(followUp([weak, recordFact]).sort(), [...replacementFacts, recordFact].sort());
  }
});

test('Hard retains scoped locations and identified people', () => {
  for (const fact of [
    'Orchard Relay was first established in the state of Arizona.',
    'Helen Wilson signed the local development plan in 1975.',
  ]) assert.ok(followUp([fact, recordFact]).includes(fact), fact);
  const signed = 'Wilson signed the local development plan in 1975.';
  assert.ok(followUp([signed, recordFact], undefined, '== Helen Wilson ==').includes(signed));
});

test('Hard does not repair one weak clue with a repeat or another unanchored clue', () => {
  const prior = generate(lines, 'Easy');
  prior.evidence[0][2] = recordFact;
  assert.ok(followUp([coast, recordFact], prior).includes(coast));
  const repeated = recordFact.replace('95', '1841');
  assert.ok(followUp([coast, repeated]).includes(coast));
  const other = 'Wilson signed the local development plan in 1975.';
  const result = followUp([coast, other]);
  assert.equal(result.filter((s) => s === coast || s === other).length, 1);
});

test('visible reference checks distinguish an identified pair from one known partner', () => {
  const gap = Questions.referenceGap;
  const question = 'Baker was 27 when they married in _____.';
  assert.equal(gap(question, 'Alice Baker', 'Marriages and children'), 'unnamed-pair');
  assert.equal(gap(question, 'Alice Baker', 'Baker and Jones'), null);
  assert.equal(gap('Alice Baker met with Henry Jones before they married in _____.', 'Art'), null);
  assert.equal(gap('The couple recorded their first hit in _____.', 'Jazz'), 'unnamed-pair');
});

test('Hard checks possessive names and actors against visible introductions', () => {
  const gap = Questions.referenceGap;
  const q = 'Alan Smith reported in _____ that Brown’s suit was missing.';
  assert.equal(gap(q, 'History'), 'possessive');
  assert.equal(gap(q, 'History', 'James Brown'), null);
  assert.equal(gap(q.replace('Brown’s', "James Brown's"), 'History'), null);
  assert.equal(gap('After Brown published the book in _____, demand increased.', 'Art'), 'actor');
  assert.equal(gap('After James Brown published the book in _____, demand increased.', 'Art'), null);
  assert.equal(gap('The Museum of Science and Art opened in _____.', 'History'), null);
  assert.equal(gap('Wilson’s song won the competition in _____.', 'Helen Wilson'), 'unnamed-work');
  assert.equal(gap('Wilson’s song "New Day" won the competition in _____.', 'Helen Wilson'), null);
});

test('Hard checks unnamed objects without borrowing identities from later clauses', () => {
  const gap = Questions.referenceGap;
  const q = 'The landmark was relocated in _____ to River Street.';
  assert.equal(gap(q, 'Exhibition'), 'unnamed-subject');
  assert.equal(gap(q, 'Exhibition', 'North Shore Landmark'), null);
  assert.equal(gap('The song and album won seven _____ in 1992.', 'Jazz'), 'unnamed-subject');
  assert.equal(gap('The first such race began in _____.', 'Racing'), 'prior-event');
  assert.equal(gap('Material from this collision was discovered in _____.', 'Stars'), 'prior-event');
  assert.equal(gap('The first race at Blue Lake began in _____.', 'Racing'), null);
});

test('Hard records availability independently of competing swaps and never saves diagnostics', () => {
  const facts = [
    ...replacementFacts.slice(0, 3),
    'The landmark was opened on October 19, 1905 in Orchard Relay.',
    'The first line was built in 1910 to serve the industrial district.',
  ];
  const history = [generate(lines, 'Easy')];
  for (const spare of [false, true]) {
    const page = { ...article, extract: (spare ? [...facts, recordFact] : facts).join('\n') };
    const rows = [];
    const game = Questions.generate(page, 'Hard', history, (row) => rows.push(row));
    assert.ok(Questions.validPack(game));
    assert.deepEqual(game, Questions.generate(page, 'Hard', history));
    assert.equal(rows.length, 5);
    const flagged = rows.filter((r) => r.reason);
    assert.equal(flagged.length, 2);
    assert.equal(flagged.filter((r) => r.available).length, spare ? 2 : 0);
    assert.equal(flagged.filter((r) => r.swapped).length, spare ? 1 : 0);
    assert.equal(game.evidence.filter((e) => e[2] === recordFact).length, spare ? 1 : 0);
    assert.equal(new Set(game.clues.map((q) => q[3])).size, 5);
    assert.ok(!JSON.stringify(game).includes('unnamed-subject'));
  }
});

test('capitalized titles and embedded actors need visible introductions, not unrelated names', () => {
  const gap = Questions.referenceGap;
  assert.equal(gap("In _____, Morrow's Assistant Director joined the board.", 'Theatre'), 'possessive');
  assert.equal(gap("In _____, Fran Morrow's Assistant Director joined the board.", 'Theatre'), null);
  assert.equal(gap("The museum is Italy's oldest institution, founded in _____.", 'Art'), null);
  assert.equal(gap("In _____ Martin hired a photographer.", 'Photography'), 'actor');
  assert.equal(gap("In _____ Martin hired a photographer.", 'Photography', 'Lise Martin'), null);
  assert.equal(gap("Ada Lee, whom Paul hired in _____, led the studio.", 'Film'), 'actor');
  assert.equal(gap('The sequel was released on _____.', 'Film'), 'unnamed-subject');
  assert.equal(gap('The sequel was released on _____.', 'Film', 'Sequel'), null);
});

test('exclude broken sentence joins and adjectival award modifiers as answers', () => {
  const base = lines.slice(0, 4);
  assert.equal(generate([...base, 'The airport was served by Air Meridian, hosting flights to Bamako and Mopti. until the airline suspended operations.']), null);
  assert.equal(generate([...base, 'The musicians released the Grammy Awards-winning album on their own label.']), null);
  assert.ok(generate([...base, 'The musicians released their album in San Francisco at a charity event.']));
});
