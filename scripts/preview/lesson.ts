// Renders one or more compiled lessons as a standalone, screen-by-screen HTML page
// (same look and behavior as the in-app LessonView) for reviewing content.
// Usage: npx tsx scripts/preview/lesson.ts out.html g01.1 [w01d1s …] [--draft content/drafts/w02] [--words 1:1]
import { writeFileSync } from 'node:fs';

import type { Lesson, Word } from '../../src/content/types';
import { compile } from '../content/build';

const args = process.argv.slice(2);
const drafts = args.flatMap((a, i) => (a === '--draft' ? [args[i + 1]] : []));
const wordsArg = args.flatMap((a, i) => (a === '--words' ? [args[i + 1]] : []))[0];
const rest = args.filter((a, i) => !a.startsWith('--') && !['--draft', '--words'].includes(args[i - 1]));
const [out, ...ids] = rest;
if (!out || !ids.length) {
  console.error('usage: lesson.ts out.html <lessonId…> [--draft dir] [--words week:day]');
  process.exit(1);
}

const { weeks, words } = compile(drafts);
const lessons: Lesson[] = [];
for (const w of weeks)
  for (const d of w.days) for (const l of [d.grammar.part.lesson, d.strategy, d.output.lesson]) if (ids.includes(l.id)) lessons.push(l);
lessons.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
if (lessons.length !== ids.length) {
  console.error('not found:', ids.filter((id) => !lessons.some((l) => l.id === id)).join(', '));
  process.exit(1);
}
let vocab: { context: unknown; words: Word[] } | null = null;
if (wordsArg) {
  const [wk, dy] = wordsArg.split(':').map(Number);
  const day = weeks.find((w) => w.week === wk)?.days[dy - 1];
  if (day) vocab = { context: day.context, words: words.filter((x) => x.week === wk && x.day === dy) };
}

const data = JSON.stringify({ lessons, vocab }).replace(/</g, '\\u003c');
const title = lessons[0].title.length > 40 ? 'Örnek Ders' : lessons[0].title;

const html = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="claude:viewport-fit-sides" content="cover">
<title>${title.replace(/</g, '&lt;')}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&display=swap" rel="stylesheet">
<style>
:root{--bg:#FFFFFF;--surface:#F7F7F5;--surface-alt:#EFEFEC;--text:#1F1E1C;--muted:#6F6E69;--border:#E6E5E1;--primary:#4F46E5;--primary-soft:#EEEDFD;--on-primary:#FFFFFF;--success:#15A34A;--success-soft:#E3F8EA;--danger:#DC2626;--danger-soft:#FDECEC;--warning:#B45309;--warning-soft:#FEF3E2;--gold-soft:#FEF0B8;}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--bg:#141414;--surface:#1E1E1E;--surface-alt:#282828;--text:#ECECEA;--muted:#A09F9A;--border:#2F2F2F;--primary:#8B85FF;--primary-soft:#26244A;--on-primary:#141414;--success:#4ADE80;--success-soft:#143021;--danger:#F87171;--danger-soft:#3A1A1A;--warning:#FBBF24;--warning-soft:#33280F;--gold-soft:#4A3C10;}}
:root[data-theme="dark"]{--bg:#141414;--surface:#1E1E1E;--surface-alt:#282828;--text:#ECECEA;--muted:#A09F9A;--border:#2F2F2F;--primary:#8B85FF;--primary-soft:#26244A;--on-primary:#141414;--success:#4ADE80;--success-soft:#143021;--danger:#F87171;--danger-soft:#3A1A1A;--warning:#FBBF24;--warning-soft:#33280F;--gold-soft:#4A3C10;}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--text);font-family:Inter,system-ui,sans-serif;font-size:16px;line-height:1.55;-webkit-text-size-adjust:100%}
.wrap{max-width:640px;margin:0 auto;padding:0 max(16px,env(safe-area-inset-right)) 120px max(16px,env(safe-area-inset-left))}
header{position:sticky;top:0;z-index:5;background:var(--bg);padding:10px 0 8px;border-bottom:1px solid var(--border)}
.row{display:flex;align-items:center;gap:8px}.grow{flex:1;min-width:0}
.cap{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tabs{display:flex;gap:6px;overflow-x:auto;padding:4px 0 8px}.tab{border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:999px;padding:5px 12px;font:600 13px Inter,sans-serif;cursor:pointer;white-space:nowrap}.tab.on{background:var(--primary);color:var(--on-primary);border-color:var(--primary)}
.ib{border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;height:34px;min-width:34px;padding:0 10px;font:600 13px Inter,sans-serif;cursor:pointer}
.bar{height:6px;background:var(--surface-alt);border-radius:99px;margin:8px 0 4px;overflow:hidden}.bar>i{display:block;height:100%;background:var(--primary);border-radius:99px;transition:width .2s}
.kick{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--primary);margin:18px 0 2px}
h1{font-size:26px;line-height:1.2;margin:4px 0 10px;font-weight:800}h3{font-size:17px;margin:18px 0 4px;font-weight:700}h4{font-size:16px;margin:12px 0 2px}
p{margin:6px 0}.ex{display:flex;gap:8px;align-items:flex-start;background:var(--primary-soft);border-radius:12px;padding:10px 12px;margin:6px 0}
.ex .t{flex:1;min-width:0}.ex .en{font-weight:600}.ex .tr{color:var(--muted);font-size:14px}
.spk{flex:none;width:32px;height:32px;border-radius:50%;border:0;background:var(--bg);color:var(--primary);cursor:pointer;font-size:14px}
.v{border-radius:12px;padding:9px 12px;margin:4px 0;display:flex;gap:8px}.v.bad{background:var(--danger-soft)}.v.good{background:var(--success-soft)}
.v .s{font-weight:700}.v.bad .s,.v.bad .i{color:var(--danger)}.v.good .s,.v.good .i{color:var(--success)}.v .w{font-size:14px}
.call{border-left:4px solid var(--primary);background:var(--surface-alt);border-radius:12px;padding:10px 12px;margin:8px 0;font-size:14px}.call.warn{border-color:var(--warning);background:var(--warning-soft)}.call b.h{display:block;font-size:13px;color:var(--primary)}.call.warn b.h{color:var(--warning)}
.tw{overflow-x:auto;margin:8px 0;border:1px solid var(--border);border-radius:12px}table{border-collapse:collapse;width:100%;font-size:14px}td{padding:8px 10px;border-top:1px solid var(--border);vertical-align:top}tr:first-child td{border-top:0;background:var(--surface-alt);font-weight:600;color:var(--muted);font-size:13px}td+td{border-left:1px solid var(--border)}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.chip{background:var(--surface-alt);border-radius:999px;padding:4px 11px;font-size:14px;font-weight:600}
mark{background:var(--gold-soft);color:var(--text);font-weight:700;border-radius:3px;padding:0 2px}
.nh{display:flex;gap:8px;align-items:center;margin:18px 0 2px}.nh span{width:26px;height:26px;border-radius:8px;background:var(--primary);color:var(--on-primary);font-weight:800;font-size:14px;display:grid;place-items:center;flex:none}.nh b{font-size:17px}
ul{margin:4px 0;padding-left:20px}li{margin:3px 0}
.check{border:2px dashed var(--primary);border-radius:16px;padding:6px 16px 12px;margin:10px 0}.q{padding:12px 0;border-top:1px solid var(--border)}.q:first-of-type{border-top:0}
.qn{font-size:13px;color:var(--muted);font-weight:600}.qt{font-weight:600;margin:4px 0 8px}.opts{display:flex;flex-direction:column;gap:6px}
.opt{border:1.5px solid var(--border);background:var(--bg);color:var(--text);border-radius:12px;padding:9px 12px;font:600 15px Inter,sans-serif;cursor:pointer;text-align:left}.opt.r{border-color:var(--success);background:var(--success-soft);color:var(--success)}.opt.w{border-color:var(--danger);background:var(--danger-soft);color:var(--danger)}
.gi{display:flex;gap:6px}.gi input{flex:1;min-width:0;border:1.5px solid var(--border);border-radius:12px;padding:9px 12px;font:15px Inter,sans-serif;background:var(--bg);color:var(--text)}
.fb{margin-top:8px;font-size:14px;border-radius:12px;padding:9px 12px}.fb.ok{background:var(--success-soft)}.fb.no{background:var(--danger-soft)}.fb a{color:var(--primary);font-weight:700;cursor:pointer;text-decoration:underline;display:block;margin-top:4px}
.sum{background:var(--primary-soft);border-radius:20px;padding:14px 18px}
.btn{border:0;border-radius:14px;padding:12px 18px;font:700 15px Inter,sans-serif;cursor:pointer;flex:1}.btn.p{background:var(--primary);color:var(--on-primary)}.btn.s{background:var(--surface-alt);color:var(--text)}.btn.g{background:var(--success);color:#fff}.btn:disabled{opacity:.4;cursor:default}
nav{position:fixed;left:0;right:0;bottom:0;background:var(--bg);border-top:1px solid var(--border);padding:10px max(16px,env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));z-index:6}nav .in{max-width:640px;margin:0 auto;display:flex;gap:10px}
.toc{display:none;position:fixed;inset:0;background:rgba(10,12,30,.45);z-index:10;padding:60px 16px}.toc.on{display:block}.toc .pn{max-width:520px;margin:0 auto;background:var(--bg);border-radius:18px;padding:8px;max-height:75vh;overflow:auto}.toc button{display:flex;width:100%;gap:10px;text-align:left;border:0;background:none;color:var(--text);padding:10px 12px;border-radius:10px;font:500 15px Inter,sans-serif;cursor:pointer}.toc button.cur{background:var(--primary-soft);font-weight:700}.toc button span{color:var(--muted);width:22px;flex:none}
.toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:var(--text);color:var(--bg);padding:10px 16px;border-radius:12px;font-weight:600;font-size:14px;opacity:0;transition:opacity .2s;pointer-events:none;z-index:20;max-width:90vw;text-align:center}.toast.on{opacity:1}
.bubble{border-radius:16px;padding:10px 12px;margin:6px 0;max-width:88%;background:var(--surface)}.bubble.r{margin-left:auto;background:var(--surface-alt)}.bubble .who{font-size:12px;color:var(--primary);font-weight:600}
.wc{border:1px solid var(--border);border-radius:16px;padding:12px 14px;margin:10px 0}.wc .hd{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.wc .hd b{font-size:20px}.wc .ipa{color:var(--primary);font-size:14px}.wc .pos{color:var(--muted);font-size:13px}.wc .lb{font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin-top:8px}
</style>
</head>
<body>
<div class="wrap">
<header>
  <div class="tabs" id="tabs"></div>
  <div class="row"><div class="grow cap" id="lt"></div><button class="ib" id="tocB" aria-label="İçindekiler">☰</button><button class="ib" id="thB" aria-label="Tema">◐</button></div>
  <div class="bar"><i id="bf"></i></div>
  <div class="row"><div class="grow cap" id="sn"></div><div class="cap" id="pn"></div></div>
</header>
<main id="main"></main>
</div>
<nav><div class="in"><button class="btn s" id="prev">← Geri</button><button class="btn p" id="next">İleri →</button></div></nav>
<div class="toc" id="toc"><div class="pn" id="tocP"></div></div>
<div class="toast" id="toast"></div>
<script>
const DATA = ${data};
const KIND = {grammar:'Gramer dersi',strategy:'Strateji dersi',writing:'Yazma dersi',speaking:'Konuşma & telaffuz',vocab:'Kelime dersi'};
const esc = (s) => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const inline = (s) => esc(s).replace(/\\*\\*([^*]+)\\*\\*/g,'<b>$1</b>').replace(/==([^=]+)==/g,'<mark>$1</mark>').replace(/\\*([^*\\s][^*]*)\\*/g,'<i>$1</i>');
const plain = (s) => s.replace(/\\*\\*|==|\\*/g,'');
const spk = (t, slow) => '<button class="spk" data-say="'+esc(plain(t)).replace(/"/g,'&quot;')+'"'+(slow?' data-rate="0.6" title="Yavaş"':' title="Dinle"')+'>'+(slow?'🐢':'🔊')+'</button>';
function md(src){
  const out=[];let tbl=[];
  const flush=()=>{if(!tbl.length)return;out.push('<div class="tw"><table>'+tbl.map(r=>'<tr>'+r.map(c=>'<td>'+inline(c)+'</td>').join('')+'</tr>').join('')+'</table></div>');tbl=[];};
  for(const raw of src.split('\\n')){const l=raw.trimEnd();let m;
    if(/^\\|.*\\|$/.test(l)){if(!/^[|\\s:-]+$/.test(l))tbl.push(l.slice(1,-1).split('|').map(x=>x.trim()));continue;}
    flush();
    if(!l.trim()){out.push('<div style="height:6px"></div>');}
    else if((m=/^## (\\d+)\\. (.+)$/.exec(l)))out.push('<div class="nh"><span>'+m[1]+'</span><b>'+inline(m[2])+'</b></div>');
    else if(l.startsWith('## '))out.push('<h3>'+inline(l.slice(3))+'</h3>');
    else if(l.startsWith('### '))out.push('<h4>'+inline(l.slice(4))+'</h4>');
    else if(l.startsWith('> ')){const [en,tr]=l.slice(2).split(' — ');out.push('<div class="ex"><div class="t"><div class="en">'+inline(en)+'</div>'+(tr?'<div class="tr">'+inline(tr)+'</div>':'')+'</div>'+spk(en)+spk(en,1)+'</div>');}
    else if(l.startsWith('✗ ')||l.startsWith('✓ ')){const ok=l[0]==='✓';const [s,w]=l.slice(2).split(' — ');out.push('<div class="v '+(ok?'good':'bad')+'"><span class="i">'+(ok?'✓':'✗')+'</span><div class="grow"><div class="s">'+inline(s)+'</div>'+(w?'<div class="w">'+inline(w)+'</div>':'')+'</div>'+(ok?spk(s):'')+'</div>');}
    else if(l.startsWith('!! '))out.push('<div class="call warn"><b class="h">⚠ Dikkat</b>'+inline(l.slice(3))+'</div>');
    else if(l.startsWith('?? '))out.push('<div class="call"><b class="h">💡 Öğretmen notu</b>'+inline(l.slice(3))+'</div>');
    else if(l.startsWith('~ '))out.push('<div class="chips">'+l.slice(2).split(';').map(x=>x.trim()).filter(Boolean).map(x=>'<span class="chip">'+inline(x)+'</span>').join('')+'</div>');
    else if((m=/^(- |\\d+\\. )(.*)$/.exec(l)))out.push('<ul'+(m[1]==='- '?'':' style="list-style:decimal"')+'><li>'+inline(m[2])+'</li></ul>');
    else out.push('<p>'+inline(l)+'</p>');
  }
  flush();return out.join('');
}
function vocabLesson(v){
  const sections=[];
  const marks=new Set(v.words.map(w=>w.en.toLowerCase()));
  sections.push({id:'context',kind:'context',title:'Kelimeler bağlamda: '+v.context.title,html:'<p>Bugünün yeni kelimeleriyle kısa bir diyalog. Önce dinle, sonra kelimeleri tek tek inceleyeceğiz.</p>'+v.context.lines.map((l,i)=>'<div class="bubble'+(l.speaker&&i%2?' r':'')+'">'+(l.speaker?'<div class="who">'+esc(l.speaker)+'</div>':'')+'<div class="row"><div class="grow"><b>'+esc(l.en)+'</b><div class="cap" style="white-space:normal">'+esc(l.tr)+'</div></div>'+spk(l.en)+'</div></div>').join('')});
  const per=4;for(let i=0;i<v.words.length;i+=per){sections.push({id:'w'+i,kind:'words',title:'Kelimeler '+(i+1)+'–'+Math.min(v.words.length,i+per),html:v.words.slice(i,i+per).map(w=>'<div class="wc"><div class="hd"><b>'+esc(w.en)+'</b><span class="ipa">'+esc(w.ipa)+'</span><span class="pos">'+w.pos+' · '+w.level+'</span>'+spk(w.en)+spk(w.en,1)+'</div><div style="color:var(--primary);font-weight:600">'+esc(w.tr)+'</div><div class="ex"><div class="t"><div class="en">'+esc(w.ex)+'</div><div class="tr">'+esc(w.exTr)+'</div></div>'+spk(w.ex)+'</div><div class="lb">Kullanım</div><div>'+esc(w.note)+'</div>'+(w.coll.length?'<div class="lb">Kalıplar</div><div>'+w.coll.map(esc).join(' · ')+'</div>':'')+(w.confuse?'<div class="call warn"><b class="h">⚠ Karıştırma</b>'+esc(w.confuse)+'</div>':'')+'<div class="call"><b class="h">🗣 Telaffuz · '+esc(w.ipa)+'</b>'+esc(w.say)+'</div></div>').join('')});}
  return {id:'vocab',kind:'vocab',title:'Günün kelimeleri',sections};
}
const LESSONS = DATA.lessons.slice(); if (DATA.vocab) LESSONS.unshift(vocabLesson(DATA.vocab));
let li = 0, cur = 0;
const $ = (id) => document.getElementById(id);
function render(){
  const L = LESSONS[li], s = L.sections[cur];
  $('tabs').innerHTML = LESSONS.length>1 ? LESSONS.map((l,i)=>'<button class="tab'+(i===li?' on':'')+'" data-l="'+i+'">'+esc(KIND[l.kind]||l.kind)+'</button>').join('') : '';
  $('lt').textContent = (KIND[L.kind]||'') + ' · ' + L.title;
  $('bf').style.width = ((cur+1)/L.sections.length*100)+'%';
  $('sn').textContent = s.title; $('pn').textContent = (cur+1)+' / '+L.sections.length;
  let body;
  if (s.html) body = s.html;
  else if (s.kind==='check') body = '<div class="check"><div class="kick" style="margin-top:10px">❓ '+s.checks.length+' hızlı soru</div>'+s.checks.map((e,k)=>q(e,k)).join('')+'</div>';
  else if (s.kind==='summary') body = '<div class="sum">'+md(s.body)+'</div><button class="btn p" style="width:100%;margin-top:14px" id="save">📌 Notlarım’a kaydet</button>';
  else body = md(s.body);
  $('main').innerHTML = '<div class="kick">'+(cur+1)+'. ekran</div><h1>'+inline(s.title)+'</h1>'+body;
  $('prev').disabled = cur===0;
  const last = cur===L.sections.length-1;
  $('next').textContent = last ? (li<LESSONS.length-1 ? 'Sonraki ders →' : 'Bitti ✓') : 'İleri →';
  $('next').className = 'btn '+(last?'g':'p');
  window.scrollTo(0,0);
  const sv=$('save'); if(sv) sv.onclick=()=>toast('📌 Özet kartı Notlarım’a kaydedildi (önizleme)');
}
function q(e,k){
  const qt = e.q ? inline(e.q).replace('___','<b>______</b>') : '';
  let ui='';
  if(e.type==='mcq') ui='<div class="opts">'+e.options.map((o,i)=>'<button class="opt" data-q="'+k+'" data-i="'+i+'">'+inline(o)+'</button>').join('')+'</div>';
  if(e.type==='tf') ui='<div class="opts" style="flex-direction:row"><button class="opt" data-q="'+k+'" data-i="T">Doğru</button><button class="opt" data-q="'+k+'" data-i="F">Yanlış</button></div>';
  if(e.type==='gap') ui='<div class="gi"><input data-q="'+k+'" placeholder="Cevabını yaz" autocapitalize="off"><button class="btn p" style="flex:none" data-g="'+k+'">Kontrol</button></div>';
  return '<div class="q" id="q'+k+'"><div class="qn">Soru '+(k+1)+'</div><div class="qt">'+qt+'</div>'+ui+'<div class="fbw"></div></div>';
}
const norm=(s)=>s.toLowerCase().replace(/[’']/g,"'").replace(/[.,!?]/g,'').replace(/\\s+/g,' ').trim();
function answer(k, val){
  const L=LESSONS[li], s=L.sections[cur], e=s.checks[k], box=$('q'+k);
  if(box.dataset.done) return; box.dataset.done='1';
  let ok, exp;
  if(e.type==='mcq'){ok=Number(val)===e.answer;exp=e.options[e.answer];box.querySelectorAll('.opt').forEach((b,i)=>{if(i===e.answer)b.classList.add('r');else if(String(i)===String(val))b.classList.add('w');});}
  if(e.type==='tf'){ok=(val==='T')===e.answer;exp=e.answer?'Doğru':'Yanlış';box.querySelectorAll('.opt').forEach(b=>{if((b.dataset.i==='T')===e.answer)b.classList.add('r');else if(b.dataset.i===val)b.classList.add('w');});}
  if(e.type==='gap'){ok=e.answers.some(a=>norm(a)===norm(val));exp=e.answers[0];}
  const ref = e.ref && L.sections.find(x=>x.id===e.ref);
  box.querySelector('.fbw').innerHTML='<div class="fb '+(ok?'ok':'no')+'"><b>'+(ok?'✓ Doğru!':'✗ Tam değil. Doğru cevap: '+esc(exp))+'</b><div>'+inline(e.exp)+'</div>'+(!ok&&ref?'<a data-jump="'+ref.id+'">Konuya dön → '+esc(ref.title)+'</a>':'')+'</div>';
}
document.addEventListener('click',(ev)=>{
  const t=ev.target.closest('button,a'); if(!t) return;
  if(t.dataset.say!==undefined){ if(!('speechSynthesis' in window)) return toast('Bu tarayıcı sesli okumayı desteklemiyor'); speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(t.dataset.say); u.lang='en-US'; const v=speechSynthesis.getVoices().find(x=>x.lang==='en-US'); if(v)u.voice=v; u.rate=Number(t.dataset.rate||0.95); speechSynthesis.speak(u); return; }
  if(t.dataset.l!==undefined){li=Number(t.dataset.l);cur=0;render();return;}
  if(t.dataset.q!==undefined&&t.classList.contains('opt')){answer(Number(t.dataset.q),t.dataset.i);return;}
  if(t.dataset.g!==undefined){const inp=document.querySelector('input[data-q="'+t.dataset.g+'"]');if(inp.value.trim())answer(Number(t.dataset.g),inp.value);return;}
  if(t.dataset.jump){const L=LESSONS[li];cur=L.sections.findIndex(x=>x.id===t.dataset.jump);render();return;}
});
$('prev').onclick=()=>{if(cur>0){cur--;render();}};
$('next').onclick=()=>{const L=LESSONS[li];if(cur<L.sections.length-1){cur++;render();}else if(li<LESSONS.length-1){li++;cur=0;render();}else toast('Ders bitti. Uygulamada burada alıştırmalar başlar.');};
$('tocB').onclick=()=>{const L=LESSONS[li];$('tocP').innerHTML=L.sections.map((s,i)=>'<button class="'+(i===cur?'cur':'')+'" data-t="'+i+'"><span>'+(i+1)+'</span>'+esc(s.title)+'</button>').join('');$('toc').classList.add('on');};
$('toc').onclick=(e)=>{const b=e.target.closest('button');if(b){cur=Number(b.dataset.t);render();}$('toc').classList.remove('on');};
$('thB').onclick=()=>{const r=document.documentElement;const d=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;r.dataset.theme=d?'light':'dark';};
let tt;function toast(m){const e=$('toast');e.textContent=m;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),2200);}
document.addEventListener('keydown',(e)=>{if(e.key==='ArrowRight')$('next').click();if(e.key==='ArrowLeft')$('prev').click();});
render();
</script>
</body>
</html>
`;
writeFileSync(out, html);
console.log(`wrote ${out} (${lessons.map((l) => l.id).join(', ')}${vocab ? ', vocab' : ''})`);
