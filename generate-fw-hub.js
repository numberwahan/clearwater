/**
 * Rebuilds fresh-water-fish.html with real product images from catalog.json
 */
const fs = require('fs');
const path = require('path');

const CATALOG = JSON.parse(fs.readFileSync(path.join(__dirname, 'catalog.json'), 'utf8'));

function getProducts(slug, max = 6) {
  const entry = CATALOG[slug];
  if (!entry || !entry.products) return [];
  return entry.products.slice(0, max);
}

function miniCards(slugs, max = 6) {
  const products = slugs.flatMap(s => getProducts(s, max)).slice(0, max);
  if (!products.length) return '<p style="color:var(--muted);padding:12px 0;font-size:0.85rem">Call us for current stock!</p>';
  return products.map(p => {
    const img = p.imgs && p.imgs[0]
      ? `<img src="${p.imgs[0]}" alt="${p.name}" loading="lazy" onerror="this.style.display='none'"/>`
      : '';
    const price = p.price != null ? `<div class="mc-price">$${parseFloat(p.price).toFixed(2)}</div>` : '';
    return `<div class="mini-card">${img}<div class="mc-body"><div class="mc-name">${p.name}</div>${price}</div></div>`;
  }).join('');
}

// Category blocks: [label, id, slugs, viewAllHref]
const CATEGORIES = [
  ['Cichlids',                 'cichlids',    ['freshwater-cichlids'],                                      'freshwater-cichlids.html'],
  ['Bettas',                   'bettas',      ['freshwater-betta'],                                         'freshwater-betta.html'],
  ['Goldfish & Koi',           'goldfish',    ['freshwater-goldfish', 'freshwater-koi'],                    'freshwater-goldfish.html'],
  ['Angelfish',                'angelfish',   ['freshwater-angelfish'],                                     'freshwater-angelfish.html'],
  ['Livebearers',              'livebearers', ['freshwater-livebearers-guppy-molly-platy'],                 'freshwater-livebearers-guppy-molly-platy.html'],
  ['Catfish & Corydoras',      'catfish',     ['freshwater-catfish', 'freshwater-corydora'],                'freshwater-catfish.html'],
  ['Plecos',                   'plecos',      ['freshwater-pleco'],                                         'freshwater-pleco.html'],
  ['Barbs',                    'barbs',       ['freshwater-barb-fish'],                                     'freshwater-barb-fish.html'],
  ['Rainbowfish',              'rainbowfish', ['freshwater-rainbowfish'],                                   'freshwater-rainbowfish.html'],
  ['Killifish',                'killifish',   ['freshwater-killifish'],                                     'freshwater-killifish.html'],
  ['Gobies',                   'gobies',      ['freshwater-gobies'],                                        'freshwater-gobies.html'],
  ['Pufferfish',               'pufferfish',  ['freshwater-pufferfish'],                                    'freshwater-pufferfish.html'],
  ['Monster Fish',             'monster',     ['freshwater-monster-fish'],                                  'freshwater-monster-fish.html'],
  ['Snails',                   'snails',      ['freshwater-snails'],                                        'freshwater-snails.html'],
  ['Algae Eaters',             'algae',       ['misc-freshwater-algae-eaters'],                             'misc-freshwater-algae-eaters.html'],
];

const categoryBlocks = CATEGORIES.map(([label, id, slugs, href]) => `
    <div class="category-block fade-in" id="${id}">
      <div class="category-header">
        <h2>${label}</h2>
        <a href="${href}">View Full List →</a>
      </div>
      <div class="species-grid">
        ${miniCards(slugs)}
      </div>
    </div>`).join('\n');

const quickJump = CATEGORIES.map(([label, id, , href]) =>
  `<a href="${href}" class="btn btn-secondary btn-sm">${label}</a>`
).join('\n        ');

const html = `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Freshwater Fish — Clear Water Aquarium</title>
  <link rel="stylesheet" href="style.css" />
  <style>
    .fw-hero {
      padding: 100px 24px 80px;
      background: linear-gradient(180deg, #020d1a 0%, #041830 60%, #071e3a 100%);
      position: relative; overflow: hidden; text-align: center;
    }
    .fw-hero canvas { position:absolute;inset:0;width:100%;height:100%;pointer-events:none; }
    .fw-hero .seaweed-layer { bottom:0; }
    .fw-hero-content { position:relative;z-index:2;max-width:640px;margin:0 auto; }

    .category-section { padding:80px 24px; background:linear-gradient(180deg,#041526 0%,#05101f 100%); }
    .category-block { margin-bottom:56px; }
    .category-header {
      display:flex; align-items:center; gap:14px;
      margin-bottom:20px; padding-bottom:16px;
      border-bottom:1px solid rgba(0,180,216,0.15);
    }
    .category-header h2 { font-family:'Playfair Display',serif; font-size:1.5rem; font-weight:700; }
    .category-header a {
      margin-left:auto; font-size:0.8rem; color:var(--cyan); text-decoration:none;
      font-weight:600; padding:6px 14px; border:1px solid rgba(0,180,216,0.3);
      border-radius:8px; transition:background 0.2s;
    }
    .category-header a:hover { background:rgba(0,180,216,0.1); }

    .species-grid {
      display:grid;
      grid-template-columns:repeat(auto-fill, minmax(150px,1fr));
      gap:12px;
    }
    .mini-card {
      background:var(--glass); border:1px solid var(--glass-b); border-radius:14px;
      overflow:hidden; transition:transform 0.2s,box-shadow 0.2s,border-color 0.2s;
    }
    .mini-card:hover {
      transform:translateY(-4px);
      box-shadow:0 10px 28px rgba(0,180,216,0.18);
      border-color:rgba(0,180,216,0.3);
    }
    .mini-card img { width:100%; aspect-ratio:1; object-fit:cover; display:block; }
    .mc-body { padding:10px 12px; }
    .mc-name { font-size:0.78rem; font-weight:600; line-height:1.3; }
    .mc-price { font-size:0.72rem; color:var(--teal); margin-top:4px; font-weight:500; }

    .price-note {
      text-align:center; padding:24px;
      background:rgba(255,209,102,0.08); border:1px solid rgba(255,209,102,0.2);
      border-radius:14px; margin-bottom:48px; color:var(--muted); font-size:0.875rem;
    }
    .price-note strong { color:var(--gold); }
  </style>
</head>
<body>

<!-- NAV -->
<nav id="main-nav">
  <a href="index.html" class="nav-logo">
    <img src="logo.png" alt="Clear Water Aquarium" />
  </a>
  <ul class="nav-links">
    <li><a href="about.html">About</a></li>
    <li><a href="the-store.html">The Store</a></li>
    <li><a href="fresh-water-fish.html" class="active">Freshwater Fish</a></li>
    <li><a href="coral.html">Coral</a></li>
    <li><a href="drygoods.html">Dry Goods</a></li>
    <li><a href="projects.html">Projects</a></li>
    <li><a href="distributors.html">Distributors</a></li>
    <li><a href="/admin/" class="nav-admin" title="Admin Login">&#128274;</a></li>
    <li><a href="index.html#contact" class="cta">Contact Us</a></li>
  </ul>
  <div class="theme-toggle">
    <label class="toggle-switch" title="Toggle light/dark mode">
      <input type="checkbox" id="theme-toggle-input" />
      <div class="toggle-track"></div>
      <div class="toggle-knob"></div>
      <span class="toggle-icon-moon">🌙</span>
      <span class="toggle-icon-sun">☀️</span>
    </label>
  </div>
  <button class="nav-hamburger" aria-label="Toggle menu">
    <span></span><span></span><span></span>
  </button>
</nav>
<div class="nav-mobile">
  <a href="index.html">Home</a>
  <a href="about.html">About</a>
  <a href="the-store.html">The Store</a>
  <a href="fresh-water-fish.html">Freshwater Fish</a>
  <a href="coral.html">Coral</a>
  <a href="drygoods.html">Dry Goods</a>
  <a href="projects.html">Projects</a>
  <a href="distributors.html">Distributors</a>
  <a href="/admin/">Admin</a>
  <a href="index.html#contact" class="cta">Contact Us</a>
</div>

<div class="hours-strip" style="margin-top:68px;">
  <span class="hs-label">🕐 Store Hours</span>
  <span class="hs-sep">|</span>
  <span><span class="hs-day">Mon–Thu</span>&nbsp;10am – 5pm</span>
  <span class="hs-sep">|</span>
  <span><span class="hs-day">Fri–Sun</span>&nbsp;9am – 7pm</span>
  <span class="hs-sep">|</span>
  <span class="hs-phone"><a href="tel:4082178069">📞 408.217.8069</a></span>
</div>

<!-- HERO -->
<div class="fw-hero">
  <canvas id="hero-canvas"></canvas>
  <div class="light-rays">
    <div class="ray"></div><div class="ray"></div><div class="ray"></div>
    <div class="ray"></div><div class="ray"></div>
  </div>
  <div class="seaweed-layer"></div>
  <div class="fw-hero-content">
    <div class="hero-badge">Handpicked Every Tuesday</div>
    <h1 class="hero-title" style="font-size:clamp(2rem,6vw,4rem)">
      Freshwater <span class="accent">Fish</span>
    </h1>
    <p class="hero-sub">
      Over 34 dedicated freshwater tanks. New arrivals every Tuesday &amp; Wednesday.
      All prices are approximate and vary by size and sourcing cost.
    </p>
    <div class="hero-actions">
      <a href="#cichlids" class="btn btn-primary">Browse Categories</a>
      <a href="index.html#contact" class="btn btn-secondary">Call the Store</a>
    </div>
  </div>
</div>

<div class="wave-divider">
  <svg viewBox="0 0 1440 60" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M0 30 Q180 0 360 30 Q540 60 720 30 Q900 0 1080 30 Q1260 60 1440 30 L1440 60 L0 60Z" fill="#041526"/>
  </svg>
</div>

<!-- CATEGORIES -->
<section class="category-section">
  <div class="container">

    <div class="price-note fade-in">
      <strong>Note:</strong> All prices are approximates and vary based on size and our current cost to source the item.
      For exact availability and pricing, call us at <strong><a href="tel:4082178069" style="color:var(--gold)">408.217.8069</a></strong>.
    </div>

    <!-- Quick Jump -->
    <div class="fade-in" style="margin-bottom:48px">
      <div class="section-label">Categories</div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:16px">
        ${quickJump}
      </div>
    </div>

    ${categoryBlocks}

  </div>
</section>

<!-- Saltwater notice -->
<section style="padding:0 24px 80px;max-width:1200px;margin:0 auto;">
  <div class="saltwater-banner fade-in">
    <div class="saltwater-banner-text">
      <div class="tag">Also in stock</div>
      <h2>Looking for Saltwater?</h2>
      <p>Our saltwater selection changes weekly with direct imports. Call us for an up-to-date inventory of saltwater fish, coral, and invertebrates.</p>
    </div>
    <div class="saltwater-banner-action">
      <a href="tel:4082178069" class="phone-badge">
        <div class="phone-icon">📞</div>
        <div class="phone-info">
          <div class="phone-label">Saltwater Inventory Line</div>
          <div class="phone-number">408.217.8069</div>
        </div>
      </a>
    </div>
  </div>
</section>

<footer>
  <p>© 2025 Clear Water Aquarium · 1080 Saratoga Ave. Ste 11, San Jose CA 95129 ·
    <a href="tel:4082178069">408.217.8069</a>
  </p>
</footer>

<script src="app.js"></script>
</body>
</html>`;

fs.writeFileSync(path.join(__dirname, 'fresh-water-fish.html'), html, 'utf8');
console.log('✅ fresh-water-fish.html rebuilt with product images');
