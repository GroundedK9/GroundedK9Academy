const PHASE_LABELS = ['','Phase 1 — Foundation','Phase 2 — Performance','Phase 3 — Demo ready'];
const PHASE_CLASS = ['','phase-1','phase-2','phase-3'];
const TOTAL_SESSIONS = 84;
let state = {};
let currentModal = null;

function loadState() { try { state = JSON.parse(localStorage.getItem('gk9_state') || '{}'); } catch(e) { state = {}; } }
function saveState() { try { localStorage.setItem('gk9_state', JSON.stringify(state)); } catch(e) {} }
function sessionKey(w, d) { return 'w' + w + '_d' + d; }
function isChecked(w, d) { return !!state[sessionKey(w, d)]; }

function toggleSession(w, d) {
  var key = sessionKey(w, d);
  state[key] = !state[key];
  if (state[key]) state[key + '_time'] = Date.now();
  else delete state[key + '_time'];
  saveState();
  renderCheck(w, d);
  updateWeekProgress(w);
  updateStats();
}

function renderCheck(w, d) {
  var el = document.getElementById('chk_' + w + '_' + d);
  if (el) el.classList.toggle('done', isChecked(w, d));
}

function updateWeekProgress(w) {
  var week = WEEKS[w - 1];
  var done = week.sessions.filter(function(_, i) { return isChecked(w, i); }).length;
  var pct = Math.round((done / 7) * 100);
  var pb = document.getElementById('pb_' + w);
  var wc = document.getElementById('wc_' + w);
  if (pb) pb.style.width = pct + '%';
  if (wc) wc.textContent = done + '/7';
}

function countDone() {
  var n = 0;
  for (var w = 1; w <= 12; w++) for (var d = 0; d < 7; d++) if (isChecked(w, d)) n++;
  return n;
}

function calcStreak() {
  var times = Object.entries(state)
    .filter(function(e) { return !e[0].includes('_time') && e[1]; })
    .map(function(e) { return state[e[0] + '_time'] || 0; })
    .filter(Boolean)
    .sort(function(a, b) { return b - a; });
  if (!times.length) return 0;
  var streak = 1;
  var prev = new Date(times[0]);
  prev.setHours(0, 0, 0, 0);
  for (var i = 1; i < times.length; i++) {
    var dd = new Date(times[i]);
    dd.setHours(0, 0, 0, 0);
    var diff = (prev - dd) / 86400000;
    if (diff === 1) { streak++; prev = dd; }
    else if (diff > 1) break;
  }
  return streak;
}

function updateStats() {
  var done = countDone();
  var pct = Math.round((done / TOTAL_SESSIONS) * 100);
  var el1 = document.getElementById('stat-done');
  var el2 = document.getElementById('stat-pct');
  var el3 = document.getElementById('stat-remaining');
  var el4 = document.getElementById('stat-weeks');
  var el5 = document.getElementById('streak-num');
  if (el1) el1.textContent = done;
  if (el2) el2.textContent = pct + '%';
  if (el3) el3.textContent = TOTAL_SESSIONS - done;
  if (el4) el4.textContent = Math.max(0, 12 - Math.floor(done / 7));
  if (el5) el5.textContent = calcStreak();
  renderWeekBars();
}

function renderWeekBars() {
  var container = document.getElementById('week-bars');
  if (!container) return;
  var html = '';
  for (var w = 1; w <= 12; w++) {
    var done = WEEKS[w - 1].sessions.filter(function(_, i) { return isChecked(w, i); }).length;
    var pct = Math.round((done / 7) * 100);
    html += '<div class="week-bar-row"><div class="bar-label">W' + w + '</div><div class="bar-track"><div class="bar-fill" style="width:' + pct + '%"></div></div><div class="bar-count">' + done + '/7</div></div>';
  }
  container.innerHTML = html;
}

function openHowTo(w, d) {
  var week = WEEKS[w - 1];
  var session = week.sessions[d];
  var h = session.howto;
  currentModal = { w: w, d: d };

  document.getElementById('m-day').textContent = session.day + ' · Week ' + w;
  document.getElementById('m-title').textContent = session.name;
  document.getElementById('m-duration').textContent = '⏱ ' + h.duration;

  var html = '<div class="howto-goal">' + h.goal + '</div>';

  html += '<div class="howto-section"><div class="howto-section-title">Step by step</div>';
  h.steps.forEach(function(s, i) {
    html += '<div class="step"><div class="step-num">' + (i + 1) + '</div><div class="step-body"><div class="step-title">' + s.t + '</div><div class="step-desc">' + s.d + '</div></div></div>';
  });
  html += '</div>';

  if (h.tips && h.tips.length) {
    html += '<div class="howto-section"><div class="howto-section-title">Trainer tips</div>';
    h.tips.forEach(function(tip) {
      html += '<div class="tip-box"><p>' + tip + '</p></div>';
    });
    html += '</div>';
  }

  if (h.criteria && h.criteria.length) {
    html += '<div class="howto-section"><div class="howto-section-title">Success criteria</div>';
    h.criteria.forEach(function(c) {
      html += '<div class="criteria-row"><div class="criteria-dot"></div><p>' + c + '</p></div>';
    });
    html += '</div>';
  }

  var done = isChecked(w, d);
  html += '<button class="modal-done-btn' + (done ? ' already-done' : '') + '" onclick="markFromModal()">' + (done ? '✓ Completed' : 'Mark as complete') + '</button>';

  document.getElementById('m-body').innerHTML = html;
  document.getElementById('m-body').scrollTop = 0;
  document.getElementById('howto-overlay').classList.add('open');
}

function markFromModal() {
  if (!currentModal) return;
  var w = currentModal.w;
  var d = currentModal.d;
  toggleSession(w, d);
  var done = isChecked(w, d);
  var btn = document.querySelector('.modal-done-btn');
  if (btn) {
    btn.textContent = done ? '✓ Completed' : 'Mark as complete';
    btn.classList.toggle('already-done', done);
  }
}

function closeModal(e) {
  if (e.target === document.getElementById('howto-overlay')) closeModalDirect();
}

function closeModalDirect() {
  document.getElementById('howto-overlay').classList.remove('open');
  currentModal = null;
}

function buildProgram() {
  var container = document.getElementById('program-content');
  var html = '';
  var lastPhase = 0;
  WEEKS.forEach(function(week, idx) {
    var w = idx + 1;
    if (week.phase !== lastPhase) {
      html += '<span class="phase-label ' + PHASE_CLASS[week.phase] + '">' + PHASE_LABELS[week.phase] + '</span>';
      lastPhase = week.phase;
    }
    html += '<div class="week-card">';
    html += '<div class="week-head" onclick="toggleWeek(' + w + ')">';
    html += '<div><div class="week-num">Week ' + w + '</div><div class="week-name">' + week.title + '</div><div class="week-focus">' + week.focus + '</div></div>';
    html += '<div class="week-right"><span class="week-count" id="wc_' + w + '">0/7</span><span class="chevron" id="chev_' + w + '">›</span></div>';
    html += '</div>';
    html += '<div class="prog-bar"><div class="prog-fill" id="pb_' + w + '" style="width:0%"></div></div>';
    html += '<div class="sessions" id="sessions_' + w + '">';
    week.sessions.forEach(function(s, d) {
      html += '<div class="session-row">';
      html += '<div class="s-day">' + s.day + '</div>';
      html += '<div class="s-info" onclick="openHowTo(' + w + ',' + d + ')">';
      html += '<div class="s-name">' + s.name + '</div>';
      html += '<div class="s-detail">' + s.detail + '</div>';
      html += '<span class="s-howto-btn">How to do this →</span>';
      html += '</div>';
      html += '<div class="s-check" id="chk_' + w + '_' + d + '" onclick="event.stopPropagation();toggleSession(' + w + ',' + d + ')"></div>';
      html += '</div>';
    });
    html += '</div></div>';
  });
  container.innerHTML = html;
}

function toggleWeek(w) {
  var sessions = document.getElementById('sessions_' + w);
  var chev = document.getElementById('chev_' + w);
  var open = sessions.classList.toggle('open');
  if (chev) chev.classList.toggle('open', open);
}

function showTab(t, btn) {
  document.querySelectorAll('.screen').forEach(function(s) { s.classList.remove('active'); });
  document.querySelectorAll('.tab-btn').forEach(function(b) { b.classList.remove('active'); });
  document.getElementById('tab-' + t).classList.add('active');
  btn.classList.add('active');
  if (t === 'progress') updateStats();
}

function restoreState() {
  for (var w = 1; w <= 12; w++) {
    for (var d = 0; d < 7; d++) {
      if (isChecked(w, d)) {
        var el = document.getElementById('chk_' + w + '_' + d);
        if (el) el.classList.add('done');
      }
    }
    updateWeekProgress(w);
  }
  updateStats();
}

function checkInstallBanner() {
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (isIOS && !window.navigator.standalone && !localStorage.getItem('gk9_install_dismissed')) {
    document.getElementById('install-banner').style.display = 'flex';
  }
}

document.getElementById('install-close').addEventListener('click', function() {
  localStorage.setItem('gk9_install_dismissed', '1');
  document.getElementById('install-banner').style.display = 'none';
});

window.addEventListener('load', function() {
  loadState();
  buildProgram();
  restoreState();
  checkInstallBanner();
  setTimeout(function() {
    document.getElementById('splash').classList.add('hidden');
  }, 1200);
});
