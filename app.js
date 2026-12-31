(function(){
'use strict';

/* ================= config + backend ================= */
const CFG = window.NY_CONFIG || {};
const KEYS = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
const REMOTE = KEYS && !!window.supabase;
const sb = REMOTE ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const hash = s => [...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
const lsGet = k => { try { return JSON.parse(localStorage.getItem('ny_' + k) || '[]'); } catch (e) { return []; } };
const lsSet = (k, v) => localStorage.setItem('ny_' + k, JSON.stringify(v));

function compress(file, max) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      c.toBlob(b => b ? res(b) : rej(new Error('toBlob')), 'image/jpeg', .82);
    };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('image')); };
    im.src = u;
  });
}

const store = {
  async list(t, y) {
    if (REMOTE) { const { data, error } = await sb.from(t).select('*').eq('year', y).order('created_at', { ascending: true }); if (error) throw error; return data; }
    return lsGet(t).filter(r => r.year === y);
  },
  async insert(t, row) {
    if (REMOTE) { const { data, error } = await sb.from(t).insert(row).select().single(); if (error) throw error; return data; }
    const r = Object.assign({ id: uid(), created_at: new Date().toISOString() }, row);
    const a = lsGet(t); a.push(r); lsSet(t, a); return r;
  },
  async update(t, id, p) {
    if (REMOTE) { const { error } = await sb.from(t).update(p).eq('id', id); if (error) throw error; return; }
    const a = lsGet(t), r = a.find(x => x.id === id); if (r) { Object.assign(r, p); lsSet(t, a); }
  },
  async upsert(t, row) {
    if (REMOTE) { const { error } = await sb.from(t).upsert(row); if (error) throw error; return; }
    const a = lsGet(t), i = a.findIndex(x => x.id === row.id); if (i < 0) a.push(row); else a[i] = row; lsSet(t, a);
  },
  async remove(t, id) {
    if (REMOTE) { const { error } = await sb.from(t).delete().eq('id', id); if (error) throw error; return; }
    lsSet(t, lsGet(t).filter(x => x.id !== id));
  },
  async upload(file, y) {
    const blob = await compress(file, REMOTE ? 1280 : 900);
    if (REMOTE) {
      const path = y + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.jpg';
      const { error } = await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
      if (error) throw error;
      return sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
    }
    return new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
  },
  // DELETE events cannot be filtered by year, so we listen unfiltered and check the year ourselves.
  subscribe(t, y, cb) {
    if (!REMOTE) return () => {};
    const ch = sb.channel('rt-' + t + '-' + y + '-' + Math.random().toString(36).slice(2, 6))
      .on('postgres_changes', { event: '*', schema: 'public', table: t }, p => {
        if (p.eventType !== 'DELETE' && p.new && p.new.year !== y) return;
        cb({ type: p.eventType, row: p.new, old: p.old });
      }).subscribe();
    return () => sb.removeChannel(ch);
  }
};

/* ================= language ================= */
const MONTHS = {
  en: ['January','February','March','April','May','June','July','August','September','October','November','December'],
  ta: ['ஜனவரி','பிப்ரவரி','மார்ச்','ஏப்ரல்','மே','ஜூன்','ஜூலை','ஆகஸ்ட்','செப்டம்பர்','அக்டோபர்','நவம்பர்','டிசம்பர்']
};
const S = {
  en: {
    brand: 'Ammukutty & Mohan', gateTitle: 'Just for you, Ammukutty', gateHint: 'Enter our secret code', gateWrong: 'Oops, try again 💛',
    hello: 'Happy New Year, Ammukutty ❤️', sub26: 'Our 2026, one month at a time', sub27: 'Our 2027 starts here. Day 1, together.',
    countIn: 'New Year in', countDone: "It's 2027! 🎉",
    navMem: '📷 Memories', navSongs: '🎶 Our Songs', navLetters: '💌 Letters', navBoard: '🌟 Vision Board',
    memTitle: y => `Memories of ${y}`, memHint: 'Tap + to add photos to a month. Tap a photo to open or share it.',
    addPhoto: 'Add photo', caption: 'Write a caption…', day1: 'Day 1 ✨ starts here', del: 'Remove', confirmDel: 'Remove this?',
    songsTitle: 'Our Songs', songsHint: 'Paste a Spotify link (Share → Copy link) to add it to our playlist.',
    songUrl: 'Spotify link', songName: 'Song name (optional)', add: 'Add', prev: '◀ Prev', next: 'Next ▶',
    noSongs: 'No songs yet. Add the first one 🎶', badLink: "That doesn't look like a Spotify link.",
    lettersTitle: 'Messages from the heart', lettersHint: 'Each of us writes a letter here. Tap Write and type straight from the heart.',
    letterMohan: "Mohan's letter", letterAmmu: "Ammukutty's letter",
    write: '✏️ Write', edit: '✏️ Edit', save: 'Save', cancel: 'Cancel', replay: '🔁 Replay', share: '↗ Share',
    letterEmpty: 'Tap Write and type from your heart…', saved: 'Saved ✓',
    boardTitle: y => `Our ${y + 1} Vision Board`, boardHint: 'Build it together, live. Drag to move, tap to select, drag ◢ to resize.',
    addNote: '📝 Note', addPic: '🖼️ Photo', addSticker: '😊 Sticker', notePh: 'Our dream…',
    uploading: 'Uploading', failed: 'Something went wrong. Please try again.', copied: 'Link copied', shareMemory: 'A memory of us 💛',
    close: 'Close', footer: 'Made with love by Mohan, for Ammukutty',
    demo: 'Demo mode: everything is saved only on this device. Add your Supabase keys in config.js to share it live.',
    noLib: 'Could not load the live-sync library. Check your internet connection and reload.'
  },
  ta: {
    brand: 'அம்முக்குட்டி & மோகன்', gateTitle: 'உனக்காக மட்டும், அம்முக்குட்டி', gateHint: 'நம் ரகசிய எண்ணை உள்ளிடு', gateWrong: 'இல்லை, மீண்டும் முயற்சி 💛',
    hello: 'இனிய புத்தாண்டு வாழ்த்துகள், அம்முக்குட்டி ❤️', sub26: 'நம் 2026, மாதம் மாதமாக', sub27: 'நம் 2027 இங்கே தொடங்குகிறது. முதல் நாள், இருவரும் சேர்ந்து.',
    countIn: 'புத்தாண்டுக்கு இன்னும்', countDone: '2027 பிறந்துவிட்டது! 🎉',
    navMem: '📷 நினைவுகள்', navSongs: '🎶 நம் பாடல்கள்', navLetters: '💌 கடிதங்கள்', navBoard: '🌟 கனவுப் பலகை',
    memTitle: y => `${y} நினைவுகள்`, memHint: 'ஒரு மாதத்தில் + தட்டி புகைப்படங்களைச் சேர். புகைப்படத்தைத் தட்டினால் பெரிதாகும், பகிரலாம்.',
    addPhoto: 'புகைப்படம் சேர்', caption: 'ஒரு வரி எழுது…', day1: 'முதல் நாள் ✨ இங்கே தொடங்குகிறது', del: 'நீக்கு', confirmDel: 'இதை நீக்கலாமா?',
    songsTitle: 'நம் பாடல்கள்', songsHint: 'Spotify இணைப்பை ஒட்டி (Share → Copy link) நம் பட்டியலில் சேர்.',
    songUrl: 'Spotify இணைப்பு', songName: 'பாடல் பெயர் (விருப்பம்)', add: 'சேர்', prev: '◀ முந்தையது', next: 'அடுத்தது ▶',
    noSongs: 'இன்னும் பாடல்கள் இல்லை. முதல் பாடலைச் சேர் 🎶', badLink: 'இது Spotify இணைப்பாகத் தெரியவில்லை.',
    lettersTitle: 'இதயத்திலிருந்து செய்திகள்', lettersHint: 'நம் இருவரும் இங்கே ஒரு கடிதம் எழுதலாம். “எழுது” தட்டி மனதிலிருந்து நேராக எழுது.',
    letterMohan: 'மோகனின் கடிதம்', letterAmmu: 'அம்முக்குட்டியின் கடிதம்',
    write: '✏️ எழுது', edit: '✏️ திருத்து', save: 'சேமி', cancel: 'ரத்து', replay: '🔁 மீண்டும்', share: '↗ பகிர்',
    letterEmpty: '“எழுது” தட்டி மனதிலிருந்து எழுது…', saved: 'சேமிக்கப்பட்டது ✓',
    boardTitle: y => `நம் ${y + 1} கனவுப் பலகை`, boardHint: 'இருவரும் சேர்ந்து நேரலையில் உருவாக்கு. இழுத்து நகர்த்து, தட்டித் தேர்ந்தெடு, ◢ இழுத்து அளவு மாற்று.',
    addNote: '📝 குறிப்பு', addPic: '🖼️ படம்', addSticker: '😊 ஸ்டிக்கர்', notePh: 'நம் கனவு…',
    uploading: 'பதிவேற்றுகிறது', failed: 'ஏதோ பிழை. மீண்டும் முயற்சி செய்.', copied: 'இணைப்பு நகலெடுக்கப்பட்டது', shareMemory: 'நம் நினைவு 💛',
    close: 'மூடு', footer: 'மோகன், அம்முக்குட்டிக்காக அன்புடன் செய்தது',
    demo: 'டெமோ முறை: எல்லாம் இந்த சாதனத்தில் மட்டும் சேமிக்கப்படும். நேரலையில் பகிர config.js இல் Supabase விசைகளைச் சேர்.',
    noLib: 'நேரலை இணைப்பு நூலகம் ஏற்றப்படவில்லை. இணையத்தைச் சரிபார்த்து மீண்டும் திற.'
  }
};
let lang = 'ta';
try { lang = localStorage.getItem('ny_lang') || 'ta'; } catch (e) {}
const t = k => { const v = S[lang][k]; return v !== undefined ? v : S.en[k]; };

let year = +new URLSearchParams(location.search).get('y') || 2026;
if (year !== 2026 && year !== 2027) year = 2026;

/* ================= helpers ================= */
let toastT;
function toast(msg, sticky) {
  const e = $('#toast'); e.textContent = msg; e.classList.add('on'); clearTimeout(toastT);
  if (!sticky) toastT = setTimeout(() => e.classList.remove('on'), 2300);
}

async function share(o) {
  try {
    if (o.file && navigator.canShare && navigator.canShare({ files: [o.file] })) { await navigator.share({ files: [o.file], title: o.title, text: o.text }); return; }
    if (navigator.share) { await navigator.share({ title: o.title, text: o.text, url: o.url }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  if (o.text) { window.open('https://wa.me/?text=' + encodeURIComponent([o.text, o.url].filter(Boolean).join('\n')), '_blank', 'noopener'); return; }
  try { await navigator.clipboard.writeText(o.url); toast(t('copied')); } catch (e) { prompt('', o.url); }
}

function typeInto(node, text) {
  clearInterval(node._t); node.textContent = '';
  if (reduced || !text) { node.textContent = text; node.classList.remove('typing'); return; }
  const chars = window.Intl && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map(s => s.segment) : Array.from(text);
  const per = Math.max(1, Math.ceil(chars.length / 220));
  let i = 0; node.classList.add('typing');
  node._t = setInterval(() => {
    i = Math.min(chars.length, i + per); node.textContent = chars.slice(0, i).join('');
    if (i >= chars.length) { clearInterval(node._t); node.classList.remove('typing'); }
  }, 28);
}

function confetti() {
  if (reduced) return;
  const em = ['🎊', '✨', '❤️', '🌸', '⭐', '🪔', '💛'];
  for (let i = 0; i < 28; i++) {
    const s = el('span', 'fall', em[i % em.length]);
    s.style.cssText = `left:${rnd(0, 98)}vw;font-size:${rnd(16, 30)}px;animation-duration:${rnd(3.5, 6.5)}s;animation-delay:${rnd(0, 1.8)}s`;
    document.body.append(s); setTimeout(() => s.remove(), 9000);
  }
}

/* ================= lightbox ================= */
function openLB(it) { const lb = $('#lb'); $('#lbimg').src = it.photo_url; $('#lbcap').textContent = it.caption || ''; lb._it = it; lb.hidden = false; }
$('#lbclose').onclick = () => { $('#lb').hidden = true; };
$('#lb').onclick = e => { if (e.target.id === 'lb') $('#lb').hidden = true; };
addEventListener('keydown', e => { if (e.key === 'Escape') $('#lb').hidden = true; });
$('#lbshare').onclick = async () => {
  const it = $('#lb')._it; let file;
  try { const b = await (await fetch(it.photo_url)).blob(); file = new File([b], 'memory.jpg', { type: b.type || 'image/jpeg' }); } catch (e) {}
  share({ title: t('brand'), text: it.caption || t('shareMemory'), url: /^data:/.test(it.photo_url) ? undefined : it.photo_url, file });
};

/* ================= memories ================= */
function initMemories(Y, root) {
  let mem = []; const tl = $('#timeline', root);
  const focused = () => tl.contains(document.activeElement) && document.activeElement.tagName === 'INPUT';

  function pola(it) {
    const f = el('figure', 'pola'); f.style.setProperty('--r', (hash(it.id) % 7 - 3) + 'deg');
    const x = el('button', 'x', '×'); x.type = 'button'; x.setAttribute('aria-label', t('del'));
    const im = new Image(); im.loading = 'lazy'; im.alt = ''; im.src = it.photo_url;
    const cap = el('input', 'cap'); cap.maxLength = 80; cap.placeholder = t('caption'); cap.value = it.caption || '';
    im.onclick = () => openLB(it);
    cap.onchange = () => { it.caption = cap.value; store.update('memories', it.id, { caption: cap.value }).catch(() => toast(t('failed'))); };
    x.onclick = async () => {
      if (!confirm(t('confirmDel'))) return;
      try { await store.remove('memories', it.id); mem = mem.filter(m => m.id !== it.id); draw(); } catch (e) { toast(t('failed')); }
    };
    f.append(x, im, cap); return f;
  }

  function draw() {
    tl.innerHTML = '';
    for (let m = 1; m <= 12; m++) {
      const art = el('article', 'month'); art.id = 'm' + m;
      const name = lang === 'en' ? MONTHS.en[m - 1].slice(0, 3).toUpperCase() : MONTHS.ta[m - 1];
      art.append(el('div', 'stamp', `<b>${String(m).padStart(2, '0')}</b><span>${esc(name)}</span>`));
      const body = el('div', 'mbody');
      if (Y === 2027 && m === 1) body.append(el('div', 'day1', t('day1')));
      const box = el('div', 'polas');
      mem.filter(x => x.month === m).forEach(it => box.append(pola(it)));
      const add = el('label', 'pola add', `<span class="plus">+</span><span>${esc(t('addPhoto'))}</span><input type="file" accept="image/*" multiple hidden>`);
      add.style.setProperty('--r', (m % 2 ? 1.5 : -1.5) + 'deg');
      $('input', add).onchange = e => { const fs = [...e.target.files]; e.target.value = ''; upload(m, fs); };
      box.append(add); body.append(box); art.append(body); tl.append(art);
    }
  }

  async function upload(m, files) {
    for (let i = 0; i < files.length; i++) {
      toast(`${t('uploading')} ${i + 1}/${files.length}…`, true);
      try {
        const url = await store.upload(files[i], Y);
        const row = await store.insert('memories', { year: Y, month: m, photo_url: url, caption: '' });
        if (!mem.some(x => x.id === row.id)) mem.push(row);
        draw();
      } catch (e) { console.error(e); toast(t('failed')); return; }
    }
    toast(t('saved'));
  }

  const unsub = store.subscribe('memories', Y, ev => {
    if (ev.type === 'INSERT') { if (!mem.some(x => x.id === ev.row.id)) { mem.push(ev.row); if (!focused()) draw(); } }
    else if (ev.type === 'UPDATE') { const it = mem.find(x => x.id === ev.row.id); if (it) { Object.assign(it, ev.row); if (!focused()) draw(); } }
    else if (ev.type === 'DELETE') { const n = mem.length; mem = mem.filter(x => x.id !== ev.old.id); if (n !== mem.length && !focused()) draw(); }
  });
  draw();
  store.list('memories', Y).then(r => { mem = r; draw(); }).catch(() => toast(t('failed')));
  return unsub;
}

/* ================= songs ================= */
function parseSp(u) {
  u = (u || '').trim();
  const m = u.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]+)/) || u.match(/^spotify:(track|album|playlist|episode|show|artist):([A-Za-z0-9]+)/);
  return m ? { type: m[1], id: m[2] } : null;
}
function initSongs(Y, root) {
  let songs = [], cur = 0, loaded = '';
  const frame = $('#spframe', root), list = $('#plist', root), empty = $('#spempty', root), pl = $('#player', root);

  function embed() {
    const s = songs[cur]; pl.hidden = !s; empty.hidden = !!s;
    if (!s) { loaded = ''; frame.removeAttribute('src'); return; }
    const p = parseSp(s.url); if (!p) return;
    const key = p.type + p.id;
    if (key !== loaded) {
      loaded = key;
      frame.height = (p.type === 'track' || p.type === 'episode') ? 152 : 352;
      frame.src = `https://open.spotify.com/embed/${p.type}/${p.id}?utm_source=generator`;
    }
  }
  function draw() {
    cur = clamp(cur, 0, Math.max(0, songs.length - 1));
    list.innerHTML = '';
    songs.forEach((s, i) => {
      const li = el('li', i === cur ? 'on' : '');
      const b = el('button', 'tt'); b.type = 'button'; b.textContent = `${i + 1}. ${s.title || s.url.replace(/^https?:\/\//, '')}`;
      b.onclick = () => { cur = i; draw(); };
      const sh = el('button', 'ib', '↗'); sh.type = 'button'; sh.setAttribute('aria-label', t('share'));
      sh.onclick = () => share({ title: s.title || t('songsTitle'), text: s.title ? `🎶 ${s.title}` : '🎶', url: s.url });
      const d = el('button', 'ib', '×'); d.type = 'button'; d.setAttribute('aria-label', t('del'));
      d.onclick = async () => {
        if (!confirm(t('confirmDel'))) return;
        try { await store.remove('songs', s.id); songs = songs.filter(x => x.id !== s.id); draw(); } catch (e) { toast(t('failed')); }
      };
      li.append(b, sh, d); list.append(li);
    });
    embed();
  }
  $('[data-a=prev]', root).onclick = () => { if (songs.length) { cur = (cur - 1 + songs.length) % songs.length; draw(); } };
  $('[data-a=next]', root).onclick = () => { if (songs.length) { cur = (cur + 1) % songs.length; draw(); } };

  $('#songform', root).onsubmit = async e => {
    e.preventDefault();
    const f = e.target, p = parseSp(f.url.value);
    if (!p) { toast(t('badLink')); return; }
    const url = `https://open.spotify.com/${p.type}/${p.id}`;
    let title = f.name.value.trim();
    if (!title) {
      try {
        const ac = new AbortController(); setTimeout(() => ac.abort(), 3500);
        const r = await fetch('https://open.spotify.com/oembed?url=' + encodeURIComponent(url), { signal: ac.signal });
        title = (await r.json()).title || '';
      } catch (x) {}
    }
    try {
      const row = await store.insert('songs', { year: Y, url, title });
      if (!songs.some(x => x.id === row.id)) songs.push(row);
      cur = songs.length - 1; f.reset(); draw(); toast(t('saved'));
    } catch (x) { console.error(x); toast(t('failed')); }
  };

  const unsub = store.subscribe('songs', Y, ev => {
    if (ev.type === 'INSERT') { if (!songs.some(x => x.id === ev.row.id)) { songs.push(ev.row); draw(); } }
    else if (ev.type === 'DELETE') { songs = songs.filter(x => x.id !== ev.old.id); draw(); }
  });
  draw();
  store.list('songs', Y).then(r => { songs = r; draw(); }).catch(() => toast(t('failed')));
  return unsub;
}

/* ================= letters ================= */
function initLetters(Y, root) {
  const regs = {};
  $$('.letter', root).forEach(card => {
    const who = card.dataset.who, id = Y + '-' + who, nm = who === 'mohan' ? 'Mohan' : 'Ammukutty';
    const body = $('.typed', card), view = $('.lview', card), ed = $('.ledit', card), ta = $('textarea', ed);
    const bEdit = $('[data-a=edit]', card), bRe = $('[data-a=replay]', card), bSh = $('[data-a=share]', card);
    let text = '', editing = false, seen = false, loaded = false;
    bEdit.textContent = t('write'); bRe.disabled = bSh.disabled = true;

    const show = () => {
      body.classList.toggle('ph', !text); typeInto(body, text || t('letterEmpty'));
      bEdit.textContent = text ? t('edit') : t('write'); bRe.disabled = bSh.disabled = !text;
    };
    const go = () => { if (seen && loaded) show(); };
    const closeEdit = () => { editing = false; ed.hidden = true; view.hidden = false; };

    bEdit.onclick = () => { ta.value = text; view.hidden = true; ed.hidden = false; editing = true; ta.focus(); };
    $('[data-a=cancel]', card).onclick = () => { closeEdit(); show(); };
    $('[data-a=save]', card).onclick = async () => {
      const v = ta.value.trim();
      try {
        await store.upsert('letters', { id, year: Y, who, body: v, updated_at: new Date().toISOString() });
        text = v; closeEdit(); show(); toast(t('saved'));
      } catch (e) { console.error(e); toast(t('failed')); }
    };
    bRe.onclick = show;
    bSh.onclick = () => share({ title: t('brand'), text: `${text}\n\n— ${nm}` });

    new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { seen = true; o.disconnect(); go(); } }, { threshold: .3 }).observe(card);
    regs[id] = { set(b) { loaded = true; if (b !== text && !editing) { text = b; } go(); }, id, isEditing: () => editing, getText: () => text };
  });

  const unsub = store.subscribe('letters', Y, ev => {
    const r = ev.row && regs[ev.row.id]; if (!r || ev.type === 'DELETE') return;
    if (!r.isEditing() && r.getText() !== ev.row.body) r.set(ev.row.body);
  });
  store.list('letters', Y).then(rows => {
    Object.keys(regs).forEach(id => { const row = rows.find(x => x.id === id); regs[id].set(row ? row.body : ''); });
  }).catch(() => toast(t('failed')));
  return unsub;
}

/* ================= vision board ================= */
function initBoard(Y, root) {
  const BW = 600, BH = 900, EMO = ['❤️','💛','✨','🌙','☕','🎶','✈️','🏡','💍','🌸','📷','🎬','🍕','🌴','⭐','🎁','🧿','🪔','🚗','🏖️','🎓','💪','🌈','🐶'];
  const COLORS = ['y', 'p', 'm', 's', 'k'];
  const items = new Map(); let scale = 1, sel = null, dragging = null, maxZ = 1;
  const wrap = $('#bwrap', root), cv = $('#board', root), tray = $('#tray', root);
  const elOf = id => cv.querySelector(`[data-id="${id}"]`);
  const push = (id, patch) => store.update('board_items', id, patch).catch(() => {});
  const minY = () => Math.ceil(42 / scale) + 4;

  const fit = () => {
    scale = Math.min(1.5, wrap.clientWidth / BW);
    cv.style.transform = `scale(${scale})`; cv.style.setProperty('--inv', 1 / scale);
    wrap.style.height = BH * scale + 'px';
  };
  new ResizeObserver(fit).observe(wrap); fit();

  function place(e, it) {
    e.style.left = it.x + 'px'; e.style.top = it.y + 'px'; e.style.width = it.w + 'px';
    e.style.transform = `rotate(${it.rot || 0}deg)`; e.style.zIndex = it.z || 1;
    if (it.kind === 'sticker') e.style.fontSize = (it.w * .85) + 'px';
  }
  function select(id) {
    if (sel && sel !== id) { const o = elOf(sel); if (o) o.classList.remove('sel'); }
    sel = id; const n = id && elOf(id); if (n) n.classList.add('sel');
  }
  function remove(id) { items.delete(id); const e = elOf(id); if (e) e.remove(); if (sel === id) sel = null; }

  function dragger(handle, onMove, onEnd) {
    return ev => {
      if (ev.target.closest('.ctl')) return;
      ev.preventDefault(); ev.stopPropagation();
      handle.setPointerCapture(ev.pointerId);
      const sx = ev.clientX, sy = ev.clientY; let last = 0;
      const mv = m => { onMove((m.clientX - sx) / scale, (m.clientY - sy) / scale); const n = Date.now(); if (n - last > 150) { last = n; onEnd(false); } };
      const up = () => { handle.removeEventListener('pointermove', mv); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up); onEnd(true); };
      handle.addEventListener('pointermove', mv); handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
    };
  }

  function mk(it) {
    const e = el('div', 'bi ' + it.kind); e.dataset.id = it.id;
    if (it.kind === 'note') {
      e.classList.add('c-' + (it.color || 'y'));
      e.append(el('div', 'grip'));
      const ta = el('textarea'); ta.maxLength = 300; ta.placeholder = t('notePh'); ta.value = it.text || '';
      ta.onblur = () => { const c = items.get(it.id); if (c && ta.value !== c.text) { c.text = ta.value; push(it.id, { text: ta.value }); } };
      ta.onfocus = () => select(it.id);
      e.append(ta);
    } else if (it.kind === 'photo') {
      e.append(el('i', 'tp')); const im = new Image(); im.src = it.url; im.alt = ''; im.draggable = false; e.append(im);
    } else { const s = el('span', 'st'); s.textContent = it.text; e.append(s); }

    const c = el('div', 'ctl', '<button type="button" data-a="rot" aria-label="Rotate">↻</button><button type="button" data-a="front" aria-label="Bring to front">⇧</button><button type="button" data-a="del" aria-label="Delete">✕</button>');
    c.onclick = ev => {
      const a = ev.target.dataset.a, cur = items.get(it.id); if (!a || !cur) return;
      if (a === 'rot') { cur.rot = ((cur.rot || 0) + 12) % 360; place(e, cur); push(it.id, { rot: cur.rot }); }
      if (a === 'front') { cur.z = ++maxZ; place(e, cur); push(it.id, { z: cur.z }); }
      if (a === 'del' && confirm(t('confirmDel'))) { remove(it.id); store.remove('board_items', it.id).catch(() => toast(t('failed'))); }
    };
    const rs = el('div', 'rs', '◢');
    e.append(c, rs);

    const handle = it.kind === 'note' ? $('.grip', e) : e;
    let ox, oy;
    handle.addEventListener('pointerdown', ev => { if (ev.target.closest('.ctl,.rs')) return; const cur = items.get(it.id); select(it.id); ox = cur.x; oy = cur.y; dragging = it.id; dragger(handle,
      (dx, dy) => { cur.x = clamp(ox + dx, -cur.w * .3, BW - cur.w * .7); cur.y = clamp(oy + dy, minY(), BH - 70); place(e, cur); },
      done => { push(it.id, { x: Math.round(cur.x), y: Math.round(cur.y) }); if (done) dragging = null; })(ev); });
    let ow;
    rs.addEventListener('pointerdown', ev => { const cur = items.get(it.id); ow = cur.w; dragging = it.id; dragger(rs,
      dx => { cur.w = clamp(Math.round(ow + dx), 70, 420); place(e, cur); },
      done => { push(it.id, { w: cur.w }); if (done) dragging = null; })(ev); });
    return e;
  }

  function add(it) {
    if (items.has(it.id)) return;
    it.rot = it.rot || 0; maxZ = Math.max(maxZ, it.z || 1); items.set(it.id, it);
    const e = mk(it); place(e, it); cv.append(e);
  }

  async function create(kind, extra) {
    const rect = cv.getBoundingClientRect(), w = kind === 'sticker' ? 100 : 190;
    const row = Object.assign({ year: Y, kind, w, rot: Math.round(rnd(-7, 7)), z: ++maxZ, text: '', color: kind === 'note' ? COLORS[Math.floor(Math.random() * COLORS.length)] : '', url: '' }, extra);
    row.x = Math.round(clamp(BW / 2 - w / 2 + rnd(-70, 70), 10, BW - w - 10));
    row.y = Math.round(clamp((innerHeight / 2 - rect.top) / scale - w / 2 + rnd(-30, 30), minY(), BH - w - 80));
    try { const saved = await store.insert('board_items', row); add(saved); select(saved.id); }
    catch (e) { console.error(e); toast(t('failed')); }
  }

  $('[data-a=note]', root).onclick = () => create('note');
  $('[data-a=sticker]', root).onclick = () => { tray.hidden = !tray.hidden; };
  $('[data-a=photo]', root).onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    toast(t('uploading') + '…', true);
    try { const url = await store.upload(f, Y); await create('photo', { url }); toast(t('saved')); } catch (x) { console.error(x); toast(t('failed')); }
  };
  EMO.forEach(m => { const b = el('button', '', m); b.type = 'button'; b.onclick = () => { create('sticker', { text: m }); tray.hidden = true; }; tray.append(b); });
  cv.addEventListener('pointerdown', ev => { if (ev.target === cv) select(null); });

  const unsub = store.subscribe('board_items', Y, ev => {
    if (ev.type === 'INSERT') add(ev.row);
    else if (ev.type === 'UPDATE') {
      const it = items.get(ev.row.id); if (!it || dragging === ev.row.id) return;
      Object.assign(it, ev.row); const e = elOf(it.id); if (!e) return; place(e, it);
      const ta = $('textarea', e); if (ta && document.activeElement !== ta) ta.value = it.text || '';
    } else if (ev.type === 'DELETE') remove(ev.old.id);
  });
  store.list('board_items', Y).then(rows => rows.forEach(add)).catch(() => toast(t('failed')));
  return unsub;
}

/* ================= page assembly ================= */
let cleanups = [];
function mount() {
  cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups = [];
  const Y = year, view = $('#view');
  view.innerHTML = `
  <section class="sec" id="memories">
    <h2>${esc(t('memTitle')(Y))}</h2><p class="hint">${esc(t('memHint'))}</p>
    <div class="timeline" id="timeline"></div>
  </section>
  <section class="sec" id="songs">
    <h2>${esc(t('songsTitle'))}</h2><p class="hint">${esc(t('songsHint'))}</p>
    <div class="player" id="player" hidden>
      <iframe id="spframe" title="Spotify" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>
      <div class="pctl"><button class="btn alt" type="button" data-a="prev">${esc(t('prev'))}</button><button class="btn alt" type="button" data-a="next">${esc(t('next'))}</button></div>
    </div>
    <p class="empty" id="spempty">${esc(t('noSongs'))}</p>
    <ul class="plist" id="plist"></ul>
    <form class="addsong" id="songform">
      <input class="fld" name="url" required placeholder="${esc(t('songUrl'))}" inputmode="url" autocomplete="off">
      <input class="fld" name="name" maxlength="80" placeholder="${esc(t('songName'))}" autocomplete="off">
      <button class="btn rust" type="submit">${esc(t('add'))}</button>
    </form>
  </section>
  <section class="sec" id="letters">
    <h2>${esc(t('lettersTitle'))}</h2><p class="hint">${esc(t('lettersHint'))}</p>
    <div class="letters">
      ${['mohan', 'ammu'].map(w => `
      <article class="letter" data-who="${w}">
        <h3>${esc(t(w === 'mohan' ? 'letterMohan' : 'letterAmmu'))}</h3>
        <div class="lview"><div class="typed type"></div>
          <div class="lbtns">
            <button class="btn" type="button" data-a="edit"></button>
            <button class="btn alt" type="button" data-a="replay">${esc(t('replay'))}</button>
            <button class="btn alt" type="button" data-a="share">${esc(t('share'))}</button>
          </div></div>
        <div class="ledit" hidden><textarea maxlength="3000" placeholder="${esc(t('letterEmpty'))}"></textarea>
          <div class="lbtns"><button class="btn rust" type="button" data-a="save">${esc(t('save'))}</button><button class="btn alt" type="button" data-a="cancel">${esc(t('cancel'))}</button></div></div>
      </article>`).join('')}
    </div>
  </section>
  <section class="sec" id="visionboard">
    <h2>${esc(t('boardTitle')(Y))}</h2><p class="hint">${esc(t('boardHint'))}</p>
    <div class="btool">
      <button class="btn" type="button" data-a="note">${esc(t('addNote'))}</button>
      <label class="btn" tabindex="0">${esc(t('addPic'))}<input type="file" accept="image/*" data-a="photo" hidden></label>
      <button class="btn" type="button" data-a="sticker">${esc(t('addSticker'))}</button>
    </div>
    <div class="tray" id="tray" hidden></div>
    <div class="bwrap" id="bwrap"><div id="board"><div class="btitle">✦ ${esc(t('boardTitle')(Y))} ✦</div></div></div>
  </section>`;
  cleanups.push(initMemories(Y, view), initSongs(Y, view), initLetters(Y, view), initBoard(Y, view));
}

function applyText() {
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  $('#h1').textContent = t('hello');
  $('#hsub').textContent = year === 2026 ? t('sub26') : t('sub27');
  $$('.lang').forEach(b => { b.textContent = lang === 'ta' ? 'English' : 'தமிழ்'; });
  $$('.tab[data-y]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.y === year));
  $('#lbshare').textContent = t('share'); $('#lbclose').textContent = t('close');
  tick();
}

function tick() {
  const c = $('#count'); if (!c) return;
  const d = new Date('2027-01-01T00:00:00+05:30') - Date.now();
  if (d <= 0) { c.textContent = t('countDone'); return; }
  const s = Math.floor(d / 1000), p = n => String(n).padStart(2, '0');
  c.textContent = `${t('countIn')} ${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}
setInterval(tick, 1000);

function setLang(l) { lang = l; try { localStorage.setItem('ny_lang', l); } catch (e) {} applyText(); if (!$('#app').hidden) mount(); }
$$('.lang').forEach(b => b.onclick = () => setLang(lang === 'ta' ? 'en' : 'ta'));

$$('.tab[data-y]').forEach(b => b.onclick = () => {
  year = +b.dataset.y; history.replaceState(null, '', '?y=' + year); applyText(); mount(); scrollTo({ top: 0 });
});
$$('.chip').forEach(b => b.onclick = () => { const n = document.getElementById(b.dataset.go); if (n) n.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); });

/* ================= gate ================= */
function unlock(first) {
  $('#gate').hidden = true; $('#app').hidden = false;
  try { localStorage.setItem('ny_ok', '1'); } catch (e) {}
  const demo = $('#demo');
  if (!KEYS) { demo.textContent = t('demo'); demo.hidden = false; }
  else if (!window.supabase) { demo.textContent = t('noLib'); demo.hidden = false; }
  applyText(); mount(); if (first) confetti();
}
(function gate() {
  let buf = ''; const dots = $$('.dot'), keys = $('#keys'), g = $('#gcard');
  const upd = () => dots.forEach((d, i) => d.classList.toggle('on', i < buf.length));
  function press(k) {
    if ($('#gate').hidden) return;
    if (k === 'b') buf = buf.slice(0, -1); else if (buf.length < 4) buf += k;
    upd(); $('#gmsg').textContent = '';
    if (buf.length === 4) {
      if (buf === String(CFG.PASSCODE || '1111')) unlock(true);
      else { g.classList.add('shake'); $('#gmsg').textContent = t('gateWrong'); setTimeout(() => { g.classList.remove('shake'); buf = ''; upd(); }, 450); }
    }
  }
  ['1','2','3','4','5','6','7','8','9','','0','b'].forEach(k => {
    const b = el('button', 'key' + (k === '' ? ' blank' : ''), k === 'b' ? '⌫' : k); b.type = 'button';
    if (k) { b.onclick = () => press(k); b.setAttribute('aria-label', k === 'b' ? 'Delete' : k); }
    keys.append(b);
  });
  addEventListener('keydown', e => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('b'); });
  applyText();
  let ok = false; try { ok = localStorage.getItem('ny_ok') === '1'; } catch (e) {}
  if (ok) unlock(false);
})();
})();
