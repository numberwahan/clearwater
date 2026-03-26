/* =============================================
   Clear Water Aquarium — Main JS
   ============================================= */

// ── Theme toggle ──────────────────────────────
(function initTheme() {
  const saved = localStorage.getItem('cwa-theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);

  const toggle = document.getElementById('theme-toggle-input');
  if (!toggle) return;
  toggle.checked = saved === 'light';

  toggle.addEventListener('change', () => {
    const next = toggle.checked ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('cwa-theme', next);
  });
})();

// ── Nav scroll effect ──────────────────────────
const nav = document.querySelector('nav');
window.addEventListener('scroll', () => {
  nav?.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

// ── Mobile menu ────────────────────────────────
const hamburger = document.querySelector('.nav-hamburger');
const mobileMenu = document.querySelector('.nav-mobile');
hamburger?.addEventListener('click', () => {
  hamburger.classList.toggle('open');
  mobileMenu?.classList.toggle('open');
});
mobileMenu?.querySelectorAll('a').forEach(a =>
  a.addEventListener('click', () => {
    hamburger?.classList.remove('open');
    mobileMenu?.classList.remove('open');
  })
);

// ── Scroll fade-in ─────────────────────────────
const observer = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.1 });
document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));

// ── Staggered children ─────────────────────────
document.querySelectorAll('.stagger-children > *').forEach((el, i) => {
  el.style.transitionDelay = `${i * 0.06}s`;
  el.classList.add('fade-in');
  observer.observe(el);
});

// ── Bubble canvas ──────────────────────────────
(function initBubbles() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H;

  function resize() {
    W = canvas.width  = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }
  window.addEventListener('resize', resize, { passive: true });
  resize();

  class Bubble {
    constructor(init) {
      this.x = Math.random() * (W || 800);
      this.y = init ? Math.random() * (H || 600) : (H || 600) + 10;
      this.r = 1.5 + Math.random() * 5.5;
      this.speed = 0.25 + Math.random() * 0.7;
      this.wobble = Math.random() * Math.PI * 2;
      this.wobbleSpeed = 0.018 + Math.random() * 0.028;
      this.alpha = 0.07 + Math.random() * 0.2;
    }
    update() {
      this.y -= this.speed;
      this.wobble += this.wobbleSpeed;
      this.x += Math.sin(this.wobble) * 0.55;
      if (this.y < -10) { this.x = Math.random() * W; this.y = H + 10; }
    }
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0,180,216,${this.alpha})`;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(this.x - this.r * 0.3, this.y - this.r * 0.35, this.r * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${this.alpha * 0.65})`;
      ctx.fill();
    }
  }

  class Particle {
    constructor(init) {
      this.x = Math.random() * (W || 800);
      this.y = init ? Math.random() * (H || 600) : (H || 600) + 5;
      this.size  = 0.5 + Math.random() * 1.5;
      this.speed = 0.08 + Math.random() * 0.28;
      this.alpha = 0.04 + Math.random() * 0.13;
      this.drift = (Math.random() - 0.5) * 0.35;
    }
    update() {
      this.y -= this.speed;
      this.x += this.drift;
      if (this.y < -5) { this.x = Math.random() * W; this.y = H + 5; }
    }
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0,180,216,${this.alpha})`;
      ctx.fill();
    }
  }

  const bubbles   = Array.from({ length: 90  }, (_, i) => new Bubble(i < 45));
  const particles = Array.from({ length: 60  }, (_, i) => new Particle(i < 30));

  function drawGlow() {
    const grad = ctx.createRadialGradient(W * 0.5, H * 0.28, 0, W * 0.5, H * 0.28, W * 0.55);
    grad.addColorStop(0,   'rgba(0,110,170,0.09)');
    grad.addColorStop(0.6, 'rgba(0,70,130,0.04)');
    grad.addColorStop(1,   'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  (function loop() {
    ctx.clearRect(0, 0, W, H);
    drawGlow();
    bubbles.forEach(b => { b.update(); b.draw(); });
    particles.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(loop);
  })();
})();

// ── Fish swimming (FORWARD — nose leads) ───────
(function spawnFish() {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  // Fish SVG facing RIGHT (nose at right, tail at left) so LTR movement looks correct
  // Fish SVG facing LEFT (nose at left, tail at right) for RTL movement
  const fishR = `<svg viewBox="0 0 70 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <!-- Tail on LEFT, nose on RIGHT — faces right, swims left→right correctly -->
    <path d="M8 18 L0 6 L2 18 L0 30Z" fill="currentColor"/>
    <path d="M8 18 C16 6 44 6 60 18 C44 30 16 30 8 18Z" fill="currentColor"/>
    <circle cx="56" cy="15" r="2.5" fill="rgba(255,255,255,0.7)"/>
  </svg>`;

  const fishL = `<svg viewBox="0 0 70 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <!-- Tail on RIGHT, nose on LEFT — faces left, swims right→left correctly -->
    <path d="M62 18 L70 6 L68 18 L70 30Z" fill="currentColor"/>
    <path d="M62 18 C54 6 26 6 10 18 C26 30 54 30 62 18Z" fill="currentColor"/>
    <circle cx="14" cy="15" r="2.5" fill="rgba(255,255,255,0.7)"/>
  </svg>`;

  // Tropical fish facing right
  const tropR = `<svg viewBox="0 0 80 44" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M10 22 L0 9 L3 22 L0 35Z" fill="currentColor"/>
    <ellipse cx="42" cy="22" rx="30" ry="17" fill="currentColor"/>
    <path d="M42 8 Q50 2 58 6 Q54 14 46 14Z" fill="currentColor" opacity="0.75"/>
    <path d="M42 36 Q50 42 58 38 Q54 30 46 30Z" fill="currentColor" opacity="0.75"/>
    <circle cx="65" cy="18" r="2.8" fill="rgba(255,255,255,0.75)"/>
  </svg>`;

  // Tropical fish facing left
  const tropL = `<svg viewBox="0 0 80 44" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M70 22 L80 9 L77 22 L80 35Z" fill="currentColor"/>
    <ellipse cx="38" cy="22" rx="30" ry="17" fill="currentColor"/>
    <path d="M38 8 Q30 2 22 6 Q26 14 34 14Z" fill="currentColor" opacity="0.75"/>
    <path d="M38 36 Q30 42 22 38 Q26 30 34 30Z" fill="currentColor" opacity="0.75"/>
    <circle cx="15" cy="18" r="2.8" fill="rgba(255,255,255,0.75)"/>
  </svg>`;

  // Small fish right
  const smR = `<svg viewBox="0 0 44 22" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 11 L0 3 L2 11 L0 19Z" fill="currentColor"/>
    <ellipse cx="24" cy="11" rx="18" ry="9" fill="currentColor"/>
    <circle cx="36" cy="8" r="1.8" fill="rgba(255,255,255,0.7)"/>
  </svg>`;

  const smL = `<svg viewBox="0 0 44 22" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M38 11 L44 3 L42 11 L44 19Z" fill="currentColor"/>
    <ellipse cx="20" cy="11" rx="18" ry="9" fill="currentColor"/>
    <circle cx="8" cy="8" r="1.8" fill="rgba(255,255,255,0.7)"/>
  </svg>`;

  const colors = ['#00b4d8','#06d6a0','#4cc9f0','#a78bfa','#f472b6','#fbbf24','#34d399'];

  const fishData = [
    { y: '16%', size: 50, dur: 26, delay: 0,  rtl: false, svg: fishR,  color: colors[0] },
    { y: '30%', size: 32, dur: 40, delay: 9,  rtl: true,  svg: fishL,  color: colors[1] },
    { y: '52%', size: 65, dur: 21, delay: 3,  rtl: false, svg: tropR,  color: colors[2] },
    { y: '68%', size: 26, dur: 47, delay: 15, rtl: true,  svg: smL,    color: colors[3] },
    { y: '40%', size: 40, dur: 34, delay: 21, rtl: false, svg: smR,    color: colors[4] },
    { y: '78%', size: 22, dur: 52, delay: 7,  rtl: true,  svg: tropL,  color: colors[5] },
    { y: '22%', size: 36, dur: 30, delay: 18, rtl: false, svg: smR,    color: colors[6] },
  ];

  fishData.forEach(f => {
    const div = document.createElement('div');
    div.className = 'fish';
    div.innerHTML = f.svg;
    div.style.cssText = `
      top: ${f.y};
      color: ${f.color};
      width: ${f.size}px;
      animation-name: ${f.rtl ? 'fish-swim-rtl' : 'fish-swim'};
      animation-duration: ${f.dur}s;
      animation-delay: -${f.delay}s;
      animation-timing-function: linear;
      animation-iteration-count: infinite;
      opacity: ${0.2 + Math.random() * 0.3};
    `;
    hero.appendChild(div);
  });
})();

// ── Seaweed ────────────────────────────────────
(function buildSeaweed() {
  document.querySelectorAll('.seaweed-layer').forEach(layer => {
    const count  = 20;
    const colors = ['#06d6a0','#00b4d8','#4cc9f0','#2ec4b6','#0a9396','#48cae4'];
    for (let i = 0; i < count; i++) {
      const left  = (i / count) * 100 + (Math.random() * 3 - 1.5);
      const h     = 55 + Math.random() * 85;
      const w     = 10 + Math.random() * 12;
      const color = colors[Math.floor(Math.random() * colors.length)];
      const dur   = 2.5 + Math.random() * 3.5;
      const delay = Math.random() * -5;

      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.style.cssText = `
        position:absolute; bottom:0; left:${left}%;
        width:${w}px; height:${h}px;
        transform-origin:bottom center;
        animation:weed-sway ${dur}s ease-in-out ${delay}s infinite alternate;
        opacity:${0.28 + Math.random() * 0.38};
      `;
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const cx = w / 2;
      path.setAttribute('d', `M${cx} ${h} Q${cx - w * 0.55} ${h * 0.72} ${cx} ${h * 0.48} Q${cx + w * 0.55} ${h * 0.24} ${cx} 0`);
      path.setAttribute('stroke', color);
      path.setAttribute('stroke-width', '2.5');
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke-linecap', 'round');
      svg.appendChild(path);
      layer.appendChild(svg);
    }
  });
})();
