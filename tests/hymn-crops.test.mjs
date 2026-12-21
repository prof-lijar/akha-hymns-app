import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { songs } from '../docs/read/songbook.mjs';
import { hymnCrops } from '../docs/read/hymn-crops.mjs';

test('all and only the real scores have specific bounds, in the right original volume',()=>{
  assert.equal(songs.length,302);
  assert.equal(Object.keys(hymnCrops).length,237);
  const used = new Map();
  for(const {number,score} of songs){
    const sections = hymnCrops[number];
    assert.equal(!!sections,!!score);
    if(!score)continue;
    assert.ok(sections.length>=1);
    assert.equal(sections[0][1],score.page);
    for(const [volume,page,x,y,w,h,sw,sh] of sections){
      assert.equal(volume,score.id);
      assert.ok(page>=1&&page<=score.pages);
      const png = readFileSync(new URL(`../docs/read/score/${volume}/${page}.png`, import.meta.url));
      assert.equal(sw,png.readUInt32BE(16));assert.equal(sh,png.readUInt32BE(20));
      assert.ok(w>0&&h>0&&x>=0&&y>=0&&x+w<=sw&&y+h<=sh);
      const key=[volume,page].join('/');
      for (const [tx,ty,tw,th] of used.get(key)??[]) {
        assert.ok(x>=tx+tw||tx>=x+w||y>=ty+th||ty>=y+h, `overlap at ${key} hymn ${number}`);
      }
      used.set(key,[...(used.get(key)??[]),[x,y,w,h]]);
    }
  }
});

test('same-column neighbors are isolated and both directions of continuation are retained',()=>{
  assert.equal(hymnCrops[1][0][1],hymnCrops[2][0][1]);
  assert.ok(hymnCrops[1][0][3]+hymnCrops[1][0][5]<=hymnCrops[2][0][3]);
  for(const hymn of [21,53,157,206,287,301]){
    assert.equal(hymnCrops[hymn].length,2);
    assert.ok(hymnCrops[hymn][0][2]<hymnCrops[hymn][1][2]);
  }
  assert.equal(hymnCrops[287][1][1],hymnCrops[288][0][1]);
  assert.ok(hymnCrops[287][1][3]+hymnCrops[287][1][5]<=hymnCrops[288][0][3]);
  assert.equal(hymnCrops[54][0][1],2);
  assert.equal(hymnCrops[222],undefined);
});
