/* RuhiFlow home v10 — story engine + audit-fix behaviours. Transform/opacity only.
   Autoplay pauses offscreen, on hidden tab, on hover/focus; reduced-motion = final state. */
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- story: order -> leak -> catch -> sealed ---------- */
  var card = document.getElementById('rfStoryCard');
  var steps = $$('.rf-step');
  if (card && steps.length) {
    var amt = document.getElementById('rfStoryAmt');
    var lbl = document.getElementById('rfStoryLbl');
    var fill = $('.rf-steps-fill');
    var segs = $$('.rf-segs i');
    var status = document.getElementById('rfStoryStatus');
    var playBtn = document.getElementById('rfStoryPlay');
    var beats = [
      { amt: 84.00, lbl: 'Sale amount — profit not counted yet', status: 'Step 1 of 4: order comes in' },
      { amt: 21.40, lbl: 'Profit if this leak ships', status: 'Step 2 of 4: leak found, $13.10 at risk' },
      { amt: 34.50, lbl: 'Profit restored by the guard', status: 'Step 3 of 4: tool catches it, $13.10 restored' },
      { amt: 34.50, lbl: 'True profit sealed — every cost counted', status: 'Step 4 of 4: profit sealed, $34.50 kept' }
    ];
    var idx = 3, timer = null, visible = false, userPaused = false, started = false, raf = 0;
    var holdMs = [3000, 3400, 3400, 4600];

    function countTo(target) {
      cancelAnimationFrame(raf);
      if (reduced) { amt.textContent = '$' + target.toFixed(2); return; }
      var from = parseFloat(String(amt.textContent).replace(/[^0-9.\-]/g, '')) || 0;
      var t0 = performance.now(), dur = 780;
      function tick(now) {
        var k = Math.min(1, (now - t0) / dur);
        var e = 1 - Math.pow(1 - k, 3);
        amt.textContent = '$' + (from + (target - from) * e).toFixed(2);
        if (k < 1) raf = requestAnimationFrame(tick);
      }
      raf = requestAnimationFrame(tick);
    }
    function setStep(i) {
      idx = i;
      card.setAttribute('data-step', String(i));
      steps.forEach(function (st, j) {
        st.classList.toggle('now', j === i);
        st.classList.toggle('done', j < i);
        st.setAttribute('aria-current', j === i ? 'step' : 'false');
      });
      segs.forEach(function (s, j) { s.classList.toggle('on', j <= i); });
      if (fill) fill.style.transform = 'scaleY(' + (i / (steps.length - 1)) + ')';
      lbl.textContent = beats[i].lbl;
      if (status) status.textContent = beats[i].status;
      countTo(beats[i].amt);
    }
    function schedule() {
      clearTimeout(timer);
      if (!visible || document.hidden || reduced || userPaused) return;
      timer = setTimeout(function () {
        setStep((idx + 1) % steps.length);
        schedule();
      }, holdMs[idx]);
    }
    function manual(i) {
      setStep(i);
      clearTimeout(timer);
      if (!reduced && !userPaused) {
        timer = setTimeout(function () { setStep((idx + 1) % steps.length); schedule(); }, 9000);
      }
    }
    steps.forEach(function (st, i) {
      st.addEventListener('click', function () { manual(i); });
      st.addEventListener('keydown', function (ev) {
        var n = null;
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowRight') n = (i + 1) % steps.length;
        if (ev.key === 'ArrowUp' || ev.key === 'ArrowLeft') n = (i + steps.length - 1) % steps.length;
        if (n !== null) { ev.preventDefault(); steps[n].focus(); manual(n); }
      });
    });
    if (playBtn) {
      if (reduced) { playBtn.hidden = true; }
      playBtn.addEventListener('click', function () {
        userPaused = !userPaused;
        playBtn.textContent = userPaused ? '▶ Play story' : '❚❚ Pause story';
        playBtn.setAttribute('aria-pressed', String(userPaused));
        if (userPaused) clearTimeout(timer); else schedule();
      });
    }
    var storySec = document.getElementById('dashboard');
    ['mouseenter', 'focusin'].forEach(function (ev) {
      storySec.addEventListener(ev, function () { clearTimeout(timer); });
    });
    ['mouseleave', 'focusout'].forEach(function (ev) {
      storySec.addEventListener(ev, function () { schedule(); });
    });
    if (reduced) {
      setStep(3);
    } else {
      setStep(3); /* final state until first seen — no flash of wrong numbers */
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible && !started) { started = true; setStep(0); }
        if (visible) schedule(); else clearTimeout(timer);
      }, { threshold: 0.25 }).observe(storySec);
      document.addEventListener('visibilitychange', schedule);
    }
    window.__rfStory = { setStep: setStep, get idx() { return idx; } };
  }

  /* ---------- tabs: aria + keyboard + swap transition ---------- */
  var tabs = $$('.tab[data-tab]');
  if (tabs.length) {
    var panel = $('.tabpanel');
    tabs.forEach(function (b, i) {
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', b.classList.contains('on') ? 'true' : 'false');
      b.addEventListener('click', function () {
        tabs.forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
        if (panel && !reduced) {
          panel.classList.add('rf-tabswap');
          panel.classList.remove('out');
          void panel.offsetWidth;
        }
      });
      b.addEventListener('keydown', function (ev) {
        var n = null;
        if (ev.key === 'ArrowRight') n = (i + 1) % tabs.length;
        if (ev.key === 'ArrowLeft') n = (i + tabs.length - 1) % tabs.length;
        if (n !== null) { ev.preventDefault(); tabs[n].focus(); tabs[n].click(); }
      });
    });
  }

  /* ---------- margin lab: meter + verdict colour + aria ---------- */
  var lab = document.getElementById('labRange');
  if (lab) {
    var meter = document.getElementById('rfLabMeterFill');
    var verdict = document.getElementById('labVerdict');
    function labSync() {
      var d = +lab.value;
      var margin = Math.max(2, Math.round((41.1 - d * 0.843) * 10) / 10);
      if (meter) meter.style.transform = 'scaleX(' + Math.min(1, margin / 50) + ')';
      if (verdict) verdict.classList.toggle('ok', margin >= 25);
      lab.setAttribute('aria-valuetext', d + '% discount, ' + margin + '% margin, ' + (margin < 25 ? 'blocked' : 'allowed'));
    }
    lab.addEventListener('input', labSync);
    labSync();
  }

  /* ---------- reveal safety: fast scroll / anchor jump never leaves blanks ---------- */
  function revealCheck() {
    $$('.reveal:not(.in)').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 1.15 && r.bottom > -80) el.classList.add('in');
    });
  }
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(function () { revealCheck(); ticking = false; }); }
  }, { passive: true });
  revealCheck();
  setTimeout(revealCheck, 1200);

  /* ---------- hero drops: pause offscreen / hidden ---------- */
  var hero = $('.hero');
  if (hero && !reduced && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      var on = es[0].isIntersecting && !document.hidden;
      (window.__dropAnims || []).forEach(function (a) { try { on ? a.play() : a.pause(); } catch (e) {} });
      window.__rfDropsOn = on;
    }, { threshold: 0.05 }).observe(hero);
  }
})();
