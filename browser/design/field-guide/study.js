// Three artboards. Navigation and disclosures work; no game store or live scoring.
const icons = {
  clock: '<path d="M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v5l3 2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18m-13 5h.5m3.5 0h.5m3.5 0h.5"/>',
  flame: '<path d="M12 2q2 5-4 10l-2-4Q-2 22 12 22q12-1 7-13l-2 3q1-6-5-10Z"/><path d="M12 14q-6 7 0 8 5-1 0-8Z"/>',
  link: '<path d="M6 18 18 6M6 6h12v12"/>',
  shards: '<path d="m12 2 1 5q.5 3 4 4l5 1-5 1q-3 .5-4 4l-1 5-1-5q-.5-3-4-4l-5-1 5-1q3-.5 4-4z"/>',
  user: '<circle cx="12" cy="7.5" r="4"/><path d="M4 21v-2q0-5 8-5t8 5v2"/>',
  index: '<path d="m2 7 10-5 10 5-10 5-10-5Zm0 5 10 5 10-5M2 17l10 5 10-5"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
  bulb: '<path d="M9 18c0-5-4-4-4-10a7 7 0 0 1 14 0c0 6-4 5-4 10ZM10 22h4"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  x: '<path d="m6 6 12 12m0-12L6 18"/>',
  save: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  replay: '<path d="M4 12a8 8 0 1 0 2-5L3 10M3 4v6h6"/>',
  paw: '<g fill="currentColor" stroke="none"><ellipse cx="4" cy="10" rx="2.4" ry="3.2"/><ellipse cx="9" cy="6" rx="2.5" ry="3.5"/><ellipse cx="15.5" cy="6" rx="2.5" ry="3.5"/><ellipse cx="20" cy="10.5" rx="2.4" ry="3.2"/><path d="M5 17q7-14 14 0 2 6-5 4h-4q-7 2-5-4Z"/></g>',
};
const icon = (key, size=20) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">${icons[key]}</svg>`;
const sample = [
  ['Sprint finish','Cheetah','Cheetah','Cheetah','Which spotted cat is the fastest land mammal over short distances?'],
  ['A special diet','Panda','Giant panda','Passed','Which black and white bear feeds mostly on bamboo in the forests of China?'],
  ['Forest stripes','Zebra','Okapi','Okapi','Which relative of the giraffe has striped legs and lives in the rainforests of the Democratic Republic of the Congo?'],
  ['An unusual hunter','Platypus','Platypus','Platypus','Which egg-laying mammal hunts underwater in Australian streams using a sensitive bill?'],
  ['Island giant','Komodo dragon','Komodo dragon','Passed','Which species of monitor found on Flores is the largest living lizard?'],
];
const guide = document.querySelector('#guide');
const wordmark = '<span class="word">Treydmark <em>Trivia.</em></span>';
const signature = `<a href="#home" class="signature" aria-label="Treydmark Labs home">
<svg viewBox="0 0 36 32" width="35" height="32" aria-hidden="true" fill="currentColor"><path d="M1 3h34l-4 7H5ZM7 13h9v16h-2ZM19 13h10l-10 17Z"/></svg><span>Treydmark <b>/</b> Labs</span></a>`;
const topics = [['Solar System','10 clues'],['Wildlife','10 clues'],['World Landmarks','10 clues'],['Orchestra','10 clues'],['Mixed Topics','40 clues'],['Custom Topic','Wikipedia · Solo']];
const preview = 'data-guide aria-haspopup="dialog"';
function header(home){
  return `<header><div class="wrap">
    ${home ? signature : '<a href="#home" class="exit" aria-label="Return home">'+icon('back',18)+' <span>'+(location.hash==='#results'?'Home':'Exit match')+'</span></a>'}
    ${home ? '' : '<a href="#home" class="small-word">'+wordmark+'</a>'}
    <nav>${home ? '<button '+preview+' aria-label="History">'+icon('clock',19)+'<span>History</span></button>':''}
    <button ${preview} aria-label="How to play">${icon('info',19)}<span>How to play</span></button></nav>
    </div></header>`;
}
function home(){
  return `<main class="wrap home">
    <div class="intro"><h1>${wordmark}</h1><p>You vs. <strong>the Index.</strong></p></div>
    <section class="feature">
      ${Art.landscape()}
      <div class="feature-copy">
        <div class="micro">${icon('calendar',16)} Daily challenge</div>
        <h2>Daily Five</h2>
        <p>Five clues across all four topics.</p>
        <button class="primary" ${preview}>Play Daily Five ${icon('arrow',19)}</button>
      </div>
      <div class="streak">${icon('flame',17)} 3-day streak</div>
    </section>
    <div class="topics-title"><h2>Choose a topic</h2><span class="pool">40 curated clues</span></div>
    <div class="topics">${topics.map(([name,count],i)=>`
      <button class="topic t${i}" ${i===1?'data-wildlife':preview}>
        ${Art.topic(i)}
        <span class="topic-text"><strong>${name}</strong><small>${count}</small></span>
        <span class="turn">${icon(i===5?'link':'arrow',18)}</span>
      </button>`).join('')}
    </div>
    </main>`;
}
const label = `<span class="match-label">${icon('paw',18)} Wildlife <i></i> Quick Index</span>`;
function scores(player,computer){
  return `<div class="scores">
    <div><span class="micro">${icon('user',18)} You</span><strong>${player}</strong></div>
    <em>vs.</em>
    <div><span class="micro">${icon('index',18)} The Index</span><strong>${computer}</strong></div>
  </div>`;
}
function gameplay(){
  return `<main class="play">
    <div class="round">${label}<span>Clue <b>3</b> of 5</span></div>
    <div class="progress" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
    ${scores(200,100)}
    <div class="question">
      <div class="micro category">Forest stripes</div>
      <h1>${sample[2][4]}</h1>
      <details class="hint"><summary>${icon('bulb',17)} Show hint ${icon('down',15)}</summary>
        <p>Its legs resemble those of a zebra.</p>
      </details>
      <form><label for="answer">Your answer</label><div class="answer-row">
        <input id="answer" autocomplete="off" placeholder="Type your answer…" maxlength="120">
        <button class="primary">Lock in answer ${icon('arrow',18)}</button>
      </div></form>
      <p class="commit">${icon('lock',15)} The Index has locked in its answer.</p>
    </div>
  </main>`;
}
function results(){
  return `<main class="results">
    <div class="result-hero">
      ${Art.cup}
      <div class="micro">Match complete</div>
      <h1>You beat <em>the Index.</em></h1>
      ${label}
      ${scores(400,300)}
    </div>
    <div class="result-actions">
      <a class="primary" href="#gameplay">${icon('replay',18)} Play again</a>
      <a class="secondary" href="#home">New topic ${icon('arrow',17)}</a>
    </div>
    <section class="review">
      <div class="review-title"><h2>Match review <small>4/5 correct</small></h2>
      <label><input type="checkbox" id="missed"><span class="switch"></span> Missed only</label></div>
      ${sample.map(([title,guess,answer,pick,question],i)=>`
        <details class="row ${i===2?'incorrect':'correct'}">
        <summary>
          <span class="outcome">${icon(i===2?'x':'check',16)}</span>
          <strong>${title}</strong><span class="reply">${guess}</span>
          <span class="points">${i===2?'0':'+100'}</span>${icon('down',16)}
        </summary>
        <div class="expanded"><p>${question}</p><p>You: ${guess} &middot; The Index: ${pick}</p>
        <strong>Accepted answer: ${answer}</strong>
        ${i===2?`<p>The okapi is a relative of the giraffe with striking black and white stripes on its legs.</p>
        <a href="https://animals.sandiegozoo.org/animals/okapi" target="_blank" rel="noopener noreferrer">San Diego Zoo Wildlife Alliance ${icon('link',15)}</a>`:''}</div>
        </details>`).join('')}
    </section>
    <button class="download" ${preview}>${icon('save',17)} Download results</button>
  </main>`;
}
function show(){
  guide.close();
  const selected = { '#gameplay':gameplay, '#results':results }[location.hash] || home;
  document.body.className = selected.name + '-screen';
  document.querySelector('#app').innerHTML = header(selected===home) +
    (selected===home?'':Art.jungle()) + selected() +
    `<footer class="wrap"><span>Treydmark / Labs</span><button data-guide>Design preview · ${selected===home?'01':selected===gameplay?'02':'03'} / 03</button></footer>`;
  document.querySelectorAll('[data-guide]').forEach(b=>b.onclick=()=>guide.showModal());
  const play = document.querySelector('[data-wildlife]');
  if(play) play.onclick=()=>location.hash='gameplay';
  const form = document.querySelector('form');
  if(form) form.onsubmit=e=>{e.preventDefault();location.hash='results'};
  const filter = document.querySelector('#missed');
  if(filter) filter.onchange=()=>document.querySelector('.review').classList.toggle('filtered',filter.checked);
  scrollTo(0,0);
}
window.addEventListener('hashchange',show);
window.addEventListener('keydown',e=>{
  if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&e.target.tagName!=='INPUT'&&/^[123]$/.test(e.key)){
    guide.close();
    location.hash=['home','gameplay','results'][Number(e.key)-1];
  }
});
show();
