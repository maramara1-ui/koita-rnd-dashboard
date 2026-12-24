/* 칠갑농산 KOITA 연구개발전담부서 대시보드 — app.js */
(function () {
  'use strict';

  window.__errors = [];
  window.addEventListener('error', function (e) {
    window.__errors.push('error: ' + String((e && e.message) || e));
  });
  window.addEventListener('unhandledrejection', function (e) {
    window.__errors.push('unhandledrejection: ' + String(e && e.reason));
  });

  var D = window.KOITA_DATA;
  if (!D) {
    document.body.insertAdjacentHTML('afterbegin', '<p style="padding:20px;color:#b4362b">데이터를 불러오지 못했습니다.</p>');
    return;
  }

  /* ---------------- helpers ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  var FIT_NOTE_CLASS = { '높음': 'badge--high', '보통': 'badge--mid', '보완필요': 'badge--low' };
  var FIT_LOG_CLASS = { 'R&D 인정 유력': 'badge--blue', '참고·내부 교육·도구': 'badge--gray', '홍보·단순 콘텐츠': 'badge--orange' };
  var FIT_LOG_MARK = { 'R&D 인정 유력': '①', '참고·내부 교육·도구': '②', '홍보·단순 콘텐츠': '③' };
  var FIT_CAND_CLASS = { '높음': 'badge--high', '보통': 'badge--mid' };
  var COLORS = {
    high: '#157a5a', mid: '#c08a1d', low: '#b4362b',
    log1: '#1d5bd7', log2: '#94a3b8', log3: '#d97706',
    navy: '#0d2748', blue: '#1d5bd7', blue2: '#3b78e7', blue3: '#7fa7e6', gray: '#94a3b8', orange: '#d97706'
  };

  /* ---------------- theme (light / dark) ---------------- */
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function isDarkTheme() { return !!(darkQuery && darkQuery.matches); }
  function themeNavy() { return isDarkTheme() ? '#8fa9e6' : COLORS.navy; }
  function logCatColors() {
    return D.categories.map(function (c) {
      if (c.name.indexOf('내부 교육') >= 0) return COLORS.gray;
      if (c.name.indexOf('홍보') >= 0) return COLORS.orange;
      if (c.name.indexOf('대시보드') >= 0) return themeNavy();
      if (c.name.indexOf('정보 추출') >= 0) return COLORS.blue;
      if (c.name.indexOf('데이터 분석') >= 0) return COLORS.blue2;
      return COLORS.blue3;
    });
  }
  function chartTheme() {
    return isDarkTheme() ? {
      tick: '#93a4bd', grid: 'rgba(147, 164, 189, .14)', label: '#dbe6f6',
      valueLabel: '#e6eefb', stackedLabel: '#ffffff', centerTitle: '#f2f7ff', centerSub: '#93a4bd',
      doughnutBorder: '#121b2c', tooltipBg: '#1c2b44'
    } : {
      tick: '#66758c', grid: '#edf1f7', label: '#142238',
      valueLabel: '#12305a', stackedLabel: '#ffffff', centerTitle: '#0d2748', centerSub: '#66758c',
      doughnutBorder: '#ffffff', tooltipBg: '#0d2748'
    };
  }
  var TH = chartTheme();

  /* ---------------- links ---------------- */
  [['linkDrive', D.links.drive], ['linkDrive2', D.links.drive], ['linkSheet', D.links.sheet], ['linkSheet2', D.links.sheet], ['linkPdf', D.links.pdf], ['linkPdf2', D.links.pdf]].forEach(function (pair) {
    var el = document.getElementById(pair[0]);
    if (el) el.href = pair[1];
  });

  /* ---------------- KPI ---------------- */
  var highNotes = D.notes.filter(function (n) { return n.fit === '높음'; }).length;
  var midNotes = D.notes.filter(function (n) { return n.fit === '보통'; }).length;
  var lowNotes = D.notes.filter(function (n) { return n.fit === '보완필요'; }).length;
  var candHigh = D.candidates.filter(function (c) { return c.fit === '높음'; }).length;
  var candMid = D.candidates.filter(function (c) { return c.fit === '보통'; }).length;
  var logRnd = D.logs.filter(function (l) { return l.fitShort === 'R&D 인정 유력'; }).length;

  var proposalCount = (D.proposals || []).length;

  var KPIS = [
    { label: '기존 연구노트', value: String(D.notes.length), unit: '건', sub: '2026-06-15 ~ 12-11 · 증빙 95건', tab: 'notes', accent: '#1d5bd7' },
    { label: '신규 R&D 제안', value: String(proposalCount), unit: '건', sub: '신규 제안 · 검토 중 · 유형 R&D 인정 유력 후보', tab: 'overview', accent: '#1550b8' },
    { label: 'R&D 인정 유력 (로그·제안)', value: String(logRnd), unit: '건', sub: 'AI 단톡방·신규 제안 로그 ' + D.logs.length + '건 중', tab: 'logs', accent: '#157a5a', logFit: 'R&D 인정 유력' },
    { label: '누락 R&D 후보', value: String(D.candidates.length), unit: '건', sub: '높음 ' + candHigh + ' · 보통 ' + candMid, tab: 'candidates', accent: '#b45309' },
    { label: '적합도 보완필요 (숏폼)', value: String(lowNotes), unit: '건', sub: '숏폼 홍보영상 노트 4건', tab: 'notes', accent: '#b4362b', noteFit: '보완필요' },
    { label: '다음 법정의무', value: '2027-04', unit: '활동조사', sub: '온라인 연구개발활동조사 · 매년 4월경', tab: 'schedule', accent: '#123a6b', isText: true }
  ];

  var kpiGrid = $('#kpiGrid');
  kpiGrid.innerHTML = KPIS.map(function (k, i) {
    return '<button type="button" class="kpi-card" style="--kpi-accent:' + k.accent + '" data-kpi="' + i + '">' +
      '<span class="kpi-label">' + esc(k.label) + '</span>' +
      '<span class="kpi-value' + (k.isText ? ' kpi-value--text' : '') + '">' + esc(k.value) + '<span class="kpi-unit">' + esc(k.unit) + '</span></span>' +
      '<span class="kpi-sub">' + esc(k.sub) + '</span>' +
      '</button>';
  }).join('');

  kpiGrid.addEventListener('click', function (e) {
    var btn = e.target.closest('.kpi-card');
    if (!btn) return;
    var k = KPIS[Number(btn.getAttribute('data-kpi'))];
    if (k.noteFit) { noteState.fit = k.noteFit; renderNoteChips(); renderNotes(); }
    if (k.logFit) { logState.fit = k.logFit; renderLogChips(); renderLogs(); }
    switchTab(k.tab);
    if (k.tab === 'overview') { var pb = document.getElementById('proposalHead'); if (pb) pb.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ---------------- Tabs ---------------- */
  var TAB_NAMES = ['overview', 'notes', 'logs', 'candidates', 'schedule'];
  var tabs = $$('.tab');
  var panels = $$('.panel');

  function switchTab(name, updateHash) {
    if (TAB_NAMES.indexOf(name) === -1) name = 'overview';
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-tab') === name;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (p) {
      var on = p.getAttribute('data-panel') === name;
      p.classList.toggle('is-active', on);
      p.hidden = !on;
    });
    if (updateHash !== false && history.replaceState) {
      try { history.replaceState(null, '', '#' + name); } catch (err) { /* noop */ }
    }
    if (name === 'overview' && charts.length) {
      charts.forEach(function (c) { try { c.resize(); } catch (err) { /* noop */ } });
    }
  }

  tabs.forEach(function (t) {
    t.addEventListener('click', function () { switchTab(t.getAttribute('data-tab')); });
    t.addEventListener('keydown', function (e) {
      var idx = TAB_NAMES.indexOf(t.getAttribute('data-tab'));
      var next = -1;
      if (e.key === 'ArrowRight') next = (idx + 1) % TAB_NAMES.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + TAB_NAMES.length) % TAB_NAMES.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = TAB_NAMES.length - 1;
      if (next >= 0) {
        e.preventDefault();
        switchTab(TAB_NAMES[next]);
        tabs[next].focus();
      }
    });
  });

  /* ---------------- Charts ---------------- */
  var charts = [];

  function barValuePlugin() { /* placeholder for instance-level options */ }

  var valueLabels = {
    id: 'valueLabels',
    afterDatasetsDraw: function (chart) {
      var ctx = chart.ctx;
      var isStack = chart.options.indexAxis === 'y' && chart.options.scales && chart.options.scales.x && chart.options.scales.x.stacked;
      chart.data.datasets.forEach(function (ds, di) {
        var meta = chart.getDatasetMeta(di);
        if (meta.hidden) return;
        meta.data.forEach(function (bar, idx) {
          var v = ds.data[idx];
          if (!v) return;
          ctx.save();
          ctx.font = '700 11.5px "Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif';
          if (isStack) {
            var w = Math.abs(bar.x - bar.base);
            if (w > 18) {
              ctx.fillStyle = TH.stackedLabel;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(String(v), (bar.x + bar.base) / 2, bar.y);
            }
          } else {
            ctx.fillStyle = TH.valueLabel;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(v + '건', bar.x + 6, bar.y);
          }
          ctx.restore();
        });
      });
    }
  };

  var doughnutCenter = {
    id: 'doughnutCenter',
    afterDraw: function (chart) {
      if (!chart.config || chart.config.type !== 'doughnut') return;
      var meta = chart.getDatasetMeta(0);
      if (!meta || !meta.data || !meta.data[0]) return;
      var arc = meta.data[0];
      var ctx = chart.ctx;
      var total = 0;
      chart.data.datasets[0].data.forEach(function (v) { total += v; });
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = TH.centerTitle;
      ctx.font = '800 22px "Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif';
      ctx.fillText(total + '건', arc.x, arc.y - 6);
      ctx.fillStyle = TH.centerSub;
      ctx.font = '600 11px "Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif';
      ctx.fillText('총 로그·제안', arc.x, arc.y + 13);
      ctx.restore();
    }
  };

  function makeLegend(el, items) {
    el.innerHTML = items.map(function (it) {
      return '<span class="legend-item"><span class="legend-label"><span class="legend-dot" style="background:' + it.color + '"></span>' + esc(it.label) + '</span>' +
        '<span class="legend-val">' + esc(it.value) + '</span></span>';
    }).join('');
  }

  function chartFallback(canvasId, msg) {
    var cv = document.getElementById(canvasId);
    if (!cv) return;
    var box = cv.parentNode;
    cv.style.display = 'none';
    var div = document.createElement('div');
    div.className = 'chart-fallback';
    div.textContent = msg;
    box.appendChild(div);
  }

  function initCharts() {
    if (!window.Chart) {
      ['chartNotesFit', 'chartLogFit', 'chartLogCat'].forEach(function (id) {
        chartFallback(id, '차트 라이브러리를 불러오지 못해 수치는 아래 분야별 현황에서 확인하세요.');
      });
      return;
    }
    Chart.defaults.font.family = '"Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif';
    Chart.defaults.font.size = 11.5;
    Chart.defaults.color = TH.tick;
    Chart.defaults.animation = { duration: 500 };

    // ① 노트 11건 분야별 적합도 (stacked horizontal bar)
    var notesCanvas = document.getElementById('chartNotesFit');
    if (notesCanvas) {
      var narrow = window.innerWidth < 720;
      var fieldLabels = D.fields.map(function (f) { return narrow ? f.short : f.name; });
      charts.push(new Chart(notesCanvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels: fieldLabels,
          datasets: [
            { label: '높음', data: D.fields.map(function (f) { return f.dist['높음']; }), backgroundColor: COLORS.high, borderWidth: 0, borderRadius: 3, barPercentage: 0.62 },
            { label: '보통', data: D.fields.map(function (f) { return f.dist['보통']; }), backgroundColor: COLORS.mid, borderWidth: 0, borderRadius: 3, barPercentage: 0.62 },
            { label: '보완필요', data: D.fields.map(function (f) { return f.dist['보완필요']; }), backgroundColor: COLORS.low, borderWidth: 0, borderRadius: 3, barPercentage: 0.62 }
          ]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          layout: { padding: { right: 4, left: 0, top: 0, bottom: 0 } },
          scales: {
            x: { stacked: true, beginAtZero: true, suggestedMax: 4, ticks: { stepSize: 1, color: TH.tick }, grid: { color: TH.grid }, border: { display: false } },
            y: { stacked: true, grid: { display: false }, border: { display: false }, ticks: { color: TH.label, font: { size: 11.5, weight: '600' } } }
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: TH.tooltipBg, padding: 10, cornerRadius: 8, displayColors: true,
              callbacks: {
                label: function (c) { return ' ' + c.dataset.label + ' ' + c.parsed.x + '건'; },
                footer: function (items) {
                  var total = items.reduce(function (a, it) { return a + it.parsed.x; }, 0);
                  return '노트 ' + total + '건';
                }
              }
            }
          }
        },
        plugins: [valueLabels]
      }));
    }
    makeLegend($('#legendNotesFit'), [
      { label: '적합도 높음 ' + highNotes + '건', value: '', color: COLORS.high },
      { label: '보통 ' + midNotes + '건', value: '', color: COLORS.mid },
      { label: '보완필요 ' + lowNotes + '건', value: '', color: COLORS.low }
    ]);

    // ② 단톡방 KOITA 적합도 (doughnut)
    var logFitCanvas = document.getElementById('chartLogFit');
    var logFitKeys = ['R&D 인정 유력', '참고·내부 교육·도구', '홍보·단순 콘텐츠'];
    var logFitCounts = logFitKeys.map(function (k) { return D.logs.filter(function (l) { return l.fitShort === k; }).length; });
    var logFitColors = [COLORS.log1, COLORS.log2, COLORS.log3];
    var logFitTotal = logFitCounts.reduce(function (a, b) { return a + b; }, 0);
    if (logFitCanvas) {
      charts.push(new Chart(logFitCanvas.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: logFitKeys.map(function (k) { return FIT_LOG_MARK[k] + ' ' + k; }),
          datasets: [{ data: logFitCounts, backgroundColor: logFitColors, borderColor: TH.doughnutBorder, borderWidth: 2, hoverOffset: 4 }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '66%',
          layout: { padding: 4 },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: TH.tooltipBg, padding: 10, cornerRadius: 8,
              callbacks: {
                label: function (c) {
                  var pct = logFitTotal ? Math.round(c.parsed * 100 / logFitTotal) : 0;
                  return ' ' + c.label + ' ' + c.parsed + '건 (' + pct + '%)';
                }
              }
            }
          }
        },
        plugins: [doughnutCenter]
      }));
    }
    makeLegend($('#legendLogFit'), logFitKeys.map(function (k, i) {
      var pct = logFitTotal ? Math.round(logFitCounts[i] * 100 / logFitTotal) : 0;
      return { label: FIT_LOG_MARK[k] + ' ' + k, value: logFitCounts[i] + '건 · ' + pct + '%', color: logFitColors[i] };
    }));

    // ②-b 단톡방 과제 분류 (horizontal bar)
    var catCanvas = document.getElementById('chartLogCat');
    var catCounts = D.categories.map(function (c) { return D.logs.filter(function (l) { return l.category === c.name; }).length; });
    var catColors = logCatColors();
    if (catCanvas) {
      charts.push(new Chart(catCanvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels: D.categories.map(function (c) { return narrow ? (c.short || c.name) : c.name; }),
          datasets: [{ label: '건수', data: catCounts, backgroundColor: catColors, borderWidth: 0, borderRadius: 4, barPercentage: 0.7 }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          layout: { padding: { right: 26 } },
          scales: {
            x: { beginAtZero: true, grace: '14%', ticks: { stepSize: 3, color: TH.tick }, grid: { color: TH.grid }, border: { display: false } },
            y: { grid: { display: false }, border: { display: false }, ticks: { color: TH.label, font: { size: 11, weight: '600' }, autoSkip: false } }
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: TH.tooltipBg, padding: 10, cornerRadius: 8,
              callbacks: { label: function (c) { return ' ' + c.parsed.x + '건'; } }
            }
          }
        },
        plugins: [valueLabels]
      }));
    }
  }

  /* ---------------- Chart theme switching ---------------- */
  function applyChartTheme() {
    TH = chartTheme();
    if (!window.Chart) return;
    Chart.defaults.color = TH.tick;
    charts.forEach(function (c) {
      var o = c.options || {};
      if (o.scales) {
        ['x', 'y'].forEach(function (k) {
          var s = o.scales[k];
          if (!s) return;
          if (s.ticks) s.ticks.color = (k === 'y') ? TH.label : TH.tick;
          if (s.grid && s.grid.display !== false) s.grid.color = TH.grid;
        });
      }
      if (o.plugins && o.plugins.tooltip) o.plugins.tooltip.backgroundColor = TH.tooltipBg;
      if (c.config.type === 'doughnut') {
        c.data.datasets.forEach(function (ds) { ds.borderColor = TH.doughnutBorder; });
      }
      if (c.config.type === 'bar' && c.data.datasets[0].label === '건수') {
        c.data.datasets[0].backgroundColor = logCatColors();
      }
      try { c.update('none'); } catch (err) { /* noop */ }
    });
  }
  if (darkQuery) {
    if (darkQuery.addEventListener) darkQuery.addEventListener('change', applyChartTheme);
    else if (darkQuery.addListener) darkQuery.addListener(applyChartTheme);
  }

  /* ---------------- Overview: fields & points ---------------- */
  function renderFields() {
    var el = $('#fieldsGrid');
    if (!el) return;
    el.innerHTML = D.fields.map(function (f) {
      var total = f.notes || 1;
      var segs = ['높음', '보통', '보완필요'].map(function (k) {
        var c = f.dist[k] || 0;
        if (!c) return '';
        var color = k === '높음' ? COLORS.high : (k === '보통' ? COLORS.mid : COLORS.low);
        return '<i style="width:' + (c / total * 100).toFixed(1) + '%;background:' + color + '" title="' + k + ' ' + c + '건"></i>';
      }).join('');
      var dist = ['높음', '보통', '보완필요'].map(function (k) {
        var color = k === '높음' ? COLORS.high : (k === '보통' ? COLORS.mid : COLORS.low);
        return '<span><span class="legend-dot" style="background:' + color + ';width:8px;height:8px;border-radius:2px"></span>' + k + ' ' + (f.dist[k] || 0) + '</span>';
      }).join('');
      return '<article class="field-card">' +
        '<div class="field-top">' +
          '<div><div class="field-name">' + esc(f.name) + '</div><div class="field-periods">' + esc(f.periods) + '</div></div>' +
          '<div class="field-nums">' +
            '<div class="field-num"><b>' + f.notes + '</b><span>노트</span></div>' +
            '<div class="field-num"><b>' + f.evidence + '</b><span>증빙</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="field-meter" role="img" aria-label="' + esc(f.name + ' 적합도 분포') + '">' + segs + '</div>' +
        '<div class="field-dist">' + dist + '</div>' +
        '<div class="field-output"><b>핵심 산출물</b> — ' + esc(f.output) + '</div>' +
      '</article>';
    }).join('');
  }

  function renderProposals() {
    var el = $('#proposalList');
    if (!el || !D.proposals) return;
    el.innerHTML = D.proposals.map(function (p) {
      var metrics = (p.metrics || []).map(function (m) {
        return '<div class="proposal-metric">' +
          '<span class="pm-no">' + esc(m.no) + '</span>' +
          '<div class="pm-name">' + esc(m.name) + '</div>' +
          '<p class="pm-how">' + esc(m.how) + '</p>' +
          '<div class="pm-target">목표 가설 · ' + esc(m.target) + '</div>' +
        '</div>';
      }).join('');
      return '<article class="proposal-card">' +
        '<div class="proposal-top">' +
          '<span class="proposal-id">' + esc(p.id) + '</span>' +
          '<span class="badge badge--blue">' + esc(p.status) + '</span>' +
          '<span class="badge badge--high">' + esc(p.type) + '</span>' +
          '<span class="proposal-date">' + esc(p.date) + ' 제안 · ' + esc(p.category) + '</span>' +
        '</div>' +
        '<h4 class="proposal-title">' + esc(p.title) + '</h4>' +
        '<div class="proposal-meta"><span><b>주관</b> ' + esc(p.owner) + '</span><span><b>기간(안)</b> ' + esc(p.period) + '</span></div>' +
        '<p class="proposal-bg"><b>배경</b> ' + esc(p.background) + '</p>' +
        '<div class="proposal-metrics">' + metrics + '</div>' +
        '<p class="proposal-steps"><b>단계</b> ' + esc(p.steps) + '</p>' +
        '<p class="proposal-note">※ ' + esc(p.note) + '</p>' +
      '</article>';
    }).join('');
  }

  function renderPoints() {
    var el = $('#pointsList');
    if (!el) return;
    el.innerHTML = D.points.map(function (p) {
      var alert = (p.no === '4.1' || p.no === '4.2') ? ' point--alert' : '';
      return '<article class="point' + alert + '">' +
        '<div class="point-head"><span class="point-no">' + esc(p.no) + '</span><span class="point-tag">' + esc(p.tag) + '</span></div>' +
        '<h4>' + esc(p.title) + '</h4>' +
        '<p>' + esc(p.body) + '</p>' +
      '</article>';
    }).join('');
  }

  /* ---------------- 2. Notes ---------------- */
  var NOTE_FITS = ['전체', '높음', '보통', '보완필요'];
  var noteState = { fit: '전체', view: 'card' };

  function renderNoteChips() {
    var el = $('#noteFitChips');
    el.innerHTML = NOTE_FITS.map(function (f) {
      var n = f === '전체' ? D.notes.length : D.notes.filter(function (x) { return x.fit === f; }).length;
      var active = noteState.fit === f ? ' is-active' : '';
      return '<button type="button" class="chip' + active + '" data-fit="' + esc(f) + '" aria-pressed="' + (noteState.fit === f) + '">' + esc(f) + ' <span class="chip-n">' + n + '</span></button>';
    }).join('');
  }

  function noteCardHTML(n) {
    var fitCls = FIT_NOTE_CLASS[n.fit] || 'badge--gray';
    return '<article class="note-card">' +
      '<div class="note-top">' +
        '<span class="note-no">' + pad2(n.no) + '</span>' +
        '<span class="note-period">' + esc(n.period) + '</span>' +
        '<span class="badge ' + fitCls + '">적합도 ' + esc(n.fit) + '</span>' +
      '</div>' +
      '<h3 class="note-title">' + esc(n.title) + '</h3>' +
      '<p class="note-content">' + esc(n.content) + '</p>' +
      '<div class="note-evidence">' +
        '<span class="tag">분야 · ' + esc(n.field) + '</span>' +
        '<span class="tag">증빙 ' + n.evidenceCount + '건</span>' +
        '<span class="tag">기간 폴더 · ' + esc(n.folder) + ' (' + n.filesInFolder + '개 파일)</span>' +
      '</div>' +
      '<div class="note-note"><b>확인 필요</b>' + esc(n.note) + '</div>' +
      '<div class="note-foot">' +
        '<span>노트 · <code>' + esc(n.file) + '</code></span>' +
        '<span>' + esc(n.evidenceText) + '</span>' +
      '</div>' +
    '</article>';
  }

  function noteTableHTML(list) {
    return '<div class="table-wrap"><table class="data-table">' +
      '<thead><tr><th>No</th><th>기간</th><th>연구과제명</th><th>분야</th><th>증빙</th><th>적합도</th></tr></thead><tbody>' +
      list.map(function (n) {
        var fitCls = FIT_NOTE_CLASS[n.fit] || 'badge--gray';
        return '<tr>' +
          '<td class="num">' + pad2(n.no) + '</td>' +
          '<td class="nowrap">' + esc(n.period) + '</td>' +
          '<td class="col-title"><strong>' + esc(n.title) + '</strong><br><span style="font-size:12px;color:#66758c">' + esc(n.file) + '</span></td>' +
          '<td class="nowrap">' + esc(n.field) + '</td>' +
          '<td class="nowrap">' + n.evidenceCount + '건</td>' +
          '<td class="nowrap"><span class="badge ' + fitCls + '">' + esc(n.fit) + '</span></td>' +
        '</tr>';
      }).join('') +
      '</tbody></table></div>' +
      '<p class="table-note">표 보기에서는 요약만 표시합니다. 상세 내용·확인 필요 사항은 카드 보기에서 확인하세요.</p>';
  }

  function renderNotes() {
    var list = D.notes.filter(function (n) { return noteState.fit === '전체' || n.fit === noteState.fit; });
    var countEl = $('#notesCount');
    countEl.innerHTML = '<strong>' + list.length + '건</strong> 표시 · 전체 ' + D.notes.length + '건' + (noteState.fit !== '전체' ? ' (적합도 ' + esc(noteState.fit) + ')' : '') + ' · 2026-06-15 ~ 12-11';
    var host = $('#notesContent');
    if (!list.length) {
      host.innerHTML = '<div class="log-empty"><strong>해당하는 연구노트가 없습니다.</strong>다른 적합도 필터를 선택해 보세요.</div>';
      return;
    }
    host.innerHTML = noteState.view === 'table'
      ? noteTableHTML(list)
      : '<div class="notes-grid">' + list.map(noteCardHTML).join('') + '</div>';
  }

  $('#noteFitChips').addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    noteState.fit = b.getAttribute('data-fit');
    renderNoteChips();
    renderNotes();
  });
  $('#noteViewToggle').addEventListener('click', function (e) {
    var b = e.target.closest('.view-btn');
    if (!b) return;
    noteState.view = b.getAttribute('data-view');
    $$('#noteViewToggle .view-btn').forEach(function (x) {
      var on = x === b;
      x.classList.toggle('is-active', on);
      x.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    renderNotes();
  });

  /* ---------------- 3. Logs ---------------- */
  var LOG_FITS = ['전체', 'R&D 인정 유력', '참고·내부 교육·도구', '홍보·단순 콘텐츠'];
  var logState = { fit: '전체', cat: '전체', q: '' };

  function renderLogChips() {
    var el = $('#logFitChips');
    el.innerHTML = LOG_FITS.map(function (f) {
      var n = f === '전체' ? D.logs.length : D.logs.filter(function (x) { return x.fitShort === f; }).length;
      var label = f === '전체' ? '전체' : (FIT_LOG_MARK[f] + ' ' + f);
      var active = logState.fit === f ? ' is-active' : '';
      return '<button type="button" class="chip' + active + '" data-fit="' + esc(f) + '" aria-pressed="' + (logState.fit === f) + '">' + esc(label) + ' <span class="chip-n">' + n + '</span></button>';
    }).join('');
  }

  function renderLogCatOptions() {
    var sel = $('#logCatSelect');
    var opts = ['<option value="전체">전체 분류 (' + D.logs.length + '건)</option>'];
    D.categories.forEach(function (c) {
      var n = D.logs.filter(function (l) { return l.category === c.name; }).length;
      opts.push('<option value="' + esc(c.name) + '">' + esc(c.name) + ' (' + n + '건)</option>');
    });
    sel.innerHTML = opts.join('');
    sel.value = logState.cat;
  }

  function noteRefClass(t) {
    if (t.indexOf('제외') === 0) return 'badge--gray';
    if (t.indexOf('미반영') === 0) return 'badge--low';
    if (t.indexOf('부분 반영') === 0) return 'badge--blue';
    if (t.indexOf('확인 필요') === 0) return 'badge--mid';
    return 'badge--gray';
  }

  var CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.4L5.8 9.2l1.4-1.4L12 12.6l4.8-4.8 1.4 1.4z"/></svg>';

  function logItemHTML(l) {
    var fitCls = FIT_LOG_CLASS[l.fitShort] || 'badge--gray';
    var mark = FIT_LOG_MARK[l.fitShort] || '';
    var detail = '';
    if (l.status || l.type) {
      detail += '<div class="log-detail-field log-detail-field--full"><h4>제안 상태 · 유형</h4><p>' +
        (l.status ? '<span class="badge badge--blue">' + esc(l.status) + '</span> ' : '') +
        (l.type ? '<span class="badge badge--high">' + esc(l.type) + '</span> ' : '') +
        (l.source ? '<span class="tag">' + esc(l.source) + '</span>' : '') + '</p></div>';
    }
    detail += '<div class="log-detail-field"><h4>연구노트 반영 여부</h4><p><span class="badge ' + noteRefClass(l.noteRef) + '">' + esc(l.noteRef) + '</span></p></div>' +
      '<div class="log-detail-field"><h4>기술성 검토 (R&amp;D 관점)</h4><p>' + esc(l.review) + '</p></div>' +
      '<div class="log-detail-field"><h4>산출물·링크</h4><p>' + esc(l.output) + '</p></div>';
    if (l.remark) {
      detail += '<div class="log-detail-field log-detail-field--full"><h4>비고</h4><p>' + esc(l.remark) + '</p></div>';
    }
    return '<article class="log-item" data-no="' + l.no + '">' +
      '<button type="button" class="log-main" aria-expanded="false" aria-controls="log-detail-' + l.no + '">' +
        '<span class="log-no">' + pad2(l.no) + '</span>' +
        '<span class="log-date">' + esc(l.date) + '</span>' +
        '<span class="log-speaker">' + esc(l.speaker) + '</span>' +
        '<span class="log-summary">' + esc(l.summary) + '</span>' +
        '<span class="log-tags"><span class="log-cat"><span class="tag">' + esc(l.category) + '</span></span>' +
        (l.status ? '<span class="log-status"><span class="badge badge--blue">' + esc(l.status) + '</span></span>' : '') +
        '<span class="log-fit"><span class="badge ' + fitCls + '">' + esc(mark + ' ' + l.fitShort) + '</span></span></span>' +
        '<span class="log-arrow" aria-hidden="true">' + CHEVRON + '</span>' +
      '</button>' +
      '<div class="log-detail" id="log-detail-' + l.no + '" hidden>' + detail + '</div>' +
    '</article>';
  }

  function filterLogs() {
    var q = logState.q.trim().toLowerCase();
    return D.logs.filter(function (l) {
      if (logState.fit !== '전체' && l.fitShort !== logState.fit) return false;
      if (logState.cat !== '전체' && l.category !== logState.cat) return false;
      if (!q) return true;
      var hay = [l.date, l.speaker, l.summary, l.category, l.fit, l.review, l.noteRef, l.output, l.remark].join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function renderLogs() {
    var list = filterLogs();
    var countEl = $('#logsCount');
    var parts = ['<strong>' + list.length + '건</strong> 표시 · 전체 ' + D.logs.length + '건'];
    if (logState.fit !== '전체') parts.push('적합도 ' + esc(logState.fit));
    if (logState.cat !== '전체') parts.push('분류 ' + esc(logState.cat));
    if (logState.q.trim()) parts.push('검색어 “' + esc(logState.q.trim()) + '”');
    countEl.innerHTML = parts.join(' · ');
    var host = $('#logsContent');
    if (!list.length) {
      host.innerHTML = '<div class="log-empty"><strong>조건에 맞는 로그가 없습니다.</strong>적합도·분류 필터를 풀거나 다른 검색어를 입력해 보세요.</div>';
      return;
    }
    host.innerHTML = list.map(logItemHTML).join('');
  }

  $('#logFitChips').addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    logState.fit = b.getAttribute('data-fit');
    renderLogChips();
    renderLogs();
  });
  $('#logCatSelect').addEventListener('change', function (e) {
    logState.cat = e.target.value;
    renderLogs();
  });
  var searchTimer = null;
  $('#logSearch').addEventListener('input', function (e) {
    var v = e.target.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      logState.q = v;
      renderLogs();
    }, 100);
  });
  $('#logReset').addEventListener('click', function () {
    logState = { fit: '전체', cat: '전체', q: '' };
    $('#logSearch').value = '';
    $('#logCatSelect').value = '전체';
    renderLogChips();
    renderLogs();
  });
  $('#logsContent').addEventListener('click', function (e) {
    var btn = e.target.closest('.log-main');
    if (!btn) return;
    var item = btn.closest('.log-item');
    var detail = item.querySelector('.log-detail');
    var open = item.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (detail) detail.hidden = !open;
  });

  /* ---------------- 4. Candidates ---------------- */
  var CAND_FITS = ['전체', '높음', '보통'];
  var candState = { fit: '전체' };

  function renderCandChips() {
    var el = $('#candFitChips');
    el.innerHTML = CAND_FITS.map(function (f) {
      var n = f === '전체' ? D.candidates.length : D.candidates.filter(function (x) { return x.fit === f; }).length;
      var active = candState.fit === f ? ' is-active' : '';
      return '<button type="button" class="chip' + active + '" data-fit="' + esc(f) + '" aria-pressed="' + (candState.fit === f) + '">' + esc(f) + ' <span class="chip-n">' + n + '</span></button>';
    }).join('');
  }

  function renderCands() {
    var list = D.candidates.filter(function (c) { return candState.fit === '전체' || c.fit === candState.fit; });
    $('#candsCount').innerHTML = '<strong>' + list.length + '건</strong> 표시 · 전체 ' + D.candidates.length + '건 · KOITA 적합도 높음 ' + candHigh + ' · 보통 ' + candMid;
    var host = $('#candsContent');
    if (!list.length) {
      host.innerHTML = '<div class="log-empty"><strong>해당하는 후보가 없습니다.</strong></div>';
      return;
    }
    host.innerHTML = '<div class="cands-grid">' + list.map(function (c) {
      var cls = c.fit === '높음' ? ' cand-card--high' : (c.fit === '보통' ? ' cand-card--mid' : '');
      var fitCls = FIT_CAND_CLASS[c.fit] || 'badge--gray';
      return '<article class="cand-card' + cls + '">' +
        '<div class="cand-top"><span class="cand-no">' + pad2(c.no) + '</span><span class="badge ' + fitCls + '">적합도 ' + esc(c.fit) + '</span></div>' +
        '<h3 class="cand-title">' + esc(c.title) + '</h3>' +
        '<div class="cand-meta"><span><b>시점</b> ' + esc(c.when) + '</span><span><b>담당·제안자</b> ' + esc(c.owner) + '</span></div>' +
        '<div class="cand-status">현재 상태 · ' + esc(c.status) + '</div>' +
        '<p class="cand-opinion">' + esc(c.opinion) + '</p>' +
        '<div class="cand-action"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 16.2l-4.7-4.7 1.4-1.4 3.3 3.3 8.3-8.3 1.4 1.4z"/></svg><span>권고 조치 · ' + esc(c.action) + '</span></div>' +
      '</article>';
    }).join('') + '</div>';
  }

  $('#candFitChips').addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    candState.fit = b.getAttribute('data-fit');
    renderCandChips();
    renderCands();
  });

  /* ---------------- 5. Schedule ---------------- */
  function renderRoadmap() {
    var el = $('#roadmap');
    if (!el) return;
    el.innerHTML = D.roadmap.map(function (r) {
      var m = r.month.split('-')[1] || r.month;
      var key = r.month === '2027-04';
      return '<article class="rm-item' + (key ? ' rm-item--key' : '') + '">' +
        '<div class="rm-month"><span>2027</span><b>' + esc(m) + '월</b></div>' +
        '<div class="rm-card">' +
          '<div class="rm-head"><b>' + esc(r.period) + '</b>' + (key ? '<span class="badge badge--blue">법정의무 · 온라인 연구개발활동조사</span>' : '') + '</div>' +
          '<p class="rm-tasks">' + esc(r.tasks) + '</p>' +
          '<div class="rm-checks"><span class="tag">확인 사항</span><span>' + esc(r.checks) + '</span></div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function statusBadgeClass(s) {
    if (s.indexOf('완료') === 0) return 'badge--high';
    if (s.indexOf('미확보') >= 0) return 'badge--low';
    if (s.indexOf('필요') >= 0) return 'badge--mid';
    return '';
  }

  function renderChecks() {
    var el = $('#checksList');
    if (!el) return;
    el.innerHTML = D.checks.map(function (c) {
      return '<article class="check-card">' +
        '<div class="check-top">' +
          '<span class="check-kind">' + esc(c.kind) + '</span>' +
          '<h4>' + esc(c.name) + '</h4>' +
          '<span class="check-cycle">' + esc(c.cycle) + '</span>' +
        '</div>' +
        '<div class="check-grid">' +
          '<div class="check-cell check-cell--wide"><h5>내용·준비사항</h5><p>' + esc(c.content) + '</p></div>' +
          '<div class="check-cell"><h5>2026년 처리 상태</h5><p>' + esc(c.status2026) + '</p></div>' +
          '<div class="check-cell"><h5>다음 일정 (2027)</h5><p><strong>' + esc(c.next2027) + '</strong></p></div>' +
          '<div class="check-cell"><h5>담당·수신</h5><p>' + esc(c.owner) + '</p></div>' +
          '<div class="check-cell"><h5>확인 필요 사항</h5><p class="need">' + esc(c.need) + '</p></div>' +
        '</div>' +
        '<div class="check-foot"><span><b>근거·출처</b> ' + esc(c.basis) + '</span></div>' +
      '</article>';
    }).join('');
  }

  /* ---------------- init ---------------- */
  renderFields();
  renderPoints();
  renderProposals();
  renderNoteChips();
  renderNotes();
  renderLogChips();
  renderLogCatOptions();
  renderLogs();
  renderCandChips();
  renderCands();
  renderRoadmap();
  renderChecks();
  initCharts();

  var initial = (location.hash || '').replace('#', '');
  if (TAB_NAMES.indexOf(initial) !== -1 && initial !== 'overview') switchTab(initial, false);
  else switchTab('overview', false);

  window.__koitaReady = true;
})();
