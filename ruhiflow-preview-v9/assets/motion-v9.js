/* RuhiFlow v9 motion engine — transform/opacity only, pauses offscreen + hidden tab */
(function () {
  'use strict';
  window.__rfMotion = true;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Scroll reveals with sibling stagger (55ms steps, cap 330ms) */
  var reveals = $$('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var byParent = new Map();
    reveals.forEach(function (el) {
      var n = byParent.get(el.parentElement) || 0;
      byParent.set(el.parentElement, n + 1);
      el.style.setProperty('--rf-d', Math.min(n * 55, 330) + 'ms');
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0, rootMargin: '0px 0px 8% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
    /* v10 reveal failsafe: content never stays hidden if IO misses */
    setTimeout(function () { reveals.forEach(function (el) { el.classList.add('in'); }); }, 3500);
  }

  function countTo(el, target, dur, fmt) {
    if (reduced) { el.textContent = fmt(target); return; }
    var from = parseFloat(String(el.textContent).replace(/[^0-9.\-]/g, '')) || 0;
    var t0 = performance.now();
    function tick(now) {
      var k = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(from + (target - from) * e);
      if (k < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* Story: leak found -> tool catches -> costs counted -> profit sealed */
  var stage = document.getElementById('storyStage');
  if (stage) {
    var steps = $$('.step', stage),
        amt = document.getElementById('storyAmt'),
        lbl = document.getElementById('storyLbl'),
        bar = document.getElementById('storyBar'),
        cur = document.getElementById('storyCursor');
    var money = function (v) { return '$' + v.toFixed(2); };
    var idx = -1, timer = null, visible = false;
    var holdMs = [2400, 2400, 2400, 3400];

    function placeCursor(i) {
      if (!cur || reduced || i < 0) return;
      var r = steps[i].getBoundingClientRect(), sr = stage.getBoundingClientRect();
      var x = Math.max(8, r.right - sr.left - 52);
      var y = r.top - sr.top + 14;
      cur.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    }
    function setStep(i, manual) {
      idx = i;
      steps.forEach(function (st, j) {
        st.classList.toggle('on', j <= i);
        st.classList.toggle('now', j === i);
      });
      stage.classList.toggle('sealed', i === steps.length - 1);
      lbl.textContent = steps[i].dataset.lbl;
      bar.style.setProperty('--keep', steps[i].dataset.keep);
      countTo(amt, parseFloat(steps[i].dataset.amt), 760, money);
      placeCursor(i);
      if (manual) { clearTimeout(timer); if (!reduced) timer = setTimeout(function () { setStep((idx + 1) % steps.length); schedule(); }, 8000); }
    }
    function schedule() {
      clearTimeout(timer);
      if (!visible || document.hidden || reduced) return;
      timer = setTimeout(function () {
        setStep((idx + 1) % steps.length);
        schedule();
      }, holdMs[idx < 0 ? 0 : idx]);
    }
    steps.forEach(function (st, i) {
      st.setAttribute('tabindex', '0');
      st.setAttribute('role', 'button');
      st.addEventListener('click', function () { setStep(i, true); });
      st.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setStep(i, true); }
      });
    });
    if (reduced) {
      setStep(steps.length - 1);
    } else {
      setStep(0);
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) { placeCursor(Math.max(0, idx)); schedule(); }
        else clearTimeout(timer);
      }, { threshold: 0.3 }).observe(stage);
      document.addEventListener('visibilitychange', schedule);
      var rt;
      window.addEventListener('resize', function () {
        clearTimeout(rt);
        rt = setTimeout(function () { placeCursor(Math.max(0, idx)); }, 160);
      });
    }
    window.__rfStory = { setStep: setStep, get idx() { return idx; } };
  }

  /* Tool result transition */
  var outs = $$('.rfout, [data-rf-demo-out]');
  if (outs.length && !reduced && 'MutationObserver' in window) {
    outs.forEach(function (out) {
      var pending = false;
      new MutationObserver(function () {
        if (pending) return;
        pending = true;
        requestAnimationFrame(function () {
          out.classList.remove('rf-pop');
          void out.offsetWidth;
          out.classList.add('rf-pop');
          pending = false;
        });
      }).observe(out, { childList: true, characterData: true, subtree: true });
    });
  }
})();
