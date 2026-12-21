// Public-safe metrics only. No article text, prompts, answers or player data.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read = name => readFileSync(new URL(name, import.meta.url));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = read('manifest.json');
const pages = JSON.parse(manifest);
const lines = read('editorial.csv').toString().trim().split('\n').slice(1);
const judgments = new Map(lines.map(line=>{
  const [,quoted,simple,values] = line.match(/^(?:"([^"]+)"|([^,]+)),(.*)$/);
  return [quoted || simple,values.split(',').slice(0,6)];
}));
assert.equal(judgments.size, pages.length);
for (const split of ['dev','holdout']){
  for (const edition of ['baseline','candidate']){
    const report=JSON.parse(read('results/'+edition+'-'+split+'.json'));
    assert.equal(report.manifest,hash(manifest));
    assert.equal(report.split,split);
    assert.equal(report.edition,edition);
    const levels=['Easy','Medium','Hard'];
    const expected=pages.filter(p=>p.split===split).flatMap(p=>levels.map(l=>[p.title,l]));
    assert.deepEqual(report.games.map(g=>[g.title,g.level]),expected);
    const flags=[];
    for(const game of report.games){
      const code=judgments.get(game.title)[levels.indexOf(game.level)+(edition==='baseline'?0:3)];
      if(game.status==='refused'){assert.equal(code,'NA');continue}
      assert.equal(game.status,'played');
      assert.equal(game.count,5);
      assert.match(code,/^(?:-|[ACRS]+)$/);
      flags.push(code);
    }
    console.log(split,edition,'assistant sample',flags.length,'any',flags.filter(c=>c!=='-').length,
      ...[...'ACRS'].map(flag=>flag+':'+flags.filter(c=>c.includes(flag)).length));
    for(const level of [...levels,'all']){
      const rows=report.games.filter(r=>level==='all'||r.level===level);
      const sum=k=>rows.reduce((v,r)=>v+r[k],0);
      console.log(level,rows.filter(r=>r.status==='played').length+'/'+rows.length,
        ...['count','ambiguous','dense','long','weak','near','reuse','exposed','canonicalMiss','extraAccepted','signAccepted','signed','isoMiss','dates','compactMiss','grouped'].map(k=>k+':'+sum(k)),
        'mean:'+(sum('chars')/sum('count')).toFixed(2),'max:'+Math.max(...rows.map(r=>r.max)));
    }
  }
}
