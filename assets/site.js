/* ==========================================================================
   Love Letters to Chinatown — motion layer (GSAP + ScrollTrigger)
   Progressive enhancement: if GSAP fails to load, everything stays visible
   because the hiding styles live under `html.js` and we remove that class.
   ========================================================================== */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function showEverything() {
    document.documentElement.classList.remove('js');
  }

  // GSAP missing (offline, blocked CDN) or user prefers reduced motion.
  if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
    showEverything();
    initInteractions();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  if (reduced) {
    showEverything();
    initInteractions();
    return;
  }

  /* ----------------------------------------------------------------------
     Split headings into word masks: <span class="w"><span>word</span></span>
     ---------------------------------------------------------------------- */
  function splitWords(el) {
    var out = [];
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    var n;
    while ((n = walker.nextNode())) { if (n.nodeValue.trim()) nodes.push(n); }

    nodes.forEach(function (node) {
      var frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach(function (chunk) {
        if (!chunk) return;
        if (/^\s+$/.test(chunk)) { frag.appendChild(document.createTextNode(chunk)); return; }
        var outer = document.createElement('span');
        outer.className = 'w';
        var inner = document.createElement('span');
        inner.textContent = chunk;
        outer.appendChild(inner);
        frag.appendChild(outer);
        out.push(inner);
      });
      node.parentNode.replaceChild(frag, node);
    });
    return out;
  }

  document.querySelectorAll('[data-split]').forEach(function (el) {
    el.__words = splitWords(el);
    // Set BOTH y and yPercent. The CSS start state is `translateY(105%)`; if we
    // only set yPercent, GSAP folds that 105% into a pixel `y` (translate(0px,
    // 123px)) and then reports yPercent as 0 — so tweening yPercent to 0 is a
    // no-op and the words stay hidden. Pinning y:0 keeps the offset in percent.
    if (el.__words.length) gsap.set(el.__words, { yPercent: 105, y: 0 });
  });

  // Tween helper: skip empty NodeLists so GSAP doesn't warn about missing targets.
  function tweenIf(targets, vars, tl, position) {
    if (!targets || !targets.length) return;
    if (tl) tl.to(targets, vars, position); else gsap.to(targets, vars);
  }

  /* ----------------------------------------------------------------------
     Hero intro timeline
     ---------------------------------------------------------------------- */
  var hero = document.querySelector('.hero');
  if (hero) {
    var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    var heroImg = hero.querySelector('.hero__media img');
    var heroHeading = hero.querySelector('[data-split]');

    if (heroImg) {
      gsap.set(heroImg, { scale: 1.16, transformOrigin: 'center center' });
      tl.to(heroImg, { scale: 1, duration: 2.2, ease: 'power2.out' }, 0);
    }
    tl.from('.nav', { yPercent: -100, opacity: 0, duration: 1, ease: 'power3.out' }, 0.1);

    if (heroHeading && heroHeading.__words) {
      tweenIf(heroHeading.__words, { yPercent: 0, duration: 1.15, stagger: 0.07 }, tl, 0.35);
    }
    tweenIf(hero.querySelectorAll('.a-fade'), { opacity: 1, duration: 1, stagger: 0.12 }, tl, 0.3);
    tweenIf(hero.querySelectorAll('.a-up'), { opacity: 1, y: 0, duration: 1, stagger: 0.11 }, tl, 0.6);
    tweenIf(hero.querySelectorAll('.a-rule'), { scaleX: 1, duration: 1, ease: 'power2.inOut' }, tl, 0.5);
  }

  /* ----------------------------------------------------------------------
     Scroll-triggered reveals
     ---------------------------------------------------------------------- */
  var enter = 'top 84%';

  // Headings: word-by-word rise
  gsap.utils.toArray('[data-split]').forEach(function (el) {
    if (hero && hero.contains(el)) return;
    if (!el.__words || !el.__words.length) return;
    gsap.to(el.__words, {
      yPercent: 0, duration: 1.05, ease: 'power3.out', stagger: 0.045,
      scrollTrigger: { trigger: el, start: enter }
    });
  });

  // Generic fade / rise, staggered per section
  gsap.utils.toArray('section, footer').forEach(function (sec) {
    if (hero && hero.contains(sec)) return;

    var ups = sec.querySelectorAll('.a-up');
    if (ups.length) {
      gsap.to(ups, {
        opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.09,
        scrollTrigger: { trigger: sec, start: enter }
      });
    }
    var fades = sec.querySelectorAll('.a-fade');
    if (fades.length) {
      gsap.to(fades, {
        opacity: 1, duration: 1.1, ease: 'power2.out', stagger: 0.1,
        scrollTrigger: { trigger: sec, start: enter }
      });
    }
    var rules = sec.querySelectorAll('.a-rule');
    if (rules.length) {
      gsap.to(rules, {
        scaleX: 1, duration: 1.1, ease: 'power2.inOut', stagger: 0.12,
        scrollTrigger: { trigger: sec, start: enter }
      });
    }
  });

  // Images: curtain reveal + settle out of the zoom
  gsap.utils.toArray('.a-clip').forEach(function (fig) {
    var img = fig.querySelector('img');
    var t = gsap.timeline({ scrollTrigger: { trigger: fig, start: 'top 88%' } });
    t.to(fig, { clipPath: 'inset(0 0 0% 0)', duration: 1.25, ease: 'power3.inOut' }, 0);
    if (img) t.to(img, { scale: 1, duration: 1.6, ease: 'power2.out' }, 0);
  });

  // Parallax on figure images
  gsap.utils.toArray('[data-parallax] img').forEach(function (img) {
    gsap.fromTo(img, { yPercent: -6 }, {
      yPercent: 6, ease: 'none',
      scrollTrigger: { trigger: img.closest('[data-parallax]'), start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  // Hero image drifts as you scroll away
  if (hero) {
    gsap.to('.hero__media img', {
      yPercent: 12, scale: 1.06, ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
    });
    gsap.to('.hero__in', {
      yPercent: -14, opacity: 0.15, ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
    });
  }

  /* ----------------------------------------------------------------------
     Counters
     ---------------------------------------------------------------------- */
  gsap.utils.toArray('[data-count]').forEach(function (el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var prefix = el.getAttribute('data-prefix') || '';
    var obj = { v: 0 };
    gsap.to(obj, {
      v: target, duration: 2.1, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 85%' },
      onUpdate: function () {
        el.textContent = prefix + Math.round(obj.v).toLocaleString('en-US');
      }
    });
  });

  /* ----------------------------------------------------------------------
     Scroll progress bar
     ---------------------------------------------------------------------- */
  var bar = document.querySelector('.progress');
  if (bar) {
    gsap.to(bar, {
      scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 }
    });
  }

  /* ----------------------------------------------------------------------
     Nav: transparent over the hero, solid after
     ---------------------------------------------------------------------- */
  var nav = document.querySelector('.nav');
  if (nav) {
    ScrollTrigger.create({
      start: 'top -80',
      onUpdate: function (self) {
        nav.classList.toggle('nav--solid', self.scroll() > 80);
      }
    });
    if (window.scrollY > 80) nav.classList.add('nav--solid');
  }

  ScrollTrigger.refresh();
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  // Web fonts change heading heights when they swap in, which moves every
  // trigger position below them. Re-measure once the real faces are ready.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }

  initInteractions();

  /* ======================================================================
     Non-decorative behaviour — must run whether or not GSAP is present
     ====================================================================== */
  function initInteractions() {
    /* ---- mobile menu ---- */
    var toggle = document.querySelector('.nav-toggle');
    var menu = document.getElementById('mobile-menu');

    if (toggle && menu) {
      var setMenu = function (open) {
        menu.classList.toggle('is-open', open);
        document.body.classList.toggle('menu-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      };

      toggle.addEventListener('click', function () {
        setMenu(toggle.getAttribute('aria-expanded') !== 'true');
      });

      // Close on link click (same-page anchors would otherwise scroll behind the overlay)
      menu.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () { setMenu(false); });
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') setMenu(false);
      });

      // Reset if the viewport grows past the mobile breakpoint while open
      window.addEventListener('resize', function () {
        if (window.innerWidth > 900) setMenu(false);
      });
    }

    // "Choose this level" preselects the matching option in the form
    document.querySelectorAll('[data-tier]').forEach(function (el) {
      el.addEventListener('click', function () {
        var select = document.getElementById('tier');
        if (!select) return;
        var value = el.getAttribute('data-tier');
        for (var i = 0; i < select.options.length; i++) {
          if (select.options[i].text === value) { select.selectedIndex = i; break; }
        }
      });
    });

    var form = document.getElementById('partner-form');
    if (!form) return;

    // TODO (dev): point ENDPOINT at a real handler — Formspree, Netlify Forms,
    // or a Next.js API route. Left empty on purpose so nothing fails silently.
    var ENDPOINT = '';

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = document.getElementById('form-status');
      var nameField = document.getElementById('name');
      var emailField = document.getElementById('email');
      status.style.display = 'block';

      if (!nameField.value.trim() || !emailField.value.trim() || !emailField.checkValidity()) {
        status.textContent = 'Please add your name and a valid email address.';
        return;
      }

      if (!ENDPOINT) {
        status.textContent = 'Thank you, ' + nameField.value.trim().split(' ')[0] +
          '. Your message is ready to send — connect a form endpoint to go live.';
        return;
      }

      status.textContent = 'Sending…';
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      }).then(function (r) {
        if (!r.ok) throw new Error();
        status.textContent = 'Thank you. We will be in touch soon.';
        form.reset();
      }).catch(function () {
        status.textContent = 'Something went wrong. Please email us directly.';
      });
    });
  }
})();
