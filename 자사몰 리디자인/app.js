(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const nb = t => esc(t).replace(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+/g, m => `<span class="nb">${m}</span>`);
  const won = n => n.toLocaleString('ko-KR') + '원';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SITE = 'https://www.babyseatmall.net/';
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const smooth = () => calm() ? 'auto' : 'smooth';
  const EASE = 'cubic-bezier(.22,.8,.24,1)';
  const enter = (el, y = 8, ms = 320) => { if (el && !calm()) el.animate([{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], { duration: ms, easing: EASE }); };

  const CATS = [
    { k: 'carseat', ko: '카시트', en: 'CARSEAT', img: '11695' },
    { k: 'stroller', ko: '유모차', en: 'STROLLER', img: '10601' },
    { k: 'carrier', ko: '아기띠', en: 'BABY CARRIER', img: '8695' },
    { k: 'bed', ko: '아기침대', en: 'BABY BED', img: '10364' },
    { k: 'airpocket', ko: '에어포켓', en: 'AIR POCKET', img: '10988' },
    { k: 'acc', ko: '악세서리', en: 'ACCESSORIES', img: '11100' }
  ];
  const CAT = Object.fromEntries(CATS.map(c => [c.k, c]));
  const SUBS = {
    carseat: [['바구니 카시트', /바구니|블리바 픽스|모듈러/], ['신생아 카시트', /원픽스|블리바 360|트웰브/], ['토들러 카시트', /토들러/], ['주니어 카시트', /주니어|부스터|스쿨버스|멀티/], ['휴대용 카시트', /이지캐리/]],
    stroller: [['유모차', /리노 (모노|월넛|클라우드)|스페이스 휴대용 유모차 (팬텀|섀도우|로즈|타프)|절충형/], ['캐리콧', /캐리콧/], ['패키지', /패키지|\+ ?블리바|바구니/]],
    bed: [['신생아 침대', /신생아|5in1|루이 아기침대|리우 신생아/], ['확장팩', /확장팩/], ['모빌·포켓', /토이바|포켓|모기장/]],
    airpocket: [['쿨시트', /쿨시트/], ['온열·기타', /온열|배터리|필터/]],
    carrier: [['아기띠', /아기띠 (모카|차콜|아이보리|풀)|아기띠|루이 스포츠/], ['슬링·악세', /슬링|후드|힙시트 벨트/]],
    acc: []
  };

  // ---------- data → series ----------
  const COLOR_RE = /(인디고 블랙|세이지 그레이|클레이 베이지|피오니 ?핑크|오닉 차콜|너티 베이지|에어 블랙|에어 그레이|에어 베이지|스톤 그레이|마블 블랙|머시룸|샌드 베이지|제트 블랙|미드나이트 블랙|메쉬블랙|소프트그레이|모카 베이지|인디 핑크|웜그레이|모스 그레이|샴페인 핑크|블루블랙|라이트그레이|라이트핑크|타프 ?베이지|모노 블랙|월넛 브라운|클라우드 베이지|팬텀 블랙|섀도우 그레이|로즈 쿼츠|로즈 핑크|펄그레이|모카 그레이|아이보리|차콜|블랙|베이지|그레이|핑크|에크루)/g;
  const seenSrc = new Set();
  const items = window.PRODUCTS.filter(p => { const k = p.src || p.id; if (seenSrc.has(k)) return false; seenSrc.add(k); return true; }).map(p => {
    const raw = p.name.trim();
    const pre = raw.startsWith('(1+1)') ? '(1+1)' : '';
    const [t0, ...rest] = raw.slice(pre.length).split('+');
    const title = (pre + t0).trim();
    const colors = (title.match(COLOR_RE) || []).join(' ');
    const base = title.replace(COLOR_RE, '').replace(/ISOFIX/gi, '').replace(/\[.*?\]/g, '').replace(/\s*\/\s*$/, '').replace(/\s+/g, ' ').trim();
    return { ...p, title, base: base || title, colors, opt: rest.map(s => s.trim()).filter(Boolean), img2: `assets/img/${p.id}.jpg` };
  });
  const byId = Object.fromEntries(items.map(p => [p.id, p]));
  const seriesMap = new Map();
  items.forEach(p => {
    const key = p.cat + '|' + p.base;
    if (!seriesMap.has(key)) seriesMap.set(key, { key, cat: p.cat, title: p.base, items: [] });
    seriesMap.get(key).items.push(p);
  });
  const SERIES = [...seriesMap.values()].map(s => {
    const live = s.items.filter(i => !i.sold);
    const priced = (live.length ? live : s.items).filter(i => i.price);
    priced.sort((a, b) => a.price - b.price);
    s.rep = (live.find(i => i.price) || live[0] || s.items[0]);
    s.min = priced[0] || null;
    s.sold = !live.length;
    s.n = new Set(s.items.map(i => i.colors || i.title)).size;
    s.dc = Math.max(0, ...s.items.filter(i => !i.sold).map(i => i.dc));
    s.isNew = s.items.some(i => i.isNew);
    return s;
  });
  const seriesOf = id => SERIES.find(s => s.items.some(i => i.id === id));
  const link = s => `#/p/${s.rep.id}`;

  // ---------- svg ----------
  const AR = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><path d="m9 4 8 8-8 8"/></svg>';
  const AL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><path d="m15 4-8 8 8 8"/></svg>';

  // ---------- header / nav ----------
  const hd = $('#hd'), mega = $('#mega'), scrim = $('#scrim');
  $('#megaProd').innerHTML = CATS.map(c => `<li><a href="#/list/${c.k}"><img src="assets/img/${c.img}.jpg" alt=""><small>${c.en.replace('CARSEAT', 'Carseat').replace('STROLLER', 'Stroller').replace('BABY CARRIER', 'Baby Carrier').replace('BABY BED', 'Baby Bed').replace('AIR POCKET', 'Air Pocket').replace('ACCESSORIES', 'Accessories')}</small><b>${c.ko}</b></a></li>`).join('');
  let route = 'home';
  const setSolid = () => {
    const solid = route !== 'home' && route !== 'brand' || scrollY > 40 || mega.classList.contains('open') || document.body.classList.contains('menu');
    hd.classList.toggle('solid', solid);
  };
  addEventListener('scroll', setSolid, { passive: true });
  let closeT;
  const openMega = k => {
    clearTimeout(closeT);
    $$('.mega__panel').forEach(p => p.classList.toggle('on', p.dataset.panel === k));
    mega.classList.add('open'); mega.setAttribute('aria-hidden', 'false'); scrim.classList.add('on'); setSolid();
    $$('#gnb a').forEach(a => a.classList.toggle('on', a.dataset.menu === k && ((k === 'product') || a === document.activeElement || a.matches(':hover'))));
  };
  const hideMega = () => { clearTimeout(closeT); mega.classList.remove('open'); mega.setAttribute('aria-hidden', 'true'); scrim.classList.remove('on'); $$('#gnb a').forEach(a => a.classList.remove('on')); setSolid(); };
  const closeMega = () => { clearTimeout(closeT); closeT = setTimeout(hideMega, 120); };
  $$('#gnb a').forEach(a => { a.addEventListener('mouseenter', () => openMega(a.dataset.menu)); a.addEventListener('focus', () => openMega(a.dataset.menu)); });
  hd.addEventListener('mouseleave', closeMega);
  mega.addEventListener('mouseenter', () => clearTimeout(closeT));
  mega.addEventListener('click', e => { if (e.target.closest('a')) hideMega(); });
  hd.addEventListener('focusout', e => { if (e.relatedTarget && !hd.contains(e.relatedTarget)) closeMega(); });
  scrim.addEventListener('click', () => { closeMega(); toggleDrawer(false); });

  // drawer
  const drawer = $('#drawer'), burger = $('#burger');
  $('#drawerIn').innerHTML = `
    <div class="dr-item open"><button type="button" aria-expanded="true">제품</button><div class="dr-sub">${CATS.map(c => `<a href="#/list/${c.k}"><img src="assets/img/${c.img}.jpg" alt="">${c.ko}</a>`).join('')}</div></div>
    <div class="dr-item"><a href="#/brand">브랜드</a></div>
    <div class="dr-item"><a href="https://www.babyseatmall.net/?act=info.page&seq=121" target="_blank" rel="noopener">커뮤니티</a></div>
    <div class="dr-item"><a href="https://www.babyseatmall.net/?act=board&bbs_code=notice" target="_blank" rel="noopener">고객 지원</a></div>
    <div class="dr-item"><a href="https://www.babyseatmall.net/?act=mypage.serial_apply_info" target="_blank" rel="noopener">정품인증</a></div>
    <div class="dr-item"><a href="#/home/fitter">성장가이드 <span class="en" style="font-size:13px;color:var(--ink2)">Fit Finder</span></a></div>`;
  $('#drawerIn').addEventListener('click', e => {
    const b = e.target.closest('button'); if (b) b.setAttribute('aria-expanded', b.parentElement.classList.toggle('open'));
    if (e.target.closest('a')) toggleDrawer(false);
  });
  function toggleDrawer(on) {
    on = on ?? !drawer.classList.contains('on');
    drawer.classList.toggle('on', on); drawer.setAttribute('aria-hidden', !on); burger.setAttribute('aria-expanded', on);
    document.body.classList.toggle('menu', on); document.body.style.overflow = on ? 'hidden' : '';
    setSolid();
  }
  burger.addEventListener('click', () => toggleDrawer());

  // search
  const sBox = $('#search'), sIn = $('#searchInput'), sRes = $('#searchRes');
  let sT;
  const behind = on => [hd, $('#view'), $('.ft'), $('#quick'), drawer].forEach(el => { el.inert = on; });
  const sOpen = () => { clearTimeout(sT); sBox.classList.remove('closing'); sBox.hidden = false; sIn.value = ''; sRes.innerHTML = ''; behind(true); document.body.style.overflow = 'hidden'; sIn.focus({ preventScroll: true }); };
  const sClose = () => {
    if (sBox.hidden || sBox.classList.contains('closing')) return;
    behind(false); sBox.classList.add('closing'); $('#searchBtn').focus({ preventScroll: true });
    document.body.style.overflow = drawer.classList.contains('on') ? 'hidden' : '';
    sT = setTimeout(() => { sBox.hidden = true; sBox.classList.remove('closing'); }, calm() ? 0 : 160);
  };
  $('#searchBtn').onclick = sOpen; $('#searchClose').onclick = sClose;
  addEventListener('keydown', e => { if (e.key === 'Escape') { sClose(); toggleDrawer(false); hideMega(); quick(false); } });
  sIn.addEventListener('input', () => {
    const q = sIn.value.trim().toLowerCase();
    sRes.classList.toggle('fresh', !sRes.firstElementChild);
    if (!q) { sRes.innerHTML = ''; return; }
    const r = SERIES.filter(s => (s.title + CAT[s.cat].ko).toLowerCase().includes(q)).slice(0, 10);
    sRes.innerHTML = r.length ? r.map(s => `<a class="sr-i" href="${link(s)}"><img src="${s.rep.img2}" alt=""><div><b>${esc(s.title)}</b><span>${CAT[s.cat].ko}${s.min ? ' · ' + won(s.min.price) + '~' : ''}</span></div></a>`).join('') : '<p style="padding:18px;color:var(--ink2)">검색 결과가 없어요.</p>';
  });
  sRes.addEventListener('click', e => { if (e.target.closest('a')) sClose(); });

  // quick
  function quick(on) { const p = $('#quickPanel'); on = on ?? !p.classList.contains('on'); p.classList.toggle('on', on); $('#quickBtn').setAttribute('aria-expanded', on); }
  $('#quickBtn').setAttribute('aria-expanded', false);
  $('#quickBtn').onclick = () => quick();
  addEventListener('click', e => { if (!e.target.closest('#quick')) quick(false); });
  $('#toTop').onclick = () => scrollTo({ top: 0, behavior: smooth() });

  // ---------- shared components ----------
  const sCard = s => `<a class="pc${s.sold ? ' sold' : ''} rv" href="${link(s)}">
    <div class="pc__img"><img src="${s.rep.img2}" alt="${esc(s.title)}" loading="lazy"></div>
    <b>${nb(s.title)}</b>
    ${s.n > 1 ? `<small class="en">${s.n} color</small>` : ''}
    ${s.isNew ? '<em class="en">new</em>' : ''}
  </a>`;
  const carousel = (track, prev, next, dotsEl) => {
    const step = () => track.firstElementChild ? track.firstElementChild.getBoundingClientRect().width : track.clientWidth;
    prev && (prev.onclick = () => track.scrollBy({ left: -step() * (track.clientWidth > 700 ? 3 : 1), behavior: smooth() }));
    next && (next.onclick = () => track.scrollBy({ left: step() * (track.clientWidth > 700 ? 3 : 1), behavior: smooth() }));
    let n = 1;
    const upd = () => {
      const max = track.scrollWidth - track.clientWidth;
      prev && prev.classList.toggle('is-end', track.scrollLeft <= 24);
      next && next.classList.toggle('is-end', track.scrollLeft >= max - 24);
      if (dotsEl) dotsEl.style.setProperty('--i', Math.round(track.scrollLeft / Math.max(1, max) * (n - 1)));
    };
    const build = () => {
      if (dotsEl) {
        n = Math.max(1, Math.ceil(track.children.length / Math.max(1, Math.round(track.clientWidth / step()))));
        dotsEl.innerHTML = '<i></i>'.repeat(n);
      }
      upd();
    };
    track.addEventListener('scroll', upd, { passive: true });
    new ResizeObserver(build).observe(track);
    build();
  };
  const reveal = () => {
    const io = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => {
      const el = e.target;
      io.unobserve(el);
      el.style.setProperty('--d', Math.min(i, 3) * 60 + 'ms');
      el.classList.add('in');
      // once shown, drop the reveal transition so it never delays later interaction
      const done = ev => { if (ev.target !== el || ev.propertyName !== 'transform') return; el.classList.remove('rv', 'in'); el.style.removeProperty('--d'); el.removeEventListener('transitionend', done); };
      el.addEventListener('transitionend', done);
    }), { threshold: .1, rootMargin: '0px 0px -40px 0px' });
    $$('.rv:not(.in)').forEach(el => io.observe(el));
  };

  // ---------- views ----------
  const V = $('#view');
  const HOME_PICK = ['원픽스 360 플러스','블리바 360 시즌2', '트웰브 360i', '브이가드 토들러 시즌3', '브이가드 주니어 시즌3', '더 스페이스 휴대용 유모차', '리노 모노', '루이 5in1', '리우 신생아 아기침대', '에어포켓4 리버서블 쿨&웜 통풍 쿨시트(영유아용)', '에어포켓4 리버서블 쿨&웜 통풍 쿨시트(토들러/주니어용)', '틱톡 올인원 아기띠'];

  function home() {
    const curated = HOME_PICK.map(k => SERIES.find(s => s.title.startsWith(k) && !s.sold)).filter(Boolean);
    const homeTabs = [['all', '모든제품'], ['carseat', '카시트'], ['stroller', '유모차'], ['airpocket', '에어포켓'], ['bed', '아기침대'], ['carrier', '아기띠']];
    V.innerHTML = `
    <section class="hero">
      <img src="assets/fig/hero.jpg" alt="원픽스 360 카시트에 앉아 웃는 아기">
      <div class="hero__t"><h1>ONE FIX 360</h1><p>360도, 아이의 모든 순간을 지켜줍니다</p><a href="#/list/carseat">제품 보러가기 →</a></div>
      <span class="hero__scroll"></span>
    </section>

    <section class="story" id="story">
      <div class="story__bg" id="storyBg"></div>
      <p class="label rv">Brand Story</p>
      <h2 class="rv">
        <span>SAFETY FOR <button type="button" class="pill" aria-expanded="false" aria-label="사진 크게 보기"><img src="assets/fig/hero.jpg" style="object-position:62% 40%" alt=""></button> LIFE</span>
        <span>COMFORT <button type="button" class="pill pill--n pill--seat" aria-expanded="false" aria-label="사진 크게 보기"><img src="assets/fig/hero.jpg" alt=""></button> EVERY DAY</span>
        <span><button type="button" class="pill pill--w" aria-expanded="false" aria-label="사진 크게 보기"><img src="assets/fig/street.jpg" alt=""></button> DAIICHI</span>
      </h2>
    </section>

    <section class="sec" id="collection">
      <div class="wrap">
        <p class="label rv">Daiichi Collection</p>
        <div class="col rv">
          <button class="arr arr--l" id="colP" aria-label="이전">${AL}</button>
          <div class="col__track" id="colT">${CATS.map(c => `<a class="col__i" href="#/list/${c.k}"><img src="assets/img/${c.img}.jpg" alt="${c.ko}" loading="lazy"><span>${c.en}</span></a>`).join('')}</div>
          <button class="arr arr--r" id="colN" aria-label="다음">${AR}</button>
          <div class="dots" id="colD"></div>
        </div>
      </div>
    </section>

    <a class="pick" href="#/list/carseat" aria-label="원픽스 360 시즌3 에어">
      <img class="pick__img" src="assets/fig/pick.jpg" alt="" loading="lazy">
      <div class="pick__t"><small>PICK OF THE MONTH</small><h3>원픽스 360 시즌3 에어</h3><span class="btn">자세히 보기</span></div>
    </a>

    <section class="sec sec--grey">
      <div class="wrap">
        <h2 class="rv" style="font-size:clamp(24px,2.6vw,36px);font-weight:700;text-align:center">다이치와 함께하는 더 나은 경험</h2>
        <div class="exp rv">
          <a href="${SITE}?act=mypage.serial_apply_info" target="_blank" rel="noopener"><small>안심하고 사용하는 정품 등록</small><b>정품인증</b><img src="assets/fig/b1.jpg" alt=""></a>
          <a href="${SITE}?act=info.page&seq=121" target="_blank" rel="noopener"><small>고객의 생생한 사용 이야기</small><b>포토후기</b><img src="assets/fig/b2.jpg" alt=""></a>
          <a href="${SITE}?act=board&bbs_code=notice" target="_blank" rel="noopener"><small>회원만을 위한 특별한 혜택</small><b>멤버십 혜택</b><img src="assets/fig/b3.jpg" alt=""></a>
          <a href="${SITE}?act=board&bbs_code=notice" target="_blank" rel="noopener"><small>믿고 확인하는 제품 안전정보</small><b>안전인증서</b><img src="assets/fig/b4.jpg" alt=""></a>
        </div>
      </div>
    </section>

    <section class="sec sec--rel" id="products">
      <a class="plus" href="#/list/all" aria-label="전체 제품 보기">+</a>
      <div class="wrap">
        <p class="label rv">All Products</p>
        <p class="sub rv">대한민국 No.1 브랜드, 다이치</p>
        <div class="pills" id="hPills">${homeTabs.map(([k, v], i) => `<button data-k="${k}" class="${i ? '' : 'on'}" aria-pressed="${!i}">${v}</button>`).join('')}</div>
        <div class="pgrid" id="hGrid"></div>
      </div>
    </section>

    <section class="fit" id="fitter">
      <img class="fit__hero" src="assets/img/11695.jpg" alt="">
      <h3 id="fitQ"></h3>
      <p class="fit__sub" id="fitS"></p>
      <div class="fit__prog" id="fitP"><span>STEP</span><i></i><i></i><i></i></div>
      <div class="fit__chips" id="fitC"></div>
      <div class="fit__res" id="fitR"></div>
      <button class="fit__again" id="fitA" hidden>처음부터 다시 해볼래요</button>
    </section>

    <section class="sec">
      <div class="wrap">
        <p class="label rv" style="text-transform:none">DAIICHI News</p>
        <p class="sub rv">다이치의 최신 소식을 만나보세요.</p>
        <div class="pills" id="nPills"><button class="on">포토후기</button></div>
        <div class="news__w">
          <button class="arr arr--l" id="nwP" aria-label="이전" style="left:-18px;top:44%">${AL}</button>
          <div class="news__track" id="nwT">${[1, 2, 3, 4, 5, 6].map(i => `<a class="news__i" href="${SITE}?act=info.page&seq=121" target="_blank" rel="noopener"><img src="assets/site/rv${i}.jpg" alt="포토후기 ${i}" loading="lazy"></a>`).join('')}</div>
          <button class="arr arr--r" id="nwN" aria-label="다음" style="right:-18px;top:44%">${AR}</button>
          <div class="dots" id="nwD"></div>
        </div>
      </div>
    </section>`;

    const grid = $('#hGrid');
    const fill = k => {
      const list = k === 'all' ? curated : SERIES.filter(s => s.cat === k && !s.sold).slice(0, 12);
      grid.innerHTML = list.map(sCard).join(''); reveal();
    };
    $('#hPills').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#hPills button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); fill(b.dataset.k); });
    fill('all');
    // story pills: click to expand / collapse each photo
    const story = $('#story'), sbg = $('#storyBg');
    $$('.pill').forEach(p => p.addEventListener('click', () => {
      const wasOn = p.classList.contains('on');
      $$('.pill').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-expanded', false); });
      $$('.story h2 span').forEach(x => x.classList.remove('solo'));
      const h2 = story.querySelector('h2');
      if (wasOn) { story.classList.remove('full'); story.style.minHeight = ''; enter(h2); return; }
      const from = p.getBoundingClientRect(), box = story.getBoundingClientRect();
      if (!story.classList.contains('full')) story.style.minHeight = story.offsetHeight + 'px';
      p.classList.add('on'); p.setAttribute('aria-expanded', true);
      p.closest('span').classList.add('solo');
      const im = p.querySelector('img');
      sbg.style.backgroundImage = `url(${im.getAttribute('src')})`;
      sbg.style.backgroundPosition = p.classList.contains('pill--w') ? 'center 45%' : p.classList.contains('pill--seat') ? '25% 55%' : '55% 40%';
      story.classList.add('full');
      // the photo opens out of the tapped pill
      if (!calm()) sbg.animate([
        { clipPath: `inset(${from.top - box.top}px ${box.right - from.right}px ${box.bottom - from.bottom}px ${from.left - box.left}px round 999px)` },
        { clipPath: 'inset(0px 0px 0px 0px round 0px)' }
      ], { duration: 700, easing: EASE });
      enter(h2, 12, 600);
    }));
    // small screens: the whole line is the touch target for its photo
    $$('.story h2 > span').forEach(line => line.addEventListener('click', e => { if (!e.target.closest('.pill') && matchMedia('(max-width: 600px)').matches) line.querySelector('.pill').click(); }));
    smartFitter();
    carousel($('#colT'), $('#colP'), $('#colN'), $('#colD'));
    carousel($('#nwT'), $('#nwP'), $('#nwN'), $('#nwD'));
  }

  // ---------- SMART FITTER (interactive 2-question recommender) ----------
  function smartFitter() {
    const sec = $('#fitter'); if (!sec) return;
    const AGES = [
      { e: '👶', t: '신생아~영유아', s: '0~15개월', keys: ['블리바 에어', '블리바 픽스', '블리바 360', '원픽스 360', '트웰브'] },
      { e: '🧒', t: '토들러', s: '9개월~4세', keys: ['원픽스 360 플러스', '브이가드 토들러', '트웰브', '블리바 360', '멀티'] },
      { e: '🚸', t: '주니어', s: '3~7세', keys: ['브이가드 주니어', '이노픽스 프라임 주니어', '이노픽스 주니어', '멀티'] },
      { e: '🎒', t: '부스터', s: '6세 이상', keys: ['이노픽스 프라임 부스터', '이노픽스 부스터', '이노픽스 프라임 주니어'] }
    ];
    const PRI = [
      { e: '🔄', t: '돌려서 편하게', s: '360° 회전식', f: s => /360|트웰브/.test(s.title), tag: '360° 회전식' },
      { e: '🧳', t: '가볍게 들고 다녀요', s: '휴대·바구니', f: s => /이지캐리|바구니|에어 i-Size|부스터/.test(s.title + s.items[0].name), tag: '휴대하기 좋은' },
      { e: '⏳', t: '오래오래 쓰고 싶어요', s: '성장 맞춤', f: s => /플러스|토들러|i-?size|아이사이즈|시즌3/i.test(s.title), tag: '오래 쓰는' },
      { e: '💰', t: '합리적인 가격', s: '가성비', f: () => true, sort: (a, b) => a.min.price - b.min.price, tag: '가성비' }
    ];
    const Q = $('#fitQ'), S = $('#fitS'), C = $('#fitC'), R = $('#fitR'), A = $('#fitA'), P = $$('#fitP i');
    let age = null;
    const prog = n => P.forEach((d, i) => d.classList.toggle('on', i < n));
    const step1 = () => {
      age = null; sec.classList.remove('done'); R.innerHTML = ''; A.hidden = true; prog(1);
      Q.innerHTML = '우리 아이는 <b>몇 살</b>인가요?'; S.textContent = '질문 두 개면 충분해요. 딱 맞는 카시트를 골라 드릴게요.';
      C.innerHTML = AGES.map((a, i) => `<button class="chip" data-i="${i}"><em>${a.e}</em><b>${a.t}</b><small>${a.s}</small></button>`).join('');
    };
    const step2 = () => {
      prog(2); Q.innerHTML = '무엇이 <b>가장 중요</b>한가요?'; S.textContent = `${AGES[age].t} · ${AGES[age].s}`;
      C.innerHTML = PRI.map((a, i) => `<button class="chip" data-i="${i}"><em>${a.e}</em><b>${a.t}</b><small>${a.s}</small></button>`).join('');
    };
    const result = pi => {
      prog(3); sec.classList.add('done'); C.innerHTML = '';
      const pool = SERIES.filter(s => s.cat === 'carseat' && !s.sold && s.min && AGES[age].keys.some(k => s.title.startsWith(k)));
      const pr = PRI[pi];
      let l = pool.filter(pr.f); if (l.length < 2) l = pool.length ? pool : SERIES.filter(s => s.cat === 'carseat' && !s.sold && s.min).slice(0, 6);
      if (pr.sort) l = [...l].sort(pr.sort); else l = [...l].sort((a, b) => b.dc - a.dc);
      l = l.slice(0, 3);
      Q.innerHTML = `<b>${AGES[age].t}</b> × <b>${pr.t}</b>`; S.textContent = '이런 카시트는 어때요?';
      R.innerHTML = l.map((s, i) => `<a class="rc" href="${link(s)}"><span class="rc__t">${i === 0 ? 'Best match' : pr.tag}</span><img src="${s.rep.img2}" alt="${esc(s.title)}"><b>${nb(s.title)}</b><span>${won(s.min.price)}${s.items.length > 1 ? '~' : ''}</span></a>`).join('');
      A.hidden = false;
    };
    // step change: old choices leave, then the next question comes in
    let busy = false, pick = null, queued = null;
    const go = (from, draw, keyboard) => {
      const swap = () => {
        draw(); enter(Q); enter(S); busy = false;
        if (keyboard) { const t = C.querySelector('.chip') || R.querySelector('a'); t && t.focus({ preventScroll: true }); }
        if (queued) { const q = queued; queued = null; q(); }
      };
      if (calm()) return swap();
      busy = true;
      const out = from.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8px)' }], { duration: 110, easing: 'ease-in', fill: 'forwards' });
      out.finished.then(() => { out.cancel(); swap(); });
    };
    Q.setAttribute('aria-live', 'polite');
    C.addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b) return;
      pick = +b.dataset.i;               // while the old choices fade out, the latest tap wins
      if (busy) return;
      go(C, () => { const i = pick; if (age === null) { age = i; step2(); } else result(i); }, e.detail === 0);
    });
    A.onclick = e => { const k = e.detail === 0; if (busy) queued = () => go(R, step1, k); else go(R, step1, k); };
    step1();
  }

  function list(catKey, sub = 0, sort = 'rec', size = 12, page = 1) {
    const all = catKey === 'all';
    const cat = CAT[catKey];
    const title = all ? 'ALL PRODUCTS' : cat.en;
    const subs = all ? [] : (SUBS[catKey] || []);
    V.innerHTML = `<div class="page lst"><div class="wrap">
      <h1 class="en">${title}</h1>
      <div class="pills" id="lPills"><button data-s="0" class="on">${all ? '전체' : '전체'}</button>${all ? CATS.map((c, i) => `<button data-c="${c.k}">${c.ko}</button>`).join('') : subs.map((s, i) => `<button data-s="${i + 1}">${s[0]}</button>`).join('')}</div>
      <div class="bar"><span>Total <b id="lN">0</b> item</span>
        <select class="sel" id="lSort" aria-label="정렬"><option value="rec">추천순</option><option value="lo">낮은가격순</option><option value="hi">높은가격순</option><option value="dc">할인율순</option></select>
        <select class="sel" id="lSize" aria-label="개수"><option value="12">12개씩보기</option><option value="24">24개씩보기</option><option value="48">48개씩보기</option></select></div>
      <div class="lgrid" id="lGrid"></div><div class="pg" id="lPg"></div></div></div>`;
    const st = { sub, sort, size, page };
    const run = () => {
      let l = SERIES.filter(s => (all || s.cat === catKey) && !(s.sold && false));
      if (st.sub && subs[st.sub - 1]) l = l.filter(s => subs[st.sub - 1][1].test(s.title + ' ' + s.items.map(i => i.name).join(' ')));
      if (st.sort === 'lo') l.sort((a, b) => (a.min?.price || 9e9) - (b.min?.price || 9e9));
      if (st.sort === 'hi') l.sort((a, b) => (b.min?.price || 0) - (a.min?.price || 0));
      if (st.sort === 'dc') l.sort((a, b) => b.dc - a.dc);
      if (st.sort === 'rec') l.sort((a, b) => a.sold - b.sold);
      const pages = Math.max(1, Math.ceil(l.length / st.size));
      st.page = Math.min(st.page, pages);
      $('#lN').textContent = l.length;
      $('#lGrid').innerHTML = l.slice((st.page - 1) * st.size, st.page * st.size).map(s => `
        <a class="lt${s.sold ? ' sold' : ''}" href="${link(s)}">
          ${s.dc >= 30 && !s.sold ? `<span class="tag en">${s.dc}%</span>` : ''}
          <img src="${s.rep.img2}" alt="${esc(s.title)}" loading="lazy">
          <div class="lt__o"><b>${nb(s.title)}</b>${s.n > 1 ? `<small class="en">${s.n} color</small>` : ''}${s.min ? `<small>${won(s.min.price)}${s.items.length > 1 ? '~' : ''}</small>` : ''}<u>제품군 비교하기</u></div>
        </a>`).join('') || '<p style="grid-column:1/-1;text-align:center;padding:80px 0;color:var(--ink2)">등록된 제품이 없어요.</p>';
      $('#lPg').innerHTML = pages > 1 ? Array.from({ length: pages }, (_, i) => `<button class="${i + 1 === st.page ? 'on' : ''}" data-p="${i + 1}">${i + 1}</button>`).join('') : '';
    };
    $('#lPills').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.c) { location.hash = '#/list/' + b.dataset.c; return; }
      st.sub = +b.dataset.s; st.page = 1; $$('#lPills button').forEach(x => x.classList.toggle('on', x === b)); run();
    });
    $('#lSort').onchange = e => { st.sort = e.target.value; st.page = 1; run(); };
    $('#lSize').onchange = e => { st.size = +e.target.value; st.page = 1; run(); };
    $('#lPg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.page = +b.dataset.p; run(); scrollTo({ top: 0, behavior: smooth() }); } });
    run();
  }

  function detail(id) {
    const s = seriesOf(id);
    if (!s) { location.hash = '#/'; return; }
    let cur = byId[id];
    const rel = SERIES.filter(x => x.cat === s.cat && x !== s && !x.sold).slice(0, 10);
    const fav = new Set(JSON.parse(localStorage.getItem('dc_fav') || '[]'));
    V.innerHTML = `<div class="dt">
      <p class="crumb"><a href="#/">HOME</a> &nbsp;›&nbsp; <a href="#/list/${s.cat}">${CAT[s.cat].ko}</a></p>
      <div class="dt__top">
        <div class="gal"><div class="gal__m"><img id="gMain" alt=""></div>
          <div class="gal__t" id="gThumbs"></div></div>
        <div class="info">
          <h1><span id="iName"></span><button class="heart" id="iFav" aria-label="찜하기"><svg viewBox="0 0 24 24" width="26" height="26" stroke="currentColor" stroke-width="1.5"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.600-7 10-7 10z"/></svg></button></h1>
          <div class="price" id="iPrice"></div>
          <dl class="rows"><div><dt>판매처</dt><dd>다이치 공식 온라인 쇼핑몰</dd></div><div><dt>구성</dt><dd id="iOpt">-</dd></div></dl>
          <div class="opt"><label for="iSel">옵션 선택</label><select class="sel" id="iSel"></select></div>
          <div class="tot"><span>총 상품금액</span><b id="iTot"></b></div>
          <div class="buy">
            <a class="main" id="iBuy" target="_blank" rel="noopener">바로 구매</a>
            <div class="two"><a id="iCart" target="_blank" rel="noopener">장바구니</a><button id="iFav2" type="button">찜하기</button></div>
            <a class="kk" href="${SITE}?act=board&bbs_code=notice" target="_blank" rel="noopener">고객센터 문의하기</a>
          </div>
        </div>
      </div>

      ${rel.length ? `<h2>RELATED ITEMS</h2><p class="rel__s">같은 카테고리의 다른 제품도 함께 살펴보세요.</p>
      <div class="rel"><button class="arr arr--l" id="rP" aria-label="이전">${AL}</button><div class="rel__t" id="rT">${rel.map(sCard).join('')}</div><button class="arr arr--r" id="rN" aria-label="다음">${AR}</button></div>` : ''}

      <div class="tabs" id="tabs"><button class="on" data-t="0">상세정보</button><button data-t="1">상품후기</button><button data-t="2">상품문의</button></div>
      <div class="tabc" id="tabc"></div>
    </div>`;
    const sel = $('#iSel');
    sel.innerHTML = s.items.map(i => `<option value="${i.id}"${i.sold ? ' disabled' : ''}>${esc(i.colors || i.title.replace(s.title, '').trim() || '기본')}${i.opt.length ? ' · ' + esc(i.opt.join(' + ')) : ''} : ${i.price ? won(i.price) : '가격 문의'}${i.sold ? ' (품절)' : ''}</option>`).join('');
    const paint = () => {
      $('#gMain').src = cur.img2; $('#gMain').alt = cur.title;
      $('#iName').textContent = cur.title;
      $('#iPrice').innerHTML = cur.price ? `${won(cur.price)}${cur.org ? `<s>${won(cur.org)}</s>` : ''}${cur.dc ? `<i>${cur.dc}%</i>` : ''}` : '<span style="font-size:15px;font-weight:500;color:var(--ink2)">가격은 공식몰에서 확인해 주세요</span>';
      $('#iTot').textContent = cur.price ? won(cur.price) : '-';
      $('#iOpt').textContent = cur.opt.length ? cur.opt.join(' + ') : '본품';
      sel.value = cur.id;
      $$('#gThumbs button').forEach(b => b.classList.toggle('on', b.dataset.id === cur.id));
      $('#iBuy').href = $('#iCart').href = cur.url;
      const f = fav.has(cur.id); $('#iFav').classList.toggle('on', f); $('#iFav2').textContent = f ? '찜 해제' : '찜하기';
    };
    $('#gThumbs').innerHTML = s.items.slice(0, 5).map(i => `<button data-id="${i.id}" aria-label="${esc(i.title)}"><img src="${i.img2}" alt=""></button>`).join('');
    $('#gThumbs').onclick = e => { const b = e.target.closest('button'); if (b) { cur = byId[b.dataset.id]; paint(); } };
    sel.onchange = () => { cur = byId[sel.value]; paint(); };
    const toggleFav = () => { fav.has(cur.id) ? fav.delete(cur.id) : fav.add(cur.id); localStorage.setItem('dc_fav', JSON.stringify([...fav])); paint(); };
    $('#iFav').onclick = $('#iFav2').onclick = toggleFav;
    paint();
    const tabs = [() => `<p>상세 이미지와 제품 스펙, 안전 인증 정보는 공식몰 상세 페이지에서 확인하실 수 있어요.</p><a class="btn" href="${cur.url}" target="_blank" rel="noopener">상세 정보 보기</a>`,
      () => `<p>실제 사용 고객의 후기를 확인해 보세요.</p><a class="btn" href="${SITE}?act=info.page&seq=121" target="_blank" rel="noopener">포토후기 보기</a>`,
      () => `<p>제품에 대해 궁금한 점은 고객센터로 문의해 주세요.</p><a class="btn" href="${SITE}?act=board&bbs_code=notice" target="_blank" rel="noopener">고객센터 바로가기</a>`];
    const setTab = i => { $$('#tabs button').forEach((b, k) => b.classList.toggle('on', k === i)); $('#tabc').innerHTML = tabs[i](); };
    $('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) setTab(+b.dataset.t); };
    setTab(0);
    if (rel.length) carousel($('#rT'), $('#rP'), $('#rN'));
  }

  function brand() {
    const letters = 'abcdefghilmnoprstuy'.split('');
    const gl = Array.from({ length: 34 }, (_, i) => { const l = letters[(i * 7) % letters.length]; const x = 8 + ((i * 53) % 84), y = 6 + ((i * 37) % 86), s = 12 + ((i * 11) % 44); return `<span style="left:${x}%;top:${y}%;font-size:${s}px;opacity:${(.35 + ((i * 13) % 6) / 10).toFixed(2)};animation-delay:-${(i % 7)}s">${l}</span>`; }).join('');
    V.innerHTML = `
    <section class="bhero"><h1 class="sr">ABOUT US DAIICHI</h1><img src="assets/fig/brand-hero.jpg" alt="다이치 브랜드 모델과 유모차"></section>
    <section class="bdark">
      <div class="about"><b>ABOUT US</b><b>DAIICHI</b></div>
      <svg class="waves" viewBox="0 0 1920 400" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100C320 140 640 190 960 150S1600 20 1920 70"/><path d="M0 150C400 120 700 210 1000 180S1650 200 1920 260"/><path d="M0 130C300 250 700 190 1100 150S1700 240 1920 200"/></svg>
      <h2 class="bh rv">Our Story</h2>
      <div class="st rv"><div><h4>우리는 ‘안전’이라는<br>한 가지 질문에서 출발했습니다</h4><p>다이치의 시작은 단순한 물음이었습니다. “어떻게 하면 우리 아이를 가장 안전하게 지킬 수 있을까.” 이 질문은 지금까지 다이치가 만드는 모든 제품의 출발점이자 기준이 되었습니다.<br>트렌드는 계속 바뀌고 새로운 제품이 쏟아지지만, 다이치가 붙드는 원칙은 한 번도 흔들린 적이 없었습니다. 화려함보다 견고함을, 유행보다 신뢰를. 우리는 부모가 가장 불안한 순간에 가장 먼저 떠올리는 이름이 되기 위해, 매일 그 질문 앞으로 돌아갑니다.</p></div><div class="st__img"><img src="assets/fig/story1.jpg" alt="카시트에 앉은 아이를 살피는 엄마" loading="lazy"></div></div>
      <div class="st st--r rv"><div><h4>안전은 말이 아니라, 약속으로 증명합니다</h4><p>좋은 제품이라 말하기는 누구나 할 수 있습니다. 다이치는 말 대신 책임으로 증명합니다. 안심수명보증제는 아이를 태우는 그 긴 시간 동안, 다이치가 끝까지 곁을 지키겠다는 약속입니다.<br>우리에게 안전은 하나의 기능이 아니라 브랜드가 존재하는 이유 그 자체입니다. 그래서 눈에 보이지 않는 부분까지 타협하지 않습니다. 부모가 미처 확인하지 못하는 곳에서도, 다이치의 기준은 언제나 가장 높은 곳에 맞춰져 있습니다.</p></div><div class="st__img"><img src="assets/fig/story2.jpg" alt="카시트에 앉은 아이와 아빠" loading="lazy"></div></div>
      <div class="st rv"><div><h4>믿음은 감정이 아니라, 데이터 위에 세워집니다</h4><p>부모의 안심에는 근거가 필요합니다. 다이치는 엄격한 안전 인증과 반복된 검증 과정을 거쳐, ‘괜찮다’는 막연한 말 대신 확인 가능한 사실로 신뢰를 만듭니다.<br>소재 하나, 구조 하나까지 실제 사용 환경을 가정해 시험하고 또 시험합니다. 안전은 한 번의 통과로 끝나는 것이 아니라, 매 제품마다 다시 증명해야 하는 약속이기 때문입니다. 다이치는 그 과정을 결코 생략하지 않습니다.</p></div><div class="st__img"><img src="assets/fig/story3.jpg" alt="충돌 안전 시험 설비 속 카시트" loading="lazy"></div></div>
      <div class="st st--r rv"><div><h4>카시트에서 시작한 신뢰가,<br>아이의 하루 전체로 이어집니다</h4><p>차 안의 안전에서 출발한 다이치의 기준은 이제 더 넓은 곳으로 향합니다. 산책길의 유모차로, 곤히 잠드는 아기침대로, 포근히 안겨 있는 품 안의 아기띠로.<br>아이의 하루는 하나의 제품으로 완성되지 않습니다. 다이치는 각각의 순간을 따로 채우는 대신, 끊기지 않는 하나의 신뢰로 잇습니다. 브랜드가 넓어져도 지키는 기준은 그대로이기에, 어떤 제품을 고르셔도 같은 안심을 드릴 수 있습니다.</p></div><div class="glitch" aria-hidden="true">${gl}</div></div>
      <div class="st rv"><div><h4>한 번의 선택이 아니라, 오랜 동행입니다</h4><p>아이는 멈추지 않고 자랍니다. 신생아기의 제품이 금세 작아지고, 필요한 것이 계절처럼 바뀝니다. 다이치는 그 변화의 리듬을 압니다.<br>지금 이 시기에 꼭 맞는 제품을 제안하고, 다음 단계가 가오면 자연스럽게 이어질 수 있도록 준비합니다. 첫 카시트로 시작한 인연이 유모차로, 다시 주니어 시트로 이어지는 긴 동행. 다이치는 한 시절의 브랜드가 아니라, 아이가 자라는 내내 함께하는 브랜드이고자 합니다.</p></div><div class="chat" aria-hidden="true"><div><span>전체 가이드</span><span>이미지를 첨부하거나 질문을 입력하세요.</span></div></div></div>

      <h2 class="bh rv" style="margin-top:clamp(90px,12vw,190px)">Our Journey</h2>
      <div class="jr rv"><div class="jr__img"><img src="assets/fig/journey.jpg" alt="다이치 카시트에 앉아 웃는 아이" loading="lazy"></div>
        <ul><li>2009 &lt;Kind + Jugend&gt; Innovation Award 수상</li><li>2012 &lt;Junior Design AWARD&gt; 위너 선정</li><li>2023 &lt;Kind + Jugend&gt; Innovation Award 노미네이트</li><li>2024 &lt;ABC Kids Fair Las Vegas&gt; Mom's Choice Awards 수상</li><li>2026 &lt;Parents&gt; BEST FOR BABY 수상</li></ul></div>

      <div class="mima">
        <div class="dk rv"><img src="assets/fig/stroller-dark.jpg" alt="" loading="lazy">
          <div class="vals">
            <div><svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="#fff" stroke-width="1.4"><circle cx="20" cy="20" r="17"/><rect x="13" y="19" width="14" height="10" rx="2"/><path d="M16 19v-3a4 4 0 0 1 8 0v3"/></svg><b>안전 최우선</b><span class="en">Safety First</span></div>
            <div><svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="#fff" stroke-width="1.6"><circle cx="20" cy="20" r="17"/><path d="M5 24c8-2 14 3 30-4M6 30c10-3 16 2 27-3M8 16c8-1 14-2 24-6" stroke-width="2.4"/></svg><b>독보적 디자인</b><span class="en">Good things last</span></div>
            <div><svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="#fff" stroke-width="1.2"><ellipse cx="20" cy="20" rx="17" ry="7"/><ellipse cx="20" cy="20" rx="17" ry="7" transform="rotate(60 20 20)"/><ellipse cx="20" cy="20" rx="17" ry="7" transform="rotate(120 20 20)"/><circle cx="20" cy="20" r="2" fill="#fff"/></svg><b>유모차 이상의 가치</b><span class="en">Premium value</span></div>
          </div></div>
        <div class="tx rv"><h3>Designed in the Netherlands.<br>Made for Everyday Parenting.</h3><p>네덜란드와 스페인을 포함한 유럽 각지의 디자이너들이 협업해 탄생한 글로벌 프리미엄 육아 브랜드 미마는 아이의 안전을 최우선 가치로 두고 있으며 정교한 엔지니어링과 절제된 미학을 갖춘 제품을 선보이고 있습니다.</p></div>
        <div class="ph1 rv"><img src="assets/fig/street.jpg" alt="유모차와 산책하는 여성" loading="lazy"></div>
      </div>
      <div class="row2">
        <div class="a rv"><img src="assets/fig/pool.jpg" alt="" loading="lazy"><h3>The Beginning of mima</h3><p>미마는 런칭과 동시에 세계 최대 규모의 글로벌 육아용품 전시회 [Kind + Jugend] 에서 그 우수성을 인정 받아 &lt;2009 Innovation Award&gt;를 수상하는 쾌거를 이뤘습니다.</p></div>
        <div class="b rv"><img src="assets/fig/bed.jpg" alt="" loading="lazy"></div>
      </div>
      <div class="row3">
        <div class="a rv"><img src="assets/fig/blue.jpg" alt="" loading="lazy"></div>
        <div class="b rv"><h3>Beyond style.<br>Be unique.</h3><p>제품 디자이너 Davy와 패션 디자이너 Yolanda가 만나, 아이들을 위해 안전하고 패셔너블한 유아용품을 만들겠다는 다짐으로부터 출발했습니다.</p></div>
      </div>

      <div class="info-s"><h2 class="bh rv">Information</h2>
        <div class="map rv"><div class="map__c">
          <svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="#f4f4f4" stroke="#d6d6d6" stroke-width="1"><path d="M60 120l70-30 90 10 40 40-10 50-70 20-60-20z"/><path d="M280 110l120-40 160 20 120-10 140 30 60 70-40 60-120 20-160-10-120 30-80-40z"/><path d="M360 250l80 20 60 60-40 50-70-30z"/><path d="M700 260l90 10 60 50-60 40-80-30z"/></g><g fill="#6b6b6b">${Array.from({ length: 26 }, (_, i) => `<circle cx="${290 + (i * 17) % 90}" cy="${108 + (i * 23) % 60}" r="${4 + (i % 3)}"/>`).join('')}</g></svg>
          <div class="map__n">Test ride at your doorstep.<br>And, yes it's free.<br><a href="${SITE}?act=board&bbs_code=notice" target="_blank" rel="noopener">Book a test ride →</a></div></div></div></div>
    </section>`;
  }

  // ---------- router ----------
  function render() {
    const h = location.hash.replace(/^#\/?/, '');
    const [r, a, b] = h.split('/');
    closeAll();
    if (r === 'list') { route = 'list'; list(a || 'all'); }
    else if (r === 'p') { route = 'detail'; detail(a); }
    else if (r === 'brand') { route = 'brand'; brand(); }
    else { route = 'home'; home(); }
    V.classList.remove('view'); void V.offsetWidth; V.classList.add('view');
    document.title = (route === 'list' ? (CAT[a]?.ko || '전체 제품') + ' | ' : route === 'brand' ? '브랜드 | ' : '') + 'DAIICHI 다이치 공식 온라인 쇼핑몰';
    const target = r === 'home' && a ? document.getElementById(a) : null;
    if (target) setTimeout(() => target.scrollIntoView({ behavior: smooth() }), 60);
    else scrollTo({ top: 0, behavior: 'instant' });
    setSolid(); reveal();
  }
  function closeAll() { toggleDrawer(false); hideMega(); quick(false); }
  addEventListener('hashchange', render);
  render();
})();
