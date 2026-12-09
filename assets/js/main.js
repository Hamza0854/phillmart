(function () {
  'use strict';

  const WHATSAPP = '233598600862';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  /* Image fallbacks: hide broken images, show branded placeholder */
  $$('.media img').forEach((img) => {
    const fail = () => img.closest('.media').classList.add('is-missing');
    if (img.complete && img.naturalWidth === 0) fail();
    else img.addEventListener('error', fail, { once: true });
  });
  $$('.brand-logo').forEach((img) => {
    const fail = () => img.closest('.brand').classList.add('logo-missing');
    if (img.complete && img.naturalWidth === 0) fail();
    else img.addEventListener('error', fail, { once: true });
  });

  /* Header shadow + back-to-top (rAF + hysteresis = no flicker) */
  const header = $('#siteHeader');
  const backTop = $('#backTop');
  let scrolled = false, ticking = false;
  const update = () => {
    const y = window.scrollY;
    if (!scrolled && y > 24) { scrolled = true; header.classList.add('is-scrolled'); }
    else if (scrolled && y < 8) { scrolled = false; header.classList.remove('is-scrolled'); }
    backTop && backTop.classList.toggle('is-visible', y > 800);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  update();
  backTop && backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* Close the mobile menu after tapping a link */
  const navMenu = $('#navMenu');
  $$('#navMenu a').forEach((a) => a.addEventListener('click', () => {
    if (navMenu.classList.contains('show') && window.bootstrap) bootstrap.Collapse.getOrCreateInstance(navMenu).hide();
  }));

  /* Reveal on scroll */
  const items = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('is-visible'));
  }

  /* Links that open a specific service tab */
  $$('[data-tab]').forEach((link) => link.addEventListener('click', () => {
    const tab = document.getElementById(link.dataset.tab);
    if (tab && window.bootstrap) bootstrap.Tab.getOrCreateInstance(tab).show();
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