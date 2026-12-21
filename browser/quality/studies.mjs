const studies = {
  '--antecedents': ['antecedents/', 'stage2i-final'],
  '--detection': ['detection/', 'stage2i'],
  '--actors': ['actors/', 'stage2h-final'],
  '--replacements': ['replacements/', 'stage2h'],
  '--identities': ['identities/', 'stage2g-final'],
  '--subjects': ['subjects/', 'stage2g'],
  '--relations': ['relations/', 'stage2f-final'],
  '--clauses': ['clauses/', 'stage2f'],
  '--specificity': ['specificity/', 'stage2e-final'],
  '--objects': ['objects/', 'stage2e-objects'],
  '--referents': ['referents/', 'stage2e'],
  '--history': ['history/', 'stage2d-history'],
  '--balance': ['balance/', 'stage2d-balance'],
  '--anchors': ['anchors/', 'stage2d'],
  '--variety': ['variety/', 'stage2c-variety'],
  '--subject': ['subject/', 'stage2c-subject'],
  '--context': ['context/', 'stage2c'],
  '--confirm': ['confirm/', 'stage2b-confirm'],
  '--clarity': ['clarity/', 'stage2b'],
  '--original': ['', 'stage2'],
};

export function studyPaths(flag = '--original') {
  const pair = studies[flag];
  if (!Array.isArray(pair)) throw Error('Unknown study: ' + flag);
  const [directory, key] = pair;
  return {
    reports: new URL(directory || './', import.meta.url),
    privateRoot: new URL('../../private/' + key + '/', import.meta.url),
  };
}

const stage2e = {
  crossLevel: true,
  baseline: '309b24ad609a8a7eec5f93c97b5540e564f9e83260d5b109abde85521f38b940',
  candidate: '928b9b9911ebe33c777d6c901a4a28c90b94c9de026db7bd2880cd3b93868348',
};
export const frozenStudies = {
  '--antecedents': {
    crossLevel: true,
    pages: 24,
    manifest: 'afe35fe913272df9c46699cdfb15587b6aa14112190f4c53629582e8b4e58fdc',
    baseline: '8c9e14348a946458fc706d59ff5158f3346f809b44192ef4ebe1629bef9bd1c7',
    candidate: '624300f51b5abe89e779f3b83c84c694823dbe7714ca7c798ff5bbbf05a9f0b6',
  },
  '--detection': {
    crossLevel: true,
    pages: 24,
    manifest: '7bf7cb1acbd66481bdd79ffbe56b8f4fb4e6e260bc98ae9502f16e9bd8eabfa2',
    baseline: '8c9e14348a946458fc706d59ff5158f3346f809b44192ef4ebe1629bef9bd1c7',
    candidate: '042c938a21e722ff7d07334e3da415a6807fc1a0b50491463a72ffa4ca8c4123',
  },
  '--actors': {
    crossLevel: true,
    pages: 24,
    manifest: 'c2ab994a1423708c316a68d22575d4c90b6ba10479d264c09db30c177d3087aa',
    baseline: '54516ae3d98985bf1b6faadb2221b26a9a87bb3a8af19fb48681934db254a935',
    candidate: '8c9e14348a946458fc706d59ff5158f3346f809b44192ef4ebe1629bef9bd1c7',
  },
  '--replacements': {
    crossLevel: true,
    pages: 24,
    manifest: 'ea59530167452d448d8eb3b194171049c5b8fd2c7d79303903cdd9166366533b',
    baseline: '54516ae3d98985bf1b6faadb2221b26a9a87bb3a8af19fb48681934db254a935',
    candidate: 'f1532041a80f3cf909799e4011c5c0d8fd4d0f1a838d35f4bcfa9a1473018528',
  },
  '--identities': {
    crossLevel: true,
    pages: 24,
    manifest: '4cdf64ffc213597795c48ef4d5033e03e3379d89926fcc278aad39ddd3730ae5',
    baseline: 'bced9ed2b780936123ab4316b3a2205560f20e8b037f5ff54318eb2a7bdd765f',
    candidate: '54516ae3d98985bf1b6faadb2221b26a9a87bb3a8af19fb48681934db254a935',
  },
  '--subjects': {
    crossLevel: true,
    pages: 24,
    manifest: '26efe51169604bc0ef232eb21239c9edf0557f1665e9813b624ea3f9d242eba2',
    baseline: 'bced9ed2b780936123ab4316b3a2205560f20e8b037f5ff54318eb2a7bdd765f',
    candidate: '458bb89e59a15a7f5c4044edff9cf07733d459a083d22535cd16ae4925c21fc6',
  },
  '--relations': {
    crossLevel: true,
    pages: 24,
    manifest: '7aae5d9f032e23910cbb14baaddc3b2facb09e9b41252be56e0880202b5c23fa',
    baseline: '317b82bff9edc77f53da9d87112efb6f8ad3c965f6b63b06426e727820b12f48',
    candidate: 'bced9ed2b780936123ab4316b3a2205560f20e8b037f5ff54318eb2a7bdd765f',
  },
  '--clauses': {
    pages: 24,
    crossLevel: true,
    manifest: 'f6698263db2fa1fcedbe82f9ac5227b59217d2b156e218afd487046cb7383d5d',
    baseline: '317b82bff9edc77f53da9d87112efb6f8ad3c965f6b63b06426e727820b12f48',
    candidate: 'db35b16b2e502f67c18d86fde6f802fc3aebcc9f7561639f0614a90cf7533597',
  },
  '--specificity': {
    ...stage2e,
    manifest: '8fe40dc33f7ab6f2241fa16899b6cacf746a5c6b1b60fa71415361eae1ff4fe8',
    candidate: '317b82bff9edc77f53da9d87112efb6f8ad3c965f6b63b06426e727820b12f48',
  },
  '--referents': {
    ...stage2e,
    manifest: 'f6a6a4d79519e1c3701586479e9926d7180120e322e4dc782b8bb15ce30caae9',
  },
  '--objects': {
    ...stage2e,
    manifest: 'ddfb44b312f7f29440eeaa1cba72ab1c62f3a16e6222cf07f7c192361d26c723',
  },
  '--anchors': {
    manifest: '05e1ebd9b95abc03c1664250a698e5841b86bf1e3c5dbd7ecad479da1beecb06',
    candidate: 'ce3b788a06783ccff3894f3de19e94634ed8183252c3ece427b66d2e09cdd059',
  },
  '--balance': {
    manifest: '68ac7c849b8e78f72535a7bbd1d1a507e5d4e8c0766a317960e4950c587d81fa',
    candidate: '96ce51763de1b732a6956dec9ed39d89221e716859e77577d4a38f83bea3140e',
  },
  '--history': {
    crossLevel: true,
    manifest: '9edeeac5b93f47bcee95a6d0a71727a2c242f7a44567bf8ef898e3a25647d446',
    candidate: '309b24ad609a8a7eec5f93c97b5540e564f9e83260d5b109abde85521f38b940',
  },
};

export function frozenScripts(study, edition) {
  return [
    'd7c8ac76079715e12b8be14beb92307afec34480e4fee4bfb11f8cddd8f98d3c',
    '8a969b83ce9c149aafa94f858ac0972df11267577f8875246023b3716fac7e60',
    edition === 'baseline'
      ? frozenStudies[study].baseline ?? '4c044c06a905253f9eacd192b04cd98dd1b2d91f301b22a192505f322d7406f6'
      : frozenStudies[study].candidate,
  ];
}
