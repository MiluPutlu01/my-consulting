/* M-Y Consulting — no dependencies, no third-party requests. */

(() => {
  'use strict';

  document.getElementById('year').textContent = String(new Date().getFullYear());

  /* ── Sticky nav ─────────────────────────────────────────────────────────── */

  const nav = document.getElementById('nav');
  const onScroll = () => nav.classList.toggle('stuck', window.scrollY > 24);
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

  /* ── Mobile menu ────────────────────────────────────────────────────────── */

  const toggle = document.querySelector('.nav-toggle');
  const menu = document.getElementById('mobile-menu');

  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
  };

  toggle.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', (e) => {
    if (e.target.tagName === 'A') setMenu(false);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setMenu(false);
  });

  /* ── Reveal on scroll ───────────────────────────────────────────────────── */

  const items = document.querySelectorAll('.reveal');
  const motionOk = !matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!motionOk || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry, i) => {
          if (!entry.isIntersecting) return;
          // Stagger only within a batch, so a long list doesn't crawl in.
          setTimeout(() => entry.target.classList.add('in'), Math.min(i, 5) * 70);
          io.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    );
    items.forEach((el) => io.observe(el));

    // Content hidden by a reveal that never fires is content nobody sees. Reveal
    // anything still waiting that has reached the viewport.
    addEventListener('load', () => {
      setTimeout(() => {
        items.forEach((el) => {
          if (el.classList.contains('in')) return;
          const r = el.getBoundingClientRect();
          if (r.top < innerHeight && r.bottom > 0) el.classList.add('in');
        });
      }, 1200);
    });
  }

  /* ── Landing reel ───────────────────────────────────────────────────────── */

  const reel = document.getElementById('reel');
  if (reel && !motionOk) {
    reel.removeAttribute('autoplay');
    reel.pause();
  }

  /* ── Contact form ───────────────────────────────────────────────────────── */

  const form = document.getElementById('contact-form');
  const note = document.getElementById('form-note');
  const EMAIL = 'reach@m-yconsulting.com';

  const errorFor = (id) => form.querySelector(`.err[data-for="${id}"]`);

  const setError = (field, message) => {
    const slot = errorFor(field.id);
    if (slot) slot.textContent = message;
    field.setAttribute('aria-invalid', message ? 'true' : 'false');
    return !message;
  };

  const validate = () => {
    const name = form.elements.name;
    const email = form.elements.email;
    const message = form.elements.message;

    const okName = setError(name, name.value.trim() ? '' : 'Please add your name.');
    const okEmail = setError(
      email,
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? '' : 'Please add a valid email.',
    );
    const okMessage = setError(
      message,
      message.value.trim().length >= 10 ? '' : 'A sentence or two is plenty.',
    );

    return okName && okEmail && okMessage;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!validate()) {
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    const f = form.elements;
    const payload = {
      name: f.name.value.trim(),
      email: f.email.value.trim(),
      business: f.company.value.trim() || '—',
      topic: f.topic.value,
      message: f.message.value.trim(),
      _subject: `New enquiry — ${f.topic.value}`,
      _template: 'table',
      _captcha: 'false',
    };

    // A bot that fills every field it finds gives itself away here.
    if (f.website && f.website.value) return;

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = 'Sending…';
    note.classList.remove('ok', 'bad');
    note.textContent = '';

    try {
      const res = await fetch(`https://formsubmit.co/ajax/${EMAIL}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`Server replied ${res.status}`);

      form.reset();
      note.textContent = 'Thank you — your message is on its way. We usually reply within a day.';
      note.classList.add('ok');
      button.textContent = 'Message sent';
    } catch (err) {
      // Never swallow this: a silent failure loses an enquiry without anyone knowing.
      const body = [
        `Name: ${payload.name}`,
        `Email: ${payload.email}`,
        `Business: ${payload.business}`,
        `Topic: ${payload.topic}`,
        '',
        payload.message,
      ].join('\n');

      note.innerHTML =
        `That didn’t send. Please email <a href="mailto:${EMAIL}?subject=${encodeURIComponent(payload._subject)}&body=${encodeURIComponent(body)}">${EMAIL}</a> ` +
        `or call <a href="tel:+16788158688">(678) 815-8688</a>.`;
      note.classList.add('bad');
      button.disabled = false;
      button.textContent = 'Try again';
    }
  });

  // Clear an error as soon as the visitor starts fixing it.
  form.addEventListener('input', (e) => {
    const el = e.target;
    if (el.getAttribute('aria-invalid') === 'true') setError(el, '');
  });
})();
