/* REWARDPICK · 리워드픽 — app.js
   data.json만 갱신하면 원픽 스포트라이트 · 에디터 픽 · 아카이브 리스트 · 현황 숫자가 자동으로 다시 계산됩니다. */
(function () {
  'use strict';

  const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
  const CAT = {
    survey: { label: '10-MIN REWARD', ko: '10분 컷 설문' },
    copy: { label: 'COPY & NAMING', ko: '카피·네이밍' },
    video: { label: 'AI & VIDEO', ko: 'AI·영상·디자인' },
  };
  const CAT_IMG = {
    survey: 'assets/img/edit-survey.jpg',
    copy: 'assets/img/edit-copy.jpg',
    video: 'assets/img/edit-video.jpg',
  };
  const ARROW = '<span class="arr" aria-hidden="true">→</span>';

  const state = {
    items: [],
    updated: '',
    cat: 'all',
    query: '',
    urgentOnly: false,
    sort: 'due',
    today: kstYmdNum(),
    loadError: null,
    searchScrolled: false,
  };

  // ── 날짜 유틸 (Asia/Seoul 기준) ──────────────────────────
  function kstYmdNum(d) {
    const now = d || new Date();
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(now);
    const get = (t) => {
      const p = parts.find((x) => x.type === t);
      return p ? p.value : '';
    };
    return ymdToNum(get('year') + '-' + get('month') + '-' + get('day'));
  }

  function ymdToNum(ymd) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd || '')) return NaN;
    const p = ymd.split('-').map(Number);
    return Math.floor(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000);
  }

  function weekdayOf(ymd) {
    const p = ymd.split('-').map(Number);
    return new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
  }

  function diffOf(it) {
    return ymdToNum(it.due) - state.today;
  }

  function fmtDateKo(ymd) {
    const p = ymd.split('-').map(Number);
    return p[1] + '/' + p[2] + '(' + WEEKDAY[weekdayOf(ymd)] + ')';
  }

  function fmtDateLong(ymd) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd || '')) return '';
    const p = ymd.split('-').map(Number);
    return p[0] + '.' + ('0' + p[1]).slice(-2) + '.' + ('0' + p[2]).slice(-2) + ' ' + WEEKDAY[weekdayOf(ymd)] + '요일';
  }

  function fmtUpdated(ymd) {
    return (ymd || '').replace(/-/g, '.');
  }

  // ── 숫자·문자열 유틸 ────────────────────────────────────
  function wonShort(v) {
    const n = Number(v) || 0;
    if (n <= 0) return '–';
    if (n >= 100000000) {
      const eok = n / 100000000;
      return (Number.isInteger(eok) ? eok : eok.toFixed(1)) + '억원';
    }
    if (n >= 10000) {
      const man = n / 10000;
      return (Number.isInteger(man) ? man.toLocaleString('ko-KR') : man.toFixed(1)) + '만원';
    }
    return n.toLocaleString('ko-KR') + '원';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function safeHref(url) {
    const u = String(url || '').trim();
    return /^https?:\/\//i.test(u) ? u : '#';
  }

  function rewardHead(it) {
    const head = String(it.reward || '').split(/\s+—\s+|\s+-\s+/)[0].trim();
    return head || '참여 리워드';
  }

  function highlightTitle(text, query) {
    const t = String(text || '');
    const q = (query || '').trim();
    if (!q) return esc(t);
    const lower = t.toLowerCase();
    const ql = q.toLowerCase();
    let out = '';
    let i = 0;
    let idx;
    while ((idx = lower.indexOf(ql, i)) !== -1) {
      out += esc(t.slice(i, idx)) + '<span class="hl">' + esc(t.slice(idx, idx + q.length)) + '</span>';
      i = idx + q.length;
    }
    return out + esc(t.slice(i));
  }

  function ddayOf(diff) {
    if (diff === 0) return { text: '오늘 마감', cls: 'urgent' };
    if (diff === 1) return { text: 'D-1', cls: 'urgent' };
    if (diff <= 3) return { text: 'D-' + diff, cls: 'soon' };
    return { text: 'D-' + diff, cls: '' };
  }

  // ── DOM ─────────────────────────────────────────────────
  const els = {};

  function cacheEls() {
    ['statTotal', 'statToday', 'statSoon', 'statMax', 'resultCount', 'resetFilters', 'list',
      'featuredList', 'heroPick', 'searchInput', 'searchClear', 'searchClose', 'searchToggle', 'searchPanel',
      'sortSelect', 'urgentToggle', 'updatedDate', 'footUpdated', 'siteHeader', 'menuToggle', 'mobileMenu', 'toTop']
      .forEach((id) => { els[id] = document.getElementById(id); });
  }

  function getActiveItems() {
    return state.items.filter((it) => it && !isNaN(ymdToNum(it.due)) && diffOf(it) >= 0);
  }

  // ── 현황 ────────────────────────────────────────────────
  function renderStats(active) {
    const todayCnt = active.filter((it) => diffOf(it) === 0).length;
    const soonCnt = active.filter((it) => diffOf(it) <= 3).length;
    const maxVal = active.reduce((m, it) => Math.max(m, Number(it.rewardValue) || 0), 0);
    els.statTotal.textContent = active.length.toLocaleString('ko-KR');
    els.statToday.textContent = todayCnt.toLocaleString('ko-KR');
    els.statSoon.textContent = soonCnt.toLocaleString('ko-KR');
    els.statMax.textContent = wonShort(maxVal);
  }

  // ── 에디터 픽 선정 ──────────────────────────────────────
  function scoreItem(it) {
    const d = diffOf(it);
    const urgency = d === 0 ? 60 : d === 1 ? 45 : d <= 3 ? 30 : d <= 7 ? 15 : 0;
    const value = Math.min(40, Math.log10((Number(it.rewardValue) || 0) + 1) * 8);
    return urgency + value;
  }

  function pickFeatured(active) {
    const sorted = active.slice().sort((a, b) =>
      scoreItem(b) - scoreItem(a) || diffOf(a) - diffOf(b) ||
      (Number(b.rewardValue) || 0) - (Number(a.rewardValue) || 0));
    const picks = [];
    ['survey', 'copy', 'video'].forEach((cat) => {
      const best = sorted.find((it) => it.category === cat && diffOf(it) <= 7);
      if (best) picks.push(best);
    });
    sorted.forEach((it) => {
      if (picks.length < 3 && picks.indexOf(it) === -1) picks.push(it);
    });
    return { picks: picks.slice(0, 3), sorted };
  }

  // ── 오늘의 원픽 (블랙 스포트라이트) ─────────────────────
  function renderHeroPick(it) {
    const el = els.heroPick;
    if (!el) return;
    if (!it) { el.hidden = true; el.innerHTML = ''; return; }
    const dd = ddayOf(diffOf(it));
    const cat = CAT[it.category] || {};
    const linkLabel = it.linkLabel || '참여하러 가기';
    const meta = [];
    if (it.duration) meta.push('<div><dt>소요</dt><dd>' + esc(it.duration) + '</dd></div>');
    if (it.target) meta.push('<div><dt>대상</dt><dd>' + esc(it.target) + '</dd></div>');
    if (it.host) meta.push('<div><dt>주최</dt><dd>' + esc(it.host) + '</dd></div>');
    meta.push('<div><dt>마감</dt><dd>~ ' + esc(fmtDateKo(it.due)) + '</dd></div>');

    el.hidden = false;
    el.innerHTML =
      '<div class="spotlight-inner">' +
        '<div class="spotlight-side">' +
          '<p class="spotlight-kicker">TODAY\'S TOP PICK</p>' +
          '<p class="spotlight-cat">' + esc(cat.label || 'PICK') + '</p>' +
          '<span class="dday is-light ' + dd.cls + '">' + esc(dd.text) + '</span>' +
        '</div>' +
        '<div class="spotlight-main">' +
          '<h2 class="spotlight-title">' + esc(it.title) + '</h2>' +
          '<p class="spotlight-reward"><span>REWARD</span>' + esc(it.reward || '') + '</p>' +
        '</div>' +
        '<dl class="spotlight-meta">' + meta.join('') + '</dl>' +
        '<div class="spotlight-action">' +
          '<a class="btn btn-outline" href="' + esc(safeHref(it.link)) + '" target="_blank" rel="noopener noreferrer" ' +
            'aria-label="' + esc(it.title + ' ' + linkLabel + ' (새 창)') + '">' +
            esc(linkLabel) + ' ' + ARROW +
          '</a>' +
          (it.note ? '<p class="spotlight-note">' + esc(it.note) + '</p>' : '') +
        '</div>' +
      '</div>';
  }

  // ── 에디터 픽 카드 (이미지 + 3줄 정보) ──────────────────
  function makePickCard(it) {
    const dd = ddayOf(diffOf(it));
    const cat = CAT[it.category] || {};
    const linkLabel = it.linkLabel || '참여하러 가기';
    const href = esc(safeHref(it.link));
    // 공고별 지정 썸네일(item.image) 우선, 없으면 카테고리 기본 공모전 썸네일
    const img = esc(it.image || CAT_IMG[it.category] || CAT_IMG.survey);
    const sub = [it.duration, it.target, it.host].filter(Boolean).join(' · ');

    const el = document.createElement('article');
    el.className = 'pick-card cat-' + esc(it.category || 'etc');
    el.innerHTML =
      '<a class="pick-media" href="' + href + '" target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true">' +
        '<img src="' + img + '" alt="" width="895" height="1120" loading="lazy" decoding="async" />' +
      '</a>' +
      '<div class="pick-info">' +
        '<p class="pick-meta">' +
          '<span class="pick-cat">' + esc(cat.label || 'PICK') + '</span>' +
          '<span class="sep" aria-hidden="true">·</span>' +
          '<span class="dday ' + dd.cls + '">' + esc(dd.text) + '</span>' +
        '</p>' +
        '<h3 class="pick-title"><a href="' + href + '" target="_blank" rel="noopener noreferrer">' + esc(it.title) + '</a></h3>' +
        '<p class="pick-reward">' + esc(rewardHead(it)) + '</p>' +
        (sub ? '<p class="pick-sub">' + esc(sub) + '</p>' : '<p class="pick-sub"></p>') +
        '<div class="pick-foot">' +
          '<span class="pick-due">~ ' + esc(fmtDateKo(it.due)) + ' 마감</span>' +
          '<a class="pick-view" href="' + href + '" target="_blank" rel="noopener noreferrer" ' +
            'aria-label="' + esc(it.title + ' ' + linkLabel + ' (새 창)') + '">VIEW ' + ARROW + '</a>' +
        '</div>' +
      '</div>';
    return el;
  }

  function renderFeatured(picks) {
    const el = els.featuredList;
    if (!el) return;
    el.innerHTML = '';
    if (!picks.length) {
      const empty = document.createElement('div');
      empty.className = 'state-card';
      empty.innerHTML = '<strong>아직 고른 공고가 없습니다</strong><span>새 공고가 올라오면 여기에 바로 올립니다.</span>';
      el.appendChild(empty);
      return;
    }
    const frag = document.createDocumentFragment();
    picks.forEach((it) => frag.appendChild(makePickCard(it)));
    el.appendChild(frag);
  }

  // ── 아카이브 헤어라인 리스트 행 ─────────────────────────
  function makeCard(it) {
    const dd = ddayOf(diffOf(it));
    const cat = CAT[it.category] || {};
    const linkLabel = it.linkLabel || '접수처 보기';
    const href = esc(safeHref(it.link));
    const facts = [it.duration, it.target].filter(Boolean).join(' · ');
    const tags = Array.isArray(it.tags) && it.tags.length
      ? '<p class="ai-tags" aria-label="태그">' + it.tags.slice(0, 4).map((t) => esc(t)).join('<span aria-hidden="true">/</span>') + '</p>'
      : '';

    const el = document.createElement('article');
    el.className = 'archive-item cat-' + esc(it.category || 'etc');
    el.innerHTML =
      '<div class="ai-cat"><span>' + esc(cat.label || 'PICK') + '</span></div>' +
      '<div class="ai-main">' +
        '<h3 class="ai-title"><a href="' + href + '" target="_blank" rel="noopener noreferrer">' + highlightTitle(it.title, state.query) + '</a></h3>' +
        (it.host ? '<p class="ai-host">주최 · ' + esc(it.host) + '</p>' : '') +
        (it.note ? '<p class="ai-note">' + esc(it.note) + '</p>' : '') +
        tags +
      '</div>' +
      '<div class="ai-reward">' +
        '<span class="ai-label">REWARD</span>' +
        '<p>' + esc(it.reward || '') + '</p>' +
        (facts ? '<p class="ai-facts">' + esc(facts) + '</p>' : '') +
      '</div>' +
      '<div class="ai-due">' +
        '<span class="dday ' + dd.cls + '">' + esc(dd.text) + '</span>' +
        '<span class="ai-date">~ ' + esc(fmtDateKo(it.due)) + '</span>' +
      '</div>' +
      '<a class="ai-view" href="' + href + '" target="_blank" rel="noopener noreferrer" ' +
        'aria-label="' + esc(it.title + ' ' + linkLabel + ' (새 창)') + '">VIEW ' + ARROW + '</a>';
    return el;
  }

  function renderGrid(active) {
    const listEl = els.list;
    const expiredCnt = state.items.filter((it) => it && !isNaN(ymdToNum(it.due))).length - active.length;

    // 탭별 개수
    const counts = { all: active.length, survey: 0, copy: 0, video: 0 };
    active.forEach((it) => { if (counts[it.category] != null) counts[it.category]++; });
    document.querySelectorAll('.tab-count').forEach((el) => {
      el.textContent = counts[el.dataset.count] != null ? counts[el.dataset.count] : '';
    });

    const q = state.query.trim().toLowerCase();
    const filtered = active.filter((it) => {
      if (state.cat !== 'all' && it.category !== state.cat) return false;
      if (state.urgentOnly && diffOf(it) > 3) return false;
      if (!q) return true;
      const hay = [it.title, it.reward, it.host, it.note, it.target, it.duration, (it.tags || []).join(' ')]
        .join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    filtered.sort((a, b) => {
      if (state.sort === 'reward') {
        const ra = Number(a.rewardValue) || 0;
        const rb = Number(b.rewardValue) || 0;
        if (rb !== ra) return rb - ra;
      }
      const d = diffOf(a) - diffOf(b);
      if (d !== 0) return d;
      return (Number(b.rewardValue) || 0) - (Number(a.rewardValue) || 0);
    });

    // 결과 요약
    let countHtml = '공고 <strong>' + filtered.length.toLocaleString('ko-KR') + '건</strong>';
    if (state.cat !== 'all' && CAT[state.cat]) countHtml += ' · ' + CAT[state.cat].ko;
    if (state.urgentOnly) countHtml += ' · 3일 내 마감만';
    if (q) countHtml += ' · “' + esc(state.query.trim()) + '” 검색';
    if (expiredCnt > 0) countHtml += ' · 마감 지난 공고 ' + expiredCnt + '건은 뺐습니다';
    els.resultCount.innerHTML = countHtml;

    if (els.resetFilters) {
      els.resetFilters.hidden = !(state.cat !== 'all' || state.urgentOnly || q);
    }

    // 목록
    listEl.innerHTML = '';
    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'state-card';
      empty.innerHTML = '<strong>조건에 맞는 공고가 없습니다</strong><span>검색어를 줄이거나 필터를 풀고 다시 찾아보세요.</span>' +
        (state.cat !== 'all' || q || state.urgentOnly ? '<br><button type="button" id="emptyResetBtn">필터 초기화</button>' : '');
      listEl.appendChild(empty);
      const resetBtn = document.getElementById('emptyResetBtn');
      if (resetBtn) resetBtn.addEventListener('click', resetFilters);
      return;
    }

    const frag = document.createDocumentFragment();
    filtered.forEach((it) => frag.appendChild(makeCard(it)));
    listEl.appendChild(frag);
  }

  // ── 전체 렌더 ───────────────────────────────────────────
  function renderAll() {
    if (state.loadError) {
      renderHeroPick(null);
      if (els.featuredList) {
        els.featuredList.innerHTML = '<div class="state-card"><strong>공고를 불러오지 못했습니다</strong><span>잠시 뒤 다시 시도해 주세요.</span></div>';
      }
      els.list.innerHTML = '<div class="state-card"><strong>공고를 불러오지 못했습니다</strong><span>잠시 뒤 다시 시도해 주세요.</span><br>' +
        '<button type="button" id="retryBtn">다시 불러오기</button></div>';
      const btn = document.getElementById('retryBtn');
      if (btn) btn.addEventListener('click', load);
      els.resultCount.textContent = '공고를 불러오지 못했습니다';
      if (els.resetFilters) els.resetFilters.hidden = true;
      return;
    }

    const active = getActiveItems();
    renderStats(active);

    const { picks, sorted } = pickFeatured(active);
    renderHeroPick(sorted.length ? sorted[0] : null);
    renderFeatured(picks);
    renderGrid(active);
  }

  function resetFilters() {
    state.cat = 'all';
    state.query = '';
    state.urgentOnly = false;
    state.searchScrolled = false;
    if (els.searchInput) els.searchInput.value = '';
    if (els.searchClear) els.searchClear.hidden = true;
    document.querySelectorAll('.tab[data-cat]').forEach((c) => {
      const on = c.dataset.cat === 'all';
      c.classList.toggle('on', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (els.urgentToggle) {
      els.urgentToggle.setAttribute('aria-pressed', 'false');
    }
    if (!state.loadError) renderGrid(getActiveItems());
  }

  function setCategory(cat) {
    state.cat = cat || 'all';
    document.querySelectorAll('.tab[data-cat]').forEach((c) => {
      const on = c.dataset.cat === state.cat;
      c.classList.toggle('on', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (!state.loadError) renderGrid(getActiveItems());
  }

  // ── 검색 패널 ───────────────────────────────────────────
  function openSearch(open) {
    if (!els.searchPanel) return;
    els.searchPanel.hidden = !open;
    if (els.searchToggle) {
      els.searchToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      els.searchToggle.setAttribute('aria-label', open ? '검색 닫기' : '검색 열기');
    }
    if (open) {
      if (els.mobileMenu) els.mobileMenu.hidden = true;
      if (els.menuToggle) {
        els.menuToggle.setAttribute('aria-expanded', 'false');
        els.menuToggle.setAttribute('aria-label', '메뉴 열기');
      }
      if (els.searchInput) els.searchInput.focus();
    } else {
      state.searchScrolled = false;
    }
  }

  function maybeScrollToExplore() {
    if (state.searchScrolled) return;
    const explore = document.getElementById('explore');
    if (!explore) return;
    const r = explore.getBoundingClientRect();
    if (r.top > window.innerHeight - 140 || r.bottom < 140) {
      explore.scrollIntoView({ block: 'start' });
    }
    state.searchScrolled = true;
  }

  // ── 데이터 로드 ─────────────────────────────────────────
  async function load() {
    state.loadError = null;
    try {
      const res = await fetch('data.json?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      state.items = Array.isArray(data.items) ? data.items : [];
      state.updated = data.updated || '';
      state.today = kstYmdNum();
      const longLabel = fmtDateLong(state.updated) || fmtDateLong(new Date().toISOString().slice(0, 10)) || 'TODAY';
      if (els.updatedDate) els.updatedDate.textContent = longLabel;
      if (els.footUpdated) els.footUpdated.textContent = fmtUpdated(state.updated) || '오늘';
      renderAll();
    } catch (err) {
      state.loadError = err;
      renderAll();
    }
  }

  // ── 초기화 ──────────────────────────────────────────────
  function init() {
    cacheEls();

    document.querySelectorAll('.tab[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => setCategory(btn.dataset.cat || 'all'));
    });

    document.querySelectorAll('[data-nav-cat]').forEach((link) => {
      link.addEventListener('click', () => {
        setCategory(link.dataset.navCat || 'all');
        if (els.mobileMenu) els.mobileMenu.hidden = true;
        if (els.menuToggle) {
          els.menuToggle.setAttribute('aria-expanded', 'false');
          els.menuToggle.setAttribute('aria-label', '메뉴 열기');
        }
      });
    });

    if (els.urgentToggle) {
      els.urgentToggle.addEventListener('click', () => {
        state.urgentOnly = !state.urgentOnly;
        els.urgentToggle.setAttribute('aria-pressed', state.urgentOnly ? 'true' : 'false');
        if (!state.loadError) renderGrid(getActiveItems());
      });
    }

    if (els.sortSelect) {
      els.sortSelect.addEventListener('change', () => {
        state.sort = els.sortSelect.value;
        if (!state.loadError) renderGrid(getActiveItems());
      });
    }

    if (els.resetFilters) els.resetFilters.addEventListener('click', resetFilters);

    if (els.searchToggle) {
      els.searchToggle.addEventListener('click', () => openSearch(els.searchPanel.hidden));
    }
    if (els.searchClose) els.searchClose.addEventListener('click', () => openSearch(false));

    if (els.searchInput) {
      els.searchInput.addEventListener('input', () => {
        state.query = els.searchInput.value || '';
        if (els.searchClear) els.searchClear.hidden = !state.query;
        if (!state.loadError) renderGrid(getActiveItems());
        if (state.query.trim()) maybeScrollToExplore();
        else state.searchScrolled = false;
      });
      els.searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          maybeScrollToExplore();
        }
      });
    }

    if (els.searchClear) {
      els.searchClear.addEventListener('click', () => {
        state.query = '';
        state.searchScrolled = false;
        els.searchInput.value = '';
        els.searchClear.hidden = true;
        if (!state.loadError) renderGrid(getActiveItems());
        els.searchInput.focus();
      });
    }

    if (els.menuToggle) {
      els.menuToggle.addEventListener('click', () => {
        const open = els.mobileMenu.hidden;
        els.mobileMenu.hidden = !open;
        els.menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        els.menuToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
        if (open) openSearch(false);
      });
    }

    // 모바일 메뉴 안 일반 앵커 클릭 시 닫기
    document.querySelectorAll('#mobileMenu a').forEach((a) => {
      if (!a.hasAttribute('data-nav-cat')) {
        a.addEventListener('click', () => {
          els.mobileMenu.hidden = true;
          els.menuToggle.setAttribute('aria-expanded', 'false');
          els.menuToggle.setAttribute('aria-label', '메뉴 열기');
        });
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (els.searchPanel && !els.searchPanel.hidden) openSearch(false);
        if (els.mobileMenu && !els.mobileMenu.hidden) {
          els.mobileMenu.hidden = true;
          els.menuToggle.setAttribute('aria-expanded', 'false');
          els.menuToggle.setAttribute('aria-label', '메뉴 열기');
        }
      }
    });

    // 스크롤 상태 (헤더 보더 · 맨 위로 버튼)
    const onScroll = () => {
      const y = window.scrollY || window.pageYOffset || 0;
      if (els.siteHeader) els.siteHeader.classList.toggle('scrolled', y > 8);
      if (els.toTop) els.toTop.hidden = y < 700;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (els.toTop) {
      els.toTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        const t = kstYmdNum();
        if (t !== state.today) {
          state.today = t;
          renderAll();
        }
      }
    });

    load();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
