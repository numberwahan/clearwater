const express  = require('express');
const fs       = require('fs');
const path     = require('path');
const crypto   = require('crypto');
const { exec } = require('child_process');

const app  = express();
const PORT = 3001;
const ROOT = path.join(__dirname, '..');

const ADMIN_USER = 'admin';
const ADMIN_PASS = 'clearwater2024';
const JWT_SECRET = 'cwa-jwt-secret-2024';

// ── JWT helpers ───────────────────────────────────────────────────────────────
function signToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body   = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 8 * 60 * 60 * 1000 })).toString('base64url');
  const sig    = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token) {
  if (!token) return null;
  try {
    const [header, body, sig] = token.split('.');
    const expected = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
    if (sig !== expected) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch { return null; }
}

function getToken(req) {
  const auth = req.headers['authorization'] || '';
  return auth.replace('Bearer ', '').trim();
}

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use('/admin', express.static(path.join(__dirname, 'public')));
app.use(express.static(ROOT));
app.use('/images', express.static(path.join(ROOT, 'images')));

function requireAuth(req, res, next) {
  if (verifyToken(getToken(req))) return next();
  res.status(401).json({ error: 'Unauthorized' });
}

// ── File helpers ──────────────────────────────────────────────────────────────
const readCatalog = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'catalog.json'), 'utf8'));
const writeCatalog = d => fs.writeFileSync(path.join(ROOT, 'catalog.json'), JSON.stringify(d, null, 2), 'utf8');
const readPosts = () => { const f = path.join(ROOT, 'posts.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : []; };
const writePosts = d => fs.writeFileSync(path.join(ROOT, 'posts.json'), JSON.stringify(d, null, 2), 'utf8');

// ── Auth routes ───────────────────────────────────────────────────────────────
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    res.json({ ok: true, token: signToken({ user: username }) });
  } else {
    res.status(401).json({ error: 'Invalid credentials' });
  }
});

app.get('/api/auth/check', (req, res) => {
  res.json({ authenticated: !!verifyToken(getToken(req)) });
});

app.post('/api/auth/logout', (req, res) => res.json({ ok: true }));

// ── Image upload (base64 JSON) ────────────────────────────────────────────────
app.post('/api/upload', requireAuth, (req, res) => {
  const { imageData, filename, contentType } = req.body;
  if (!imageData) return res.status(400).json({ error: 'No image data' });
  const ext      = (filename || 'img').split('.').pop().replace(/[^a-z]/gi, '') || 'jpg';
  const safeName = `upload_${Date.now()}.${ext}`;
  const dest     = path.join(ROOT, 'images', safeName);
  fs.writeFileSync(dest, Buffer.from(imageData, 'base64'));
  res.json({ path: `images/${safeName}` });
});

// ── Posts API ─────────────────────────────────────────────────────────────────
app.get('/api/posts', (req, res) => res.json(readPosts()));

app.post('/api/posts', requireAuth, (req, res) => {
  const posts = readPosts();
  const post  = { id: Date.now(), ...req.body, createdAt: new Date().toISOString() };
  posts.unshift(post);
  writePosts(posts);
  res.json({ ok: true, post });
});

app.put('/api/posts/:id', requireAuth, (req, res) => {
  const posts = readPosts();
  const id    = parseInt(req.params.id);
  const idx   = posts.findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  posts[idx] = { ...posts[idx], ...req.body, id };
  writePosts(posts);
  res.json({ ok: true, post: posts[idx] });
});

app.delete('/api/posts/:id', requireAuth, (req, res) => {
  const posts = readPosts();
  const id    = parseInt(req.params.id);
  const idx   = posts.findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  posts.splice(idx, 1);
  writePosts(posts);
  res.json({ ok: true });
});

// ── Catalog API ───────────────────────────────────────────────────────────────
app.get('/api/catalog', requireAuth, (req, res) => res.json(readCatalog()));

app.post('/api/catalog/:slug', requireAuth, (req, res) => {
  const catalog = readCatalog();
  if (!catalog[req.params.slug]) return res.status(404).json({ error: 'Category not found' });
  const { name, price, imgs } = req.body;
  catalog[req.params.slug].products.push({ name, price: price !== '' ? parseFloat(price) : null, imgs: imgs || [] });
  writeCatalog(catalog);
  res.json({ ok: true });
});

app.put('/api/catalog/:slug/:index', requireAuth, (req, res) => {
  const catalog = readCatalog();
  const { slug, index } = req.params;
  const idx = parseInt(index);
  const p   = catalog[slug]?.products?.[idx];
  if (!p) return res.status(404).json({ error: 'Not found' });
  catalog[slug].products[idx] = { ...p, ...req.body, price: req.body.price !== '' && req.body.price != null ? parseFloat(req.body.price) : null, imgs: req.body.imgs || p.imgs };
  writeCatalog(catalog);
  res.json({ ok: true });
});

app.delete('/api/catalog/:slug/:index', requireAuth, (req, res) => {
  const catalog = readCatalog();
  const { slug, index } = req.params;
  if (!catalog[slug]?.products?.[parseInt(index)]) return res.status(404).json({ error: 'Not found' });
  catalog[slug].products.splice(parseInt(index), 1);
  writeCatalog(catalog);
  res.json({ ok: true });
});

// ── Regenerate ────────────────────────────────────────────────────────────────
app.post('/api/regenerate', requireAuth, (req, res) => {
  exec('node generate.js && node generate-fw-hub.js', { cwd: ROOT }, (err, stdout, stderr) => {
    if (err) return res.status(500).json({ error: stderr || err.message });
    res.json({ ok: true, output: stdout });
  });
});

app.listen(PORT, () => {
  console.log(`\n🐟 Clear Water Admin → http://localhost:${PORT}`);
  console.log(`   Login: ${ADMIN_USER} / ${ADMIN_PASS}\n`);
});
