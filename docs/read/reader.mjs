const el = id => document.getElementById(id);
const normal = s => String(s).normalize('NFC').trim().toLowerCase().replace(/\s+/gu, ' ');
const loose = s => normal(s).normalize('NFD').replace(/[\p{M}ˬˇˆꞈ{}\[\]]/gu, '');
const url = p => new URL(p, import.meta.url).href;
const maximum = 30 * 1024 * 1024;
let files = new Map(), songs = [], chosen = null, book = null, page = 1, zoom = 1, mode = 'all', scrollBefore = 0, render = null, version = 0, activeDoc = null, pdfApi = null;
let favorites = new Set();
try { favorites = new Set(JSON.parse(localStorage.getItem('akha-web-saved') || '[]')); } catch (_) {}
async function pdf() {
  if (pdfApi) return pdfApi;
  const a = await import('./vendor/pdf.min.mjs');
  a.GlobalWorkerOptions.workerSrc = url('./vendor/pdf.worker.min.mjs');
  pdfApi = a; return a;
}
const pdfJobs=new WeakMap();
async function closePDF(doc){try{await pdfJobs.get(doc)?.destroy();}catch(_){} pdfJobs.delete(doc);}
async function openPDF(bytes) {
  const a = await pdf();
  const job = a.getDocument({data:bytes.slice(), isEvalSupported:false, enableXfa:false, useWasm:true, cMapPacked:true, cMapUrl:url('./vendor/cmaps/'), standardFontDataUrl:url('./vendor/standard_fonts/'), wasmUrl:url('./vendor/wasm/')});
  try { const doc=await job.promise; pdfJobs.set(doc,job); return doc; } catch (e) { await job.destroy().catch(()=>{}); throw e; }
}
function status(msg){ el('status').textContent = msg; }
async function indexTitles(bytes) {
  const doc = await openPDF(bytes), entries = new Map();
  try {
    for(let n=1;n<=doc.numPages;n++){
      const p = await doc.getPage(n), t = await p.getTextContent();
      const lines=[];
      for(const i of t.items){if(!i.str?.trim())continue; const x=i.transform[4], y=i.transform[5];
        let row=lines.find(a=>Math.abs(a.y-y)<2.6);
        if(!row){row={y,parts:[]};lines.push(row);} row.parts.push({x,s:i.str.trim()});}
      for(const row of lines){const s=row.parts.sort((a,b)=>a.x-b.x).map(x=>x.s).join(' ');const a=s.match(/^(\d{1,3})\s+(.+?)$/u); if(a){const id=Number(a[1]);if(id>0&&id<=500&&!entries.has(id))entries.set(id,a[2]);}}
      p.cleanup();
    }
  } finally { await closePDF(doc); }
  if(!entries.size) throw Error('The ZIP index doesn’t contain readable song titles.');
  return entries;
}
async function ingest(blob, persist) {
  if(blob.size>maximum) throw Error('Choose a hymn ZIP smaller than 30 MB.');
  const { unzipSync } = await import('./vendor/fflate.mjs');
  let inflated=0, count=0;
  const raw=unzipSync(new Uint8Array(await blob.arrayBuffer()),{filter(meta){
    const name=meta.name.split('/').pop();
    if(!/^(?:Hymns Index|[1-9]\d{0,2}-[1-9]\d{0,2}(?: \(1\))?)\.pdf$/i.test(name))return false;
    inflated+=meta.originalSize; count++; if(inflated>80*1024*1024||count>175)throw Error('The hymn archive expands beyond its size limit.'); return true;
  }});
  const scores=new Map(), volumes=new Map();let index=null;
  for(const [filepath,bytes] of Object.entries(raw)){
    const name=filepath.split('/').pop();
    if(/^hymns index\.pdf$/i.test(name)){index=bytes;continue;}
    const m=name.match(/^(\d+)-(\d+)( \(1\))?\.pdf$/i); if(!m)continue;
    const first=Number(m[1]), last=Number(m[2]); if(first<1||last<first||last>500)continue;
    const key=first+'-'+last; if(volumes.has(key)&&m[3])continue;
    volumes.set(key,{first,last,bytes});
  }
  if(!index||!volumes.size)throw Error('This ZIP needs Hymns Index.pdf and the numbered score PDFs.');
  const titles=await indexTitles(index);
  for(const [id, volume] of volumes){for(let n=volume.first;n<=volume.last;n++)if(!scores.has(n))scores.set(n,{id,page:Math.floor((n-volume.first)/2)+1});}
  const ids=[...new Set([...titles.keys(),...scores.keys()])].sort((a,b)=>a-b);
  const nextSongs=ids.map(n=>({n,title:titles.get(n)||'Hymn '+n,score:scores.get(n)||null}));
  version++; if(render)render.cancel(); const before=activeDoc; activeDoc=null;if(before)await closePDF(before.doc);
  files=volumes; songs=nextSongs; book=blob.name||'Akha hymnbook'; chosen=null;
  mode='all'; el('find').value=''; history.replaceState(null,'',location.pathname); showBrowse();
  const ready=nextSongs.filter(s=>s.score).length;
  if(persist){try{await db('save',blob);status(ready+' original scores opened. This book is saved only in this browser.');}catch(_){status(ready+' original scores opened. This browser could not keep the ZIP for next time.');}}
  else status('');
}
function db(action, blob){return new Promise((resolve,reject)=>{const open=indexedDB.open('akha-hymns-local',1);open.onupgradeneeded=()=>open.result.createObjectStore('archive');open.onerror=()=>reject(open.error);open.onsuccess=()=>{const d=open.result;const t=d.transaction('archive',action==='load'?'readonly':'readwrite');const store=t.objectStore('archive');const r=action==='save'?store.put(blob,'book'):action==='clear'?store.delete('book'):store.get('book');t.oncomplete=()=>{d.close();resolve(r.result);};t.onerror=()=>{d.close();reject(t.error);};t.onabort=t.onerror;};});}
function matching(){const raw=normal(el('find').value), n=raw.match(/^#?0*(\d+)$/u), flat=loose(raw);return songs.map(s=>({s,r:!raw?0:n?(s.n===Number(n[1])?0:99):normal(s.title).startsWith(raw)?0:normal(s.title).includes(raw)?1:flat&&loose(s.title).includes(flat)?2:99})).filter(({s,r})=>r<99&&(mode!=='available'||s.score)&&(mode!=='favorites'||favorites.has(s.n))).sort((a,b)=>a.r-b.r||a.s.n-b.s.n).map(x=>x.s);}
function list(){const hits=matching();const f=document.createDocumentFragment();for(const h of hits){const li=document.createElement('li'), b=document.createElement('button'), number=document.createElement('strong'), title=document.createElement('span'), flag=document.createElement('span');b.type='button';b.className='row';number.textContent='#'+h.n;title.textContent=h.title;title.lang='ahk';title.className='title';flag.textContent=h.score?(favorites.has(h.n)?'Saved':'›'):'Index only'; b.append(number,title,flag);b.onclick=()=>showSong(h,true);li.append(b);f.append(li);}el('list').replaceChildren(f);el('count').textContent=hits.length?(hits.length+' '+(hits.length===1?'hymn':'hymns')+(el('find').value?' found':' · '+songs.filter(x=>x.score).length+' with original scores')):'No matching hymns.';for(const n of ['all','available','favorites'])el(n).setAttribute('aria-pressed',String(mode===n));}
function showBrowse(){version++; if(render)render.cancel();chosen=null;el('empty').hidden=!!book;el('browse').hidden=!book;el('reading').hidden=true;el('back').hidden=true;el('importHeader').hidden=!book;el('forget').hidden=!book;if(book)list();}
function mark(){const yes=chosen&&favorites.has(chosen.n);el('save').textContent=yes?'Saved':'Save';el('save').setAttribute('aria-pressed',String(!!yes));}
function showSong(s,push){if(push){scrollBefore=scrollY;history.pushState({hymn:s.n},'','#hymn-'+s.n);}chosen=s;page=s.score?.page||1;zoom=1;el('browse').hidden=true;el('reading').hidden=false;el('back').hidden=false;el('importHeader').hidden=true;el('songnum').textContent='HYMN '+s.n;el('songtitle').textContent=s.title;el('original').hidden=!s.score;el('missing').hidden=!!s.score;mark();window.scrollTo(0,0);el('songtitle').focus({preventScroll:true});if(s.score)draw();}
function scale(){const canvas=el('page'), box=el('viewport');if(canvas.width)canvas.style.width=Math.round(box.clientWidth*zoom)+'px';el('fit').textContent=zoom===1?'Fit':Math.round(zoom*100)+'%';el('less').disabled=zoom<=1;el('more').disabled=zoom>=3;}
async function draw(){const mine=++version, id=chosen?.score?.id; if(!id)return; if(render)render.cancel();el('page').hidden=true;el('renderNote').textContent='Opening the original score…';el('pager').textContent='';el('prev').disabled=true;el('next').disabled=true;
 try{
  if(activeDoc?.id!==id){const next=await openPDF(files.get(id).bytes);if(mine!==version){await closePDF(next);return;}const old=activeDoc;activeDoc={id,doc:next};if(old)await closePDF(old.doc);}
  if(mine!==version)return;
  const d=activeDoc.doc;page=Math.min(d.numPages,Math.max(1,page));const p=await d.getPage(page);if(mine!==version)return;
  const original=p.getViewport({scale:1}); const view=p.getViewport({scale:2100/Math.max(original.width,original.height)});const canvas=document.createElement('canvas');canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height);
  const task=p.render({canvas,canvasContext:canvas.getContext('2d'),viewport:view,background:'#ffffff'});render=task;await task.promise;if(mine!==version)return;
  const dest=el('page');dest.width=canvas.width;dest.height=canvas.height;dest.getContext('2d').drawImage(canvas,0,0);dest.hidden=false;el('pager').textContent=page+' / '+d.numPages;el('prev').disabled=page===1;el('next').disabled=page===d.numPages;el('renderNote').textContent='Original score and lyrics. Zoom to read; some spreads show more than one hymn.';scale();el('viewport').scrollTo(0,0);p.cleanup();
 }catch(e){if(mine===version&&e.name!=='RenderingCancelledException'){el('renderNote').textContent='This score couldn’t be displayed. Reopen the hymn to try again.';}}finally{if(mine===version)render=null;}}
for(const id of ['importStart','importHeader'])el(id).onclick=()=>el('file').click();
el('file').onchange=async()=>{const file=el('file').files[0];el('file').value='';if(!file)return;el('importStart').disabled=true;el('importHeader').disabled=true;status('Opening your ZIP locally…');try{await ingest(file,true);}catch(e){status(e.message||'Couldn’t open this ZIP.');}finally{el('importStart').disabled=false;el('importHeader').disabled=false;}};
el('find').oninput=list;for(const id of ['all','available','favorites'])el(id).onclick=()=>{mode=id;list();};
el('save').onclick=()=>{if(!chosen)return;const id=chosen.n;favorites.has(id)?favorites.delete(id):favorites.add(id);try{localStorage.setItem('akha-web-saved',JSON.stringify([...favorites]));}catch(_){}mark();};
el('back').onclick=()=>history.back();window.addEventListener('popstate',e=>{const song=songs.find(x=>x.n===e.state?.hymn);if(song)showSong(song,false);else{showBrowse();window.scrollTo(0,scrollBefore);}});
el('prev').onclick=()=>{page--;draw();};el('next').onclick=()=>{page++;draw();};el('more').onclick=()=>{zoom=Math.min(3,zoom+.5);scale();};el('less').onclick=()=>{zoom=Math.max(1,zoom-.5);scale();};el('fit').onclick=()=>{zoom=1;scale();el('viewport').scrollTo(0,0);};window.addEventListener('resize',()=>{if(chosen?.score)scale();});
el('forget').onclick=async()=>{if(!window.confirm('Remove the hymn ZIP stored in this browser? Your original file won’t be changed.'))return;try{await db('clear');}catch(_){status('This browser couldn’t clear the stored copy.');return;}version++;if(render)render.cancel();const old=activeDoc;activeDoc=null;if(old)await closePDF(old.doc);files=new Map();songs=[];book=null;history.replaceState(null,'',location.pathname);showBrowse();status('The stored copy was removed.');};
try{const cached=await db('load');if(cached){status('Opening your saved hymnbook…');await ingest(cached,false);}}catch(_){status('The saved hymnbook couldn’t be reopened. Choose the ZIP again.');}
