(() => {
  'use strict';
  const SUBJECTS = window.ELEC_DATA;
  const TERMS = window.ELEC_TERMS || [];
  const PUB = new Set(window.ELEC_PUBLIC_IMGS || []); // 사이트에 올린 그림: img/<key>.jpg
  const KEY = 'elec-check-v1';
  const MARK = { 1: '○', 2: '△', 3: '✕' };
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- 저장소 ---------- */
  // state = { marks: { em: { "12": 1 } }, memos: { em: { "12": "..." } }, updated }
  let state = load();
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.marks) return { marks: s.marks, memos: s.memos || {}, updated: s.updated || 0 };
    } catch (e) { /* ignore */ }
    return { marks: {}, memos: {}, updated: 0 };
  }
  function save(fromSync) {
    if (!fromSync) { state.updated = Date.now(); setTimeout(() => Sync.schedulePush(), 0); }
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      $('#saveState').textContent = '자동 저장됨 ' + new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      $('#saveState').textContent = '저장 실패: 기록 파일로 보관하세요';
    }
  }
  const getMark = (sid, n) => (state.marks[sid] && state.marks[sid][n]) || 0;
  function setMark(sid, n, m) {
    state.marks[sid] = state.marks[sid] || {};
    if (!m) delete state.marks[sid][n]; else state.marks[sid][n] = m;
    save();
  }

  /* ---------- 그림 저장 (IndexedDB, 이 브라우저에만) ---------- */
  // key: "em_001_q" / "em_001_a" / "em_001_a2" ...  value: Blob
  const idb = new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('no idb'));
    const r = indexedDB.open('elec-check-img', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('img');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  async function tx(mode, fn) {
    const db = await idb;
    return new Promise((res, rej) => {
      const t = db.transaction('img', mode); const st = t.objectStore('img');
      const out = fn(st); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error);
    });
  }
  const imgKey = (sid, n, kind) => `${sid}_${String(n).padStart(3, '0')}_${kind}`;
  async function listKeys() { return tx('readonly', (st) => st.getAllKeys()); }
  async function getImgs(sid, n, kind) {
    const pre = imgKey(sid, n, kind);
    const local = new Set(await listKeys());
    const all = new Set([...local, ...Sync.remoteKeys()]);
    const keys = [...all].filter((k) => k === pre || (k.startsWith(pre) && /^\d+$/.test(k.slice(pre.length))));
    keys.sort((a, b) => (+(a.slice(pre.length)) || 1) - (+(b.slice(pre.length)) || 1));
    const out = [];
    for (const k of keys) {
      let blob = local.has(k) ? await tx('readonly', (st) => st.get(k)) : null;
      if (!blob) { try { blob = await Sync.fetchImg(k); } catch (e) { continue; } }
      if (blob) out.push({ key: k, blob });
    }
    return out;
  }
  async function putImgLocal(key, blob) { return tx('readwrite', (st) => st.put(blob, key)); }
  async function delImgLocal(key) { return tx('readwrite', (st) => st.delete(key)); }
  async function putImg(key, blob) { await putImgLocal(key, blob); Sync.queueUp(key); }
  async function delImg(key) { await delImgLocal(key); Sync.queueDel(key); }
  async function nextKey(sid, n, kind) {
    const have = await getImgs(sid, n, kind);
    if (!have.length) return imgKey(sid, n, kind);
    const nums = have.map((h) => +(h.key.slice(imgKey(sid, n, kind).length)) || 1);
    return imgKey(sid, n, kind) + (Math.max(...nums) + 1);
  }
  let imgKeySet = new Set();
  async function refreshKeySet() { try { imgKeySet = new Set([...(await listKeys()), ...Sync.remoteKeys()]); } catch (e) { imgKeySet = new Set(Sync.remoteKeys()); } }

  /* ---------- 기기 간 동기화 (내 비공개 GitHub 저장소) ----------
   * 토큰은 각 기기 브라우저(localStorage)에만 저장되고, 사이트·공개 저장소에는 들어가지 않습니다.
   * 저장 위치: <owner>/<repo>  state.json(체크·메모), img/<key>.jpg(직접 넣은 그림)
   */
  const Sync = (() => {
    const CFG_KEY = 'elec-sync-v1', DONE_KEY = 'elec-synced-keys-v1';
    let cfg = null; try { cfg = JSON.parse(localStorage.getItem(CFG_KEY)); } catch (e) { /* */ }
    let stateSha = null, pushTimer = null, busy = Promise.resolve(), lastErr = '';
    const imgShas = {}; let remoteSet = new Set();
    const on = () => !!(cfg && cfg.token && cfg.repo);
    const synced = () => { try { return new Set(JSON.parse(localStorage.getItem(DONE_KEY)) || []); } catch (e) { return new Set(); } };
    const setSynced = (set) => localStorage.setItem(DONE_KEY, JSON.stringify([...set]));
    const api = async (path, opt = {}) => {
      const r = await fetch(`https://api.github.com/repos/${cfg.repo}/contents/${path}`, {
        ...opt,
        headers: { Authorization: `Bearer ${cfg.token}`, Accept: opt.raw ? 'application/vnd.github.raw' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opt.body ? { 'Content-Type': 'application/json' } : {}) },
        cache: 'no-store',
      });
      if (r.status === 404 && opt.allow404) return null;
      if (!r.ok) { const t = await r.text(); throw new Error(`${r.status} ${t.slice(0, 120)}`); }
      return opt.raw ? r.blob() : (r.status === 204 ? null : r.json());
    };
    const b64 = async (blob) => { const d = await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); }); return d.slice(d.indexOf(',') + 1); };
    const utf8b64 = (str) => btoa(unescape(encodeURIComponent(str)));
    const unb64 = (b) => decodeURIComponent(escape(atob(b.replace(/\n/g, ''))));
    const status = (msg, err) => { lastErr = err ? msg : ''; const el = $('#syncStatus'); if (el) { el.textContent = msg; el.classList.toggle('err', !!err); } if (err) $('#saveState').textContent = '동기화 오류'; };
    const run = (fn) => { busy = busy.then(fn).catch((e) => status('동기화 실패: ' + e.message, true)); return busy; };

    async function pushState() {
      const body = { message: '체크·메모 저장', content: utf8b64(JSON.stringify({ marks: state.marks, memos: state.memos, updated: state.updated }, null, 1)) };
      if (stateSha) body.sha = stateSha;
      try { const r = await api('state.json', { method: 'PUT', body: JSON.stringify(body) }); stateSha = r.content.sha; }
      catch (e) { if (/^409|^422/.test(e.message)) { stateSha = null; await pullState(); return; } throw e; }
      $('#saveState').textContent = '동기화됨 ' + new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    }
    async function pullState() {
      const r = await api('state.json', { allow404: true });
      if (!r) { stateSha = null; if (state.updated) await pushState(); return false; }
      stateSha = r.sha;
      const remote = JSON.parse(unb64(r.content));
      if ((remote.updated || 0) > (state.updated || 0)) {
        state.marks = remote.marks || {}; state.memos = remote.memos || {}; state.updated = remote.updated; save(true); return true;
      }
      if ((state.updated || 0) > (remote.updated || 0)) await pushState();
      return false;
    }
    async function upload(key) {
      const blob = await tx('readonly', (st) => st.get(key)); if (!blob) return;
      const body = { message: '그림 ' + key, content: await b64(blob) };
      if (imgShas[key]) body.sha = imgShas[key];
      let r;
      try { r = await api(`img/${key}.jpg`, { method: 'PUT', body: JSON.stringify(body) }); }
      catch (e) {
        if (!/^422|^409/.test(e.message)) throw e;
        const cur0 = await api(`img/${key}.jpg`, { allow404: true }); body.sha = cur0 && cur0.sha;
        r = await api(`img/${key}.jpg`, { method: 'PUT', body: JSON.stringify(body) });
      }
      imgShas[key] = r.content.sha; remoteSet.add(key); const set = synced(); set.add(key); setSynced(set);
    }
    async function remove(key) {
      let sha = imgShas[key];
      if (!sha) { const r = await api(`img/${key}.jpg`, { allow404: true }); sha = r && r.sha; }
      if (sha) await api(`img/${key}.jpg`, { method: 'DELETE', body: JSON.stringify({ message: '그림 삭제 ' + key, sha }) });
      delete imgShas[key]; remoteSet.delete(key); const set = synced(); set.delete(key); setSynced(set);
    }
    async function pullImages() {
      const list = (await api('img', { allow404: true })) || [];
      const remote = new Set();
      list.forEach((f) => { const k = f.name.replace(/\.jpg$/, ''); if (/^(em|pw|mc|ct)_\d{3}_[qa]\d*$/.test(k)) { remote.add(k); imgShas[k] = f.sha; } });
      const local = new Set(await listKeys()); const done = synced();
      let down = 0, up = 0, gone = 0;
      remoteSet = remote; // 다른 기기 그림은 문제를 열 때 받아옵니다 (데이터 절약)
      down = [...remote].filter((k) => !local.has(k)).length;
      for (const k of local) if (!remote.has(k)) {
        if (done.has(k)) { await delImgLocal(k); done.delete(k); gone++; } // 다른 기기에서 지운 그림
        else { status(`이 기기 그림 올리는 중... ${++up}`); await upload(k); done.add(k); }
      }
      setSynced(done);
      return { down, up, gone };
    }
    async function syncAll(quiet) {
      if (!on()) return;
      return run(async () => {
        status('동기화 중...');
        const changed = await pullState();
        const r = await pullImages();
        await refreshKeySet();
        status(`동기화 완료 (${new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}) · 저장소 그림 ${remoteSet.size} · 올린 그림 ${r.up}${r.gone ? ` · 지운 그림 ${r.gone}` : ''}`);
        $('#saveState').textContent = '동기화됨';
        if (changed || r.down || r.gone) { if (probOv.hidden) route(); else showImgs(); }
        if (!quiet) toast(`동기화 완료: 저장소 그림 ${remoteSet.size}장${r.up ? `, 올린 그림 ${r.up}장` : ''}`);
      });
    }
    async function fetchImg(key) {
      if (!on() || !remoteSet.has(key)) return null;
      const blob = await api(`img/${key}.jpg`, { raw: true });
      await putImgLocal(key, blob); const set = synced(); set.add(key); setSynced(set);
      return blob;
    }
    return {
      on, syncAll, fetchImg, remoteKeys: () => (on() ? [...remoteSet] : []), cfg: () => cfg,
      configure(c) { cfg = c; localStorage.setItem(CFG_KEY, JSON.stringify(c)); stateSha = null; },
      disconnect() { cfg = null; localStorage.removeItem(CFG_KEY); status('동기화 꺼짐'); },
      schedulePush() { if (!on()) return; clearTimeout(pushTimer); pushTimer = setTimeout(() => run(pushState), 2000); },
      queueUp(key) { if (on()) run(() => upload(key)); },
      queueDel(key) { if (on()) run(() => remove(key)); },
      lastErr: () => lastErr,
    };
  })();

  /* ---------- 저장 코드 (체크만, 2비트씩) ---------- */
  function encode() {
    const bits = [];
    SUBJECTS.forEach((s) => { for (let n = 1; n <= s.count; n++) bits.push(getMark(s.id, n)); });
    const bytes = new Uint8Array(Math.ceil(bits.length / 4));
    bits.forEach((v, i) => { bytes[i >> 2] |= v << ((i & 3) * 2); });
    let end = bytes.length; while (end > 0 && !bytes[end - 1]) end--;
    let bin = ''; bytes.slice(0, Math.max(end, 1)).forEach((b) => { bin += String.fromCharCode(b); });
    return 'E1' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(code) {
    code = String(code).trim();
    const m = code.match(/[#&?]r=([A-Za-z0-9_-]+)/); if (m) code = m[1];
    if (!/^E1[A-Za-z0-9_-]+$/.test(code)) throw new Error('코드 형식이 아닙니다');
    let b64 = code.slice(2).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const marks = {}; let i = 0;
    SUBJECTS.forEach((s) => {
      marks[s.id] = {};
      for (let n = 1; n <= s.count; n++, i++) {
        const v = ((bin.charCodeAt(i >> 2) || 0) >> ((i & 3) * 2)) & 3;
        if (v) marks[s.id][n] = v;
      }
    });
    return marks;
  }
  const myLink = () => location.origin + location.pathname + '#r=' + encode();

  /* ---------- 통계 ---------- */
  function stats(s) {
    const c = { 0: 0, 1: 0, 2: 0, 3: 0 };
    for (let n = 1; n <= s.count; n++) c[getMark(s.id, n)]++;
    return c;
  }
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const bar = (c, total) => `<div class="bar" aria-hidden="true"><span class="b1" style="width:${(c[1] / total) * 100}%"></span><span class="b2" style="width:${(c[2] / total) * 100}%"></span><span class="b3" style="width:${(c[3] / total) * 100}%"></span></div>`;
  const statLine = (c, total) => `<div class="stats"><span>전체 <b>${total}</b></span><span class="s1">○ <b>${c[1]}</b></span><span class="s2">△ <b>${c[2]}</b></span><span class="s3">✕ <b>${c[3]}</b></span><span class="s0">미체크 <b>${c[0]}</b></span></div>`;
  const fmt = (sec) => { const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };

  /* ---------- 화면 ---------- */
  const app = $('#app');
  let filter = 'all';

  function renderHome() {
    const tot = { 0: 0, 1: 0, 2: 0, 3: 0 }; let all = 0;
    const cards = SUBJECTS.map((s, i) => {
      const c = stats(s); all += s.count; [0, 1, 2, 3].forEach((k) => { tot[k] += c[k]; });
      return `<a class="card subject-card" href="#/s/${s.id}">
        <span class="order">${i + 1}과목 · 큐넷 시험 순서</span>
        <h2>${esc(s.name)}</h2>
        <span class="meta">핵심빈출 ${s.count}문제 · 풀 수 있다 ${pct(c[1], s.count)}%</span>
        ${bar(c, s.count)}${statLine(c, s.count)}
      </a>`;
    }).join('');
    app.innerHTML = `
      <section class="hero">
        <h1>전기기사 필기, 과목별 핵심빈출 문제 체크</h1>
        <p>과목을 고르고 번호를 눌러 문제를 보세요. 풀어 본 뒤 ○ 풀 수 있다 · △ 애매하다 · ✕ 못 푼다로 표시하면 내가 어디까지 왔는지 한눈에 보입니다.</p>
      </section>
      <div class="card total-card">
        <b>전체 진도</b> · ${all}문제 중 ${tot[1]}문제를 풀 수 있어요 (${pct(tot[1], all)}%)
        ${bar(tot, all)}${statLine(tot, all)}
      </div>
      <div class="subject-grid">${cards}
        <a class="card subject-card" href="#/terms">
          <span class="order">처음 공부한다면</span>
          <h2>📖 용어 사전</h2>
          <span class="meta">순시값·실효값·유전율처럼 자주 나오는 말 ${TERMS.length}개를 중학생 눈높이로 정리했어요.</span>
        </a>
        <a class="card subject-card" href="#/calc">
          <span class="order">시험장 필수</span>
          <h2>🧮 계산기 사용법</h2>
          <span class="meta">fx-570ES PLUS: 도·라디안, REPLAY, 메모리, 복소수(임피던스) 계산</span>
        </a>
      </div>`;
  }

  function renderSubject(s) {
    const c = stats(s);
    const nums = s.problems.map((p) => {
      const m = getMark(s.id, p.n);
      const hasImg = imgKeySet.has(imgKey(s.id, p.n, 'q')) || PUB.has(imgKey(s.id, p.n, 'q')) || (p.qi && p.qi.length);
      return `<button class="num m${m}${p.exact ? '' : ' approx'}${hasImg ? ' has-img' : ''}" data-n="${p.n}" title="${p.n}번${p.exact ? '' : ' (영상 시각 추정)'}">${p.n}${m ? `<span class="mk">${MARK[m]}</span>` : ''}</button>`;
    }).join('');
    app.innerHTML = `
      <div class="sub-head">
        <div><a class="back" href="#/">← 과목 목록</a><h1>${esc(s.name)}</h1></div>
        <a class="video-link" href="https://youtu.be/${s.video}" target="_blank" rel="noopener">유튜브에서 전체 영상 보기 ↗</a>
      </div>
      <div class="summary">
        <div class="sum ktotal"><b>${s.count}</b><small>전체</small></div>
        <div class="sum k1"><b>${c[1]}</b><small>○ 풀 수 있다</small></div>
        <div class="sum k2"><b>${c[2]}</b><small>△ 애매하다</small></div>
        <div class="sum k3"><b>${c[3]}</b><small>✕ 못 푼다</small></div>
        <div class="sum k0"><b>${c[0]}</b><small>미체크</small></div>
      </div>
      ${bar(c, s.count)}
      <div class="filters">
        ${[['all', '전체'], ['1', '○만'], ['2', '△만'], ['3', '✕만'], ['23', '△✕ 복습'], ['0', '미체크']].map(([k, l]) => `<button class="chip${filter === k ? ' on' : ''}" data-f="${k}">${l}</button>`).join('')}
      </div>
      <div class="num-grid" id="grid">${nums}</div>`;
    applyFilter(s);
  }
  function applyFilter(s) {
    let shown = 0;
    document.querySelectorAll('#grid .num').forEach((b) => {
      const m = String(getMark(s.id, +b.dataset.n));
      const ok = filter === 'all' || filter.includes(m);
      b.classList.toggle('hidden', !ok); if (ok) shown++;
    });
    const g = $('#grid'); const e = $('.empty-msg', g);
    if (!shown && !e) g.insertAdjacentHTML('beforeend', '<p class="empty-msg">해당하는 문제가 없어요.</p>');
    if (shown && e) e.remove();
  }

  function renderTerms(q = '', subj = 'all') {
    const subs = ['all', ...new Set(TERMS.map((t) => t.subject))];
    app.innerHTML = `
      <div class="sub-head"><div><a class="back" href="#/">← 과목 목록</a><h1>📖 용어 사전</h1></div></div>
      <p class="note">완전 처음 공부하는 사람 기준으로, 문제에 자주 나오는 말을 <b>뜻 → 쉽게 말하면 → 헷갈리는 말과 비교 → 한 줄 요약</b> 순서로 정리했어요.</p>
      <div class="term-tools">
        <input id="termQ" placeholder="용어 검색 (예: 실효값, 유전율, 슬립)" value="${esc(q)}">
        <div class="filters">${subs.map((k) => `<button class="chip${subj === k ? ' on' : ''}" data-ts="${esc(k)}">${k === 'all' ? '전체' : esc(k)}</button>`).join('')}</div>
      </div>
      <div id="termList" class="term-list"></div>`;
    const list = () => {
      const qq = $('#termQ').value.trim().toLowerCase();
      const items = TERMS.filter((t) => (subj === 'all' || t.subject === subj) &&
        (!qq || [t.term, t.alias || '', t.short].join(' ').toLowerCase().includes(qq)));
      $('#termList').innerHTML = items.map(termCard).join('') || '<p class="empty-msg">찾는 용어가 없어요.</p>';
    };
    $('#termQ').addEventListener('input', list);
    app.querySelectorAll('[data-ts]').forEach((b) => b.addEventListener('click', () => { renderTerms($('#termQ').value, b.dataset.ts); }));
    list();
  }
  function termCard(t) {
    const li = (a) => (a && a.length ? `<ul>${a.map((x) => `<li>${x}</li>`).join('')}</ul>` : '');
    return `<article class="card term" id="t-${esc(t.term)}">
      <div class="term-head"><h2>${esc(t.term)}${t.alias ? ` <small>${esc(t.alias)}</small>` : ''}</h2><span class="tag">${esc(t.subject)}</span></div>
      <p class="term-short">${t.short}</p>
      ${t.why && t.why.length ? `<h3>쉽게 말하면</h3>${li(t.why)}` : ''}
      ${t.compare && t.compare.length ? `<h3>헷갈리는 말과 비교</h3>${li(t.compare)}` : ''}
      <p class="term-sum"><b>한 줄 요약</b> ${t.sum}</p>
    </article>`;
  }

  function renderCalc() {
    const C = window.ELEC_CALC || [];
    app.innerHTML = `
      <div class="sub-head"><div><a class="back" href="#/">← 과목 목록</a><h1>🧮 공학용 계산기 사용법</h1></div><span class="meta">CASIO fx-570ES PLUS 기준</span></div>
      <nav class="toc">${C.map((c, i) => `<a href="#/calc" data-jump="c${i}">${esc(c.title)}</a>`).join('')}</nav>
      ${C.map((c, i) => `<article class="card term" id="c${i}">
        <div class="term-head"><h2>${c.title}</h2><span class="tag">${esc(c.tag)}</span></div>
        <ul>${c.body.map((b) => `<li>${b}</li>`).join('')}</ul>
        ${c.tip ? `<p class="term-sum"><b>팁</b> ${c.tip}</p>` : ''}
      </article>`).join('')}`;
    app.querySelectorAll('[data-jump]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); document.getElementById(a.dataset.jump).scrollIntoView({ behavior: 'smooth' }); }));
  }

  /* ---------- 문제 보기 ---------- */
  const probOv = $('#probOverlay');
  let cur = null; // { s, n }
  function openProb(s, n) {
    cur = { s, n };
    const p = s.problems[n - 1];
    $('#probSubject').textContent = s.name;
    $('#probTitle').textContent = `${n}번 문제`;
    const qt = $('#probText');
    qt.hidden = !p.q; qt.textContent = p.q || '';
    $('#videoBox').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${s.video}?start=${p.t}&rel=0&playsinline=1" title="${esc(s.name)} ${n}번 문제 영상" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    $('#timeHint').innerHTML = `영상 ${fmt(p.t)}부터 ${n}번 문제가 나옵니다${p.exact ? '' : ' (앞뒤 문제로 추정한 시각이라 조금 앞뒤로 움직여 찾아 주세요)'}. 문제를 보고 멈춘 뒤 직접 풀어 보세요. · <a href="https://youtu.be/${s.video}?t=${p.t}" target="_blank" rel="noopener">유튜브에서 열기 ↗</a>`;
    $('#solBox').hidden = true;
    $('#solText').innerHTML = p.a ? esc(p.a) : `풀이 그림이 없으면 위 '영상으로 보기'를 이어서 재생하면 바로 풀이가 나옵니다.<br>모르는 말이 나오면 <a href="#/terms">📖 용어 사전</a>에서 찾아보세요.`;
    const rel = TERMS.filter((x) => s.name.startsWith(x.subject.slice(0, 4)) || (s.id === 'ct' && x.subject.startsWith('회로')));
    if (rel.length) $('#solText').insertAdjacentHTML('beforeend', `<div class="term-chips"><span>${esc(s.name)} 기본 용어:</span>${rel.map((x) => `<a class="chip" href="#/terms/${encodeURIComponent(x.term)}">${esc(x.term)}</a>`).join('')}</div>`);
    $('#memo').value = (state.memos[s.id] && state.memos[s.id][n]) || '';
    paintMarks();
    showImgs();
    $('#prevProb').disabled = n <= 1; $('#nextProb').disabled = n >= s.count;
    probOv.hidden = false; document.body.style.overflow = 'hidden';
    const h = `#/s/${s.id}/${n}`; if (location.hash !== h) history.replaceState(null, '', h);
  }
  const urls = [];
  async function showImgs() {
    if (!cur) return;
    const { s, n } = cur; const p = s.problems[n - 1];
    urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    for (const kind of ['q', 'a']) {
      const box = $('#' + kind + 'Imgs');
      let items = [];
      try { items = await getImgs(s.id, n, kind); } catch (e) { /* no idb */ }
      if (!cur || cur.s !== s || cur.n !== n) return;
      const pubList = (p[kind + 'i'] || []).slice();
      [imgKey(s.id, n, kind), imgKey(s.id, n, kind) + '2', imgKey(s.id, n, kind) + '3'].forEach((k) => { if (PUB.has(k)) pubList.push('img/' + k + '.jpg'); });
      const pub = pubList.map((src) => `<figure><img src="${esc(src)}" alt="${n}번 ${kind === 'q' ? '문제' : '풀이'}" loading="lazy"></figure>`).join('');
      box.innerHTML = pub + items.map((it) => {
        const u = URL.createObjectURL(it.blob); urls.push(u);
        return `<figure><img src="${u}" alt="${n}번 ${kind === 'q' ? '문제' : '풀이'} 그림"><button class="img-del" data-del="${it.key}" title="이 그림 지우기">지우기</button></figure>`;
      }).join('');
      const has = !!(pub || items.length);
      $('#' + kind + 'Empty').hidden = has;
      if (kind === 'q') $('#videoWrap').open = !has;
      if (kind === 'a') $('#toggleSol').textContent = $('#solBox').hidden ? (has ? `풀이 보기 (그림 ${pubList.length + items.length}장)` : '풀이 보기 (메모·영상 안내)') : '풀이 닫기';
      if (kind === 'a') cur.hasA = has;
    }
  }
  async function shrink(file, max = 1600) {
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
      const out = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.85));
      return out && out.size < file.size ? out : file;
    } catch (e) { return file; }
  }
  async function addImgs(kind, files) {
    if (!cur) return;
    const imgs = [...files].filter((f) => f.type.startsWith('image/'));
    for (const f of imgs) await putImg(await nextKey(cur.s.id, cur.n, kind), await shrink(f));
    await refreshKeySet();
    if (imgs.length) { if (kind === 'a') $('#solBox').hidden = false; toast(`${kind === 'q' ? '문제' : '풀이'} 그림을 넣었어요.`); showImgs(); }
  }
  document.querySelectorAll('[data-addimg]').forEach((inp) => inp.addEventListener('change', async (e) => { await addImgs(inp.dataset.addimg, e.target.files); e.target.value = ''; }));
  probOv.addEventListener('click', async (e) => {
    const d = e.target.closest('[data-del]');
    if (d && confirm('이 그림을 지울까요?')) { await delImg(d.dataset.del); await refreshKeySet(); showImgs(); }
    const im = e.target.closest('.img-slot img');
    if (im) window.open(im.src, '_blank');
  });
  probOv.addEventListener('dragover', (e) => { const z = e.target.closest('[data-drop]'); if (z) { e.preventDefault(); z.classList.add('drag'); } });
  probOv.addEventListener('dragleave', (e) => { const z = e.target.closest('[data-drop]'); if (z) z.classList.remove('drag'); });
  probOv.addEventListener('drop', (e) => {
    const z = e.target.closest('[data-drop]'); if (!z) return;
    e.preventDefault(); z.classList.remove('drag');
    addImgs(z.dataset.drop, e.dataTransfer.files);
  });
  document.addEventListener('paste', (e) => {
    if (probOv.hidden || !cur) return;
    const files = [...(e.clipboardData || {}).items || []].filter((i) => i.type.startsWith('image/')).map((i) => i.getAsFile());
    if (!files.length) return;
    e.preventDefault();
    addImgs($('#qEmpty').hidden ? 'a' : 'q', files);
  });
  async function importImageFiles(files) {
    const re = /^(em|pw|mc|ct)_(\d{1,3})_(q|a)(\d*)\.(jpe?g|png|webp|gif)$/i;
    let ok = 0, skip = 0;
    for (const f of files) {
      const m = f.name.match(re);
      if (!m) { skip++; continue; }
      const key = `${m[1].toLowerCase()}_${m[2].padStart(3, '0')}_${m[3].toLowerCase()}${m[4] && m[4] !== '1' ? m[4] : ''}`;
      await putImg(key, f); ok++;
    }
    await refreshKeySet();
    toast(`그림 ${ok}장을 불러왔어요${skip ? ` (이름이 맞지 않는 ${skip}개는 건너뜀)` : ''}.`);
    updateImgCount(); route();
  }
  function updateImgCount() { $('#imgCount').textContent = imgKeySet.size ? `지금 이 브라우저에 그림 ${imgKeySet.size}장이 있어요.` : ''; }
  $('#importFolder').addEventListener('change', (e) => { importImageFiles([...e.target.files]); e.target.value = ''; });
  $('#importImgs').addEventListener('change', (e) => { importImageFiles([...e.target.files]); e.target.value = ''; });

  function closeProb() {
    probOv.hidden = true; document.body.style.overflow = ''; $('#videoBox').innerHTML = '';
    if (cur) { history.replaceState(null, '', `#/s/${cur.s.id}`); renderSubject(cur.s); }
    cur = null;
  }
  function paintMarks() {
    const m = getMark(cur.s.id, cur.n);
    probOv.querySelectorAll('.mark-btn').forEach((b) => b.classList.toggle('on', +b.dataset.mark === m));
  }
  function mark(m) {
    if (!cur) return;
    setMark(cur.s.id, cur.n, getMark(cur.s.id, cur.n) === m ? 0 : m);
    paintMarks();
  }
  probOv.querySelectorAll('.mark-btn').forEach((b) => b.addEventListener('click', () => mark(+b.dataset.mark)));
  const toggleSol = () => { const b = $('#solBox'); b.hidden = !b.hidden; showImgs(); };
  $('#toggleSol').addEventListener('click', toggleSol);
  $('#memo').addEventListener('input', (e) => {
    if (!cur) return;
    state.memos[cur.s.id] = state.memos[cur.s.id] || {};
    if (e.target.value.trim()) state.memos[cur.s.id][cur.n] = e.target.value; else delete state.memos[cur.s.id][cur.n];
    save();
  });
  $('#prevProb').addEventListener('click', () => cur && cur.n > 1 && openProb(cur.s, cur.n - 1));
  $('#nextProb').addEventListener('click', () => cur && cur.n < cur.s.count && openProb(cur.s, cur.n + 1));

  /* ---------- 저장·불러오기 창 ---------- */
  const saveOv = $('#saveOverlay');
  function openSave() {
    updateImgCount(); paintSync();
    $('#myLink').value = myLink(); $('#myCode').value = encode(); $('#importCode').value = '';
    saveOv.hidden = false; document.body.style.overflow = 'hidden';
  }
  function closeSave() { saveOv.hidden = true; if (probOv.hidden) document.body.style.overflow = ''; }
  $('#openSave').addEventListener('click', openSave);
  function paintSync() {
    const c = Sync.cfg();
    $('#syncOff').hidden = Sync.on(); $('#syncOn').hidden = !Sync.on();
    if (c) $('#syncRepo').value = c.repo || 'alexlee23/elec-data';
    if (Sync.on()) $('#syncRepoShow').textContent = c.repo;
  }
  $('#syncConnect').addEventListener('click', async () => {
    const repo = $('#syncRepo').value.trim().replace(/^https:\/\/github.com\//, '').replace(/\/$/, '');
    const token = $('#syncToken').value.trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !token) { toast('저장소 이름과 토큰을 넣어 주세요.'); return; }
    try {
      const r = await fetch(`https://api.github.com/repos/${repo}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' } });
      if (!r.ok) throw new Error(r.status === 404 ? '저장소를 찾을 수 없어요 (이름이나 토큰 권한 확인)' : '토큰을 확인해 주세요 (' + r.status + ')');
      const info = await r.json();
      if (!info.private && !confirm('이 저장소는 공개라서 올린 풀이를 누구나 볼 수 있어요. 그래도 연결할까요?')) return;
    } catch (e) { toast(e.message); return; }
    Sync.configure({ repo, token }); $('#syncToken').value = ''; paintSync();
    await Sync.syncAll();
  });
  $('#syncNow').addEventListener('click', () => Sync.syncAll());
  $('#syncDisconnect').addEventListener('click', () => { if (confirm('이 기기에서 동기화를 끌까요? (이미 저장된 그림과 기록은 그대로 남아요)')) { Sync.disconnect(); paintSync(); } });
  saveOv.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const inp = $('#' + b.dataset.copy);
    try { await navigator.clipboard.writeText(inp.value); } catch (e) { inp.select(); document.execCommand('copy'); }
    toast('복사했어요. 카톡 나에게 보내기 등에 붙여 넣어 보관하세요.');
  }));
  const blobToData = (b) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });
  $('#downloadFile').addEventListener('click', async () => {
    const images = {};
    try { for (const k of await listKeys()) images[k] = await blobToData(await tx('readonly', (st) => st.get(k))); } catch (e) { /* no idb */ }
    const data = { app: 'elec-check', version: 1, saved: new Date().toISOString(), code: encode(), marks: state.marks, memos: state.memos, images };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = `전기기사체크_${new Date().toISOString().slice(0, 10)}.json`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  function applyImport(marks, memos) {
    if (!confirm('지금 이 브라우저의 체크 기록을 불러온 기록으로 바꿀까요?')) return false;
    state.marks = marks; if (memos) state.memos = memos; save(); route();
    toast('기록을 불러왔어요.'); return true;
  }
  $('#importCodeBtn').addEventListener('click', () => {
    try { if (applyImport(decode($('#importCode').value))) closeSave(); } catch (e) { toast('코드를 읽지 못했어요. 다시 복사해 붙여 넣어 주세요.'); }
  });
  $('#importFile').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!d.marks) throw new Error();
      if (applyImport(d.marks, d.memos || {})) {
        let n = 0;
        for (const [k, v] of Object.entries(d.images || {})) { if (/^(em|pw|mc|ct)_\d{3}_[qa]\d*$/.test(k)) { await putImg(k, await (await fetch(v)).blob()); n++; } }
        await refreshKeySet(); if (n) toast(`기록과 그림 ${n}장을 불러왔어요.`);
        closeSave(); route();
      }
    } catch (err) { toast('기록 파일을 읽지 못했어요.'); }
    e.target.value = '';
  });
  $('#resetAll').addEventListener('click', () => {
    if (!confirm('모든 체크와 메모를 지울까요? 되돌릴 수 없어요.')) return;
    state = { marks: {}, memos: {}, updated: 0 }; save(); closeSave(); route();
  });

  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => (b.closest('#probOverlay') ? closeProb() : closeSave())));
  [probOv, saveOv].forEach((ov) => ov.addEventListener('click', (e) => { if (e.target === ov) (ov === probOv ? closeProb() : closeSave()); }));
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea')) return;
    if (e.key === 'Escape') { if (!saveOv.hidden) closeSave(); else if (!probOv.hidden) closeProb(); return; }
    if (probOv.hidden || !saveOv.hidden) return;
    if (e.key === 'ArrowLeft') $('#prevProb').click();
    else if (e.key === 'ArrowRight') $('#nextProb').click();
    else if (['1', '2', '3'].includes(e.key)) mark(+e.key);
    else if (e.key === ' ') { e.preventDefault(); toggleSol(); }
  });

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 2600);
  }

  /* ---------- 라우팅 ---------- */
  app.addEventListener('click', (e) => {
    const num = e.target.closest('.num');
    if (num) { const s = SUBJECTS.find((x) => location.hash.startsWith('#/s/' + x.id)); if (s) openProb(s, +num.dataset.n); return; }
    const chip = e.target.closest('[data-f]');
    if (chip) { filter = chip.dataset.f; app.querySelectorAll('[data-f]').forEach((c) => c.classList.toggle('on', c === chip)); const s = SUBJECTS.find((x) => location.hash.startsWith('#/s/' + x.id)); if (s) applyFilter(s); }
  });
  function setNav(k) { document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === k)); }
  function route() {
    if (!saveOv.hidden) closeSave();
    const h = location.hash;
    const r = h.match(/^#r=([A-Za-z0-9_-]+)/);
    if (r) {
      history.replaceState(null, '', '#/');
      try { applyImport(decode('E1' + r[1].replace(/^E1/, ''))); } catch (e) { toast('기록 링크를 읽지 못했어요.'); }
    }
    const m = location.hash.match(/^#\/s\/(\w+)(?:\/(\d+))?/);
    if (m) {
      const s = SUBJECTS.find((x) => x.id === m[1]);
      if (s) {
        setNav('home');
        renderSubject(s);
        if (m[2] && +m[2] >= 1 && +m[2] <= s.count) openProb(s, +m[2]); else if (!probOv.hidden) { probOv.hidden = true; $('#videoBox').innerHTML = ''; document.body.style.overflow = ''; }
        window.scrollTo(0, 0); return;
      }
    }
    if (!probOv.hidden) { probOv.hidden = true; $('#videoBox').innerHTML = ''; document.body.style.overflow = ''; cur = null; }
    if (location.hash.startsWith('#/calc')) { setNav('calc'); renderCalc(); window.scrollTo(0, 0); return; }
    if (location.hash.startsWith('#/terms')) { setNav('terms'); renderTerms(decodeURIComponent(location.hash.slice(8) || '')); window.scrollTo(0, 0); return; }
    filter = 'all';
    setNav('home');
    renderHome();
  }
  window.addEventListener('hashchange', route);
  if (state.updated) $('#saveState').textContent = '자동 저장됨';
  route();
  refreshKeySet().then(() => { if (imgKeySet.size && location.hash.startsWith('#/s/') && probOv.hidden) route(); Sync.syncAll(true); });
  let lastFocusSync = Date.now();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastFocusSync > 60000) { lastFocusSync = Date.now(); Sync.syncAll(true); } });
})();
