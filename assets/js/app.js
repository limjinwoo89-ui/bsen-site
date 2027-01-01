/* =====================================================================
   사단법인 기업과공동체 — bsen-site 공통 스크립트
   - 모바일 메뉴 · 모달 · site.json 반영 · 게시판(공지·사업공고/유관기관/언론보도) · 게시물 상세
   ===================================================================== */
(function () {
  'use strict';

  var TYPE_LABEL = { notice: '공지·사업공고', bid: '사업공고', org: '유관기관 소식', press: '언론보도' };
  var TYPE_PAGE = { notice: 'news.html', bid: 'news.html', org: 'orgnews.html', press: 'press.html' };

  /* ---------------- 유틸 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtDate(d) { return String(d || '').replace(/-/g, '.'); }
  function getPath(obj, path) {
    return path.split('.').reduce(function (o, k) { return (o == null ? undefined : o[k]); }, obj);
  }
  function fetchJSON(url) {
    return fetch(url + (url.indexOf('?') >= 0 ? '&' : '?') + 'v=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function qs(name) {
    var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
  }

  /* ---------------- 모바일 메뉴 ---------------- */
  var menuToggle = document.getElementById('menuToggle');
  var mobileNav = document.getElementById('mobileNav');
  if (menuToggle && mobileNav) {
    var setMenu = function (open) {
      mobileNav.classList.toggle('is-open', open);
      menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    };
    menuToggle.addEventListener('click', function () {
      setMenu(!mobileNav.classList.contains('is-open'));
    });
    mobileNav.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileNav.classList.contains('is-open')) {
        setMenu(false);
        menuToggle.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (!mobileNav.classList.contains('is-open')) return;
      if (mobileNav.contains(e.target) || menuToggle.contains(e.target)) return;
      setMenu(false);
    });
  }

  /* ---------------- 모달 (개인정보처리방침·이용약관·사업자정보·기부금 문의·인사말) ---------------- */
  var MODAL_DATA = {
    greeting: {
      tag: '법인소개 · 이사장 인사말',
      title: '이사장 인사말',
      html: '<p>안녕하십니까, 사단법인 기업과공동체를 찾아주신 여러분께 진심으로 감사드립니다.</p>'
        + '<p>저희 사단법인 기업과공동체는 사람과 기업, 그리고 지역사회가 함께 성장하는 길을 찾기 위해 출발했습니다. 단순히 경제적 성과를 넘어서 사회적기업의 육성과 성장 지원, 투명한 기부문화, 사회적금융 활성화를 통해 모두가 더불어 살아가는 사회를 만들어가고자 합니다.</p>'
        + '<p>우리는 자본의 논리만으로는 채워지지 않는 따뜻한 연대와 나눔의 가치를 믿습니다. 사회적기업이 뿌리내리고 성장할 수 있도록 든든한 동반자가 되고, 기부와 금융이 다시 사회로 선순환되는 구조를 만들어 가는 것이 기업과공동체가 존재하는 이유입니다.</p>'
        + '<p>앞으로도 저희는 공익적 가치 실현과 투명한 운영을 통해 신뢰받는 조직으로 자리매김하겠습니다. 또한 평범한 이웃들이 보다 행복하고 존엄한 삶을 누릴 수 있도록 작은 변화에서 큰 울림을 만들어 가겠습니다.</p>'
        + '<p>여러분의 관심과 응원이 기업과공동체의 힘이 됩니다. 함께 걸어가는 길에 많은 동행을 부탁드립니다. 감사합니다.</p>'
        + '<div class="m-quote" style="font-family:var(--sans);font-size:14px">경영학박사 임경수<cite>사단법인 기업과공동체 이사장</cite></div>'
    },
    donate: {
      tag: '투명경영 · 후원',
      title: '기부금 문의',
      html: '<p>사단법인 기업과공동체 <b>후원방법 안내</b>. 전화 또는 이메일로 연락해 주시면 후원 절차를 안내드립니다.</p>'
        + '<table class="m-table"><tbody>'
        + '<tr><th scope="row">전화</th><td><a href="tel:0518038388" style="color:var(--green);font-weight:800">051-803-8388</a> (평일 10:00~17:00)</td></tr>'
        + '<tr><th scope="row">이메일</th><td><a href="mailto:bsen8388@naver.com" style="color:var(--green);font-weight:800">bsen8388@naver.com</a></td></tr>'
        + '<tr><th scope="row">주소</th><td>부산광역시 수영구 구락로 150, 1층</td></tr>'
        + '</tbody></table>'
        + '<p class="m-small">※ 전화 또는 이메일로 문의해 주시면 후원 절차와 방법을 안내해 드립니다. (평일 10:00~17:00)</p>'
        + '<div class="m-actions"><a href="tel:0518038388">전화하기</a><a class="ghost" href="mailto:bsen8388@naver.com">이메일 보내기</a></div>'
    },
    privacy: {
      tag: '투명경영',
      title: '개인정보처리방침',
      html: '<h3>1. 수집하는 개인정보 항목</h3>'
        + '<p>문의·상담 접수 시 성함, 연락처, 이메일, 문의 내용을 수집합니다. 대출 신청 시에는 신청서류에 기재된 정보를 수집합니다.</p>'
        + '<h3>2. 수집·이용 목적</h3>'
        + '<p>문의 응대, 대출 신청 접수·심사 안내, 후원·기부금 문의 응대</p>'
        + '<h3>3. 보유·이용 기간</h3>'
        + '<p>수집 목적 달성 시까지 또는 관련 법령에 따른 보존 기간</p>'
        + '<h3>4. 이용자의 권리</h3>'
        + '<p>열람·정정·삭제·처리정지를 요청하실 수 있습니다.</p>'
        + '<h3>5. 문의처</h3>'
        + '<p>사단법인 기업과공동체 · 051-803-8388 · bsen8388@naver.com · 부산광역시 수영구 구락로 150, 1층</p>'
    },
    terms: {
      tag: '투명경영',
      title: '이용약관',
      html: '<h3>1. 목적</h3><p>이 약관은 사단법인 기업과공동체 홈페이지의 이용 조건과 절차를 정합니다.</p>'
        + '<h3>2. 콘텐츠 저작권</h3><p>홈페이지에 게시된 콘텐츠와 사진의 저작권은 사단법인 기업과공동체에 있습니다.</p>'
        + '<h3>3. 금융상품 안내</h3><p>홈페이지의 대출 안내는 참고용 안내이며, 실제 한도·금리·기간과 지원 여부는 심사 결과에 따라 달라질 수 있습니다.</p>'
        + '<h3>4. 문의</h3><p>051-803-8388 · bsen8388@naver.com</p>'
    },
    bizinfo: {
      tag: '투명경영 · 법정 정보',
      title: '사업자정보 확인',
      html: '<table class="m-table"><tbody>'
        + '<tr><th scope="row">법인명</th><td>사단법인 기업과공동체</td></tr>'
        + '<tr><th scope="row">대표</th><td>임경수</td></tr>'
        + '<tr><th scope="row">사업자등록번호</th><td>153-82-00111</td></tr>'
        + '<tr><th scope="row">주소</th><td>부산광역시 수영구 구락로 150, 1층</td></tr>'
        + '<tr><th scope="row">전화</th><td>051-803-8388</td></tr>'
        + '<tr><th scope="row">대출 상담</th><td>051-710-8389 (평일 10:00~17:00)</td></tr>'
        + '<tr><th scope="row">이메일</th><td>bsen8388@naver.com</td></tr>'
        + '<tr><th scope="row">홈페이지</th><td>bsen.co.kr</td></tr>'
        + '<tr><th scope="row">자매 인터넷신문</th><td>KS커먼즈 (Korea Social Commons) · kscommons.co.kr (등록 준비 중)</td></tr>'
        + '</tbody></table>'
        + '<div class="m-actions"><button class="ghost" type="button" data-modal="donate">기부금 문의</button><button class="ghost" type="button" data-modal="privacy">개인정보처리방침</button></div>'
    }
  };

  var modal = document.getElementById('modal');
  var modalBackdrop = document.getElementById('modalBackdrop');
  var modalClose = document.getElementById('modalClose');
  var modalTag = document.getElementById('modalTag');
  var modalTitle = document.getElementById('modalTitle');
  var modalBody = document.getElementById('modalBody');
  var lastFocus = null;

  function openModal(id) {
    var d = MODAL_DATA[id];
    if (!d || !modal) return;
    modalTag.textContent = d.tag || '';
    modalTag.hidden = !d.tag;
    modalTitle.textContent = d.title;
    modalBody.innerHTML = d.html;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    lastFocus = document.activeElement;
    modalClose.focus();
  }
  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }
  document.addEventListener('click', function (e) {
    var trigger = e.target.closest ? e.target.closest('[data-modal]') : null;
    if (trigger) { e.preventDefault(); openModal(trigger.getAttribute('data-modal')); return; }
    if (e.target === modalBackdrop) closeModal();
  });
  if (modalClose) modalClose.addEventListener('click', closeModal);
  document.addEventListener('keydown', function (e) {
    if (!modal || modal.hidden) return;
    if (e.key === 'Escape') { closeModal(); return; }
    if (e.key === 'Tab') {
      var f = $all('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])', modal).filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------------- 홈: 사업 필터 · 성과 탭 ---------------- */
  var filterBtns = $all('.filter-btn');
  var cards = $all('#projectsGrid .p-card');
  var filterCount = document.getElementById('filterCount');
  var catLabels = { all: '전체', fin: '사회연대금융', biz: '기업지원', loc: '지역협력' };
  function applyFilter(filter) {
    if (!cards.length) return;
    var n = 0;
    cards.forEach(function (c) {
      var match = (filter === 'all' || c.getAttribute('data-cat') === filter);
      c.style.display = match ? '' : 'none';
      if (match) n++;
    });
    filterBtns.forEach(function (b) {
      var on = b.getAttribute('data-filter') === filter;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (filterCount) filterCount.textContent = (catLabels[filter] || filter) + ' ' + n + '개 사업';
  }
  filterBtns.forEach(function (b) {
    b.addEventListener('click', function () { applyFilter(b.getAttribute('data-filter')); });
  });

  var tabs = $all('.itab');
  var panels = $all('.ipanel');
  function activateTab(name) {
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-tab') === name;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.setAttribute('tabindex', on ? '0' : '-1');
    });
    panels.forEach(function (p) { p.classList.toggle('is-active', p.id === 'panel-' + name); });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { activateTab(t.getAttribute('data-tab')); });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        var dir = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : -1;
        var next = tabs[(i + dir + tabs.length) % tabs.length];
        next.focus(); activateTab(next.getAttribute('data-tab'));
      }
    });
  });

  /* ---------------- site.json 반영 ---------------- */
  function renderStats(site) {
    var s = site && site.stats; if (!s) return;
    ['finance', 'biz', 'news'].forEach(function (g) {
      var arr = s[g]; if (!arr) return;
      $all('[data-stats="' + g + '"]').forEach(function (box) {
        box.innerHTML = arr.map(function (it) {
          return '<div class="stat">'
            + '<div class="val">' + esc(it.value) + '<span class="unit">' + esc(it.unit) + '</span></div>'
            + '<div class="lbl">' + esc(it.label) + '</div>'
            + '<div class="note">' + esc(it.note) + '</div>'
            + '</div>';
        }).join('');
      });
      var noteEl = $('[data-bind="stats.notes.' + g + '"]');
      if (noteEl && s.notes && s.notes[g]) noteEl.textContent = s.notes[g];
    });
  }
  function applySite(site) {
    if (!site) return;
    $all('[data-bind]').forEach(function (el) {
      var v = getPath(site, el.getAttribute('data-bind'));
      if (v !== undefined && v !== null) el.textContent = v;
    });
    $all('[data-bind-href]').forEach(function (el) {
      var v = getPath(site, el.getAttribute('data-bind-href'));
      if (v === undefined || v === null) return;
      var prefix = el.getAttribute('data-href-prefix') || '';
      el.setAttribute('href', prefix + String(v).replace(/[^0-9+]/g, ''));
    });
    $all('[data-bind-mail]').forEach(function (el) {
      var v = getPath(site, el.getAttribute('data-bind-mail'));
      if (v) el.setAttribute('href', 'mailto:' + v);
    });
    $all('[data-site-tags]').forEach(function (box) {
      var arr = getPath(site, box.getAttribute('data-site-tags'));
      if (Array.isArray(arr)) box.innerHTML = arr.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
    });
    renderStats(site);
  }

  /* ---------------- 게시판 공통 ---------------- */
  var allPosts = null;
  function loadPosts() {
    if (allPosts) return Promise.resolve(allPosts);
    return fetchJSON('data/posts.json').then(function (d) {
      allPosts = (d && d.posts) || [];
      return allPosts;
    });
  }
  function sortPosts(list) {
    return list.slice().sort(function (a, b) {
      var pa = a.pinned ? 1 : 0, pb = b.pinned ? 1 : 0;
      if (pa !== pb) return pb - pa;
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return String(b.sourceIdx || b.id).localeCompare(String(a.sourceIdx || a.id));
    });
  }
  function badgesHTML(p, opts) {
    var out = [];
    if (p.pinned) out.push('<span class="n-badge pin">고정</span>');
    if (p.badge && !(p.type === 'org' && p.badge === '유관기관')) out.push('<span class="n-badge' + (p.type === 'org' ? ' guide' : '') + '">' + esc(p.badge) + '</span>');
    if (opts && opts.typeLabel) out.push('<span class="n-badge closed">' + esc(TYPE_LABEL[p.type]) + '</span>');
    return out.join('');
  }

  /* ---------------- 홈: 소식 3탭 (공지·사업공고 / 유관기관 공고 / 언론보도) ---------------- */
  function initHomeNews() {
    var tabs = $all('.news-tab');
    var feeds = $all('.news-feed');
    var plus = document.getElementById('newsPlus');
    if (!tabs.length) return;
    var MORE = {
      notice: { href: 'news.html', label: '공지·사업공고 전체 목록 보기' },
      org: { href: 'orgnews.html', label: '유관기관 공고 전체 목록 보기' },
      press: { href: 'press.html', label: '언론보도 전체 목록 보기' }
    };
    function activate(t) {
      if (!MORE[t]) return;
      tabs.forEach(function (b) {
        var on = b.getAttribute('data-newstab') === t;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.setAttribute('tabindex', on ? '0' : '-1');
      });
      feeds.forEach(function (f) {
        var on = f.getAttribute('data-newsfeed') === t;
        f.hidden = !on;
        f.classList.toggle('is-active', on);
      });
      if (plus) { plus.setAttribute('href', MORE[t].href); plus.setAttribute('aria-label', MORE[t].label); }
    }
    tabs.forEach(function (b, i) {
      b.addEventListener('click', function () { activate(b.getAttribute('data-newstab')); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var dir = e.key === 'ArrowRight' ? 1 : -1;
          var next = tabs[(i + dir + tabs.length) % tabs.length];
          next.focus(); activate(next.getAttribute('data-newstab'));
        }
      });
    });
  }

  /* ---------------- 목록 페이지 ---------------- */
  var PAGE_CFG = {
    news: { type: 'notice', pageSize: 10, label: '공지·사업공고' },
    orgnews: { type: 'org', pageSize: 15, label: '유관기관 소식' }
  };

  function initBoard(pageName) {
    var cfg = PAGE_CFG[pageName]; if (!cfg) return;
    var listEl = document.getElementById('postList');
    if (!listEl) return;
    var countEl = document.getElementById('boardCount');
    var pagerEl = document.getElementById('pager');
    var searchInput = document.getElementById('searchInput');
    var searchForm = document.getElementById('searchForm');
    var chipBtns = $all('[data-chip]');
    var agencySel = document.getElementById('agencySelect');

    var st = { page: parseInt(qs('page') || '1', 10) || 1, q: qs('q') || '', chip: qs('chip') || '', agency: qs('agency') || '' };
    if (searchInput) searchInput.value = st.q;

    loadPosts().then(function (posts) {
      var base = posts.filter(function (p) { return p.type === cfg.type; });

      if (agencySel) {
        var agencies = {};
        base.forEach(function (p) { if (p.badge) agencies[p.badge] = (agencies[p.badge] || 0) + 1; });
        var names = Object.keys(agencies).sort(function (a, b) { return agencies[b] - agencies[a] || a.localeCompare(b, 'ko'); });
        agencySel.innerHTML = '<option value="">기관 전체</option>' + names.map(function (n) {
          return '<option value="' + esc(n) + '">' + esc(n) + ' (' + agencies[n] + ')</option>';
        }).join('');
        if (st.agency && names.indexOf(st.agency) < 0) st.agency = '';
        agencySel.value = st.agency;
      }

      function filtered() {
        var q = st.q.trim().toLowerCase();
        return sortPosts(base.filter(function (p) {
          if (st.chip && p.badge !== st.chip) return false;
          if (st.agency && p.badge !== st.agency) return false;
          if (q) {
            var hay = [p.title, p.badge, p.summary, p.content].join(' ').toLowerCase();
            if (hay.indexOf(q) < 0) return false;
          }
          return true;
        }));
      }

      function render() {
        var list = filtered();
        var total = list.length;
        var pages = Math.max(1, Math.ceil(total / cfg.pageSize));
        if (st.page > pages) st.page = pages;
        var slice = list.slice((st.page - 1) * cfg.pageSize, st.page * cfg.pageSize);

        if (countEl) countEl.textContent = '전체 ' + total + '건' + (total ? ' · ' + st.page + '/' + pages + '페이지' : '');
        if (!slice.length) {
          listEl.innerHTML = '<li class="post-item"><div class="empty-state"><b>검색 결과가 없습니다</b>다른 검색어나 분류를 선택해 보세요.</div></li>';
        } else {
          listEl.innerHTML = slice.map(function (p) {
            return '<li class="post-item"><a class="post-row" href="post.html?t=' + p.type + '&id=' + encodeURIComponent(p.id) + '">'
              + '<span><span class="pr-top">' + badgesHTML(p) + '</span>'
              + '<span class="pr-title">' + esc(p.title) + '</span>'
              + (p.summary ? '<span class="pr-sum">' + esc(p.summary) + '</span>' : '')
              + '</span>'
              + '<span class="pr-meta"><span class="pr-date">' + fmtDate(p.date) + '</span>'
              + '<span class="pr-views">' + (p.views ? '조회 ' + p.views : '') + '</span></span>'
              + '</a></li>';
          }).join('');
        }

        // 페이저
        if (pagerEl) {
          if (pages <= 1) { pagerEl.innerHTML = ''; }
          else {
            var btns = [];
            btns.push('<button type="button" data-go="' + (st.page - 1) + '"' + (st.page === 1 ? ' disabled' : '') + ' aria-label="이전 페이지">‹</button>');
            var start = Math.max(1, st.page - 2), end = Math.min(pages, start + 4);
            start = Math.max(1, end - 4);
            if (start > 1) { btns.push('<button type="button" data-go="1">1</button>'); if (start > 2) btns.push('<button type="button" disabled>…</button>'); }
            for (var i = start; i <= end; i++) btns.push('<button type="button" data-go="' + i + '"' + (i === st.page ? ' class="is-active"' : '') + '>' + i + '</button>');
            if (end < pages) { if (end < pages - 1) btns.push('<button type="button" disabled>…</button>'); btns.push('<button type="button" data-go="' + pages + '">' + pages + '</button>'); }
            btns.push('<button type="button" data-go="' + (st.page + 1) + '"' + (st.page === pages ? ' disabled' : '') + ' aria-label="다음 페이지">›</button>');
            pagerEl.innerHTML = btns.join('');
            $all('button[data-go]', pagerEl).forEach(function (b) {
              b.addEventListener('click', function () { st.page = parseInt(b.getAttribute('data-go'), 10) || 1; syncUrl(); render(); var top = document.querySelector('.board'); if (top) top.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
            });
          }
        }
      }

      function syncUrl() {
        var params = [];
        if (st.q) params.push('q=' + encodeURIComponent(st.q));
        if (st.chip) params.push('chip=' + encodeURIComponent(st.chip));
        if (st.agency) params.push('agency=' + encodeURIComponent(st.agency));
        if (st.page > 1) params.push('page=' + st.page);
        var url = location.pathname + (params.length ? '?' + params.join('&') : '');
        try { history.replaceState(null, '', url); } catch (e) {}
      }

      chipBtns.forEach(function (b) {
        b.classList.toggle('is-active', (b.getAttribute('data-chip') || '') === st.chip);
        b.setAttribute('aria-pressed', (b.getAttribute('data-chip') || '') === st.chip ? 'true' : 'false');
        b.addEventListener('click', function () {
          st.chip = b.getAttribute('data-chip') || ''; st.page = 1; syncUrl(); render();
          chipBtns.forEach(function (x) { x.classList.toggle('is-active', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        });
      });
      if (searchForm) {
        searchForm.addEventListener('submit', function (e) { e.preventDefault(); st.q = searchInput ? searchInput.value : ''; st.page = 1; syncUrl(); render(); });
      }
      if (agencySel) {
        agencySel.addEventListener('change', function () { st.agency = agencySel.value; st.page = 1; syncUrl(); render(); });
      }
      render();
    }).catch(function () {
      listEl.innerHTML = '<li class="post-item"><div class="empty-state"><b>게시물을 불러오지 못했습니다</b>잠시 후 새로고침해 주세요.</div></li>';
    });
  }

  /* ---------------- 게시물 상세 ---------------- */
  function initPost() {
    var root = document.getElementById('postArticle');
    if (!root) return;
    var t = qs('t'), id = qs('id');
    loadPosts().then(function (posts) {
      var p = posts.filter(function (x) { return x.id === id; })[0];
      var notFound = document.getElementById('postNotFound');
      if (!p) {
        root.hidden = true;
        if (notFound) notFound.hidden = false;
        return;
      }
      document.title = p.title + ' | 사단법인 기업과공동체';
      $('#postCrumbType').textContent = TYPE_LABEL[p.type] || '게시물';
      $('#postCrumbType').setAttribute('href', TYPE_PAGE[p.type] || 'index.html');
      $('#postBadges').innerHTML = badgesHTML(p, { typeLabel: true });
      $('#postTitle').textContent = p.title;
      $('#postDate').textContent = fmtDate(p.date);
      $('#postViews').textContent = '조회 ' + (p.views || 0);
      $('#postBoard').textContent = TYPE_LABEL[p.type] || '';

      // 상단 안내
      var noticeEl = document.getElementById('postNotice');
      if (noticeEl) {
        if (p.type === 'bid') {
          noticeEl.hidden = false;
          noticeEl.innerHTML = '이 공고는 게시일 기준 <b>지난 공고</b>입니다. 다음 차수 접수 일정은 공지사항과 전화 상담(051-710-8389 · 평일 10:00~17:00)으로 확인해 주세요.';
        } else if (p.type === 'org') {
          noticeEl.hidden = false;
          noticeEl.innerHTML = '유관기관에서 전달받은 소식입니다. 신청·문의는 원문 공고문의 기관 연락처로 확인해 주세요.';
        } else {
          noticeEl.hidden = true;
        }
      }

      // 본문
      var bodyEl = document.getElementById('postBody');
      if (p.bodyHtml) {
        bodyEl.innerHTML = p.bodyHtml;
        bodyEl.hidden = false;
      } else if (p.content) {
        bodyEl.innerHTML = p.content.split(/\n{2,}|\n/).map(function (line) {
          return line.trim() ? '<p>' + esc(line) + '</p>' : '';
        }).join('');
        bodyEl.hidden = false;
      } else if (p.images && p.images.length) {
        bodyEl.hidden = true;
      } else {
        bodyEl.hidden = true;
      }

      // 이미지 갤러리 (bodyHtml 없이 images만 있는 경우)
      var gal = document.getElementById('postGallery');
      if (gal) {
        if (!p.bodyHtml && p.images && p.images.length) {
          gal.hidden = false;
          gal.innerHTML = p.images.map(function (src, i) {
            return '<figure><img src="' + esc(src) + '" alt="' + esc(p.title) + ' 이미지 ' + (i + 1) + '" loading="lazy"></figure>';
          }).join('');
        } else { gal.hidden = true; }
      }

      // 첨부파일
      var filesEl = document.getElementById('postFiles');
      if (filesEl) {
        if (p.files && p.files.length) {
          filesEl.hidden = false;
          $('#postFilesList').innerHTML = p.files.map(function (f) {
            return '<li><a href="' + esc(f.url) + '" target="_blank" rel="noopener"><span style="overflow-wrap:anywhere">' + esc(f.name) + '</span><span>' + esc(f.size || '') + ' ↓</span></a></li>';
          }).join('');
        } else { filesEl.hidden = true; }
      }

      // 원문
      var originEl = document.getElementById('postOrigin');
      if (originEl) {
        if (p.sourceUrl) {
          originEl.hidden = false;
          var legacy = !p.origin || p.origin === 'bsen.co.kr 이관';
          var originLead = legacy ? '이 게시물의 원문은 기존 bsen.co.kr 게시판에서 확인할 수 있습니다.' : '유관기관이 공고한 원문으로 연결됩니다.';
          originEl.innerHTML = originLead + ' · <a href="' + esc(p.sourceUrl) + '" target="_blank" rel="noopener" style="color:var(--green);font-weight:800">원문 보기 ↗</a>';
        } else { originEl.hidden = true; }
      }

      // 목록으로
      var listLink = document.getElementById('postListLink');
      if (listLink) listLink.setAttribute('href', TYPE_PAGE[p.type] || 'index.html');

      // 이전/다음
      var same = sortPosts(posts.filter(function (x) { return x.type === p.type; }));
      var idx = same.findIndex(function (x) { return x.id === p.id; });
      var prevEl = document.getElementById('navPrev'), nextEl = document.getElementById('navNext');
      if (prevEl && nextEl) {
        var prev = same[idx - 1], next = same[idx + 1];
        if (prev) { prevEl.hidden = false; $('#navPrevTitle').textContent = prev.title; prevEl.setAttribute('href', 'post.html?t=' + prev.type + '&id=' + encodeURIComponent(prev.id)); } else prevEl.hidden = true;
        if (next) { nextEl.hidden = false; $('#navNextTitle').textContent = next.title; nextEl.setAttribute('href', 'post.html?t=' + next.type + '&id=' + encodeURIComponent(next.id)); } else nextEl.hidden = true;
      }
    }).catch(function () {
      var notFound = document.getElementById('postNotFound');
      root.hidden = true;
      if (notFound) notFound.hidden = false;
    });
  }

  /* ---------------- 홈: 히어로 4장 배너 캐러셀 ---------------- */
  function initHeroCarousel() {
    var root = document.getElementById('heroCarousel');
    if (!root) return;
    var slides = $all('.hero-slide', root);
    var dots = $all('.hc-dot', root);
    var prevBtn = $('.hc-prev', root), nextBtn = $('.hc-next', root), pauseBtn = $('.hc-pause', root);
    if (slides.length < 2) return;
    var cur = 0;
    var interval = parseInt(root.getAttribute('data-interval') || '4500', 10) || 4500;
    var timer = null, userPaused = false, hoverPaused = false, focusPaused = false, forcePlay = false;
    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

    function reduced() { return !!(mq && mq.matches); }
    function isPaused() { return userPaused || (reduced() && !forcePlay); }
    function canRun() { return !isPaused() && !hoverPaused && !focusPaused && !document.hidden; }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function start() {
      stop();
      if (canRun()) timer = setInterval(function () { go(cur + 1); }, interval);
    }
    function syncBtn() {
      var paused = isPaused();
      root.classList.toggle('is-paused', paused);
      if (!pauseBtn) return;
      pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      pauseBtn.setAttribute('aria-label', paused ? '배너 자동 넘김 다시 재생' : '배너 자동 넘김 일시정지');
    }
    function go(i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) {
        var on = k === cur;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
      });
      dots.forEach(function (d, k) {
        var on = k === cur;
        d.classList.toggle('is-active', on);
        if (on) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      });
    }

    dots.forEach(function (d) {
      d.addEventListener('click', function () { go(parseInt(d.getAttribute('data-go'), 10) || 0); start(); });
    });
    if (prevBtn) prevBtn.addEventListener('click', function () { go(cur - 1); start(); });
    if (nextBtn) nextBtn.addEventListener('click', function () { go(cur + 1); start(); });
    if (pauseBtn) pauseBtn.addEventListener('click', function () {
      if (isPaused()) { userPaused = false; forcePlay = true; }
      else { userPaused = true; }
      syncBtn();
      start();
    });

    // 마우스를 올리거나 키보드 포커스가 머무는 동안 자동 전환 일시정지
    root.addEventListener('mouseenter', function () { hoverPaused = true; stop(); });
    root.addEventListener('mouseleave', function () { hoverPaused = false; start(); });
    root.addEventListener('focusin', function () { focusPaused = true; stop(); });
    root.addEventListener('focusout', function (e) {
      if (!root.contains(e.relatedTarget)) { focusPaused = false; start(); }
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
    if (mq) {
      if (mq.addEventListener) mq.addEventListener('change', function () { syncBtn(); start(); });
      else if (mq.addListener) mq.addListener(function () { syncBtn(); start(); });
    }

    // 모바일 터치 스와이프 (좌우로 40px 이상)
    var sx = 0, sy = 0, tracking = false;
    root.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true;
    }, { passive: true });
    root.addEventListener('touchend', function (e) {
      if (!tracking) return; tracking = false;
      var t = e.changedTouches && e.changedTouches[0]; if (!t) return;
      var dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { go(cur + (dx < 0 ? 1 : -1)); start(); }
    }, { passive: true });

    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); start(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); start(); }
    });

    syncBtn();
    start();
  }

  /* ---------------- 언론보도 페이지 (press.html) ---------------- */
  function initPress() {
    var listEl = document.getElementById('pressList');
    if (!listEl) return;
    var cards = $all('.press-card', listEl);
    var chips = $all('[data-pchip]');
    var form = document.getElementById('pressSearchForm');
    var input = document.getElementById('pressSearchInput');
    var countEl = document.getElementById('pressCount');
    var emptyEl = document.getElementById('pressEmpty');
    var total = cards.length;
    var st = { chip: qs('cat') || '', q: qs('q') || '' };
    if (input) input.value = st.q;
    var validChip = function (v) { return chips.some(function (b) { return (b.getAttribute('data-pchip') || '') === v; }); };
    if (st.chip && !validChip(st.chip)) st.chip = '';
    cards.forEach(function (c) { c._hay = (c.textContent || '').toLowerCase(); });
    function apply() {
      var q = st.q.trim().toLowerCase();
      var n = 0;
      cards.forEach(function (c) {
        var ok = (!st.chip || c.getAttribute('data-cat') === st.chip) && (!q || c._hay.indexOf(q) >= 0);
        c.hidden = !ok;
        if (ok) n++;
      });
      chips.forEach(function (b) {
        var on = (b.getAttribute('data-pchip') || '') === st.chip;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (countEl) countEl.textContent = '전체 ' + n + '건' + (n !== total ? ' / ' + total + '건' : '');
      if (emptyEl) emptyEl.hidden = n !== 0;
      var params = [];
      if (st.chip) params.push('cat=' + encodeURIComponent(st.chip));
      if (st.q) params.push('q=' + encodeURIComponent(st.q));
      try { history.replaceState(null, '', location.pathname + (params.length ? '?' + params.join('&') : '')); } catch (e) {}
    }
    chips.forEach(function (b) {
      b.addEventListener('click', function () { st.chip = b.getAttribute('data-pchip') || ''; apply(); });
    });
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); st.q = input ? input.value : ''; apply(); });
    if (input) input.addEventListener('input', function () { st.q = input.value; apply(); });
    apply();
  }

  /* ---------------- 시작 ---------------- */
  var page = document.body.getAttribute('data-page') || '';
  initHeroCarousel();
  fetchJSON('data/site.json').then(applySite).catch(function () {});
  if (page === 'home') initHomeNews();
  else if (page === 'press') initPress();
  else if (PAGE_CFG[page]) initBoard(page);
  else if (page === 'post') initPost();
})();
