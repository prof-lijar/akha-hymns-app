const test=require('node:test'),assert=require('node:assert/strict'),C=require('../web/catalog.js');
const a={number:12,title:'Aˬ Morning',blocks:[{kind:'verse',text:'Quiet hope\nNew day'}]},b={number:2,title:'Evening',blocks:[{kind:'verse',text:'Morning light'}]};
const p=songs=>C.parse({version:1,edition:'test',songs});
test('browse sorted, match typed hymn number exactly',()=>{const s=p([a,b]).songs;assert.deepEqual(C.search(s,'').map(x=>x.number),[2,12]);assert.deepEqual(C.search(s,'#002').map(x=>x.number),[2]);});
test('title outranks lyric, case and accent handling do not change display',()=>{const s=p([a,b]).songs;assert.deepEqual(C.search(s,'MORNING').map(x=>x.number),[12,2]);assert.equal(C.search(s,'a morning')[0].title,a.title);assert.equal(C.search(s,'quiet hope')[0].blocks[0].text,a.blocks[0].text);assert.deepEqual(C.search(s,'missing'),[]);});
test('reject malformed data and duplicate numbers',()=>{assert.throws(()=>p([a,a]));assert.throws(()=>p([{...a,blocks:[{kind:'html',text:'bad'}]}]));});
test('validates bundled score references and rejects paths',()=>{
  const score={id:'1-10',page:3,pages:5};
  assert.deepEqual(p([{...a,score}]).songs[0].score,score);
  assert.throws(()=>p([{...a,score:{...score,id:'../1-10'}}]));
  assert.throws(()=>p([{...a,score:{...score,page:6}}]));
});
