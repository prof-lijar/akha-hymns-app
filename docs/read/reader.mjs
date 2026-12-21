import { hymnCrops } from './hymn-crops.mjs?v=1';
import { songs } from './songbook.mjs?v=source-2';
const el=id=>document.getElementById(id);
const canonical=s=>String(s).normalize('NFC').trim().toLowerCase().replace(/\s*[-‐‑]\s*/gu,'-').replace(/\s+/gu,' ');
const relaxed=s=>canonical(s).normalize('NFD').replace(/[\p{M}ˬˇˆꞈ{}\[\]]/gu,'');
const byNumber=new Map(songs.map(h=>[h.number,h]));const coverage=songs.filter(x=>x.score).length;
let active=null,page=1,zoom=1,filter='all',listY=0,route=false;
let recent=0;try{recent=Number(localStorage.getItem('akha-last-hymn')||0);}catch(_){}
let saved=new Set();try{saved=new Set(JSON.parse(localStorage.getItem('akha-web-saved')||'[]'));}catch(_){}
function matching(){const q=canonical(el('find').value);const exactNumber=q.match(/^#?0*(\d+)$/u);const flat=relaxed(q);return songs.map(s=>({s,r:!q?0:exactNumber?(s.number===Number(exactNumber[1])?0:9):canonical(s.title).startsWith(q)?0:canonical(s.title).includes(q)?1:flat&&relaxed(s.title).includes(flat)?2:9})).filter(({s,r})=>r<9&&(filter!=='available'||s.score)&&(filter!=='favorites'||saved.has(s.number))).sort((a,b)=>a.r-b.r||a.s.number-b.s.number).map(x=>x.s);}
function list(){const matches=matching(), rows=document.createDocumentFragment();const recentSong=byNumber.get(recent);el('resume').hidden=!recentSong||!!el('find').value||filter!=='all';if(recentSong)el('resume-title').textContent='#'+recentSong.number+' · '+recentSong.title;for(const h of matches){const li=document.createElement('li'),b=document.createElement('button'),n=document.createElement('strong'),title=document.createElement('span'),flag=document.createElement('span');b.className='row';b.type='button';n.textContent='#'+h.number;title.textContent=h.title;title.className='title';title.lang='ahk';flag.textContent=h.score?(saved.has(h.number)?'Saved':'›'):'Index only';b.append(n,title,flag);b.onclick=()=>open(h,'push');li.append(b);rows.append(li);}el('list').replaceChildren(rows);el('count').textContent=matches.length?matches.length+' '+(matches.length===1?'hymn':'hymns')+(el('find').value?' found':filter==='all'?' · '+coverage+' with original scores':''):'No matching hymns.';for(const id of ['all','available','favorites'])el(id).setAttribute('aria-pressed',String(id===filter));}
function browse(){active=null;el('reading').hidden=true;el('browse').hidden=false;el('back').hidden=true;list();window.scrollTo(0,listY);}
function saveState(){const yes=saved.has(active?.number);el('save').textContent=yes?'Saved':'Save';el('save').setAttribute('aria-pressed',String(yes));}
const parts=()=>hymnCrops[active?.number]??[];
function scale(){
  const crop=parts()[page-1];
  if(!crop)return;
  const [, , x,y,w,h,sw,sh]=crop;
  const box=el('viewport'),stage=el('viewstage'),img=el('page');
  const width=Math.round(Math.max(30,box.clientWidth)*zoom), ratio=width/w;
  stage.style.width=width+'px';stage.style.height=Math.ceil(h*ratio)+'px';
  Object.assign(img.style,{width:sw*ratio+'px',height:sh*ratio+'px',left:-x*ratio+'px',top:-y*ratio+'px'});
  el('fit').textContent=zoom===1?'Fit':Math.round(100*zoom)+'%';
  el('less').disabled=zoom<=1;el('more').disabled=zoom>=3;
}
function show(){
  const p=el('page'),sections=parts();
  const [volume,spread]=sections[page-1],path='score/'+volume+'/'+spread+'.png';
  el('pager').textContent='Part '+page+' of '+sections.length;
  el('parts').hidden=sections.length===1;
  el('prev').disabled=page===1;el('next').disabled=page===sections.length;
  const caption=page===1?'Original lyrics and music for hymn '+active.number+'.':'Continuation of hymn '+active.number+'.';
  p.alt=caption;
  el('renderNote').textContent='Opening hymn '+active.number+'…';p.hidden=true;
  p.onload=()=>{p.hidden=false;el('renderNote').textContent=caption;scale();};
  p.onerror=()=>{p.hidden=true;el('renderNote').textContent='The score could not load. Try opening the hymn again.';};
  p.src=path;
  if(p.complete&&p.naturalWidth)p.onload();
  el('viewport').scrollTo(0,0);scale();
}
function open(h,historyMode){if(historyMode==='push'){listY=scrollY;history.pushState({fromList:true},'','#hymn-'+h.number);route=true;}else if(historyMode==='replace')history.replaceState({fromList:route},'','#hymn-'+h.number);active=h;recent=h.number;try{localStorage.setItem('akha-last-hymn',String(recent));}catch(_){}page=1;zoom=1;el('browse').hidden=true;el('reading').hidden=false;el('back').hidden=false;el('songnum').textContent='HYMN '+h.number;el('songtitle').textContent=h.title;el('original').hidden=!parts().length;el('missing').hidden=!!parts().length;el('prevSong').disabled=!byNumber.has(h.number-1);el('nextSong').disabled=!byNumber.has(h.number+1);saveState();window.scrollTo(0,0);el('songtitle').focus({preventScroll:true});if(parts().length)show();}
function current(){const n=location.hash.match(/^#hymn-(\d+)$/);return n?byNumber.get(Number(n[1])):null;}
el('resume').onclick=()=>{const h=byNumber.get(recent);if(h)open(h,'push');};document.addEventListener('keydown',e=>{if(e.key==='/'&&!active&&document.activeElement!==el('find')&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();el('find').focus();}});el('find').oninput=list;for(const id of ['all','available','favorites'])el(id).onclick=()=>{filter=id;list();};el('back').onclick=()=>{if(route)history.back();else{history.replaceState(null,'',location.pathname);browse();}};window.addEventListener('popstate',()=>{route=!!history.state?.fromList;const s=current();s?open(s):browse();});
el('save').onclick=()=>{const n=active?.number;if(!n)return;saved.has(n)?saved.delete(n):saved.add(n);try{localStorage.setItem('akha-web-saved',JSON.stringify([...saved]));}catch(_){}saveState();};el('prev').onclick=()=>{if(page>1){page--;show();}};el('next').onclick=()=>{if(page<parts().length){page++;show();}};
el('prevSong').onclick=()=>open(byNumber.get(active.number-1),'replace');el('nextSong').onclick=()=>open(byNumber.get(active.number+1),'replace');el('less').onclick=()=>{zoom=Math.max(1,zoom-.5);scale();};el('more').onclick=()=>{zoom=Math.min(3,zoom+.5);scale();};el('fit').onclick=()=>{zoom=1;scale();el('viewport').scrollTo(0,0);};window.addEventListener('resize',()=>{if(parts().length)scale();});
list();if(current())open(current());
