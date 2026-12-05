// Portfolio motion and interactions. Everything works without this file:
// the head script only hides content for animation once it knows JS runs,
// and it gives up (shows everything) if this file has not started in 3.5 s.
{
  window.__vk = true;
  const root = document.documentElement;
  const motion = root.classList.contains('js');
  const RV = '.hero .label, .hero .sub, .hero .actions, .vis, .strip > p, .band .label, .lede, .stat, .tl > li, .wcard, .keys button, .keycard, .kb-head, .mail, .lc, .cards > .btn, .cs-head .crumb, .cs-head .say, .facts > div, .cs-head .actions, .cs article > :not(h2), .next a, .sp, .fig';

  // Smooth scrolling (Lenis), with in-page links routed through it
  let lenis = null;
  if (motion && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1 });
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href*="#"]');
      if (!a) return;
      const url = new URL(a.href, location.href);
      const here = p => p.replace(/\/$/, '');
      if (here(url.pathname) !== here(location.pathname) || url.hash.length < 2) return;
      const target = document.querySelector(url.hash);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target === document.body ? 0 : target, { offset: -76 });
      history.replaceState(null, '', url.hash);
    });
  }

  // Headlines: wrap each word so it can rise into view
  const split = el => {
    let n = 0;
    const walk = node => {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const mask = document.createElement('span');
            mask.className = 'wm';
            const word = document.createElement('span');
            word.className = 'wi';
            word.textContent = part;
            word.style.setProperty('--d', (n++ * 0.06).toFixed(2) + 's');
            mask.append(word);
            frag.append(mask);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    };
    walk(el);
    el.classList.add('ready');
  };

  if (motion) {
    document.querySelectorAll('.cs article h2').forEach(h => h.classList.add('sp'));
    document.querySelectorAll('.sp').forEach(split);

    // Stagger siblings that reveal together
    document.querySelectorAll(RV).forEach(el => {
      if (el.matches('.sp, .fig') || el.style.getPropertyValue('--d')) return;
      const sibs = [...el.parentElement.children].filter(c => c.matches(RV));
      const k = sibs.indexOf(el);
      if (k > 0) el.style.setProperty('--d', (Math.min(k, 8) * 0.08).toFixed(2) + 's');
    });
    document.querySelectorAll('.pipe li').forEach((li, i) => li.style.setProperty('--d', (0.45 + i * 0.09).toFixed(2) + 's'));
    document.querySelectorAll('.db').forEach(db => db.querySelectorAll('.trk').forEach((t, i) => t.style.setProperty('--d', (0.2 + i * 0.1).toFixed(2) + 's')));
    document.querySelectorAll('.nodes').forEach(nd => nd.querySelectorAll('.node').forEach((x, i) => x.style.setProperty('--d', (0.1 + i * 0.07).toFixed(2) + 's')));
    document.querySelectorAll('.rp').forEach(rp => {
      rp.querySelectorAll('.c').forEach((c, i) => {
        const col = i % 10;
        // worker A runs 1-5 and dies at 6; worker B reads 1-5 from history, then runs 6-10
        const d = i < 10
          ? (col <= 5 ? col * 0.13 : 0.95 + (col - 6) * 0.04)
          : (col < 5 ? 1.05 + col * 0.06 : 1.45 + (col - 5) * 0.13);
        c.style.setProperty('--d', d.toFixed(2) + 's');
        if (c.classList.contains('kill')) c.style.setProperty('--d2', (d + 0.3).toFixed(2) + 's');
      });
    });
  }

  // Reveal on scroll
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('seen');
      if (e.target.classList.contains('fig')) e.target.classList.add('play');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.06 });
  const startReveals = () => document.querySelectorAll(RV).forEach(el => io.observe(el));

  // Intro: type a line, fill the bar, slide away (once per session)
  const intro = document.querySelector('.intro');
  if (intro && root.classList.contains('intro-on')) {
    if (lenis) lenis.stop();
    const line = intro.querySelector('.typed b');
    const bar = intro.querySelector('.bar');
    const text = line.dataset.text;
    let i = 0;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      try { sessionStorage.setItem('vk-intro', '1'); } catch (err) { /* private mode */ }
      intro.classList.add('out');
      setTimeout(startReveals, 250);
      setTimeout(() => { root.classList.remove('intro-on'); if (lenis) lenis.start(); }, 820);
    };
    intro.querySelector('.skip').addEventListener('click', finish);
    const tick = () => {
      if (done) return;
      i += 1;
      line.textContent = text.slice(0, i);
      bar.style.setProperty('--p', (i / text.length).toFixed(3));
      if (i < text.length) setTimeout(tick, 36);
      else setTimeout(finish, 480);
    };
    setTimeout(tick, 250);
  } else {
    startReveals();
  }

  // About: words light up as the paragraph scrolls through
  const rv = document.querySelector('.reveal');
  let words = [];
  if (rv && motion) {
    const list = rv.textContent.trim().split(/\s+/);
    rv.textContent = '';
    words = list.map((w, i) => {
      const s = document.createElement('span');
      s.className = 'w';
      s.textContent = w;
      rv.append(s);
      if (i < list.length - 1) rv.append(' ');
      return s;
    });
  }

  // Scroll-linked effects, all driven by CSS variables:
  //   header      .scrolled once the page leaves the top
  //   hero        --hp  0 → 1 as the hero scrolls away (layers drift apart)
  //   about       --o   per word, so each word fades in rather than snapping
  //   journey     --tp  how far the lime rail has filled
  //   work deck   --q   0 → 1 as a card slides up to its sticky spot
  //               --p   0 → 1 as the next card covers it (shrink and dim)
  const clamp = v => Math.max(0, Math.min(1, v));
  const hero = document.querySelector('.hero');
  const tl = document.querySelector('.tl');
  const cards = [...document.querySelectorAll('.wcard')];
  cards.forEach((c, i) => c.style.setProperty('--i', i));
  const lastO = new Array(words.length).fill(-1);
  const deck = () => innerWidth > 900 && innerHeight >= 720;
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const vh = innerHeight;
    root.classList.toggle('scrolled', scrollY > 8);
    if (!motion) return;
    if (hero && innerWidth > 900) {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--hp', clamp(-r.top / r.height).toFixed(3));
    }
    if (words.length) {
      const r = rv.getBoundingClientRect();
      const at = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.3)) * (words.length + 2);
      words.forEach((s, i) => {
        const o = Math.round(clamp(at - i) * 20) / 20;
        if (o !== lastO[i]) { lastO[i] = o; s.style.setProperty('--o', o); }
      });
    }
    if (tl) {
      const r = tl.getBoundingClientRect();
      tl.style.setProperty('--tp', clamp((vh * 0.55 - r.top) / r.height).toFixed(3));
    }
    if (deck()) {
      cards.forEach((c, i) => {
        const top = parseFloat(getComputedStyle(c).top) || 92;
        const r = c.getBoundingClientRect();
        c.style.setProperty('--q', clamp((vh - r.top) / (vh - top)).toFixed(3));
        const next = cards[i + 1];
        const p = next ? clamp((vh - next.getBoundingClientRect().top) / (vh - top)) : 0;
        c.style.setProperty('--p', p.toFixed(3));
      });
    } else if (cards.length && cards[0].style.getPropertyValue('--p') !== '0') {
      cards.forEach(c => { c.style.setProperty('--p', '0'); c.style.setProperty('--q', '1'); });
    }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // Navigation: mark the section in view
  const links = [...document.querySelectorAll('.links a')].filter(a => a.hash && document.querySelector(a.hash));
  if (links.length) {
    const navObs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.hash === '#' + e.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(a => navObs.observe(document.querySelector(a.hash)));
  }

  // Journey: light the entry in the middle of the screen
  const items = [...document.querySelectorAll('.tl > li')];
  if (items.length) {
    const tlObs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) items.forEach(i => i.classList.toggle('on', i === e.target));
      });
    }, { rootMargin: '-40% 0px -45% 0px' });
    items.forEach(i => tlObs.observe(i));
    items[0].classList.add('on');
  }

  // Hero map: spotlight follows the pointer; hovering a layer lights it
  const vis = document.querySelector('.vis');
  if (vis) {
    vis.addEventListener('pointermove', e => {
      const r = vis.getBoundingClientRect();
      vis.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
      vis.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
    });
    const layers = [...vis.querySelectorAll('.pipe li')];
    layers.forEach(li => li.addEventListener('pointerenter', () => layers.forEach(x => x.classList.toggle('on', x === li))));
  }

  // Skills: each key shows where I have used it
  const K = [
    ['Python', 'Language', ["snivo's AWS infrastructure in Python CDK, Grewbie", 'Three FastAPI services for Forca, Allora Tech', 'AgentGuard gateway, in progress']],
    ['Go', 'Language', ['Kensa, the GitHub Actions security scanner', 'Waypoint, the durable workflow engine', 'Mini PaaS, in progress']],
    ['AWS CDK', 'Cloud', ['snivo: networking, KMS, S3, ECS behind CloudFront, PostgreSQL and Valkey', "AgentGuard's AWS stack, in progress"]],
    ['GitHub Actions', 'CI/CD', ["snivo's pipeline: OIDC, ECR images, tag-gated deploys with rollback", 'Kensa ships as a GitHub Action and scans workflows', 'CI with fuzzing and crash tests for my own projects']],
    ['Temporal', 'Workflows', ['Durable AI workflows at Grewbie, with a replay test harness', 'Temporal Cloud managed as OpenTofu code', 'Waypoint, my own engine built on the same ideas']],
    ['PostgreSQL', 'Database', ['Waypoint: the whole engine runs on three tables', "snivo's database on AWS", 'Forca, Allora Tech']],
    ['Docker', 'Containers', ["Forca's services on Docker Compose", "Waypoint's test database", 'Mini PaaS image builds, in progress']],
    ['FastAPI', 'Backend', ['Admin, staff dashboard and document worker services, Allora Tech', 'AgentGuard gateway, in progress']],
    ['RAG and LangGraph', 'AI', ['RAG pipelines, chatbots and workflow agents at Yeager']],
    ['Ollama', 'Local LLMs', ['GST, TDS, bank and payroll document extraction with a local LLM, Allora Tech']],
    ['OpenTofu', 'IaC', ['Temporal Cloud managed as code, Grewbie']],
    ['KMS and IAM', 'Security', ['Separate KMS admin and user roles, snivo', 'CloudTrail locked for 180 days', 'Keyless deploys through OIDC']],
  ];
  const keys = [...document.querySelectorAll('.keys button')];
  const card = document.querySelector('.keycard');
  if (card && keys.length) {
    let current = 0;
    let timer = 0;
    const fill = i => {
      const [name, type, uses] = K[i];
      card.querySelector('.kc-n').textContent = 'key ' + String(i + 1).padStart(2, '0') + ' of ' + K.length;
      card.querySelector('.kc-t').textContent = type;
      card.querySelector('h3').textContent = name;
      card.querySelector('ul').replaceChildren(...uses.map(u => {
        const li = document.createElement('li');
        li.textContent = u;
        return li;
      }));
    };
    const show = i => {
      if (i === current) return;
      current = i;
      keys.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
      if (!motion) { fill(i); return; }
      card.classList.add('swap');
      clearTimeout(timer);
      timer = setTimeout(() => { fill(current); card.classList.remove('swap'); }, 150);
    };
    keys.forEach((b, i) => {
      b.addEventListener('click', () => show(i));
      b.addEventListener('focus', () => show(i));
      b.addEventListener('mouseenter', () => show(i));
    });
  }

  // Contact: copy the email address
  const copy = document.querySelector('.copy');
  if (copy) copy.addEventListener('click', async () => {
    const label = copy.querySelector('span');
    try {
      await navigator.clipboard.writeText('an2743055@gmail.com');
      label.textContent = 'Copied';
    } catch (err) {
      label.textContent = 'an2743055@gmail.com';
    }
    setTimeout(() => { label.textContent = 'Copy email'; }, 1800);
  });

  // Custom cursor and magnetic buttons (mouse only)
  if (motion && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const dot = document.createElement('div');
    const ring = document.createElement('div');
    dot.className = 'cur-dot';
    ring.className = 'cur-ring';
    dot.style.opacity = ring.style.opacity = '0';
    document.body.append(dot, ring);
    root.classList.add('has-cursor');
    let mx = 0, my = 0, rx = 0, ry = 0, seen = false;
    addEventListener('pointermove', e => {
      mx = e.clientX;
      my = e.clientY;
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      if (!seen) { seen = true; rx = mx; ry = my; dot.style.opacity = ring.style.opacity = '1'; }
    }, { passive: true });
    document.addEventListener('mouseout', e => {
      if (!e.relatedTarget) { seen = false; dot.style.opacity = ring.style.opacity = '0'; }
    });
    document.addEventListener('pointerover', e => ring.classList.toggle('big', !!e.target.closest('a, button')));
    const follow = () => {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      ring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px)';
      requestAnimationFrame(follow);
    };
    follow();
    document.querySelectorAll('.btn.lime').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }
}
