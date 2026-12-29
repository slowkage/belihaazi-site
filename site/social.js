/* Likes, comments, sharing, email sign-up and the floating contact button.
   Settings come from config.js (built from content/utkarsh/profile.json).
   Without a database configured, only sharing and the contact button show. */
(function(){
const B = window.BELI || {};
const ON = !!(B.sb && B.key);
const SITE = B.site || location.origin;
const GOLD = '#F2C12E', INK = '#0E0E0C';

/* ---------- small helpers ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d){ try{ const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
};
function voter(){
  let v = store.get('beli-voter');
  if(!v){ v = (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random()*16|0).toString(16))); store.set('beli-voter', v); }
  return v;
}
function api(path, body, extra){
  return fetch(B.sb + '/rest/v1/' + path, {
    method: body ? 'POST' : 'GET',
    headers: Object.assign({ apikey: B.key, Authorization: 'Bearer ' + B.key, 'Content-Type': 'application/json' }, extra || {}),
    body: body ? JSON.stringify(body) : undefined
  }).then(async r => {
    const j = await r.json().catch(() => null);
    if(!r.ok) throw new Error((j && j.message) || 'Something went wrong. Try again.');
    return j;
  });
}
const M = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const when = iso => { const d = new Date(iso); return d.getDate() + ' ' + M[d.getMonth()] + ' ' + d.getFullYear(); };

/* ---------- styles (colours follow the page via currentColor) ---------- */
const css = `
.sx{--sx-gold:${GOLD};--sx-ink:${INK};font-family:"IBM Plex Mono",ui-monospace,Menlo,monospace;font-size:13px;line-height:1.45;margin:28px 0 0;text-align:left}
.sx *{box-sizing:border-box}
.sx-row{display:flex;flex-wrap:wrap;gap:0;border:3px solid currentColor}
.sx-b{appearance:none;font:inherit;color:inherit;background:transparent;border:0;border-right:3px solid currentColor;padding:10px 14px;cursor:pointer;display:inline-flex;align-items:center;gap:8px;text-transform:uppercase;letter-spacing:.05em;text-decoration:none}
.sx-b:last-child{border-right:0}
.sx-b:hover,.sx-b:focus-visible{background:var(--sx-gold);color:var(--sx-ink)}
.sx-b[aria-pressed="true"]{background:var(--sx-gold);color:var(--sx-ink)}
.sx-b svg{width:16px;height:16px;flex:none}
.sx-share{display:flex;flex-wrap:wrap;border:3px solid currentColor;border-top:0}
.sx-share[hidden]{display:none}
.sx-share a,.sx-share button{flex:1 1 auto;text-align:center}
.sx-c{border:3px solid currentColor;border-top:0;padding:16px}
.sx-c[hidden]{display:none}
.sx-h{font-weight:700;text-transform:uppercase;letter-spacing:.05em;margin:0 0 12px}
.sx-list{display:grid;gap:14px;margin:0 0 18px}
.sx-item{border-left:4px solid var(--sx-gold);padding:2px 0 2px 12px}
.sx-item .sx-who{opacity:.7;font-size:12px;margin-bottom:4px}
.sx-item .sx-txt{font-family:inherit;font-size:15px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}
.sx-empty{opacity:.7;margin:0 0 14px}
.sx-f{display:grid;gap:8px}
.sx-f input,.sx-f textarea{font:inherit;font-size:15px;color:inherit;background:transparent;border:2px solid currentColor;padding:9px 10px;width:100%;border-radius:0}
.sx-f textarea{min-height:96px;resize:vertical}
.sx-f input::placeholder,.sx-f textarea::placeholder{color:inherit;opacity:.55}
.sx-f .sx-go{justify-self:start;background:var(--sx-gold);color:var(--sx-ink);border:2px solid currentColor;font-weight:700}
.sx-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}
.sx-msg{min-height:1.2em;font-size:12px}
.sx-sub{border:3px solid currentColor;padding:18px;display:grid;gap:10px}
.sx-sub .sx-t{font-family:"Archivo","Helvetica Neue",Arial,sans-serif;font-weight:900;font-stretch:80%;text-transform:uppercase;font-size:clamp(22px,3vw,30px);line-height:1;margin:0}
.sx-sub form{display:flex;flex-wrap:wrap;gap:8px}
.sx-sub input[type=email]{flex:1 1 220px;font:inherit;font-size:15px;color:inherit;background:transparent;border:2px solid currentColor;padding:10px;border-radius:0}
.sx-sub input::placeholder{color:inherit;opacity:.55}
.sx-sub .sx-go{background:var(--sx-gold);color:var(--sx-ink);border:2px solid currentColor;font-weight:700}
.sx-fab{position:fixed;right:16px;bottom:16px;z-index:45;font-family:"IBM Plex Mono",ui-monospace,Menlo,monospace;font-size:13px;display:flex;flex-direction:column;align-items:flex-end;gap:10px;transition:opacity .25s}
.sx-fab.docked{right:auto;bottom:auto;left:50%;transform:translateX(-50%);flex-direction:column-reverse;align-items:center}
.sx-fab .sx-btn{height:52px;background:var(--sx-ink,${INK});color:#F6F6F2;border:3px solid ${GOLD};box-shadow:4px 4px 0 ${GOLD};cursor:pointer;padding:0 18px 0 8px;display:inline-flex;align-items:center;gap:10px;font:700 13px/1 "IBM Plex Mono",ui-monospace,Menlo,monospace;text-transform:uppercase;letter-spacing:.08em;white-space:nowrap;transition:transform .15s}
.sx-fab.docked .sx-btn{height:40px;padding:0 14px 0 6px;box-shadow:3px 3px 0 ${GOLD};font-size:12px}
.sx-fab.docked .sx-btn svg{width:26px;height:26px}
.sx-fab .sx-btn:hover{transform:translate(-2px,-2px);box-shadow:6px 6px 0 ${GOLD}}
.sx-fab .sx-btn[aria-expanded="true"] svg{transform:rotate(90deg)}
.sx-fab .sx-btn svg{width:34px;height:34px;flex:none;transition:transform .25s}
.sx-fab .sx-menu{display:grid;border:3px solid ${INK};background:#F6F6F2;color:${INK};box-shadow:6px 6px 0 ${GOLD};width:min(340px,calc(100vw - 32px))}
.sx-fab .sx-menu[hidden]{display:none}
.sx-fab .sx-menu>a{color:${INK};text-decoration:none;padding:12px 14px;display:flex;justify-content:space-between;gap:12px;text-transform:uppercase;letter-spacing:.05em;border-top:3px solid ${INK}}
.sx-fab .sx-menu>a:hover,.sx-fab .sx-menu>a:focus-visible{background:${GOLD}}
.sx-fab .sx-menu small{display:block;text-transform:none;letter-spacing:0;opacity:.7;font-size:11px;margin-top:2px}
.sx-fab .sx-msg{display:grid;gap:8px;padding:14px}
.sx-fab .sx-msg b{font-family:"Archivo","Helvetica Neue",Arial,sans-serif;font-size:17px;text-transform:none;letter-spacing:0}
.sx-fab .sx-msg input,.sx-fab .sx-msg textarea{font:14px/1.4 "Archivo","Helvetica Neue",Arial,sans-serif;color:${INK};background:#fff;border:2px solid ${INK};padding:8px 10px;width:100%;box-sizing:border-box;border-radius:0}
.sx-fab .sx-msg textarea{min-height:96px;resize:vertical}
.sx-fab .sx-msg .sx-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
.sx-fab .sx-msg .sx-send{justify-self:start;font:700 12px "IBM Plex Mono",monospace;letter-spacing:.1em;text-transform:uppercase;background:${INK};color:#F6F6F2;border:0;padding:10px 14px;cursor:pointer}
.sx-fab .sx-msg .sx-send:hover{background:${GOLD};color:${INK}}
.sx-fab .sx-msg .sx-send[disabled]{opacity:.5;cursor:default}
.sx-fab .sx-msg .sx-note{font-size:11px;line-height:1.4;text-transform:none;letter-spacing:0;min-height:1em}
.sx-pop{position:fixed;inset:0;z-index:70;background:rgba(14,14,12,.6);display:grid;place-items:center;padding:16px;font-family:"IBM Plex Mono",ui-monospace,Menlo,monospace}
.sx-pop[hidden]{display:none}
.sx-pop .sx-card{position:relative;max-width:420px;width:100%;background:#F6F6F2;color:${INK};border:3px solid ${INK};box-shadow:12px 12px 0 ${GOLD};padding:28px 24px 22px;text-align:left;animation:sx-in .25s ease-out}
.sx-pop .sx-sw{width:56px;height:56px;background:${INK};padding:8px;margin-bottom:16px}
.sx-pop h2{font-family:"Archivo","Helvetica Neue",Arial,sans-serif;font-weight:900;font-stretch:80%;text-transform:uppercase;font-size:34px;line-height:.95;margin:0 0 10px}
.sx-pop p{font-size:14px;line-height:1.5;margin:0 0 18px}
.sx-pop button{appearance:none;font:inherit;font-weight:700;text-transform:uppercase;letter-spacing:.05em;background:${GOLD};color:${INK};border:3px solid ${INK};padding:10px 16px;cursor:pointer}
.sx-pop button:hover{background:${INK};color:${GOLD}}
@keyframes sx-in{from{transform:translateY(10px) scale(.97);opacity:0}}
@media (prefers-reduced-motion:reduce){.sx-pop .sx-card{animation:none}}
@media print{.sx,.sx-fab{display:none}}
@media (prefers-reduced-motion:reduce){.sx-fab *{transition:none!important}}
`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

const ICON = {
  heart: f => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.6.1.2.4.2.5 0 .7-1.4 2.2-2.6 4.3-2.6 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z" fill="${f ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2"/></svg>`,
  share: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v13M6.5 8.5 12 3l5.5 5.5M4 14v6h16v-6" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>`,
  talk: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18v12H9l-5 4v-4H3z" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>`,
  swirl: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3a13 13 0 0 1 11.8 13 11 11 0 0 1-11.6 10.6A9 9 0 0 1 7.6 18 7.2 7.2 0 0 1 14.8 10.8 5.4 5.4 0 0 1 20 16a3.6 3.6 0 0 1-3.6 3.5" fill="none" stroke="${GOLD}" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="16" r="1.9" fill="${GOLD}"/></svg>`
};

/* ---------- like · share · comments ---------- */
function bar(el, o){
  const path = o.path, url = SITE + path, title = o.title || document.title;
  const liked = new Set(store.get('beli-liked', []));
  el.classList.add('sx');
  el.innerHTML = `
    <div class="sx-row">
      ${ON ? `<button class="sx-b sx-like" type="button" aria-pressed="${liked.has(path)}" aria-label="Like">${ICON.heart(liked.has(path))}<span class="sx-n">Like</span></button>` : ''}
      <button class="sx-b sx-sh" type="button" aria-expanded="false">${ICON.share}<span>Share</span></button>
      ${ON ? `<button class="sx-b sx-cm" type="button" aria-expanded="false">${ICON.talk}<span class="sx-cn">Comments</span></button>` : ''}
    </div>
    <div class="sx-share" hidden>
      <a class="sx-b" href="https://wa.me/?text=${encodeURIComponent(title + ' ' + url)}" target="_blank" rel="noopener">WhatsApp</a>
      <a class="sx-b" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}" target="_blank" rel="noopener">LinkedIn</a>
      <a class="sx-b" href="https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}" target="_blank" rel="noopener">X</a>
      <a class="sx-b" href="mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}">Email</a>
      <button class="sx-b sx-copy" type="button">Copy link</button>
    </div>
    ${ON ? `<div class="sx-c" hidden>
      <p class="sx-h">Comments</p>
      <div class="sx-list" aria-live="polite"></div>
      <form class="sx-f">
        <input name="author" maxlength="60" placeholder="Your name" required autocomplete="name">
        <textarea name="message" maxlength="2000" placeholder="Say something" required></textarea>
        <label class="sx-hp" aria-hidden="true">Website <input name="website" tabindex="-1" autocomplete="off"></label>
        <button class="sx-b sx-go" type="submit">Post</button>
        <div class="sx-msg" role="status"></div>
      </form>
    </div>` : ''}`;

  // share
  const shBtn = el.querySelector('.sx-sh'), shRow = el.querySelector('.sx-share');
  shBtn.addEventListener('click', () => {
    if(navigator.share && matchMedia('(pointer:coarse)').matches){ navigator.share({ title, url }).catch(() => {}); return; }
    shRow.hidden = !shRow.hidden; shBtn.setAttribute('aria-expanded', !shRow.hidden);
  });
  el.querySelector('.sx-copy').addEventListener('click', e => {
    const b = e.currentTarget, done = () => { b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy link', 1600); };
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(done, () => { prompt('Copy this link', url); });
  });
  if(!ON) return;

  // likes
  const lk = el.querySelector('.sx-like'), ln = el.querySelector('.sx-n');
  const show = n => { ln.textContent = n ? n + (n === 1 ? ' like' : ' likes') : 'Like'; };
  api('rpc/like_count', { p: path }).then(show).catch(() => {});
  lk.addEventListener('click', () => {
    const now = !liked.has(path);
    lk.setAttribute('aria-pressed', now); lk.querySelector('svg').outerHTML = ICON.heart(now);
    now ? liked.add(path) : liked.delete(path); store.set('beli-liked', [...liked]);
    api('rpc/like_page', { p: path, vid: voter(), liked: now }).then(show).catch(() => {});
  });

  // comments
  const cBtn = el.querySelector('.sx-cm'), cBox = el.querySelector('.sx-c'), list = el.querySelector('.sx-list'), cn = el.querySelector('.sx-cn');
  let count = 0;
  const item = c => `<div class="sx-item"><div class="sx-who">${esc(c.name)} · ${when(c.created_at)}</div><div class="sx-txt">${esc(c.body)}</div></div>`;
  const label = () => { cn.textContent = count ? count + (count === 1 ? ' comment' : ' comments') : 'Comments'; };
  const render = rows => { count = rows.length; label(); list.innerHTML = rows.length ? rows.map(item).join('') : '<p class="sx-empty">No comments yet.</p>'; };
  api('comments?select=id,name,body,created_at&order=created_at.asc&page=eq.' + encodeURIComponent(path)).then(render).catch(() => render([]));
  cBtn.addEventListener('click', () => {
    cBox.hidden = !cBox.hidden; cBtn.setAttribute('aria-expanded', !cBox.hidden);
    if(!cBox.hidden){ const n = cBox.querySelector('[name=author]'); n.value = n.value || store.get('beli-name', ''); (n.value ? cBox.querySelector('textarea') : n).focus(); }
  });
  const f = el.querySelector('.sx-f'), msg = el.querySelector('.sx-msg');
  f.addEventListener('submit', e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f)), go = f.querySelector('.sx-go');
    go.disabled = true; msg.textContent = 'Posting…';
    api('rpc/add_comment', { p: path, author: d.author, message: d.message, website: d.website || '' })
      .then(rows => {
        store.set('beli-name', d.author.trim());
        if(rows && rows[0]){ if(!count) list.innerHTML = ''; list.insertAdjacentHTML('beforeend', item(rows[0])); count++; label(); }
        f.querySelector('textarea').value = ''; msg.textContent = 'Posted.';
      })
      .catch(err => { msg.textContent = err.message; })
      .finally(() => { go.disabled = false; });
  });
}

/* ---------- email sign-up ---------- */
function subscribe(el){
  if(!ON){ el.hidden = true; return; }
  el.hidden = false; el.classList.add('sx');
  el.innerHTML = `<div class="sx-sub">
    <p class="sx-t">New posts, by email</p>
    <span>Poems, prose, POVs and reports, when they go up. Unsubscribe from any email.</span>
    <form><input type="email" name="addr" placeholder="you@email.com" required autocomplete="email" aria-label="Email">
      <label class="sx-hp" aria-hidden="true">Website <input name="website" tabindex="-1" autocomplete="off"></label>
      <button class="sx-b sx-go" type="submit">Subscribe</button></form>
    <div class="sx-msg" role="status"></div></div>`;
  const f = el.querySelector('form'), msg = el.querySelector('.sx-msg');
  f.addEventListener('submit', e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f)), go = f.querySelector('.sx-go');
    go.disabled = true; msg.textContent = 'Adding you…';
    api('rpc/subscribe', { addr: d.addr, website: d.website || '' })
      .then(() => { window.track && track('email-signup'); f.reset(); msg.textContent = ''; thanks(); })
      .catch(err => { msg.textContent = err.message; })
      .finally(() => { go.disabled = false; });
  });
}

function thanks(){
  let p = document.querySelector('.sx-pop');
  if(!p){
    p = document.createElement('div'); p.className = 'sx-pop'; p.setAttribute('role','dialog'); p.setAttribute('aria-modal','true'); p.setAttribute('aria-labelledby','sx-pop-t');
    p.innerHTML = `<div class="sx-card"><div class="sx-sw">${ICON.swirl}</div><h2 id="sx-pop-t">Thank you</h2>
      <p>You're on the list. You'll get an email when something new goes up, and you can unsubscribe from any of them.</p>
      <button type="button">Back to reading</button></div>`;
    document.body.appendChild(p);
    const close = () => { p.hidden = true; };
    p.addEventListener('click', e => { if(e.target === p || e.target.closest('button')) close(); });
    document.addEventListener('keydown', e => { if(e.key === 'Escape' && !p.hidden) close(); });
  }
  p.hidden = false; p.querySelector('button').focus();
}

/* ---------- unsubscribe page ---------- */
function unsubscribe(el){
  const t = new URLSearchParams(location.search).get('t');
  if(!ON || !t){ el.textContent = 'This unsubscribe link is not complete. Reply to any email and you will be removed.'; return; }
  api('rpc/unsubscribe', { t }).then(ok => { el.textContent = ok ? "You're unsubscribed. No more emails." : 'This link has already been used, or is not valid.'; })
    .catch(() => { el.textContent = 'Something went wrong. Reply to any email and you will be removed.'; });
}

/* ---------- floating contact button ---------- */
function fab(){
  if(document.body.hasAttribute('data-nofab') || (!B.book && !B.linkedin && !B.email)) return;
  const w = document.createElement('div'); w.className = 'sx-fab';
  w.innerHTML = `<div class="sx-menu" id="sx-menu" hidden role="dialog" aria-label="Contact Utkarsh">
      <form class="sx-msg" novalidate>
        <b>Write to me</b>
        <input name="n" type="text" placeholder="Your name" autocomplete="name" maxlength="80" required aria-label="Your name">
        <input name="e" type="email" placeholder="Your email, so I can reply" autocomplete="email" maxlength="254" required aria-label="Your email">
        <textarea name="m" placeholder="What's on your mind?" maxlength="4000" required aria-label="Message"></textarea>
        <input class="sx-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <button class="sx-send" type="submit">Send</button>
        <p class="sx-note" aria-live="polite"></p>
      </form>
      ${B.book ? `<a href="${esc(B.book)}" target="_blank" rel="noopener"><span>Google Meet<small>Book 30 minutes</small></span><span>↗</span></a>` : ''}
      ${B.linkedin ? `<a href="${esc(B.linkedin)}" target="_blank" rel="noopener"><span>LinkedIn<small>Message me</small></span><span>↗</span></a>` : ''}
    </div>
    <button class="sx-btn" type="button" aria-expanded="false" aria-controls="sx-menu">${ICON.swirl}<span>Let’s talk</span></button>`;
  document.body.appendChild(w);
  const btn = w.querySelector('.sx-btn'), menu = w.querySelector('.sx-menu'), form = w.querySelector('form'),
        note = w.querySelector('.sx-note'), send = w.querySelector('.sx-send');
  const set = open => { menu.hidden = !open; btn.setAttribute('aria-expanded', open); if(open) setTimeout(() => form.n.focus(), 30); };
  btn.addEventListener('click', e => { e.stopPropagation(); set(menu.hidden); });
  document.addEventListener('click', e => { if(!w.contains(e.target)) set(false); });
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && !menu.hidden){ set(false); btn.focus(); } });

  // the message goes to the database, which emails it on; if that is not set up, the visitor's mail app takes over
  const mailto = (n, e, m) => 'mailto:' + encodeURIComponent(B.email) + '?subject=' + encodeURIComponent('Hello from ' + n) +
    '&body=' + encodeURIComponent(m + '\n\n' + n + (e ? ' (' + e + ')' : ''));
  form.addEventListener('submit', ev => {
    ev.preventDefault();
    const n = form.n.value.trim(), e = form.e.value.trim(), m = form.m.value.trim();
    if(!n || !m){ note.textContent = 'A name and a message, please.'; return; }
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)){ note.textContent = 'I’ll need an email to reply to.'; return; }
    const fallback = why => { note.textContent = why; if(B.email) location.href = mailto(n, e, m); };
    if(!ON){ fallback('Opening your mail app with the message ready.'); return; }
    send.disabled = true; note.textContent = 'Sending…';
    api('rpc/send_message', { n, e, m, website: form.website.value })
      .then(() => { window.track && track('message-sent'); form.reset(); note.textContent = 'Sent. I’ll reply to ' + e + '.'; })
      .catch(err => { if(/too many|look right|characters/i.test(err.message)) note.textContent = err.message;
                      else fallback('Couldn’t send from here, so I’ve opened your mail app with it instead.'); })
      .finally(() => { send.disabled = false; });
  });

  // docked as a tab at the top centre; floating at the bottom right once you scroll
  const bar = document.querySelector('.top, .bar'), canDock = document.body.hasAttribute('data-fab-dock');
  let docked = null;
  const place = () => {
    const dock = canDock && innerWidth >= 760 && scrollY < Math.min(innerHeight * 0.6, 480);   // phones: always floating
    if(dock !== docked){
      docked = dock; set(false);
      w.style.opacity = '0';
      setTimeout(() => { w.classList.toggle('docked', dock); position(); w.style.opacity = '1'; }, docked === null ? 0 : 160);
    } else position();
  };
  const position = () => {
    if(!w.classList.contains('docked')){ w.style.top = ''; return; }
    const r = bar ? bar.getBoundingClientRect() : { bottom: 0 };
    w.style.top = Math.max(0, r.bottom - 3) + 'px';
  };
  place();
  addEventListener('scroll', place, { passive: true });
  addEventListener('resize', place);
}

/* ---------- click counts (GoatCounter, no cookies) ---------- */
function analytics(){
  if(document.querySelector('[data-unsubscribe]')) return;   // that address carries a private token
  const waiting = [];
  // where this visit came from, remembered for the tab so clicks on later pages keep it
  let from = '';
  try{
    from = sessionStorage.getItem('beli-from');
    if(from === null){
      const q = new URLSearchParams(location.search);
      let ref = '';
      try{ const h = new URL(document.referrer).hostname; if(h !== location.hostname) ref = h; }catch(e){}
      from = q.get('utm_source') || q.get('ref') || ref;
      sessionStorage.setItem('beli-from', from);
    }
  }catch(e){ from = ''; }
  // contact and sign-up happen on many pages, so their names say which one
  const where = name => /^(lets-talk|contact-|message-sent|email-signup)/.test(name) ? name + ' on ' + location.pathname : name;
  const send = name => window.goatcounter.count({ path: where(name), title: where(name), referrer: from || 'direct', event: true });
  const flush = () => { if(window.goatcounter && window.goatcounter.count) waiting.splice(0).forEach(send); };
  window.track = name => { waiting.push(name); flush(); };
  const s = document.createElement('script');
  s.async = true; s.src = 'https://gc.zgo.at/count.js'; s.onload = flush;
  s.dataset.goatcounter = 'https://belihaazi.goatcounter.com/count';
  document.head.appendChild(s);

  const slug = t => (t || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  const text = (el, q) => slug(((q && el.querySelector(q)) || el).textContent);
  const RULES = [
    ['a.dr',              el => 'door-' + text(el, 'h2')],
    ['.sx-btn',           el => el.getAttribute('aria-expanded') === 'false' && 'lets-talk-open'],
    ['.sx-menu > a',      el => 'contact-' + text(el, 'span')],
    ['#book-btn',         () => 'contact-book-a-slot'],
    ['details.room:not([open]) > summary', el => 'room-' + el.parentNode.id],
    ['#gbtn',             () => 'povs-read'],
    ['.pcard',            el => 'pov-' + el.dataset.s],
    ['.ptab',             el => 'shelf-' + slug(el.dataset.s)],
    ['a.talk',            el => 'talk-' + text(el, '.tx b')],
    ['#tabs button',      el => 'writing-' + slug(el.dataset.r)]
  ];
  // capture phase, so it also sees cards added later and buttons that stop the click going further
  document.addEventListener('click', e => {
    for(const [q, name] of RULES){
      const el = e.target.closest && e.target.closest(q);
      if(el){ const n = name(el); if(n) window.track(n); return; }
    }
  }, true);
}
analytics();

/* ---------- auto-mount ---------- */
function mount(root){
  (root || document).querySelectorAll('[data-social]:not(.sx)').forEach(el => bar(el, { path: el.dataset.social, title: el.dataset.title }));
  (root || document).querySelectorAll('[data-subscribe]').forEach(subscribe);
  (root || document).querySelectorAll('[data-unsubscribe]').forEach(unsubscribe);
}
window.Social = { bar, subscribe, mount, on: ON };
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { mount(); fab(); });
else { mount(); fab(); }
})();
