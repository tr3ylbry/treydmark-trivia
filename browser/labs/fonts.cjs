// Local review only: resolve bundled Geist fonts without requesting Google Fonts.
const path = require('node:path');
module.exports = new Proxy({}, {
  get(_, url) {
    if (typeof url !== 'string' || !url.includes('family=Geist')) return undefined;
    const mono = url.includes('Geist+Mono');
    const filename = mono ? 'geist-mono-latin.woff2' : 'geist-latin.woff2';
    const font = path.resolve('node_modules/next/dist/next-devtools/server/font', filename);
    return "/* latin */\n@font-face {\nfont-family: '" + (mono ? 'Geist Mono' : 'Geist') +
      "';\nfont-style: normal;\nfont-weight: 100 900;\nsrc: url(" + font + ") format('woff2');\n}";
  },
});
