/* =====================================================================
   사단법인 기업과공동체 홈페이지 관리자(/admin/) — admin.js
   - 데이터: ../data/posts.json, ../data/site.json
   - 저장: GitHub Contents API (토큰은 localStorage에만 보관, 코드에 없음)
   - 토큰이 없으면 미리보기 모드(localStorage draft + JSON 내보내기)
   ===================================================================== */
(function () {
  'use strict';

  var OWNER = 'limjinwoo89-ui';
  var REPO = 'bsen-site';
  var BRANCH = 'main';
  var LS_TOKEN = 'bsen_admin_token';
  var LS_DRAFT = 'bsen_admin_draft';

  var TYPE_LABEL = { notice: '공지·사업공고', bid: '사업공고', org: '유관기관 소식', press: '언론보도' };
  var PRESS_CATS = ['기업과공동체', '사회연대금융', '사회적기업', '협동조합', '마을기업', '사회연대경제'];

  var state = {
    posts: [],
    press: [],
    site: null,
    tab: 'notice',
    loaded: false,
    editorInit: null
  };

  /* ---------- 유틸 ---------- */
  function $(id) { return document.getElementById(id); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtDate(d) { return String(d || '').replace(/-/g, '.'); }
  function todayKST() {
    try { return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' }); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  function nowISO() { return new Date().toISOString(); }
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._tm);
    toast._tm = setTimeout(function () { t.hidden = true; }, 3200);
  }
  function sortPosts(list) {
    return list.slice().sort(function (a, b) {
      var pa = a.pinned ? 1 : 0, pb = b.pinned ? 1 : 0;
      if (pa !== pb) return pb - pa;
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return String(b.sourceIdx || b.id).localeCompare(String(a.sourceIdx || a.id));
    });
  }
  function sortPress(list) {
    return list.slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return String(b.id).localeCompare(String(a.id));
    });
  }
  function getPath(obj, path) {
    return path.split('.').reduce(function (o, k) { return (o == null ? undefined : o[k]); }, obj);
  }
  function setPath(obj, path, val) {
    var keys = path.split('.'), last = keys.pop(), cur = obj;
    keys.forEach(function (k) { if (cur[k] == null || typeof cur[k] !== 'object') cur[k] = {}; cur = cur[k]; });
    cur[last] = val;
  }
  function fetchJSON(url) {
    return fetch(url + (url.indexOf('?') >= 0 ? '&' : '?') + 'v=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function utf8ToB64(str) {
    var bytes = new TextEncoder().encode(str), bin = '', chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    return btoa(bin);
  }
  function b64ToUtf8(b64) {
    var bin = atob(String(b64 || '').replace(/\s/g, ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  /* ---------- 토큰 ---------- */
  function getToken() { try { return localStorage.getItem(LS_TOKEN) || ''; } catch (e) { return ''; } }
  function setToken(t) { try { if (t) localStorage.setItem(LS_TOKEN, t); else localStorage.removeItem(LS_TOKEN); } catch (e) {} }
  function ghHeaders() {
    var h = { 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    var t = getToken();
    if (t) h['Authorization'] = 'Bearer ' + t;
    return h;
  }

  function refreshConnUI(ok, message) {
    var pill = $('connPill');
    var st = $('connStatus');
    if (getToken()) {
      if (ok === true) { pill.textContent = 'GitHub 연결됨'; pill.className = 'a-pill ok'; }
      else if (ok === false) { pill.textContent = '연결 확인 필요'; pill.className = 'a-pill warn'; }
      else { pill.textContent = '토큰 있음'; pill.className = 'a-pill'; }
    } else {
      pill.textContent = '미리보기 모드'; pill.className = 'a-pill warn';
    }
    if (message) {
      st.textContent = message;
      st.className = 'a-status' + (ok === true ? ' ok' : ok === false ? ' err' : '');
    }
  }

  function checkConnection(silent) {
    var t = getToken();
    if (!t) {
      refreshConnUI(null, '토큰이 없습니다 — 지금은 미리보기 모드입니다. 편집한 내용은 이 브라우저에만 저장되고, [JSON 내보내기]로 파일을 받을 수 있습니다.');
      return Promise.resolve(false);
    }
    refreshConnUI(null, 'GitHub 연결을 확인하는 중…');
    return fetch('https://api.github.com/repos/' + OWNER + '/' + REPO + '?t=' + Date.now(), { headers: ghHeaders() })
      .then(function (r) {
        if (r.ok) { refreshConnUI(true, 'GitHub 연결됨 — [저장 & 배포]를 누르면 data/posts.json · data/site.json · data/press.json 이 이 레포에 커밋됩니다.'); return true; }
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.status === 401) throw new Error('토큰이 올바르지 않거나 만료되었습니다 (401).');
          if (r.status === 403) throw new Error('권한이 없습니다 (403) — 토큰의 Contents: Read and write 권한을 확인해 주세요.');
          if (r.status === 404) throw new Error('레포를 찾을 수 없습니다 (404) — 토큰의 Repository access에 bsen-site가 선택되었는지 확인해 주세요.');
          throw new Error(j.message || ('GitHub 오류 ' + r.status));
        });
      })
      .then(function (v) { return v; })
      .catch(function (e) {
        refreshConnUI(false, '연결 실패: ' + e.message + ' 토큰을 다시 확인해 주세요.');
        if (!silent) toast('연결 실패: ' + e.message);
        return false;
      });
  }

  /* ---------- GitHub Contents API ---------- */
  function ghGet(path) {
    return fetch('https://api.github.com/repos/' + OWNER + '/' + REPO + '/contents/' + path + '?ref=' + BRANCH + '&t=' + Date.now(), { headers: ghHeaders() })
      .then(function (r) {
        if (r.status === 404) return { sha: null };
        return r.json().then(function (j) {
          if (!r.ok) throw new Error(j.message || ('GitHub 오류 ' + r.status));
          return { sha: j.sha };
        });
      });
  }
  function ghPut(path, obj, message) {
    var attempt = 0;
    function tryPut(sha) {
      var body = { message: message, content: utf8ToB64(JSON.stringify(obj, null, 1) + '\n'), branch: BRANCH };
      if (sha) body.sha = sha;
      return fetch('https://api.github.com/repos/' + OWNER + '/' + REPO + '/contents/' + path, {
        method: 'PUT', headers: ghHeaders(), body: JSON.stringify(body)
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.ok) return j;
          if ((r.status === 409 || r.status === 422) && attempt < 2) {
            attempt++;
            return ghGet(path).then(function (g) { return tryPut(g.sha); });
          }
          throw new Error(j.message || ('GitHub 오류 ' + r.status));
        });
      });
    }
    return ghGet(path).then(function (g) { return tryPut(g.sha); });
  }

  /* ---------- 초안(미리보기) ---------- */
  function saveDraft() {
    try {
      localStorage.setItem(LS_DRAFT, JSON.stringify({ posts: state.posts, site: state.site, press: state.press, savedAt: nowISO() }));
    } catch (e) { /* 용량 초과 등은 무시 */ }
    var b = $('draftBanner');
    if (b) {
      $('draftBannerText').textContent = '이 브라우저에 저장된 미배포 변경사항이 있습니다 (' + new Date().toLocaleString('ko-KR') + ') — [저장 & 배포]로 사이트에 올리세요.';
      b.hidden = false;
      $('btnLoadDraft').style.display = 'none';
    }
  }
  function readDraft() {
    try { var s = localStorage.getItem(LS_DRAFT); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  }
  function clearDraft() {
    try { localStorage.removeItem(LS_DRAFT); } catch (e) {}
    $('draftBanner').hidden = true;
  }

  /* ---------- 상태 표시 ---------- */
  function setDeployStatus(text, kind) {
    var el = $('deployStatus');
    el.textContent = text;
    el.className = 'a-deploy-status' + (kind ? ' ' + kind : '');
  }
  function markChanged() {
    setDeployStatus('변경사항이 있습니다 — [저장 & 배포]를 눌러 사이트에 올리세요.', '');
    saveDraft();
  }

  /* ---------- 탭 / 목록 ---------- */
  function updateCounts() {
    $('cntNotice').textContent = state.posts.filter(function (p) { return p.type === 'notice'; }).length;
    $('cntOrg').textContent = state.posts.filter(function (p) { return p.type === 'org'; }).length;
    if ($('cntPress')) $('cntPress').textContent = state.press.length;
  }

  function renderList() {
    var listEl = $('adminList');
    if (state.tab === 'settings') {
      $('listPanel').hidden = true;
      $('settingsPanel').hidden = false;
      $('btnNew').style.display = 'none';
      return;
    }
    $('listPanel').hidden = false;
    $('settingsPanel').hidden = true;
    $('btnNew').style.display = '';

    var isPress = state.tab === 'press';
    $('btnNew').textContent = isPress ? '＋ 새 보도 추가' : '＋ 새 글 작성';
    if ($('btnExportPress')) $('btnExportPress').style.display = isPress ? '' : 'none';
    if ($('importPressLabel')) $('importPressLabel').style.display = isPress ? '' : 'none';
    if ($('btnExportPosts')) $('btnExportPosts').style.display = isPress ? 'none' : '';
    if ($('importPosts')) $('importPosts').parentNode.style.display = isPress ? 'none' : '';

    var q = ($('adminSearch').value || '').trim().toLowerCase();

    if (isPress) {
      var plist = sortPress(state.press);
      if (q) plist = plist.filter(function (p) { return (p.title + ' ' + (p.outlet || '') + ' ' + (p.category || '')).toLowerCase().indexOf(q) >= 0; });
      $('adminListCount').textContent = '언론보도 ' + plist.length + '건' + (q ? ' (검색: "' + q + '")' : '') + ' · [적용] 후 꼭 [저장 & 배포]를 누르세요.';
      if (!plist.length) {
        listEl.innerHTML = '<li class="a-empty">등록된 언론보도가 없습니다. [＋ 새 보도 추가]로 추가해 보세요.</li>';
        return;
      }
      listEl.innerHTML = plist.map(function (p) {
        return '<li class="a-post" data-pid="' + esc(p.id) + '">'
          + '<div class="a-post-main">'
          + '<div class="a-post-top">'
          + '<span class="a-badge">' + esc(p.category || '') + '</span>'
          + '<span class="a-badge">' + esc(p.outlet || '') + '</span>'
          + '<span class="a-date">' + fmtDate(p.date) + '</span>'
          + '</div>'
          + '<a class="a-post-title" href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.title) + '</a>'
          + '<div class="a-small" style="margin-top:2px">' + esc(p.summary || '') + '</div>'
          + '</div>'
          + '<div class="a-post-actions">'
          + '<button type="button" data-act="edit">수정</button>'
          + '<button type="button" data-act="del" class="danger">삭제</button>'
          + '</div></li>';
      }).join('');
      return;
    }

    var list = sortPosts(state.posts.filter(function (p) { return p.type === state.tab; }));
    if (q) list = list.filter(function (p) { return (p.title + ' ' + (p.badge || '')).toLowerCase().indexOf(q) >= 0; });
    $('adminListCount').textContent = (TYPE_LABEL[state.tab] || '') + ' ' + list.length + '건' + (q ? ' (검색: "' + q + '")' : '') + ' · [적용] 후 꼭 [저장 & 배포]를 누르세요.';

    if (!list.length) {
      listEl.innerHTML = '<li class="a-empty">글이 없습니다. [＋ 새 글 작성]으로 첫 글을 써 보세요.</li>';
      return;
    }
    listEl.innerHTML = list.map(function (p) {
      return '<li class="a-post" data-id="' + esc(p.id) + '">'
        + '<div class="a-post-main">'
        + '<div class="a-post-top">'
        + '<span class="a-badge' + (p.pinned ? ' pin' : '') + '">' + (p.pinned ? '상단 고정' : '고정 안 함') + '</span>'
        + (p.badge ? '<span class="a-badge">' + esc(p.badge) + '</span>' : '')
        + '<span class="a-date">' + fmtDate(p.date) + '</span>'
        + (p.views ? '<span class="a-date">조회 ' + esc(p.views) + '</span>' : '')
        + '</div>'
        + '<a class="a-post-title" href="../post.html?t=' + p.type + '&id=' + encodeURIComponent(p.id) + '" target="_blank" rel="noopener">' + esc(p.title) + '</a>'
        + '</div>'
        + '<div class="a-post-actions">'
        + '<button type="button" data-act="pin">' + (p.pinned ? '고정 해제' : '상단 고정') + '</button>'
        + '<button type="button" data-act="edit">수정</button>'
        + '<button type="button" data-act="del" class="danger">삭제</button>'
        + '</div></li>';
    }).join('');
  }

  /* ---------- 편집 모달 ---------- */
  function openEditor(post) {
    var isNew = !post;
    var p = post || {
      id: '', type: (state.tab === 'settings' ? 'notice' : state.tab), title: '', date: todayKST(),
      pinned: false, badge: '', summary: '', content: '', images: [], files: [], sourceUrl: ''
    };
    $('editorTitle').textContent = isNew ? '새 글 작성' : '글 수정';
    $('fId').value = p.id || '';
    $('fType').value = p.type || 'notice';
    $('fDate').value = p.date || todayKST();
    $('fTitle').value = p.title || '';
    $('fBadge').value = p.badge || '';
    $('fPinned').checked = !!p.pinned;
    $('fSummary').value = p.summary || '';
    $('fContent').value = p.content || '';
    $('fImages').value = (p.images || []).join(', ');
    $('fFiles').value = (p.files || []).map(function (f) { return f.name + '|' + f.url; }).join('\n');
    $('fSource').value = p.sourceUrl || '';
    state.editorInit = { id: p.id || '', content: p.content || '' };
    $('editorModal').hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(function () { $('fTitle').focus(); }, 30);
  }
  function closeEditor() {
    $('editorModal').hidden = true;
    document.body.style.overflow = '';
    state.editorInit = null;
  }
  function parseFiles(text) {
    return String(text || '').split('\n').map(function (line) {
      line = line.trim(); if (!line) return null;
      var i = line.lastIndexOf('|');
      if (i < 0) return { name: line, size: '', url: line };
      return { name: line.slice(0, i).trim(), size: '', url: line.slice(i + 1).trim() };
    }).filter(Boolean);
  }
  function parseImages(text) {
    return String(text || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function submitEditor(e) {
    e.preventDefault();
    var id = $('fId').value;
    var type = $('fType').value;
    var title = $('fTitle').value.trim();
    if (!title) { toast('제목을 입력해 주세요.'); return; }
    var content = $('fContent').value;
    var fields = {
      type: type, title: title, date: $('fDate').value || todayKST(),
      pinned: $('fPinned').checked, badge: $('fBadge').value.trim(),
      summary: $('fSummary').value.trim(), content: content,
      images: parseImages($('fImages').value), files: parseFiles($('fFiles').value),
      sourceUrl: $('fSource').value.trim()
    };
    if (id) {
      var p = state.posts.filter(function (x) { return x.id === id; })[0];
      if (!p) { toast('원본 글을 찾지 못했습니다.'); return; }
      // 본문이 바뀌면 원본 서식(bodyHtml)은 일반 문단으로 대체
      if (state.editorInit && state.editorInit.content !== content) p.bodyHtml = '';
      Object.keys(fields).forEach(function (k) { p[k] = fields[k]; });
      p.updatedAt = nowISO();
      toast('수정했습니다. [저장 & 배포]를 눌러 사이트에 올려 주세요.');
    } else {
      var nid = type + '-' + Date.now();
      state.posts.push({
        id: nid, type: type, title: title, date: fields.date, views: 0,
        pinned: fields.pinned, badge: fields.badge, summary: fields.summary,
        content: content, bodyHtml: '', images: fields.images, files: fields.files,
        sourceUrl: fields.sourceUrl, origin: '관리자 작성', createdAt: nowISO(), updatedAt: nowISO()
      });
      toast('새 글을 목록에 추가했습니다. [저장 & 배포]를 눌러 사이트에 올려 주세요.');
    }
    closeEditor();
    state.tab = type;
    $all('.a-tab').forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-tab') === state.tab); });
    updateCounts(); renderList(); markChanged();
  }

  /* ---------- 언론보도 편집 모달 ---------- */
  function openPressModal(item) {
    var isNew = !item;
    var p = item || { id: '', title: '', outlet: '', date: todayKST(), category: '사회연대금융', summary: '', url: '' };
    $('pressModalTitle').textContent = isNew ? '새 언론보도 추가' : '언론보도 수정';
    $('pId').value = p.id || '';
    $('pTitle').value = p.title || '';
    $('pOutlet').value = p.outlet || '';
    $('pDate').value = p.date || todayKST();
    $('pCategory').value = p.category || '사회연대금융';
    $('pSummary').value = p.summary || '';
    $('pUrl').value = p.url || '';
    $('pressModal').hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(function () { $('pTitle').focus(); }, 30);
  }
  function closePressModal() {
    $('pressModal').hidden = true;
    document.body.style.overflow = '';
  }
  function submitPress(e) {
    e.preventDefault();
    var id = $('pId').value;
    var fields = {
      title: $('pTitle').value.trim(), outlet: $('pOutlet').value.trim(),
      date: $('pDate').value || todayKST(), category: $('pCategory').value,
      summary: $('pSummary').value.trim(), url: $('pUrl').value.trim()
    };
    if (!fields.title || !fields.outlet || !fields.url) { toast('제목·언론사·원문 링크를 입력해 주세요.'); return; }
    if (id) {
      var p = state.press.filter(function (x) { return x.id === id; })[0];
      if (!p) { toast('원본 보도를 찾지 못했습니다.'); return; }
      Object.keys(fields).forEach(function (k) { p[k] = fields[k]; });
      p.updatedAt = nowISO();
      toast('수정했습니다. [저장 & 배포]를 눌러 사이트에 올려 주세요.');
    } else {
      state.press.push({
        id: 'press-' + Date.now(), title: fields.title, outlet: fields.outlet, date: fields.date,
        category: fields.category, summary: fields.summary, url: fields.url,
        createdAt: nowISO(), origin: '관리자 작성'
      });
      toast('새 언론보도를 목록에 추가했습니다. [저장 & 배포]를 눌러 사이트에 올려 주세요.');
    }
    closePressModal();
    updateCounts(); renderList(); markChanged();
  }

  /* ---------- 설정 폼 ---------- */
  var SETTINGS_SCHEMA = [
    { title: '대표 문구 (홈 히어로)', fields: [
      ['hero.eyebrow', '작은 제목 (eyebrow)'],
      ['hero.titleLine1', '큰 제목 1줄'],
      ['hero.titleAccent', '큰 제목 강조어 (금색)'],
      ['hero.titleLine2', '큰 제목 마무리'],
      ['hero.tags', '태그 (쉼표로 구분)'],
      ['hero.lead', '소개 문단 (lead)', 'textarea'],
      ['hero.photoCaption', '사진 캡션'],
      ['hero.floatTitle', '사진 옆 카드 제목'],
      ['hero.floatText', '사진 옆 카드 내용']
    ]},
    { title: '연락처', fields: [
      ['org.phone', '대표 전화'], ['org.loanPhone', '대출 상담 전화'], ['org.email', '이메일'],
      ['org.address', '주소'], ['org.hours', '업무 시간']
    ]},
    { title: '법인소개 문구', fields: [
      ['about.quote', '소개 한 줄 (인용)'], ['about.text', '소개 문단', 'textarea'],
      ['about.mission', 'MISSION'], ['about.vision', 'VISION'], ['about.idea', '경영이념'], ['about.policy', '경영방침']
    ]},
    { title: '누적 성과 — 사회연대금융', stats: 'finance', note: 'stats.notes.finance' },
    { title: '누적 성과 — 기업·지역 지원', stats: 'biz', note: 'stats.notes.biz' },
    { title: '누적 성과 — 소식·알림', stats: 'news', note: 'stats.notes.news' }
  ];
  var STAT_KEYS = [['value', '숫자'], ['unit', '단위'], ['label', '설명'], ['note', '비고']];

  function renderSettings() {
    var box = $('settingsForm');
    if (!state.site) { box.innerHTML = '<p class="a-small">설정을 불러오는 중…</p>'; return; }
    box.innerHTML = SETTINGS_SCHEMA.map(function (sec, si) {
      var html = '<div class="a-set-section"><h3>' + esc(sec.title) + '</h3>';
      if (sec.fields) {
        html += sec.fields.map(function (f) {
          var path = f[0], label = f[1], kind = f[2] || 'text';
          var v = getPath(state.site, path);
          if (path === 'hero.tags') v = Array.isArray(v) ? v.join(', ') : (v || '');
          var val = esc(v == null ? '' : v);
          var fid = 'set_' + si + '_' + path.replace(/\./g, '_');
          if (kind === 'textarea') return '<div class="a-field"><label for="' + fid + '">' + esc(label) + '</label><textarea id="' + fid + '" rows="3" data-set="' + path + '">' + val + '</textarea></div>';
          return '<div class="a-field"><label for="' + fid + '">' + esc(label) + '</label><input type="text" id="' + fid + '" data-set="' + path + '" value="' + val + '"></div>';
        }).join('');
      }
      if (sec.stats) {
        var arr = getPath(state.site, 'stats.' + sec.stats) || [];
        html += '<div class="a-stat-labels"><span>숫자</span><span>단위</span><span>설명</span><span>비고</span></div><div class="a-stat-rows">';
        arr.forEach(function (it, i) {
          html += '<div class="a-stat-row">';
          STAT_KEYS.forEach(function (k) {
            html += '<input type="text" aria-label="' + esc(it.label || '') + ' ' + k[1] + '" placeholder="' + k[1] + '" data-stat-group="' + sec.stats + '" data-idx="' + i + '" data-key="' + k[0] + '" value="' + esc(it[k[0]] == null ? '' : it[k[0]]) + '">';
          });
          html += '</div>';
        });
        html += '</div>';
        if (sec.note) html += '<div class="a-field" style="margin-top:10px"><label>기준일 · 출처 문구</label><textarea rows="2" data-set="' + sec.note + '">' + esc(getPath(state.site, sec.note) || '') + '</textarea></div>';
      }
      html += '</div>';
      return html;
    }).join('');
  }
  function onSettingsInput(e) {
    var el = e.target;
    if (!state.site) return;
    if (el.getAttribute('data-set')) {
      var path = el.getAttribute('data-set');
      var v = el.value;
      if (path === 'hero.tags') v = v.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      setPath(state.site, path, v);
      markChanged();
    } else if (el.getAttribute('data-stat-group')) {
      var g = el.getAttribute('data-stat-group');
      var i = parseInt(el.getAttribute('data-idx'), 10);
      var k = el.getAttribute('data-key');
      var arr = getPath(state.site, 'stats.' + g);
      if (arr && arr[i]) { arr[i][k] = el.value; markChanged(); }
    }
  }

  /* ---------- 배포 / 내보내기 / 불러오기 ---------- */
  function download(filename, text) {
    var blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function postsObject() {
    return { updatedAt: nowISO(), generatedBy: 'bsen-admin', posts: state.posts };
  }
  function pressObject() {
    return { updatedAt: nowISO(), generatedBy: 'bsen-admin', categories: PRESS_CATS, items: sortPress(state.press) };
  }

  function deploy() {
    if (!state.loaded) { toast('데이터를 아직 불러오지 못했습니다.'); return; }
    var token = getToken();
    if (!token) {
      saveDraft();
      setDeployStatus('미리보기 모드: 이 브라우저에만 저장했습니다. 사이트에 올리려면 GitHub 토큰을 넣고 [저장 & 배포]를 다시 눌러 주세요. (또는 JSON 내보내기 → 파일 직접 업로드)', 'ok');
      toast('미리보기 모드 — 이 브라우저에 저장했습니다.');
      return;
    }
    var btn = $('btnDeploy');
    btn.disabled = true;
    setDeployStatus('GitHub에 저장하는 중…', '');
    state.site.updatedAt = nowISO();
    ghPut('data/posts.json', postsObject(), '관리자: 게시글 업데이트 (' + new Date().toLocaleString('ko-KR') + ')')
      .then(function () { return ghPut('data/site.json', state.site, '관리자: 사이트 설정 업데이트 (' + new Date().toLocaleString('ko-KR') + ')'); })
      .then(function () { return ghPut('data/press.json', pressObject(), '관리자: 언론보도 업데이트 (' + new Date().toLocaleString('ko-KR') + ')'); })
      .then(function () {
        clearDraft();
        setDeployStatus('배포 완료! GitHub에 커밋했습니다. GitHub Pages 반영까지 1~2분 걸립니다. [사이트 보기 ↗]로 확인해 보세요.', 'ok');
        toast('배포 완료 — 1~2분 뒤 사이트에 반영됩니다.');
      })
      .catch(function (e) {
        setDeployStatus('배포 실패: ' + e.message + ' — 토큰 권한(Contents: Read and write)을 확인한 뒤 다시 시도해 주세요.', 'err');
        toast('배포 실패: ' + e.message);
      })
      .then(function () { btn.disabled = false; });
  }

  function handleImport(e, kind) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var j = JSON.parse(reader.result);
        if (kind === 'posts') {
          if (!j || !Array.isArray(j.posts)) throw new Error('posts 배열이 없습니다.');
          state.posts = j.posts; updateCounts(); renderList(); markChanged();
          toast('posts.json을 불러왔습니다 (' + state.posts.length + '건).');
        } else if (kind === 'press') {
          if (!j || !Array.isArray(j.items)) throw new Error('press.json 형식이 아닙니다 (items 배열 없음).');
          state.press = j.items; updateCounts(); renderList(); markChanged();
          toast('press.json을 불러왔습니다 (' + state.press.length + '건).');
        } else {
          if (!j || !j.stats) throw new Error('site.json 형식이 아닙니다.');
          state.site = j; renderSettings(); markChanged();
          toast('site.json을 불러왔습니다.');
        }
      } catch (err) { toast('불러오기 실패: ' + err.message); }
      e.target.value = '';
    };
    reader.readAsText(file, 'utf-8');
  }

  /* ---------- 시작 ---------- */
  function bindEvents() {
    // 탭
    $all('.a-tab').forEach(function (b) {
      b.addEventListener('click', function () {
        state.tab = b.getAttribute('data-tab');
        $all('.a-tab').forEach(function (x) { x.classList.toggle('is-active', x === b); });
        if (state.tab === 'settings' && !$('settingsForm').childElementCount) renderSettings();
        renderList();
      });
    });
    $('adminSearch').addEventListener('input', renderList);

    // 목록 액션
    $('adminList').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('button[data-act]') : null;
      if (!btn) return;
      var li = btn.closest('.a-post');
      var pid = li.getAttribute('data-pid');
      if (pid) {
        var pp = state.press.filter(function (x) { return x.id === pid; })[0];
        if (!pp) return;
        var pact = btn.getAttribute('data-act');
        if (pact === 'edit') { openPressModal(pp); }
        else if (pact === 'del') {
          if (confirm('"' + pp.title + '"\n\n이 언론보도를 삭제할까요? ([저장 & 배포] 후 사이트에서도 빠집니다)')) {
            state.press = state.press.filter(function (x) { return x.id !== pid; });
            updateCounts(); renderList(); markChanged();
            toast('삭제했습니다. [저장 & 배포]를 눌러 사이트에 올려 주세요.');
          }
        }
        return;
      }
      var id = li.getAttribute('data-id');
      var p = state.posts.filter(function (x) { return x.id === id; })[0];
      if (!p) return;
      var act = btn.getAttribute('data-act');
      if (act === 'pin') { p.pinned = !p.pinned; p.updatedAt = nowISO(); renderList(); markChanged(); }
      else if (act === 'edit') { openEditor(p); }
      else if (act === 'del') {
        if (confirm('"' + p.title + '"\n\n이 글을 삭제할까요? (목록에서 사라지고, [저장 & 배포] 후 사이트에서도 삭제됩니다)')) {
          state.posts = state.posts.filter(function (x) { return x.id !== id; });
          updateCounts(); renderList(); markChanged();
          toast('삭제했습니다. [저장 & 배포]를 눌러 사이트에 올려 주세요.');
        }
      }
    });

    // 새 글 / 편집 모달
    $('btnNew').addEventListener('click', function () {
      if (state.tab === 'press') openPressModal(null); else openEditor(null);
    });
    $('editorClose').addEventListener('click', closeEditor);
    $('editorCancel').addEventListener('click', closeEditor);
    $('editorBackdrop').addEventListener('click', closeEditor);
    $('editorForm').addEventListener('submit', submitEditor);
    $('pressClose').addEventListener('click', closePressModal);
    $('pressCancel').addEventListener('click', closePressModal);
    $('pressBackdrop').addEventListener('click', closePressModal);
    $('pressForm').addEventListener('submit', submitPress);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('editorModal').hidden) closeEditor();
      if (e.key === 'Escape' && !$('pressModal').hidden) closePressModal();
    });

    // 배포
    $('btnDeploy').addEventListener('click', deploy);

    // 토큰
    $('btnSaveToken').addEventListener('click', function () {
      var v = ($('tokenInput').value || '').trim();
      if (!v) { toast('토큰을 입력해 주세요.'); return; }
      setToken(v);
      $('tokenInput').value = '';
      checkConnection(false).then(function (ok) { if (ok) toast('토큰을 저장했습니다.'); });
    });
    $('btnCheck').addEventListener('click', function () { checkConnection(false); });
    $('btnClearToken').addEventListener('click', function () {
      setToken(''); refreshConnUI(null, '토큰을 지웠습니다. 지금은 미리보기 모드입니다.'); toast('토큰을 지웠습니다.');
    });

    // 초안 배너
    $('btnLoadDraft').addEventListener('click', function () {
      var d = readDraft(); if (!d) return;
      state.posts = d.posts || state.posts; state.site = d.site || state.site;
      if (d.press) state.press = d.press;
      updateCounts(); renderList(); renderSettings(); clearDraft();
      setDeployStatus('브라우저에 저장된 변경사항을 불러왔습니다 — [저장 & 배포]로 사이트에 올리세요.', '');
      toast('초안을 불러왔습니다.');
    });
    $('btnDiscardDraft').addEventListener('click', function () { clearDraft(); toast('초안을 버렸습니다.'); });

    // 내보내기 / 불러오기
    $('btnExportPosts').addEventListener('click', function () { download('posts.json', JSON.stringify(postsObject(), null, 1) + '\n'); });
    $('btnExportSite').addEventListener('click', function () { download('site.json', JSON.stringify(state.site, null, 1) + '\n'); });
    $('btnExportPress').addEventListener('click', function () { download('press.json', JSON.stringify(pressObject(), null, 1) + '\n'); });
    $('importPosts').addEventListener('change', function (e) { handleImport(e, 'posts'); });
    $('importSite').addEventListener('change', function (e) { handleImport(e, 'site'); });
    $('importPress').addEventListener('change', function (e) { handleImport(e, 'press'); });

    // 설정 입력
    $('settingsForm').addEventListener('input', onSettingsInput);
    $('settingsForm').addEventListener('change', onSettingsInput);
  }

  function init() {
    bindEvents();
    if (getToken()) { refreshConnUI(null); checkConnection(true); } else { refreshConnUI(null); }
    Promise.all([
      fetchJSON('../data/posts.json'),
      fetchJSON('../data/site.json'),
      fetchJSON('../data/press.json').catch(function () { return { items: [] }; })
    ])
      .then(function (res) {
        state.posts = res[0].posts || [];
        state.site = res[1];
        state.press = (res[2] && res[2].items) || [];
        state.loaded = true;
        updateCounts(); renderList(); renderSettings();
        setDeployStatus('데이터를 불러왔습니다 (게시글 ' + state.posts.length + '건 · 언론보도 ' + state.press.length + '건). 토큰을 넣으면 [저장 & 배포]로 사이트에 바로 올릴 수 있습니다.', '');
        var d = readDraft();
        if (d) {
          $('draftBannerText').textContent = '이 브라우저에 저장된 미배포 변경사항이 있습니다 (' + new Date(d.savedAt).toLocaleString('ko-KR') + ').';
          $('draftBanner').hidden = false;
          $('btnLoadDraft').style.display = '';
        }
      })
      .catch(function (e) {
        setDeployStatus('데이터를 불러오지 못했습니다: ' + e.message + ' — GitHub Pages 주소(https://limjinwoo89-ui.github.io/bsen-site/admin/)에서 열어 주세요.', 'err');
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
