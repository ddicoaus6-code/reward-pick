/* 10분 컷 리워드 — app.js
   data.json만 갱신하면 목록·D-Day·요약 카드가 자동으로 다시 계산됩니다. */
(function () {
  'use strict';

  const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
  const CAT = {
    survey: { label: '⚡ 오늘/곧 마감 설문' },
    copy: { label: '✍️ 카피·네이밍' },
    video: { label: '🎬 AI·영상·디자인' },
  };

  const state = {
    items: [],
    updated: '',
    cat: 'all',
    query: '',
    urgentOnly: false,
    sort: 'due',
    today: kstYmdNum(),
    loadError: null,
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

  function diffOf(it) {
    return ymdToNum(it.due) - state.today;
  }

  function fmtDateKo(ymd) {
    const p = ymd.split('-').map(Number);
    const wd = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
    return p[1] + '/' + p[2] + '(' + WEEKDAY[wd] + ')';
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

  // ── 렌더 ────────────────────────────────────────────────
  const els = {};

  function cacheEls() {
    ['statTotal', 'statToday', 'statSoon', 'statMax', 'resultCount', 'list', 'searchInput', 'searchClear',
      'sortSelect', 'urgentToggle', 'updatedDate', 'footUpdated'].forEach((id) => { els[id] = document.getElementById(id); });
  }

  function getActiveItems() {
    return state.items.filter((it) => it && !isNaN(ymdToNum(it.due)) && diffOf(it) >= 0);
  }

  function renderStats(active) {
    const todayCnt = active.filter((it) => diffOf(it) === 0).length;
    const soonCnt = active.filter((it) => diffOf(it) <= 3).length;
    const maxVal = active.reduce((m, it) => Math.max(m, Number(it.rewardValue) || 0), 0);
    els.statTotal.textContent = active.length.toLocaleString('ko-KR');
    els.statToday.textContent = todayCnt.toLocaleString('ko-KR');
    els.statSoon.textContent = soonCnt.toLocaleString('ko-KR');
    els.statMax.textContent = wonShort(maxVal);
  }

  function ddayOf(diff) {
    if (diff === 0) return { text: '오늘 마감', cls: 'urgent' };
    if (diff === 1) return { text: 'D-1', cls: 'urgent' };
    if (diff <= 3) return { text: 'D-' + diff, cls: 'soon' };
    return { text: 'D-' + diff, cls: '' };
  }

  function makeAdSlot(infeed) {
    const div = document.createElement('div');
    div.className = 'ad-slot' + (infeed ? ' ad-slot-infeed' : '');
    div.setAttribute('role', 'complementary');
    div.setAttribute('aria-label', '광고 영역');
    div.innerHTML = '<span class="ad-tag">AD</span><span class="ad-text">광고·제휴 배너 자리</span>';
    return div;
  }

  function makeCard(it) {
    const diff = diffOf(it);
    const dd = ddayOf(diff);
    const catLabel = (CAT[it.category] || {}).label || '기타';
    const tags = Array.isArray(it.tags) && it.tags.length
      ? '<div class="tags">' + it.tags.map((t) => '<span class="tag">' + esc(t) + '</span>').join('') + '</div>'
      : '';
    const meta = [];
    if (it.duration) meta.push('<li><span class="meta-k">소요</span><span class="meta-v">' + esc(it.duration) + '</span></li>');
    if (it.target) meta.push('<li><span class="meta-k">대상</span><span class="meta-v">' + esc(it.target) + '</span></li>');
    if (it.host) meta.push('<li><span class="meta-k">주최</span><span class="meta-v">' + esc(it.host) + '</span></li>');
    const linkLabel = it.linkLabel || '접수처 바로가기';

    const el = document.createElement('article');
    el.className = 'card cat-' + esc(it.category || 'etc');
    el.innerHTML =
      '<div class="card-head">' +
        '<span class="cat-badge">' + esc(catLabel) + '</span>' +
        '<span class="dday ' + dd.cls + '">' + esc(dd.text) + '</span>' +
      '</div>' +
      '<h3 class="card-title">' + highlightTitle(it.title, state.query) + '</h3>' +
      '<p class="reward">' + esc(it.reward || '') + '</p>' +
      (meta.length ? '<ul class="meta">' + meta.join('') + '</ul>' : '') +
      (it.note ? '<p class="card-note">' + esc(it.note) + '</p>' : '') +
      tags +
      '<div class="card-foot">' +
        '<span class="due-date">~ ' + esc(fmtDateKo(it.due)) + ' 마감</span>' +
        '<a class="apply" href="' + esc(safeHref(it.link)) + '" target="_blank" rel="noopener noreferrer" ' +
          'aria-label="' + esc(it.title + ' ' + linkLabel + ' (새 창)') + '">' +
          esc(linkLabel) + ' <span class="apply-arrow" aria-hidden="true">→</span>' +
        '</a>' +
      '</div>';
    return el;
  }

  function render() {
    const listEl = els.list;

    if (state.loadError) {
      listEl.innerHTML = '';
      const card = document.createElement('div');
      card.className = 'state-card';
      card.innerHTML = '<strong>공고를 불러오지 못했어요</strong>잠시 후 다시 시도해 주세요.<br>' +
        '<button type="button" id="retryBtn">다시 불러오기</button>';
      listEl.appendChild(card);
      const btn = document.getElementById('retryBtn');
      if (btn) btn.addEventListener('click', load);
      els.resultCount.textContent = '목록을 불러오지 못했어요';
      return;
    }

    const all = state.items.filter((it) => it && !isNaN(ymdToNum(it.due)));
    const active = getActiveItems();
    const expiredCnt = all.length - active.length;
    renderStats(active);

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

    // 결과 카운트
    let countHtml = '<strong>' + filtered.length.toLocaleString('ko-KR') + '건</strong> 표시 중';
    countHtml += ' · 전체 ' + active.length.toLocaleString('ko-KR') + '건';
    if (expiredCnt > 0) countHtml += ' · 마감 지난 공고 ' + expiredCnt + '건 숨김';
    els.resultCount.innerHTML = countHtml;

    // 목록
    listEl.innerHTML = '';

    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'state-card';
      empty.innerHTML = '<strong>조건에 맞는 공고가 없어요</strong>검색어나 필터를 바꿔 보세요.' +
        (state.cat !== 'all' || q || state.urgentOnly ? '<br><button type="button" id="resetBtn">필터 초기화</button>' : '');
      listEl.appendChild(empty);
      const resetBtn = document.getElementById('resetBtn');
      if (resetBtn) resetBtn.addEventListener('click', resetFilters);
      return;
    }

    const frag = document.createDocumentFragment();
    filtered.forEach((it, idx) => {
      if (idx === 5) frag.appendChild(makeAdSlot(true));
      frag.appendChild(makeCard(it));
    });
    listEl.appendChild(frag);
  }

  function resetFilters() {
    state.cat = 'all';
    state.query = '';
    state.urgentOnly = false;
    if (els.searchInput) els.searchInput.value = '';
    if (els.searchClear) els.searchClear.hidden = true;
    document.querySelectorAll('.chip[data-cat]').forEach((c) => {
      const on = c.dataset.cat === 'all';
      c.classList.toggle('on', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (els.urgentToggle) {
      els.urgentToggle.classList.remove('on');
      els.urgentToggle.setAttribute('aria-pressed', 'false');
    }
    render();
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
      const label = fmtUpdated(state.updated) || '오늘';
      if (els.updatedDate) els.updatedDate.textContent = label;
      if (els.footUpdated) els.footUpdated.textContent = label;
      render();
    } catch (err) {
      state.loadError = err;
      render();
    }
  }

  // ── 초기화 ──────────────────────────────────────────────
  function init() {
    cacheEls();

    document.querySelectorAll('.chip[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.cat = btn.dataset.cat || 'all';
        document.querySelectorAll('.chip[data-cat]').forEach((c) => {
          const on = c === btn;
          c.classList.toggle('on', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        render();
      });
    });

    if (els.urgentToggle) {
      els.urgentToggle.addEventListener('click', () => {
        state.urgentOnly = !state.urgentOnly;
        els.urgentToggle.classList.toggle('on', state.urgentOnly);
        els.urgentToggle.setAttribute('aria-pressed', state.urgentOnly ? 'true' : 'false');
        render();
      });
    }

    if (els.searchInput) {
      els.searchInput.addEventListener('input', () => {
        state.query = els.searchInput.value || '';
        if (els.searchClear) els.searchClear.hidden = !state.query;
        render();
      });
    }

    if (els.searchClear) {
      els.searchClear.addEventListener('click', () => {
        state.query = '';
        els.searchInput.value = '';
        els.searchClear.hidden = true;
        els.searchInput.focus();
        render();
      });
    }

    if (els.sortSelect) {
      els.sortSelect.addEventListener('change', () => {
        state.sort = els.sortSelect.value;
        render();
      });
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        const t = kstYmdNum();
        if (t !== state.today) {
          state.today = t;
          render();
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
