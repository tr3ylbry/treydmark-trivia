// Original vector scenery for the browser edition. Repeatable details keep all exports consistent.
const Art = (() => {
  const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const rand = (i) => (((Math.sin(i * 231.118 + 7) * 9999) % 1) + 1) % 1;
  const star = (x, y, r = 5, c = '#ffe6af') =>
    `<path fill="${c}" transform="translate(${x} ${y}) scale(${r / 10})" d="M0-11Q1-1 9 0Q1 1 0 11Q-1 1-9 0Q-1-1 0-11"/>`;
  const stars = (n, w, h) =>
    repeat(
      n,
      (i) =>
        `<circle cx="${rand(i) * w}" cy="${rand(400 + i) * h}" r="${rand(200 + i) * 1.2 + 0.35}" fill="#fff3ca" opacity="${rand(i + 700) * 0.75 + 0.2}"/>`,
    );
  const svg = (view, body, name = '', fit = 'xMidYMid meet') =>
    `<svg class="${name}" aria-hidden="true" viewBox="${view}" preserveAspectRatio="${fit}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  const gradient = (id, colors, extra = 'x2="0%" y2="100%"') =>
    `<linearGradient id="${id}" ${extra}>${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const pine = (x, y, h, c) =>
    `<path transform="translate(${x} ${y}) scale(${h / 100})" fill="${c}" d="M-2 0v-12h-15l7-12-4 1 7-15-6 2 7-17-4 2 6-18-3 2 7-33 7 33-3-2 6 18-4-2 7 17-6-2 7 15-4-1 7 12H2V0Z"/>`;
  const forest = (n, x, y, w, h, color) =>
    repeat(n, (i) =>
      pine(
        x + (i * w) / n,
        y + Math.sin((i * 15) / n) * 6,
        h * (0.32 + 0.68 * rand(i + 51)),
        color,
      ),
    );
  function landscape() {
    return svg(
      '0 0 900 248',
      `
    <defs>
      ${gradient('dusk', ['#183944', '#347273', '#91b9a2', '#ffcb83', '#ff9e5d'])}
      <radialGradient id="halo"><stop stop-color="#ffcd78" stop-opacity=".9"/><stop offset="1" stop-color="#ffbf70" stop-opacity="0"/></radialGradient>
      ${gradient('sun', ['#fff6cd', '#ffcd76'])}
      ${gradient('copper', ['#ffdb9a', '#e3955a', '#9e5441'], 'x2="100%" y2="20%"')}
    </defs>
    <path fill="url(#dusk)" d="M0 0H900V248H0z"/>
    <circle fill="url(#halo)" cx="578" cy="135" r="233"/>
    ${stars(93, 900, 125)}
    <g stroke="#ffeaba" fill="none" stroke-width=".8" opacity=".64">
    <ellipse cx="565" cy="114" rx="257" ry="70" transform="rotate(-18 565 114)"/>
    <path d="M435 185Q530 -18 788 30" stroke-dasharray="3 6"/>
    <path d="M671 -20L575 45M426 40l-56 35"/></g>
    ${star(575, 45, 5)}${star(479, 33, 6)}${star(839, 45, 6)}${star(329, 40, 5)}${star(644, 81, 4)}
    <circle cx="543" cy="128" r="63" fill="url(#sun)"/>
    <path d="M325 123h165l-38-3-16-6-44 5zm281-30h143l-65-7-32 5zm-79 42h170l-90-6z" fill="#ffdaa0" opacity=".74"/>
    <path fill="#668c80" d="M0 96L220 90 330 145 400 108 427 126 451 109 510 159 548 146 565 151 624 116 663 146 780 123 815 93 827 99 881 59 900 66V248H0Z"/>
    <path fill="#ffd79a" opacity=".8" d="M400 108l27 18-24-7-14 6zm51 1 37 34-32-20-11 4zm173 7 32 25-31-13-13 3zm257-57-54 40 42-18 11 6z"/>
    <path fill="#386663" d="M0 134L270 140 350 116 381 132 413 142 438 139 503 171 535 177 626 156 680 177 782 141 815 137 865 102 900 113V248H0Z"/>
    <path fill="#f7c681" d="M450 177H641L550 202 619 227H418L532 201Z"/>
    <path fill="#4c8076" d="M376 181H702L600 203 713 237H320L501 196Z"/>
    <path fill="#fcdb94" d="M494 181h89l-56 3 41 1-55 4 35 2-54 3 65 3-61 5 44-6-64-2 51-4-29-1 42-4z"/>
    ${forest(62, 210, 172, 190, 46, '#285452')}
    <path fill="#214b4a" d="M0 145l342 7 137 35-91 13 130 48H0Z"/>
    ${forest(40, 786, 170, 121, 57, '#214b4a')}
    <path fill="#163939" d="M900 113L806 160 746 162 698 153 645 154 603 161 590 184 556 192 529 214 422 248H900Z"/>
    <g transform="translate(645 53)">
     <path d="M4 103V65H110V107Z" fill="#102a2c"/>
     <path d="M4 66h28v37H4Z" fill="#b87149"/>
     <path d="M-3 63A60 60 0 0 1 117 63Z" fill="#132f33"/>
     <path d="M-3 63A60 60 0 0 1 60 3Q18 9 24 63Z" fill="url(#copper)"/>
     <path d="M25 63Q17 7 60 3Q100 11 96 63Z" fill="#315456"/>
     <path d="M18 63Q16 10 56 4M79 63Q81 12 56 4" stroke="#dba06b" stroke-width="1.7" fill="none"/>
     <path d="M44 64Q37 28 58 4L69 5Q55 27 60 64" fill="#0b2327"/>
     <g transform="translate(51 38) rotate(31)"><path d="M-66-7H2V8H-66Z" fill="#102b30"/><path d="M-65-7H2L-1-4H-65Z" fill="#ffd58c"/><path d="M-70-10H-61V11H-70ZM-40-8H-36V9H-40Z" fill="#142f32"/></g>
     <path fill="#112c2c" d="M-7 61H120V68H-7Z"/>
     <path stroke="#ffcf80" d="M-7 61h110M-28 87H9v15" fill="none"/>
     ${repeat(5, (i) => `<path fill="#ffc778" d="M${40 + i * 13} 78h5v10h-5z"/>`)}
     <path fill="#0e292a" d="M-29 88H4v16h-33zM105 84h35v25h-35z"/>
     <path d="M-42 106V93H-28M-40 99H-5M-35 93v13" stroke="#122a2b" fill="none"/>
    </g>
    ${forest(37, 740, 204, 165, 77, '#102d2e')}
    ${pine(847, 192, 157, '#102d2e')}${pine(791, 187, 105, '#102d2e')}
    <path fill="#0a2226" d="M900 142L836 172 745 185 695 201 606 204 530 232 487 248H900Z"/>
    ${forest(50, 611, 256, 291, 92, '#0a2226')}${pine(880, 246, 218, '#0a2226')}
    ${forest(65, 100, 251, 293, 123, '#102a2c')}${forest(47, 345, 255, 119, 55, '#0b2124')}
    ${pine(363, 244, 155, '#102a2c')}${pine(386, 246, 127, '#102a2c')}
    `,
      'landscape',
      'xMaxYMid slice',
    );
  }
  function sprig(x, y, angle, s, c) {
    return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})" fill="${c}">
    <path d="M-1 0Q2 -70 30 -140Q4 -64 1 0Z"/>
    ${repeat(
      8,
      (i) => `<g transform="translate(${i * i * 0.398} ${-i * 15 - 4}) scale(${1 - i * 0.077})">
     <path d="M0 0Q-33 -9 -31 -56Q-4 -40 0 0M0 0Q14 -40 62 -36Q47 -7 0 0Z"/>
    </g>`,
    )}<path d="M25-120Q20-150 51-175Q48-136 25-120Z"/></g>`;
  }
  const leaf = (x, y, r, s, c) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
    <path d="M0 0Q-75-55 0-161Q65-70 0 0" fill="${c}"/>
    <path d="M0 0Q-18-80 0-161Q-7-75 0 0" fill="#87cfaa" opacity=".17"/></g>`;
  function jungle() {
    const side = `
    ${sprig(20, 462, -17, 2.3, '#12342f')}${leaf(17, 531, 57, 1.9, '#123932')}
    ${sprig(54, 521, 20, 1.65, '#1d5146')}${sprig(-12, 554, -28, 3, '#091f20')}
    ${leaf(156, 533, 13, 1.4, '#173f37')}${sprig(217, 544, 53, 1.15, '#10312e')}
    ${leaf(8, 530, 24, 1.9, '#0d2825')}${leaf(35, 550, 59, 1.6, '#0b211f')}
    ${sprig(99, 566, 12, 1.38, '#0b211f')}${sprig(298, 578, 50, 1.38, '#0b211f')}
    ${repeat(19, (i) => star(18 + rand(i) * 275, 134 + rand(i + 432) * 338, 1 + rand(i + 455) * 3, '#e2c077'))}`;
    return svg(
      '0 0 1440 540',
      `<g>${side}</g><g transform="translate(1440 35) scale(-1 1)">${side}</g>`,
      'jungle',
      'none',
    );
  }
  const planet = `<defs>${gradient('gas', ['#f1d4b5', '#bd92db', '#7563b3', '#53428b'])}
    <clipPath id="planet"><circle cx="113" cy="80" r="53"/></clipPath></defs>
    ${stars(35, 220, 160)}${star(70, 21, 6)}${star(188, 101, 8)}${star(40, 71)}
    <g transform="rotate(-24 113 80)">
    <ellipse cx="113" cy="80" rx="104" ry="19" stroke="#b097ea" stroke-width="6" fill="none"/>
    <g clip-path="url(#planet)">
    <circle cx="113" cy="80" r="53" fill="url(#gas)"/>
    <path d="M54 50q49 15 119 0M54 73q49 13 119 0M54 103q49 10 119 0" stroke="#f4c7df" stroke-width="6" opacity=".45" fill="none"/>
    <path d="M56 61q59 12 119 -1M56 66q59 12 119 -1M56 113q59 11 119 -1" stroke="#5e488d" stroke-width="3" opacity=".44" fill="none"/>
    <circle cx="114" cy="80" r="53" stroke="#ffdaba" stroke-width="3" fill="none"/>
    </g>
    <path d="M9 80a104 19 0 0 0 208 0" stroke="#ddbcf0" stroke-width="6" fill="none"/>
    <path d="M1 80a112 25 0 0 0 224 0" stroke="#c39af0" fill="none"/></g>
    <circle cx="171" cy="22" r="8" fill="#eab991"/> `;
  const tiger = `
    <circle cx="123" cy="83" r="70" fill="#a4cf8b"/>
    ${sprig(48, 161, -21, 0.86, '#287460')}${sprig(167, 168, 6, 0.91, '#246451')}
    <g transform="translate(121 92) rotate(-7)">
    <g id="tigerhalf"><circle cx="-43" cy="-38" r="19" fill="#12272c"/><circle cx="-43" cy="-38" r="12" fill="#ee9762"/>
    <path d="M0-59Q-52-59-56-13L-63 15-54 12-56 30-39 32Q-21 58 0 53Z" fill="#ed9d4e"/>
    <path d="M0 51Q-22 60-48 25Q-53 13-39-4L-20 2-14 13 0 20Z" fill="#ffe4b1"/>
    <path d="M-41-14Q-19-16-12 3L-22-1Q-36-1-41-14M-53-20l27 1-18-11 16 1-13-10-11 6ZM-56-10l20 15-21-5zm-2 17 21 8-19 5zm10 17 17-2-10 10zM-5-57l6 34 5-34M-15-55l7 14-21-8 15 14-17-4 18 14-3 14 7-9-2-17 1-11Z" fill="#162629"/>
    <path d="M-34-10l14 7Q-31-2-34-10" fill="#e5be64"/>
    <path d="M-16 2l3 13-10 12 6 9 17-6v-8Z" fill="#fff0cd"/>
    <path d="M-12 35Q-7 37 0 29" stroke="#182d2a" stroke-width="2" fill="none"/>
    </g><use href="#tigerhalf" transform="scale(-1 1)"/>
    <path d="M-12 19Q0 15 12 19L0 30Z" fill="#1e2825"/></g>
    ${sprig(67, 187, -43, 0.65, '#113e34')}${sprig(190, 190, -29, 0.52, '#164838')}${leaf(163, 184, 39, 0.5, '#337b5a')}`;
  const taj = `<circle cx="109" cy="87" r="69" fill="#ec895c"/>
    <path d="M16 72H207L161 62 143 68H92L68 59Z" fill="#ffb475" opacity=".65"/>
    <path d="M0 147L43 105 56 115 82 95 124 127 182 100 220 118V160H0Z" fill="#a14d3a"/>
    <g transform="translate(117 0)">
    <path d="M0 17V37M-5 31H5" stroke="#ffdc94" stroke-width="2"/>
    <path d="M-27 84C-46 53-5 48 0 30C6 48 46 53 27 84Z" fill="#ffdaa0"/>
    <path d="M0 30Q34 71 11 84H27C46 53 6 48 0 30Z" fill="#cc7852"/>
    <path d="M-58 91H58V139H-58Z" fill="#e39362"/>
    <path d="M-32 81H32V139H-32Z" fill="#ffdb9a"/>
    <path d="M-23 139V111Q-23 101 0 89Q23 101 23 111V139Z" fill="#83382b"/>
    <g id="minaret">
    <path d="M-80 140L-76 72H-70L-66 140Z M-80 76V67Q-80 61-73 54Q-66 61-66 67V76Z M-55 92V79H-34V92Z M-55 76Q-56 67-45 60Q-34 67-34 76Z" fill="#ffda9a"/>
    ${repeat(2, (i) => `<path d="M-52 ${116 + i * 21}v-12l6-5 6 5v12Z" fill="#8e4134"/>`)}
    <path d="M-81 74h16M-80 90h14M-81 115h16M-56 78h22" stroke="#ab5940" stroke-width="3"/></g>
    <use href="#minaret" transform="scale(-1 1)"/>
    <path d="M-86 140h172v7H-86Z" fill="#ffce8c"/></g>
    ${repeat(7, (i) => pine(30 + i * 7, 163, 20 + rand(i) * 23, '#512d31'))}
    ${repeat(7, (i) => pine(168 + i * 7, 163, 21 + rand(i) * 28, '#512d31'))}
    <path d="M0 147h220v14H0Z" fill="#552e32"/>`;
  const harp = `<circle cx="130" cy="86" r="70" fill="#a74158"/>
    <g stroke="#ebb085" fill="none" opacity=".58">${repeat(5, (i) => `<path d="M10 ${78 + i * 6}Q71 ${25 + i * 6} 133 ${66 + i * 6} T232 ${30 + i * 6}"/>`)}</g>
    <g transform="translate(65 0) rotate(10 49 80)">
    ${repeat(15, (i) => `<path d="M${15 + i * 6} ${40 + Math.sin((i - 3) * 0.31) * 13}V${137 - i * 6}" stroke="#ffcd88" stroke-width="1.6"/>`)}
    <path d="M0 27C41 16 45 74 95 31L114 23 113 40Q56 67 33 146H10Q52 77 98 41C43 85 38 30 0 43Z" fill="#e89054"/>
    <path d="M4 37H15V138H4ZM0 138H36V146H0Z" fill="#ffda91"/>
    <path d="M-2 28C41 12 49 70 97 28Q122 7 111 39M19 137Q49 75 106 36" stroke="#ffdc8e" stroke-width="6" fill="none"/>
    <path d="M0 49h19M0 127h19M-3 36h25" stroke="#c0634c" stroke-width="5"/></g>
    ${star(127, 19)}${star(160, 114, 7)}${star(43, 48, 6)}`;
  const mixed = `<g transform="rotate(-23 100 146)"><rect x="65" y="36" width="76" height="105" rx="8" fill="#ed966c"/><circle cx="88" cy="60" r="13" fill="#ffdaab"/></g>
    <rect x="80" y="22" width="76" height="106" rx="8" fill="#afa4ef"/>
    <g transform="rotate(19 130 88)"><rect x="104" y="29" width="77" height="109" rx="8" fill="#88d7c5" stroke="#beffdc" stroke-width="2"/>
    <path fill="#285653" d="M142 54l20 28-20 28-20-28Z"/>${star(142, 82, 14, '#b5f4cf')}</g>
    ${star(69, 20)}${star(190, 124, 8)}${star(37, 118, 7)}`;
  const wiki = `<g transform="rotate(-12 104 105)">
    <rect x="52" y="29" width="98" height="114" rx="8" fill="#45899e"/>
    <rect x="57" y="29" width="98" height="110" rx="6" fill="#8ac4d1"/>
    <path d="M74 29V139M81 49h56M81 62h43M81 75h56M81 88h45M81 101h56M81 114h31" stroke="#335c76" stroke-width="4"/></g>
    <path d="M147 93l40 41" stroke="#132532" stroke-width="21" stroke-linecap="round"/>
    <path d="M151 96l37 38" stroke="#ebb177" stroke-width="13" stroke-linecap="round"/>
    <circle cx="128" cy="71" r="39" fill="#1e435c" stroke="#172e3c" stroke-width="14"/>
    <circle cx="128" cy="71" r="39" fill="#285770" stroke="#f2d39b" stroke-width="7"/>
    <path d="M104 64q5-14 20-17" fill="none" stroke="#7cb3ca" stroke-width="5" stroke-linecap="round"/>
    ${star(131, 71, 14, '#a3e1ed')}${star(187, 41)}${star(31, 89, 6)}`;
  const cup = `<defs>${gradient('metal', ['#ffecae', '#ffc56e', '#da8647', '#ffda83'], 'x2="100%" y2="10%"')}</defs>
    ${repeat(16, (i) => `<path transform="rotate(${i * 22.5} 110 80)" d="M110 13V${i % 2 ? 19 : 24}" stroke="#d0a464"/>`)}
    <g fill="none" stroke="#e7a659" stroke-width="6"><path d="M81 49H60Q60 87 96 87M139 49H160Q160 87 124 87"/></g>
    <path d="M77 37H143Q143 87 116 97V114L130 120V124H90V120L104 114V97Q77 87 77 37Z" fill="url(#metal)"/>
    <path d="M73 38h74M87 124h46" stroke="#ffe6a1" stroke-width="7" stroke-linecap="round"/>
    ${star(110, 65, 16, '#975831')}${star(30, 64, 8)}${star(183, 91, 7)}${star(169, 25, 6)}`;
  const atom = `
    ${stars(42, 220, 160)}
    <g transform="translate(112 79) rotate(-15)">
      ${repeat(3, i => `<g transform="rotate(${60 * i})">
        <ellipse rx="78" ry="30" stroke="#96ddd4" stroke-width="2" fill="none"/>
        <circle cx="${i === 1 ? -78 : 78}" r="6" fill="#ffe4ae"/></g>`)}
      <circle r="18" fill="#f28753"/><circle cx="-4" cy="-4" r="13" fill="#ffcd83"/>
    </g>${star(47, 25, 5)}${star(169, 131, 5)}`;
  const probe = `
    ${stars(65, 220, 160)}${star(52, 45, 6)}${star(175, 102, 4)}
    <g transform="translate(112 83) rotate(-32)">
      <path d="M-83 0H83" stroke="#ffc27a" stroke-width="7"/>
      ${repeat(2, i => `<g transform="scale(${i ? -1 : 1} 1)" stroke="#99d6d6" stroke-width="2">
        <rect x="28" y="-19" width="60" height="38" fill="#265582"/>
        <path d="M28 0H88M43-19V19M58-19V19M73-19V19"/></g>`)}
      <path d="M-20-23H20V20H-20Z" fill="#ffa75f"/>
      <path d="M-20-23H0V20H-20Z" fill="#ffde91"/>
      <path d="M-30-30Q0 10 30-30Z" fill="#ffeec9"/>
      <path d="M0-30V-47M-9 24V44M8 24V34" stroke="#ffcd88" stroke-width="4"/>
      <circle cy="-47" r="5" fill="#ff8057"/>
    </g>`;
  const scroll = `
    ${star(39, 78, 5)}${star(169, 43, 6)}
    <g transform="translate(105 79) rotate(-12)">
      <path fill="#ad643d" d="M-54-60H51a11 11 0 0 1 0 22H-54Z"/>
      <path fill="#ffdb9c" d="M-55-60H51q-10 1-10 14V49H-54V-36Q-76-44-55-60Z"/>
      <path fill="#e39d5f" d="M-54-60v24q-19-9 0-24M-55 36h95q-7 15 6 21h-98q-16-1-3-21"/>
      <path d="M-33-34H20M-33-21H7M-33-8H22M-33 5H0M-33 18H-7" stroke="#ad643d" stroke-width="5"/>
      <path fill="#ae3438" d="M8 33l-6 37 16-11 12 11 4-38Z"/>
      <circle cx="23" cy="27" r="21" fill="#d84d36"/><circle cx="23" cy="27" r="15" fill="none" stroke="#ffa25c" stroke-width="2"/>
      ${star(23, 27, 9)}
    </g>`;
  const globe = `
    ${stars(28, 220, 160)}
    <path d="M87 146h52M113 146v-14M82 12a64 64 0 0 0 62 112" stroke="#ffc47d" stroke-width="8" fill="none"/>
    <g transform="translate(113 68) rotate(-27)">
      <circle r="53" fill="#479ec0"/>
      <path d="M-51-12Q-43-45-13-51L-4-33-17-23-9-8-30-7-40 5ZM-25 0l29 9 7 9-20 33-12-24ZM5-29l23-15 22 29-20 9-10 26-13-7-4-21 13-9Z" fill="#aad990"/>
      <g stroke="#dbfbdf" opacity=".64" fill="none" stroke-width="1.5">
        <circle r="53"/><ellipse rx="25" ry="53"/><path d="M-53 0H53M0-53V53M-44-29Q0-15 44-29M-44 29Q0 15 44 29"/>
      </g>
    </g>`;
  const film = `
    ${star(27, 44, 5)}${star(178, 19, 7)}${star(194, 101, 4)}
    <g transform="translate(112 87) rotate(-9)">
      <rect x="-65" y="-24" width="130" height="84" rx="8" fill="#181e31"/>
      <path d="M-65-24H65v17H-65Z" fill="#ffb563"/>
      <g transform="rotate(-17 -65 -27)">
        <rect x="-65" y="-45" width="130" height="18" rx="3" fill="#fff1c2"/>
        ${repeat(4,i=>`<path d="M${i*30-46}-45h15l-12 18h-15Z" fill="#172030"/>`)}
      </g>
      ${repeat(4,i=>`<path d="M${i*30-58}-24h15l12 17h-15Z" fill="#172030"/>`)}
      <path fill="#ff8466" d="M-11 6l33 19-33 19Z"/>
    </g>`;
  const vinyl = `
    ${star(36, 52, 6)}${star(181, 118, 5)}
    <g transform="translate(108 80) rotate(-16)">
      <circle r="67" fill="#18162a" stroke="#c880a5" stroke-width="2"/>
      ${repeat(7, i => `<circle r="${32 + i * 5}" stroke="#61517e" fill="none"/>`)}
      <path d="M0 0L-19-63Q0-69 20-62L0 0L19 62Q0 69-20 62Z" fill="#ceacd8" opacity=".29"/>
      <circle r="27" fill="#ff8860"/><circle r="21" fill="none" stroke="#ffe1a3" stroke-width="2"/>
      <circle r="6" fill="#271933"/>
    </g>
    <path d="M161 45v-24l32-8v23" stroke="#ffd783" stroke-width="5" fill="none"/>
    <g fill="#ffd783"><ellipse cx="155" cy="45" rx="9" ry="7"/><ellipse cx="187" cy="36" rx="9" ry="7"/></g>`;
  const tv = `
    ${star(29, 65, 5)}${star(174, 27, 6)}
    <g transform="rotate(6 112 85)">
      <path d="M107 43L79 13m28 30 32-39M61 123l-8 18m103-18 8 18" stroke="#f7cf88" stroke-width="6"/>
      <rect x="36" y="39" width="148" height="94" rx="14" fill="#bf613f"/>
      <rect x="36" y="35" width="148" height="92" rx="14" fill="#ffa663"/>
      <rect x="44" y="43" width="103" height="76" rx="12" fill="#102b36"/>
      <path d="M55 55Q95 48 136 55Q142 81 136 107Q95 114 55 107Q49 81 55 55Z" fill="#83d9ca"/>
      <path d="M60 60l52-4-48 37Z" fill="#caf1d1" opacity=".7"/>
      ${repeat(2,i=>`<circle cx="165" cy="${59+i*24}" r="10" fill="#203143"/><path d="M160 ${64+i*24}l10-10" stroke="#ffd697" stroke-width="4"/>`)}
      ${repeat(4,i=>`<path d="M154 ${100+i*5}h21" stroke="#834335" stroke-width="2"/>`)}
    </g>`;
  const temple = `
    <circle cx="123" cy="77" r="68" fill="#e78a50"/>
    <path d="M22 121L68 82l35 29 29-1 55-28 31 45v33H22Z" fill="#9d4637"/>
    <path d="M44 59L112 21l68 38Z" fill="#ffdfa4"/>
    <path d="M65 54l47-25 47 25Z" fill="#b95c42"/>
    ${star(112, 43, 8)}
    <path d="M48 59h128v8H48zM48 126h128v7H48zM40 133h144v8H40z" fill="#ffbd78"/>
    ${repeat(5,i=>`<g transform="translate(${54+i*25} 67)"><path d="M0 0h16v59H0z" fill="#ffda95"/><path d="M10 0h6v59h-6z" fill="#cf794d"/><path d="M-2 0h20v5H-2zM-2 54h20v5H-2z" fill="#fff0ba"/></g>`)}
    <path d="M29 141h167v7H29z" fill="#773d34"/>`;
  const icons = {
    clock: '<path d="M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v5l3 2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>',
    arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    calendar:
      '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18m-13 5h.5m3.5 0h.5m3.5 0h.5"/>',
    flame:
      '<path d="M12 2q2 5-4 10l-2-4Q-2 22 12 22q12-1 7-13l-2 3q1-6-5-10Z"/><path d="M12 14q-6 7 0 8 5-1 0-8Z"/>',
    link: '<path d="M6 18 18 6M6 6h12v12"/>',
    shards:
      '<path d="m12 2 1 5q.5 3 4 4l5 1-5 1q-3 .5-4 4l-1 5-1-5q-.5-3-4-4l-5-1 5-1q3-.5 4-4z"/>',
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
  const icon = (key, size = 20) =>
    `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">${icons[key]}</svg>`;

  return {
    icon,
    landscape,
    jungle,
    topic: (i) => svg('0 0 220 160', [planet, tiger, taj, harp, atom, probe, scroll, globe, film, vinyl, tv, temple, mixed, wiki][i], 'topic-art'),
    cup: svg('0 0 220 160', cup, 'cup'),
  };
})();
