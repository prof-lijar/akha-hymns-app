'use strict';
const Catalog = (() => {
  const exact = s => String(s).normalize('NFC').toLowerCase().replace(/\s+/gu,' ').trim();
  const relaxed = s => exact(s).normalize('NFD').replace(/[\p{M}ˬˇˆꞈ{}\[\]]/gu,'');
  function parse(raw){
    if(raw?.version!==1 || typeof raw.edition!=='string' || !Array.isArray(raw.songs) || !raw.songs.length || raw.songs.length>5000) throw Error('Choose a version 1 hymn catalog.');
    const seen=new Set();
    const songs=raw.songs.map(s=>{
      if(!Number.isSafeInteger(s?.number)||s.number<1||seen.has(s.number)||typeof s.title!=='string'||!s.title.trim()||s.title.length>400||!Array.isArray(s.blocks)||s.blocks.length>100) throw Error('The catalog has an invalid or duplicate hymn.');
      seen.add(s.number);
      const blocks=s.blocks.map(b=>{if(typeof b?.text!=='string'||!b.text.trim()||b.text.length>16000||!['verse','chorus','lyrics'].includes(b.kind)) throw Error('The catalog has an invalid lyric block.');return {kind:b.kind,text:b.text};});
      const q=s.score;
      if(q!=null && (!/^[1-9][0-9]{0,2}-[1-9][0-9]{0,2}$/u.test(q.id)||!Number.isInteger(q.page)||!Number.isInteger(q.pages)||q.page<1||q.pages>99||q.page>q.pages))throw Error('The catalog has an invalid score reference.');
      return {number:s.number,title:s.title,blocks,score:q?{id:q.id,page:q.page,pages:q.pages}:null,lyrics:blocks.map(b=>b.text).join(' ')};
    }).sort((a,b)=>a.number-b.number);
    return {edition:raw.edition,songs};
  }
  function search(songs,q){const x=exact(q);if(!x)return songs;const n=x.match(/^#?0*([1-9][0-9]*)$/u);if(n)return songs.filter(s=>s.number===Number(n[1]));const r=relaxed(x);return songs.map(s=>({s,rank:exact(s.title).startsWith(x)?0:exact(s.title).includes(x)?1:exact(s.lyrics).includes(x)?2:r&&relaxed(s.title).includes(r)?3:r&&relaxed(s.lyrics).includes(r)?4:99})).filter(x=>x.rank<99).sort((a,b)=>a.rank-b.rank||a.s.number-b.s.number).map(x=>x.s);}
  return {parse,search};
})();
if(typeof module!=='undefined')module.exports=Catalog;
