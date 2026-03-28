/**
 * Clear Water Aquarium — Page Generator
 * Applies the modern theme to every page, extracting
 * product data from the Wix warmup JSON embedded in each scraped HTML.
 */

const fs   = require('fs');
const path = require('path');
const DIR  = __dirname;

// ── Shared nav HTML ──────────────────────────────────────────────────────────
function nav(activePage = '') {
  const links = [
    ['about.html',          'About'],
    ['the-store.html',      'The Store'],
    ['fresh-water-fish.html','Freshwater Fish'],
    ['coral.html',          'Coral'],
    ['drygoods.html',       'Dry Goods'],
    ['projects.html',       'Projects'],
    ['distributors.html',   'Distributors'],
  ];
  const items = links.map(([href, label]) =>
    `<li><a href="${href}"${href === activePage ? ' class="active"' : ''}>${label}</a></li>`
  ).join('\n    ');

  const mobileLinks = links.map(([href, label]) =>
    `  <a href="${href}">${label}</a>`
  ).join('\n');

  return `<nav id="main-nav">
  <a href="index.html" class="nav-logo">
    <img src="logo.png" alt="Clear Water Aquarium" />
  </a>
  <ul class="nav-links">
    ${items}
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
${mobileLinks}
  <a href="/admin/">Admin</a>
  <a href="index.html#contact" class="cta">Contact Us</a>
</div>`;
}

// ── Hours strip ──────────────────────────────────────────────────────────────
const hoursStrip = `<div class="hours-strip" style="margin-top:68px;">
  <span class="hs-label">🕐 Store Hours</span>
  <span class="hs-sep">|</span>
  <span><span class="hs-day">Mon–Thu</span>&nbsp;10am – 5pm</span>
  <span class="hs-sep">|</span>
  <span><span class="hs-day">Fri–Sun</span>&nbsp;9am – 7pm</span>
  <span class="hs-sep">|</span>
  <span class="hs-phone"><a href="tel:4082178069">📞 408.217.8069</a></span>
</div>`;

// ── Page hero (compact) ──────────────────────────────────────────────────────
function pageHero(title, subtitle = '') {
  return `<div class="page-hero">
  <canvas id="hero-canvas"></canvas>
  <div class="light-rays">
    <div class="ray"></div><div class="ray"></div><div class="ray"></div>
    <div class="ray"></div><div class="ray"></div>
  </div>
  <div class="seaweed-layer"></div>
  <div class="page-hero-content">
    <h1 class="hero-title" style="font-size:clamp(2rem,5vw,3.5rem)">${title}</h1>
    ${subtitle ? `<p class="hero-sub">${subtitle}</p>` : ''}
  </div>
</div>`;
}

// ── Wave divider ─────────────────────────────────────────────────────────────
const wave = `<div class="wave-divider">
  <svg viewBox="0 0 1440 60" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M0 30 Q180 0 360 30 Q540 60 720 30 Q900 0 1080 30 Q1260 60 1440 30 L1440 60 L0 60Z" fill="#041526"/>
  </svg>
</div>`;

// ── Saltwater notice block ────────────────────────────────────────────────────
const saltwaterNotice = `<section style="padding:0 24px 80px;max-width:1200px;margin:0 auto;">
  <div class="saltwater-banner fade-in">
    <div class="saltwater-banner-text">
      <div class="tag">Saltwater Inventory</div>
      <h2>Inventory Varies Weekly</h2>
      <p>Our saltwater stock changes constantly with direct imports from Indonesia, Vietnam, and Tonga.
         Call us for the most accurate up-to-date availability and pricing.</p>
    </div>
    <div class="saltwater-banner-action">
      <a href="tel:4082178069" class="phone-badge">
        <div class="phone-icon">📞</div>
        <div class="phone-info">
          <div class="phone-label">Call for Current Inventory</div>
          <div class="phone-number">408.217.8069</div>
        </div>
      </a>
    </div>
  </div>
</section>`;

// ── Footer ────────────────────────────────────────────────────────────────────
const footer = `<footer>
  <p>© 2025 Clear Water Aquarium · 1080 Saratoga Ave. Ste 11, San Jose CA 95129 ·
    <a href="tel:4082178069">408.217.8069</a>
  </p>
</footer>`;

// ── Page wrapper ─────────────────────────────────────────────────────────────
function page(title, activePage, bodyContent) {
  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} — Clear Water Aquarium</title>
  <link rel="stylesheet" href="style.css" />
  <style>
    .page-hero {
      padding: 80px 24px 60px;
      background: linear-gradient(180deg,#020d1a 0%,#041830 60%,#071e3a 100%);
      position: relative; overflow: hidden; text-align: center; min-height: 280px;
      display: flex; align-items: center; justify-content: center;
    }
    .page-hero canvas { position:absolute;inset:0;width:100%;height:100%;pointer-events:none; }
    .page-hero-content { position:relative;z-index:2;max-width:700px;margin:0 auto; }
    .page-section { padding:72px 24px; background:linear-gradient(180deg,#041526 0%,#05101f 100%); }
    .page-section + .page-section { background:linear-gradient(180deg,#05101f 0%,#041526 100%); }
    .content-card {
      background:var(--glass); border:1px solid var(--glass-b); border-radius:var(--radius);
      padding:32px; margin-bottom:20px;
    }
    .content-card h2 { font-family:'Playfair Display',serif; font-size:1.5rem; margin-bottom:14px; }
    .content-card h3 { font-size:1.1rem; font-weight:700; margin-bottom:10px; color:var(--cyan); }
    .content-card p  { color:var(--muted); line-height:1.8; margin-bottom:12px; }
    .content-card p:last-child { margin-bottom:0; }
    .content-card a  { color:var(--cyan); }
    .product-grid {
      display:grid;
      grid-template-columns:repeat(auto-fill,minmax(180px,1fr));
      gap:16px; margin-top:36px;
    }
    .product-card {
      background:var(--glass); border:1px solid var(--glass-b); border-radius:14px;
      overflow:hidden; transition:transform 0.2s,box-shadow 0.2s,border-color 0.2s;
    }
    .product-card:hover {
      transform:translateY(-5px);
      box-shadow:0 12px 32px rgba(0,180,216,0.18);
      border-color:rgba(0,180,216,0.35);
    }
    .product-card img { width:100%; aspect-ratio:1; object-fit:cover; display:block; }
    .product-card-body { padding:12px; }
    .product-card-name { font-size:0.82rem; font-weight:600; line-height:1.3; }
    .product-card-price { font-size:0.75rem; color:var(--teal); margin-top:4px; font-weight:500; }
    .price-note-bar {
      background:rgba(255,209,102,0.08); border:1px solid rgba(255,209,102,0.2);
      border-radius:12px; padding:14px 20px; margin-bottom:32px;
      color:var(--muted); font-size:0.875rem;
    }
    .price-note-bar strong { color:var(--gold); }
    .info-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:20px; margin-top:32px; }
    .info-card {
      background:var(--glass); border:1px solid var(--glass-b);
      border-radius:var(--radius); padding:28px;
    }
    .info-card h3 { font-size:1.05rem; font-weight:700; color:var(--cyan); margin-bottom:10px; }
    .info-card p { color:var(--muted); font-size:0.9rem; line-height:1.7; }
  </style>
</head>
<body>
${nav(activePage)}
${hoursStrip}
${bodyContent}
${footer}
<script src="app.js"></script>
</body>
</html>`;
}

// ── Load catalog from downloaded images ───────────────────────────────────────
const CATALOG = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(DIR, 'catalog.json'), 'utf8')); }
  catch { return {}; }
})();

function extractProducts(filename) {
  const slug = filename.replace('.html', '');
  const entry = CATALOG[slug];
  if (!entry || !entry.products) return [];
  return entry.products.map(p => ({
    name:  p.name,
    price: p.price != null ? `$${parseFloat(p.price).toFixed(2)}` : '',
    imgs:  p.imgs || [],
  })).filter(p => p.name);
}

function productGrid(products) {
  if (!products.length) return '<p style="color:var(--muted);text-align:center;padding:40px 0">No products listed — call us for current stock!</p>';
  return products.map(p => `
    <div class="product-card">
      ${p.imgs && p.imgs[0] ? `<img src="${p.imgs[0]}" alt="${p.name}" loading="lazy" onerror="this.style.display='none'"/>` : ''}
      <div class="product-card-body">
        <div class="product-card-name">${p.name}</div>
        ${p.price ? `<div class="product-card-price">${p.price}</div>` : ''}
      </div>
    </div>`).join('');
}

// ═══════════════════════════════════════════════════════════════════════════════
// PAGE DEFINITIONS
// ═══════════════════════════════════════════════════════════════════════════════

const pages = [];

// ── ABOUT ─────────────────────────────────────────────────────────────────────
pages.push({ file: 'about.html', content: page('About Us', 'about.html', `
${pageHero('About Us', 'Fish fanatics to the core — and we care.')}
${wave}
<section class="page-section">
  <div class="container">
    <div class="fade-in" style="max-width:800px;margin:0 auto">
      <div class="section-label">Who We Are</div>
      <h2 class="section-title">We're not new to the scene.</h2>
      <div class="content-card" style="margin-top:32px">
        <p>We are new to the area but not new to the scene — with years and years of retail fish management,
           service, and aquaculture experience. We're fish fanatics to the core and we care.</p>
        <p>Our store caters to <strong>freshwater fish</strong>, freshwater invertebrates, freshwater live plants,
           <strong>saltwater fish</strong>, saltwater coral (very large selection), and dry goods.
           If we don't have it in stock, we'll order it for you.</p>
        <p>For weekly updates and pictures, visit us on Facebook:
           <a href="https://www.facebook.com/ClearWaterAquariumCA/" target="_blank" rel="noopener">ClearWaterAquariumCA</a></p>
      </div>
    </div>
    <div class="info-grid fade-in" style="margin-top:48px">
      <div class="info-card">
        <h3>🕐 Hours</h3>
        <p>Monday – Thursday: 10am – 5pm<br>Friday – Sunday: 9am – 7pm</p>
      </div>
      <div class="info-card">
        <h3>📍 Location</h3>
        <p>1080 Saratoga Ave. Ste 11<br>San Jose, CA 95129</p>
      </div>
      <div class="info-card">
        <h3>📞 Contact</h3>
        <p><a href="tel:4082178069">408.217.8069</a><br>
           <a href="mailto:clearwateraquariumca@gmail.com">clearwateraquariumca@gmail.com</a></p>
      </div>
    </div>
  </div>
</section>
`) });

// ── THE STORE ─────────────────────────────────────────────────────────────────
pages.push({ file: 'the-store.html', content: page('The Store', 'the-store.html', `
${pageHero('The Store', '"The Shop" — a store built by a fish fanatic, for fish fanatics.')}
${wave}
<section class="page-section">
  <div class="container">
    <div class="fade-in" style="max-width:800px;margin:0 auto">
      <div class="section-label">Meet the Owner</div>
      <h2 class="section-title">Hi, I'm Ed.</h2>
      <div class="content-card" style="margin-top:32px">
        <h3>Short Introduction</h3>
        <p>I'm the owner and operator of Clear Water Aquarium — you'll see me at the store most Mondays through Saturday.
           I'm a fish enthusiast who took my studies and my hobby and made it my profession. I previously managed a larger
           fish store in the Sacramento area before relocating to the South Bay, where I began growing and selling coral
           from my garage while providing aquarium service. In 2017, I went brick and mortar.</p>
      </div>
      <div class="content-card">
        <h3>Brief History</h3>
        <p>Clear Water Aquarium now resides in the previous location of <strong>Tropical Fish International</strong> —
           owned and operated by Irene, who ran this location as a fish store for 30 years providing excellent care
           information and goods at a reasonable price. Irene passed away, but her fish store lives on in a new form.</p>
        <p>The current store has been <strong>100% updated</strong>. We have an equal focus on both freshwater and
           saltwater tanks, boasting over 125 sq ft of coral flats, over 20 tanks dedicated to saltwater fish,
           and over 34 tanks for freshwater fish, not including displays and shrimp tanks.</p>
        <p>We receive livestock shipments <strong>every Tuesday</strong> (handpicked specimens), Wednesday, additionally
           every other Tuesday, and a direct Indonesian import every other Thursday as well as a direct Vietnam and
           Tonga import every other Thursday. We receive new fish, coral, plants, and invertebrates constantly.</p>
      </div>
      <div class="content-card">
        <h3>Our Philosophy</h3>
        <p>We excel at giving honest advice. We carry only the items we believe in — not just the products that are good
           for our wallets. We will call you out from time to time in a nice way — if you have an issue like ammonia in
           your water, we will not sell you a fish until the issue has been resolved. But we will try our hardest to
           help you resolve the issue. Our approach is that as much as we are here for you, we are also here for the
           livestock we're responsible for.</p>
      </div>
    </div>
  </div>
</section>
`) });

// ── PROJECTS ──────────────────────────────────────────────────────────────────
pages.push({ file: 'projects.html', content: page('Projects', 'projects.html', `
${pageHero('Projects', 'From nano tanks to 4,000+ sq ft retail systems.')}
${wave}
<section class="page-section">
  <div class="container">
    <div class="fade-in">
      <div class="section-label">Our Work</div>
      <h2 class="section-title">Custom Aquarium Projects</h2>
      <p class="section-sub">We have set up and maintained a wide variety of residential and commercial tanks ranging from 1 gallon to 600 gallons, and retail systems greater than 4,000 gallons.</p>
    </div>
    <div class="info-grid stagger-children" style="margin-top:40px">
      <div class="info-card">
        <h3>Retail</h3>
        <p>4,000+ sq ft retail fish store. CAD floor and filtration design including tank dimensions and layout, lighting, dry-good inventory and placement.</p>
      </div>
      <div class="info-card">
        <h3>Residential</h3>
        <p>Fish room set-up, stocking, and ongoing maintenance for 6 display tanks and a 20-tank freshwater designer shrimp breeding rack — approximately 600 gallons in total.</p>
      </div>
      <div class="info-card">
        <h3>Office &amp; Commercial</h3>
        <p>Custom aquarium installations and ongoing weekly or monthly maintenance service for businesses and offices throughout the South Bay.</p>
      </div>
      <div class="info-card">
        <h3>Start a Project</h3>
        <p>Interested in a custom setup? We can design, install, and maintain tanks of any size. Call us to discuss your vision.</p>
        <p style="margin-top:10px"><a href="tel:4082178069" style="color:var(--cyan);font-weight:700">408.217.8069</a></p>
      </div>
    </div>
  </div>
</section>
`) });

// ── DISTRIBUTORS ──────────────────────────────────────────────────────────────
pages.push({ file: 'distributors.html', content: page('Distributors', 'distributors.html', `
${pageHero('Distributors', 'Wholesale pricing on equipment, livestock, food &amp; water needs.')}
${wave}
<section class="page-section">
  <div class="container">
    <div class="fade-in" style="max-width:800px;margin:0 auto">
      <div class="section-label">Trade Pricing</div>
      <h2 class="section-title">Distributor Access</h2>
      <div class="content-card" style="margin-top:32px">
        <p>We can provide most equipment, livestock, food, and water needs at a discount to our customers
           compared to other standard retailers.</p>
        <p>If you're a store owner, hobbyist club, or have special volume needs, reach out to discuss pricing and availability.</p>
      </div>
      <div class="info-grid fade-in" style="margin-top:32px">
        <div class="info-card">
          <h3>Get in Touch</h3>
          <p><a href="tel:4082178069">408.217.8069</a></p>
        </div>
        <div class="info-card">
          <h3>Email Us</h3>
          <p><a href="mailto:clearwateraquariumca@gmail.com">clearwateraquariumca@gmail.com</a></p>
        </div>
      </div>
    </div>
  </div>
</section>
`) });

// ── CORAL ─────────────────────────────────────────────────────────────────────
pages.push({ file: 'coral.html', content: page('Coral', 'coral.html', `
${pageHero('Coral', 'Over 125 sq ft of coral flats. WYSIWYG items are the exact specimen pictured.')}
${wave}
<section class="page-section">
  <div class="container">
    <div class="fade-in">
      <div class="section-label">Live Coral</div>
      <h2 class="section-title">Our Coral Selection</h2>
      <p class="section-sub">Items marked WYSIWYG will be the exact item pictured. We ship within the contiguous US.</p>
    </div>
    <div class="info-grid stagger-children" style="margin-top:40px">
      <a href="soft.html" class="info-card" style="text-decoration:none;cursor:pointer;transition:transform 0.2s,box-shadow 0.2s" onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='0 12px 32px rgba(0,180,216,0.2)'" onmouseout="this.style.transform='';this.style.boxShadow=''">
        <h3>Soft Coral</h3>
        <p>Leathers, zoanthids, mushrooms, and more. Beginner-friendly and stunning in any reef tank.</p>
      </a>
      <a href="lps.html" class="info-card" style="text-decoration:none;cursor:pointer;transition:transform 0.2s,box-shadow 0.2s" onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='0 12px 32px rgba(0,180,216,0.2)'" onmouseout="this.style.transform='';this.style.boxShadow=''">
        <h3>Large Polyp Stony (LPS)</h3>
        <p>Hammers, torches, elegances, brains, and more. Bold colors and dramatic movement.</p>
      </a>
      <a href="sps.html" class="info-card" style="text-decoration:none;cursor:pointer;transition:transform 0.2s,box-shadow 0.2s" onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='0 12px 32px rgba(0,180,216,0.2)'" onmouseout="this.style.transform='';this.style.boxShadow=''">
        <h3>Small Polyp Stony (SPS)</h3>
        <p>Acropora, montipora, stylocoeniella, and more. For the advanced reef keeper.</p>
      </a>
      <a href="anemone.html" class="info-card" style="text-decoration:none;cursor:pointer;transition:transform 0.2s,box-shadow 0.2s" onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='0 12px 32px rgba(0,180,216,0.2)'" onmouseout="this.style.transform='';this.style.boxShadow=''">
        <h3>Anemones</h3>
        <p>BTAs, LTAs, carpet anemones and more. Perfect hosts for clownfish.</p>
      </a>
    </div>
    <div style="margin-top:48px">
      ${saltwaterNotice.replace('<section style="padding:0 24px 80px;max-width:1200px;margin:0 auto;">','<div>').replace('</section>','</div>')}
    </div>
  </div>
</section>
`) });

// ── DRY GOODS ─────────────────────────────────────────────────────────────────
pages.push({ file: 'drygoods.html', content: page('Dry Goods', 'drygoods.html', `
${pageHero('Dry Goods', 'Brand-name equipment, food, chemicals, and supplies for every tank.')}
${wave}
<section class="page-section">
  <div class="container">
    <div class="fade-in">
      <div class="section-label">Equipment &amp; Supplies</div>
      <h2 class="section-title">Dry Goods</h2>
      <p class="section-sub">We carry only the items we believe in. We'll special order pretty much any brand-name dry good. Call or visit for current stock and pricing.</p>
    </div>
    <div class="info-grid stagger-children" style="margin-top:40px">
      <div class="info-card"><h3>Lighting</h3><p>LED and T5 fixtures for freshwater plants, FOWLR, and full reef systems.</p></div>
      <div class="info-card"><h3>Filtration</h3><p>Canister filters, sumps, protein skimmers, media reactors, and more.</p></div>
      <div class="info-card"><h3>Chemicals &amp; Testing</h3><p>Salt mixes, additives, buffers, and test kits from trusted brands.</p></div>
      <div class="info-card"><h3>Food</h3><p>Frozen, freeze-dried, and dry foods for freshwater and saltwater livestock.</p></div>
      <div class="info-card"><h3>Hardscape</h3><p>Live rock, dry rock, substrate, sand, and aquascaping materials.</p></div>
      <div class="info-card"><h3>Special Orders</h3><p>Don't see what you need? We'll order it. <a href="tel:4082178069">408.217.8069</a></p></div>
    </div>
  </div>
</section>
`) });

// ── BLOG ──────────────────────────────────────────────────────────────────────
pages.push({ file: 'blog.html', content: page('Blog', 'blog.html', `
${pageHero('Blog', 'Tips, updates, and stories from the tank.')}
${wave}
<section class="page-section">
  <div class="container">
    <div class="fade-in" style="text-align:center;padding:60px 0">
      <div style="font-size:4rem;margin-bottom:24px"></div>
      <h2 class="section-title">Posts Coming Soon</h2>
      <p class="section-sub" style="margin:0 auto">Once posts are published, you'll see them here.<br>
         In the meantime, follow us on
         <a href="https://www.facebook.com/ClearWaterAquariumCA/" target="_blank" rel="noopener" style="color:var(--cyan)">Facebook</a>
         for weekly updates and photos.</p>
    </div>
  </div>
</section>
`) });

// ── ACRYLIC ───────────────────────────────────────────────────────────────────
pages.push({ file: 'acrylic.html', content: page('Clear Water Acrylic', 'acrylic.html', `
${pageHero('Clear Water Acrylic', 'Custom acrylic aquarium fabrication.')}
${wave}
<section class="page-section">
  <div class="container">
    <div class="fade-in" style="max-width:700px;margin:0 auto;text-align:center;padding:40px 0">
      <div class="section-label">Custom Tanks</div>
      <h2 class="section-title">Acrylic Aquariums</h2>
      <p style="color:var(--muted);line-height:1.8">We offer custom acrylic aquarium fabrication. Whether you need a
         specific size, shape, or configuration, we can help design and build the perfect tank for your space.</p>
      <a href="tel:4082178069" class="btn btn-primary" style="margin-top:28px">Call to Discuss</a>
    </div>
  </div>
</section>
`) });

// ── FRESHWATER CATEGORY PAGES ─────────────────────────────────────────────────
const freshwaterPages = [
  { file: 'freshwater-cichlids.html',     title: 'Cichlids',         emoji: '' },
  { file: 'freshwater-betta.html',         title: 'Bettas',           emoji: '' },
  { file: 'freshwater-goldfish.html',      title: 'Goldfish',         emoji: '' },
  { file: 'freshwater-angelfish.html',     title: 'Freshwater Angelfish', emoji: '' },
  { file: 'freshwater-barb-fish.html',     title: 'Barbs',            emoji: '' },
  { file: 'freshwater-livebearers-guppy-molly-platy.html', title: 'Livebearers', emoji: '' },
  { file: 'freshwater-catfish.html',       title: 'Catfish',          emoji: '' },
  { file: 'freshwater-corydora.html',      title: 'Corydoras',        emoji: '' },
  { file: 'freshwater-pleco.html',         title: 'Plecos',           emoji: '' },
  { file: 'freshwater-gobies.html',        title: 'Freshwater Gobies',emoji: '' },
  { file: 'freshwater-killifish.html',     title: 'Killifish',        emoji: '' },
  { file: 'freshwater-rainbowfish.html',   title: 'Rainbowfish',      emoji: '' },
  { file: 'freshwater-pufferfish.html',    title: 'Freshwater Pufferfish', emoji: '' },
  { file: 'freshwater-koi.html',           title: 'Koi',              emoji: '' },
  { file: 'freshwater-monster-fish.html',  title: 'Monster Fish',     emoji: '' },
  { file: 'freshwater-snails.html',        title: 'Freshwater Snails',emoji: '' },
  { file: 'misc-freshwater-algae-eaters.html', title: 'Algae Eaters', emoji: '' },
];

freshwaterPages.forEach(({ file, title, emoji }) => {
  const products = extractProducts(file);
  pages.push({ file, content: page(title, 'fresh-water-fish.html', `
${pageHero(`${title}`, 'All prices approximate — vary by size and sourcing cost.')}
${wave}
<section class="page-section">
  <div class="container">
    <div class="fade-in">
      <div class="section-label">Freshwater Fish</div>
      <h2 class="section-title">${title}</h2>
      <div class="price-note-bar">
        <strong>Note:</strong> Prices are approximate and vary based on size and current sourcing cost.
        Call <strong><a href="tel:4082178069" style="color:var(--gold)">408.217.8069</a></strong> for exact availability.
        New arrivals every Tuesday &amp; Wednesday.
      </div>
    </div>
    <div class="product-grid stagger-children">
      ${productGrid(products)}
    </div>
    <div style="margin-top:48px;text-align:center" class="fade-in">
      <a href="fresh-water-fish.html" class="btn btn-secondary">← Back to All Freshwater Fish</a>
    </div>
  </div>
</section>
`) });
});

// ── LPS CORAL PAGE ────────────────────────────────────────────────────────────
pages.push({ file: 'lps.html', content: page('Large Polyp Stony Coral', 'coral.html', `
${pageHero('Large Polyp Stony Coral', 'Hammers, torches, elegances, brains — bold colors and dramatic movement.')}
${wave}
<section class="page-section">
  <div class="container">
    <div class="fade-in">
      <div class="section-label">LPS Coral</div>
      <h2 class="section-title">Our LPS Selection</h2>
      <div class="price-note-bar">
        <strong>Inventory varies weekly</strong> with direct imports from Indonesia, Vietnam, and Tonga.
        Call <strong><a href="tel:4082178069" style="color:var(--gold)">408.217.8069</a></strong> for current availability and pricing.
      </div>
    </div>
    <div class="info-grid fade-in" style="margin-top:32px;margin-bottom:40px">
      <div class="info-card"><h3>Hammer Coral</h3><p>Euphyllia ancora — flowing tentacles with hammer-shaped tips. Available in gold, green, and purple.</p></div>
      <div class="info-card"><h3>Torch Coral</h3><p>Euphyllia glabrescens — long sweeping tentacles, excellent flow response. A centerpiece coral.</p></div>
      <div class="info-card"><h3>Elegance Coral</h3><p>Catalaphyllia jardinei — soft, pillowy look with striking color. Intermediate care level.</p></div>
      <div class="info-card"><h3>Brain Coral</h3><p>Trachyphyllia, Lobophyllia — beautiful patterns and color. Hardy and adaptable for most reef setups.</p></div>
      <div class="info-card"><h3>Chalice Coral</h3><p>Echinophyllia spp. — encrusting plating coral with vivid pigments. Highly sought-after in the hobby.</p></div>
      <div class="info-card"><h3>Favia / Favites</h3><p>Moon and star corals — robust, colorful, and great for beginners stepping into LPS.</p></div>
    </div>
    <div class="fade-in" style="text-align:center;padding:48px 0">
      <p style="color:var(--muted);margin-bottom:24px;font-size:1.05rem">
        We carry a rotating selection of LPS corals sourced directly from Tonga and Southeast Asia.<br>
        Stop in or call to see what's currently in our coral flats.
      </p>
      <a href="tel:4082178069" class="btn btn-primary" style="font-size:1.1rem;padding:14px 36px">📞 Call for Current Stock — 408.217.8069</a>
    </div>
  </div>
</section>
${saltwaterNotice}
<section class="page-section" style="padding-top:0">
  <div class="container">
    <div class="fade-in">
      <div class="section-label">Also Available</div>
      <h2 class="section-title">More Coral</h2>
    </div>
    <div class="info-grid stagger-children" style="margin-top:32px">
      <a href="soft.html" class="info-card" style="text-decoration:none;cursor:pointer;transition:transform 0.2s,box-shadow 0.2s" onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='0 12px 32px rgba(0,180,216,0.2)'" onmouseout="this.style.transform='';this.style.boxShadow=''">
        <h3>Soft Coral</h3><p>Zoanthids, mushrooms, leathers, and more.</p>
      </a>
      <a href="sps.html" class="info-card" style="text-decoration:none;cursor:pointer;transition:transform 0.2s,box-shadow 0.2s" onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='0 12px 32px rgba(0,180,216,0.2)'" onmouseout="this.style.transform='';this.style.boxShadow=''">
        <h3>SPS Coral</h3><p>Acropora, montipora, and more for advanced reefers.</p>
      </a>
      <a href="anemone.html" class="info-card" style="text-decoration:none;cursor:pointer;transition:transform 0.2s,box-shadow 0.2s" onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='0 12px 32px rgba(0,180,216,0.2)'" onmouseout="this.style.transform='';this.style.boxShadow=''">
        <h3>Anemones</h3><p>BTAs, LTAs, carpet anemones and more.</p>
      </a>
    </div>
  </div>
</section>
`) });

// ── SPS CORAL PAGE ────────────────────────────────────────────────────────────
pages.push({ file: 'sps.html', content: page('Small Polyp Stony Coral', 'coral.html', `
${pageHero('Small Polyp Stony Coral', 'Acropora, montipora, stylocoeniella — for the dedicated reef keeper.')}
${wave}
<section class="page-section">
  <div class="container">
    <div class="fade-in">
      <div class="section-label">SPS Coral</div>
      <h2 class="section-title">Our SPS Selection</h2>
      <div class="price-note-bar">
        <strong>Inventory varies weekly</strong> with direct imports from Indonesia, Vietnam, and Tonga.
        Call <strong><a href="tel:4082178069" style="color:var(--gold)">408.217.8069</a></strong> for current availability and pricing.
      </div>
    </div>
    <div class="info-grid fade-in" style="margin-top:32px;margin-bottom:40px">
      <div class="info-card"><h3>Acropora</h3><p>The pinnacle of reef keeping. Branching, plating, and table forms available in stunning colors.</p></div>
      <div class="info-card"><h3>Montipora</h3><p>Encrusting and plating varieties — more forgiving than Acropora, equally beautiful.</p></div>
      <div class="info-card"><h3>Seriatopora</h3><p>Bird's nest coral — delicate branching structure, fast growth, vivid pink and yellow.</p></div>
      <div class="info-card"><h3>Pocillopora</h3><p>Cauliflower coral — tight branching with fuzzy polyps. Hardy and great for SPS beginners.</p></div>
      <div class="info-card"><h3>Stylocoeniella</h3><p>Encrusting SPS with small but colorful polyps. Resilient and easy to place in high flow.</p></div>
      <div class="info-card"><h3>Turbinaria</h3><p>Scroll and cup corals — unusual forms that add architectural interest to any reef scape.</p></div>
    </div>
    <div class="fade-in" style="text-align:center;padding:48px 0">
      <p style="color:var(--muted);margin-bottom:24px;font-size:1.05rem">
        Our SPS selection is sourced directly from Indonesia and Tonga, rotating weekly.<br>
        Stop in or call us to find out what's available in the coral flats right now.
      </p>
      <a href="tel:4082178069" class="btn btn-primary" style="font-size:1.1rem;padding:14px 36px">📞 Call for Current Stock — 408.217.8069</a>
    </div>
  </div>
</section>
${saltwaterNotice}
<section class="page-section" style="padding-top:0">
  <div class="container">
    <div class="fade-in">
      <div class="section-label">Also Available</div>
      <h2 class="section-title">More Coral</h2>
    </div>
    <div class="info-grid stagger-children" style="margin-top:32px">
      <a href="soft.html" class="info-card" style="text-decoration:none;cursor:pointer;transition:transform 0.2s,box-shadow 0.2s" onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='0 12px 32px rgba(0,180,216,0.2)'" onmouseout="this.style.transform='';this.style.boxShadow=''">
        <h3>Soft Coral</h3><p>Zoanthids, mushrooms, leathers, and more.</p>
      </a>
      <a href="lps.html" class="info-card" style="text-decoration:none;cursor:pointer;transition:transform 0.2s,box-shadow 0.2s" onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='0 12px 32px rgba(0,180,216,0.2)'" onmouseout="this.style.transform='';this.style.boxShadow=''">
        <h3>LPS Coral</h3><p>Hammers, torches, elegances, brains, and more.</p>
      </a>
      <a href="anemone.html" class="info-card" style="text-decoration:none;cursor:pointer;transition:transform 0.2s,box-shadow 0.2s" onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='0 12px 32px rgba(0,180,216,0.2)'" onmouseout="this.style.transform='';this.style.boxShadow=''">
        <h3>Anemones</h3><p>BTAs, LTAs, carpet anemones and more.</p>
      </a>
    </div>
  </div>
</section>
`) });

// ── SALTWATER CATEGORY PAGES ──────────────────────────────────────────────────
const saltwaterPages = [
  { file: 'saltwater-angelfish.html',       title: 'Saltwater Angelfish',    emoji: '' },
  { file: 'saltwater-tangs.html',           title: 'Tangs',                  emoji: '' },
  { file: 'saltwater-wrasses.html',         title: 'Wrasses',                emoji: '' },
  { file: 'saltwater-hermit-crabs-snails.html', title: 'Hermit Crabs &amp; Snails', emoji: '' },
  { file: 'saltwater-gobies.html',          title: 'Saltwater Gobies',        emoji: '' },
  { file: 'saltwater-gobies-1.html',        title: 'Saltwater Gobies II',     emoji: '' },
  { file: 'saltwater-gobies-2.html',        title: 'Saltwater Gobies III',    emoji: '' },
  { file: 'anemone.html',                   title: 'Anemones',                emoji: '' },
  { file: 'soft.html',                      title: 'Soft Coral',              emoji: '' },
];

saltwaterPages.forEach(({ file, title, emoji }) => {
  const products = extractProducts(file);
  const hasProducts = products.length > 0;
  pages.push({ file, content: page(title, 'coral.html', `
${pageHero(`${title}`, 'Saltwater inventory changes weekly with direct imports.')}
${wave}
<section class="page-section">
  <div class="container">
    <div class="fade-in">
      <div class="section-label">Saltwater</div>
      <h2 class="section-title">${title}</h2>
      ${hasProducts ? `<div class="price-note-bar">
        <strong>Note:</strong> Saltwater inventory varies weekly. Call
        <strong><a href="tel:4082178069" style="color:var(--gold)">408.217.8069</a></strong> for current availability.
      </div>` : ''}
    </div>
    ${hasProducts
      ? `<div class="product-grid stagger-children">${productGrid(products)}</div>`
      : ''}
  </div>
</section>
${saltwaterNotice}
`) });
});

// ─── WRITE ALL PAGES ──────────────────────────────────────────────────────────
let count = 0;
pages.forEach(({ file, content }) => {
  fs.writeFileSync(path.join(DIR, file), content, 'utf8');
  console.log(`${file}`);
  count++;
});
console.log(`\nGenerated ${count} pages.`);
