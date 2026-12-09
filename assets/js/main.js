(function () {
  'use strict';

  const WHATSAPP = '233598600862';
  const TZ = 'Africa/Accra'; // Kumasi local time (GMT)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  /* Image fallbacks */
  $$('.media > img').forEach((img) => {
    const fail = () => img.closest('.media').classList.add('is-missing');
    if (img.complete && img.naturalWidth === 0) fail();
    else img.addEventListener('error', fail, { once: true });
  });
  $$('.brand-logo').forEach((img) => {
    const fail = () => img.closest('.brand').classList.add('logo-missing');
    if (img.complete && img.naturalWidth === 0) fail();
    else img.addEventListener('error', fail, { once: true });
  });

  /* Header shadow, scroll progress, back-to-top */
  const header = $('#siteHeader');
  const backTop = $('#backTop');
  const progress = $('#scrollProgress');
  let scrolled = false, ticking = false;
  const update = () => {
    const y = window.scrollY;
    if (!scrolled && y > 24) { scrolled = true; header.classList.add('is-scrolled'); }
    else if (scrolled && y < 8) { scrolled = false; header.classList.remove('is-scrolled'); }
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
    if (backTop) backTop.classList.toggle('is-visible', y > 800);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
  backTop && backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* Close the mobile menu after tapping a link */
  const navMenu = $('#navMenu');
  $$('#navMenu a').forEach((a) => a.addEventListener('click', () => {
    if (navMenu.classList.contains('show') && window.bootstrap) bootstrap.Collapse.getOrCreateInstance(navMenu).hide();
  }));

  /* Kumasi live time + 24h dial */
  const dialTicks = $('#dialTicks');
  if (dialTicks) {
    const ns = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < 24; i++) {
      const major = i % 6 === 0;
      const a = (i * 15 - 90) * Math.PI / 180;
      const r1 = major ? 78 : 82, r2 = 87;
      const line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', (120 + r1 * Math.cos(a)).toFixed(2));
      line.setAttribute('y1', (120 + r1 * Math.sin(a)).toFixed(2));
      line.setAttribute('x2', (120 + r2 * Math.cos(a)).toFixed(2));
      line.setAttribute('y2', (120 + r2 * Math.sin(a)).toFixed(2));
      line.setAttribute('class', major ? 'dial-tick is-major' : 'dial-tick');
      dialTicks.appendChild(line);
    }
  }

  const WINDOWS = ['Night window', 'Morning window', 'Afternoon window', 'Evening window'];
  const SEG = 150.8; // one quarter of the dial circumference (2πr / 4, r = 96)
  let dialReady = false;

  const kumasiNow = () => {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
      const h = parseInt(parts.find((p) => p.type === 'hour').value, 10) % 24;
      const m = parseInt(parts.find((p) => p.type === 'minute').value, 10);
      return { h, m };
    } catch (e) {
      const d = new Date();
      return { h: d.getUTCHours(), m: d.getUTCMinutes() };
    }
  };

  const renderTime = () => {
    const { h, m } = kumasiNow();
    const label = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    $$('[data-kumasi-time]').forEach((el) => { el.textContent = label; });

    const idx = Math.floor(h / 6);
    const win = $('#kumasiWindow');
    if (win) win.textContent = `${WINDOWS[idx]} · Open`;
    $$('#dialLegend li').forEach((li) => li.classList.toggle('is-now', Number(li.dataset.window) === idx));

    if (dialReady) {
      const active = $('#dialActive');
      const hand = $('#dialHand');
      if (active) active.style.strokeDashoffset = String(-(idx * SEG + 2));
      if (hand) hand.style.transform = `rotate(${((h + m / 60) / 24) * 360}deg)`;
    }
  };
  renderTime();
  setInterval(renderTime, 30000);

  /* Count-up numbers */
  const countUp = (el) => {
    const target = parseInt(el.dataset.count, 10);
    if (reduceMotion || !target) { el.textContent = target; return; }
    const dur = 1400, start = performance.now();
    const step = (now) => {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased);
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  };

  /* Reveal on scroll (also triggers dial + counters) */
  const onVisible = (el) => {
    el.classList.add('is-visible');
    if (el.id === 'clockCard') { dialReady = true; setTimeout(renderTime, 150); }
    $$('[data-count]', el).forEach(countUp);
  };
  const items = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { onVisible(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach(onVisible);
  }

  /* Links that open a specific service tab */
  $$('[data-tab]').forEach((link) => link.addEventListener('click', () => {
    const tab = document.getElementById(link.dataset.tab);
    if (tab && window.bootstrap) bootstrap.Tab.getOrCreateInstance(tab).show();
  }));

  /* Keep the active service tab visible in the mobile scroller */
  $$('.services-tab').forEach((tab) => tab.addEventListener('shown.bs.tab', () => {
    const nav = tab.parentElement;
    if (nav.scrollWidth > nav.clientWidth) {
      nav.scrollTo({ left: tab.offsetLeft - 16, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }));

  /* Pre-fill department / branch from "Book" links */
  const dept = $('#bkDept'), branch = $('#bkBranch');
  $$('[data-dept], [data-branch]').forEach((el) => el.addEventListener('click', () => {
    if (el.dataset.dept && dept) dept.value = el.dataset.dept;
    if (el.dataset.branch && branch) branch.value = el.dataset.branch;
  }));

  /* No past dates */
  const date = $('#bkDate');
  if (date) {
    const t = new Date();
    t.setMinutes(t.getMinutes() - t.getTimezoneOffset());
    date.min = t.toISOString().split('T')[0];
  }

  /* Prescription form */
  const rx = $('#rxForm');
  if (rx) {
    const code = $('#rxCode'), describe = $('#rxDescribe'), address = $('#rxAddress');
    const sync = () => {
      const isCode = $('input[name="rxMethod"]:checked', rx).value === 'code';
      const isDelivery = $('input[name="rxFulfil"]:checked', rx).value === 'delivery';
      $('#rxCodeGroup').classList.toggle('d-none', !isCode);
      $('#rxDescribeGroup').classList.toggle('d-none', isCode);
      $('#rxAddressGroup').classList.toggle('d-none', !isDelivery);
      code.required = isCode;
      describe.required = !isCode;
      address.required = isDelivery;
    };
    $$('input[name="rxMethod"], input[name="rxFulfil"]', rx).forEach((r) => r.addEventListener('change', sync));
    sync();

    handleForm(rx, () => {
      const isCode = $('input[name="rxMethod"]:checked', rx).value === 'code';
      const isDelivery = $('input[name="rxFulfil"]:checked', rx).value === 'delivery';
      return [
        '*Prescription request — Pillmart website*',
        `Name: ${$('#rxName').value.trim()}`,
        `Phone: ${$('#rxPhone').value.trim()}`,
        isCode ? `E-prescription code: ${code.value.trim()}` : `Prescription details: ${describe.value.trim()}`,
        `Fulfilment: ${isDelivery ? 'Delivery (same day)' : 'Branch pickup'}`,
        isDelivery ? `Address: ${address.value.trim()}` : null,
        `Branch: ${$('#rxBranch').value}`,
        `Payment: ${$('#rxPayment').value}`,
        $('#rxEmail').value.trim() ? `Email: ${$('#rxEmail').value.trim()}` : null
      ];
    }, sync);
  }

  /* Booking form */
  const book = $('#bookForm');
  if (book) {
    handleForm(book, () => {
      const d = $('#bkDate').value
        ? new Date($('#bkDate').value + 'T00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
        : '';
      return [
        '*Appointment request — Pillmart website*',
        `Name: ${$('#bkName').value.trim()}`,
        `Phone: ${$('#bkPhone').value.trim()}`,
        `Department: ${$('#bkDept').value}`,
        `Branch: ${$('#bkBranch').value}`,
        `Coverage: ${$('input[name="bkCoverage"]:checked', book).value}`,
        `Date: ${d}`,
        `Time: ${$('#bkTime').value}`,
        $('#bkReason').value.trim() ? `Reason: ${$('#bkReason').value.trim()}` : null,
        $('#bkEmail').value.trim() ? `Email: ${$('#bkEmail').value.trim()}` : null
      ];
    });
  }

  function handleForm(form, build, after) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const ok = $('.form-success', form);
      if (!form.checkValidity()) {
        form.classList.add('was-validated');
        const bad = $(':invalid', form);
        bad && bad.focus();
        return;
      }
      const msg = build().filter(Boolean).join('\n');
      window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
      ok.classList.remove('d-none');
      form.classList.remove('was-validated');
      form.reset();
      after && after();
      setTimeout(() => ok.classList.add('d-none'), 9000);
    });
  }

  /* Gallery lightbox */
  const modal = $('#galleryModal');
  modal && modal.addEventListener('show.bs.modal', (e) => {
    const t = e.relatedTarget;
    if (!t) return;
    const img = $('#galleryModalImg');
    img.src = t.dataset.full;
    img.alt = $('img', t).alt;
    $('#galleryModalCaption').textContent = t.dataset.caption || '';
  });

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();