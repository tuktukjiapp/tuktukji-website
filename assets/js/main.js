// TukTukJi front-end: languages, config, image slots, nav, reveal, countdown, legal pages
(() => {
  'use strict';
  const CFG = window.TTJ_CONFIG || {};
  const I18N = window.TTJ_I18N || {};
  const LANGS = Object.keys(I18N);
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // ---------- Language ----------
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } },
  };
  const pickLang = () => {
    const q = new URLSearchParams(location.search).get('lang');
    if (LANGS.includes(q)) { store.set('ttj_lang', q); return q; }
    const saved = store.get('ttj_lang');
    if (LANGS.includes(saved)) return saved;
    const nav = (navigator.language || '').slice(0, 2).toLowerCase();
    return LANGS.includes(nav) ? nav : (CFG.defaultLanguage || 'en');
  };
  let lang = pickLang();

  const lookup = (key, l = lang) => {
    const get = src => key.split('.').reduce((v, k) => (v == null ? v : v[k]), src);
    const v = get(I18N[l]);
    return v != null ? v : get(I18N.en);
  };
  const t = key => { const v = lookup(key); return v == null ? key : v; };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealIO = (!reduceMotion && 'IntersectionObserver' in window)
    ? new IntersectionObserver(entries => entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); revealIO.unobserve(en.target); }
      }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })
    : null;
  const observeReveals = (scope = document) => {
    $$('.reveal', scope).forEach(el => {
      if (el.classList.contains('in')) return;
      if (revealIO) revealIO.observe(el);
      else el.classList.add('in');
    });
  };

  // Terms / Privacy pages: build the sections from i18n.js
  const renderLegal = () => {
    const kind = document.body.dataset.legal;
    const box = $('#legalSections');
    if (!kind || !box) return;
    const sections = lookup(`legal.${kind}.sections`) || [];
    box.innerHTML = '';
    sections.forEach((sec, i) => {
      const wrap = document.createElement('section');
      wrap.className = 'legal-section reveal';
      wrap.style.setProperty('--d', `${Math.min(i, 8) * 70}ms`);
      const h = document.createElement('h2'); h.textContent = sec.h;
      const p = document.createElement('p'); p.textContent = sec.p;
      wrap.append(h, p);
      if (Array.isArray(sec.list)) {             // optional bullet list
        const ul = document.createElement('ul');
        sec.list.forEach(item => { const li = document.createElement('li'); li.textContent = item; ul.appendChild(li); });
        wrap.appendChild(ul);
      }
      if (sec.after) {                           // optional paragraph after the list
        const p2 = document.createElement('p'); p2.textContent = sec.after; p2.className = 'after';
        wrap.appendChild(p2);
      }
      box.appendChild(wrap);
    });
    observeReveals(box);
  };

  const applyLang = l => {
    lang = l;
    document.documentElement.lang = l;
    document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
    $$('[data-i18n]').forEach(el => { const v = lookup(el.dataset.i18n); if (typeof v === 'string') el.textContent = v; });
    $$('[data-i18n-html]').forEach(el => { const v = lookup(el.dataset.i18nHtml); if (typeof v === 'string') el.innerHTML = v; }); // trusted strings from i18n.js
    $$('[data-i18n-attr]').forEach(el => {
      el.dataset.i18nAttr.split(';').forEach(pair => {
        const [attr, key] = pair.split(':');
        const v = lookup(key); if (typeof v === 'string') el.setAttribute(attr, v);
      });
    });
    $$('.lang-switch a').forEach(a => a.classList.toggle('active', a.dataset.lang === l));
    $$('[data-store]').forEach(a => { $('small', a).textContent = CFG[a.dataset.store] ? t('stores.get') : t('stores.soon'); });
    renderLegal();
  };

  $$('.lang-switch a').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    store.set('ttj_lang', a.dataset.lang);
    applyLang(a.dataset.lang);
    history.replaceState(null, '', '?lang=' + a.dataset.lang + location.hash);
  }));
  applyLang(lang);
  observeReveals();

  // ---------- Contact details and links from config.js ----------
  const waNumber = String(CFG.whatsapp || '').replace(/\D/g, '');
  const setLink = (a, href, text) => {
    if (!href) { (a.closest('li') || a).hidden = true; return; }
    a.href = href;
    const label = $('.cfg-text', a);
    if (label && text) label.textContent = text;
  };
  $$('[data-cfg="phone"]').forEach(a => setLink(a, CFG.phone ? 'tel:' + String(CFG.phone).replace(/[^\d+]/g, '') : '', CFG.phone));
  $$('[data-cfg="email"]').forEach(a => setLink(a, CFG.email ? 'mailto:' + CFG.email : '', CFG.email));
  $$('[data-cfg="whatsapp"]').forEach(a => setLink(a, waNumber ? 'https://wa.me/' + waNumber : ''));
  $$('[data-cfg="instagram"]').forEach(a => setLink(a, CFG.instagram || ''));
  $$('[data-store]').forEach(a => {
    const url = CFG[a.dataset.store];
    if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.classList.remove('disabled'); a.removeAttribute('aria-disabled'); }
  });
  const socials = $('#socials');
  if (socials) [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok']].forEach(([k, label]) => {
    if (!CFG[k]) return;
    const a = document.createElement('a');
    a.href = CFG[k]; a.target = '_blank'; a.rel = 'noopener';
    a.setAttribute('aria-label', label);
    a.innerHTML = `<svg class="icon"><use href="#i-${k}"/></svg><span>${label}</span>`;
    socials.appendChild(a);
  });
  const year = $('#year'); if (year) year.textContent = new Date().getFullYear();

  // Ruler ticks
  const ruler = $('#ruler');
  if (ruler) ruler.innerHTML = Array.from({ length: 64 }, (_, i) => `<i class="${i % 10 === 0 ? 'tall' : ''}"></i>`).join('');

  // ---------- Image slots: show a labelled placeholder until the image exists ----------
  $$('.slot').forEach(slot => {
    const img = $('img', slot);
    if (!img) return;
    const fail = () => {
      const ph = document.createElement('div');
      ph.className = 'img-placeholder ' + (img.className || '');
      ph.innerHTML = '<span></span>';
      ph.firstChild.textContent = slot.dataset.slot;
      img.replaceWith(ph);
    };
    if (img.complete && img.naturalWidth === 0) fail(); else img.addEventListener('error', fail, { once: true });
  });

  // Hero photo: used automatically if assets/img/hero-photo.jpg exists
  const hero = $('#hero');
  if (hero) {
    const probe = new Image();
    probe.onload = () => { hero.style.setProperty('--hero-photo', `url('${probe.src}')`); hero.classList.add('has-photo'); $('.hero-map', hero)?.remove(); };
    probe.src = 'assets/img/hero-photo.jpg';
  }

  // ---------- Mobile menu ----------
  const toggle = $('#menuToggle'), links = $('#navLinks');
  toggle?.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
  });
  $$('#navLinks a').forEach(a => a.addEventListener('click', () => {
    links.classList.remove('open');
    toggle?.setAttribute('aria-expanded', 'false');
  }));

  // ---------- Countdown ----------
  const cd = $('#countdown');
  if (cd && CFG.launchDate) {
    const target = new Date(CFG.launchDate).getTime();
    const units = Object.fromEntries($$('[data-unit]', cd).map(b => [b.dataset.unit, b]));
    const pad = n => String(n).padStart(2, '0');
    let timer;
    const tick = () => {
      let diff = Math.max(0, target - Date.now());
      if (diff === 0) { $('.cd-units', cd).textContent = t('countdown.live'); clearInterval(timer); return; }
      const d = Math.floor(diff / 864e5); diff %= 864e5;
      const h = Math.floor(diff / 36e5);  diff %= 36e5;
      const m = Math.floor(diff / 6e4);
      const s = Math.floor((diff % 6e4) / 1e3);
      units.days.textContent = pad(d); units.hours.textContent = pad(h);
      units.minutes.textContent = pad(m); units.seconds.textContent = pad(s);
    };
    timer = setInterval(tick, 1000);
    tick();
  }
})();
