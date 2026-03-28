import { getStore } from '@netlify/blobs';
import { createHmac } from 'crypto';
import { readFileSync } from 'fs';

// new URL(..., import.meta.url) is recognised by esbuild and includes the files in the bundle
const STATIC_CATALOG = JSON.parse(readFileSync(new URL('./catalog.json', import.meta.url)));
const STATIC_POSTS   = JSON.parse(readFileSync(new URL('./posts.json', import.meta.url)));

// Declare the route this function handles
export const config = { path: '/api/*' };

const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'clearwater2024';
const JWT_SECRET = process.env.JWT_SECRET || 'cwa-jwt-secret-2024';

// ── JWT ───────────────────────────────────────────────────────────────────────
function signToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body   = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 8 * 60 * 60 * 1000 })).toString('base64url');
  const sig    = createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token) {
  if (!token) return null;
  try {
    const [header, body, sig] = token.split('.');
    const expected = createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
    if (sig !== expected) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch { return null; }
}

function getToken(req) {
  const auth = req.headers.get('authorization') || '';
  return auth.replace('Bearer ', '').trim();
}

// ── Response helpers ──────────────────────────────────────────────────────────
const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
};
function ok(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status, headers: { 'Content-Type': 'application/json', ...CORS },
  });
}
function err(msg, status = 400) {
  return new Response(JSON.stringify({ error: msg }), {
    status, headers: { 'Content-Type': 'application/json', ...CORS },
  });
}

// ── In-memory fallback ────────────────────────────────────────────────────────
let memCatalog = null;
let memPosts   = null;

// ── Blobs helpers ─────────────────────────────────────────────────────────────
async function blobGet(storeName, key) {
  try { return await getStore(storeName).get(key); } catch { return null; }
}
async function blobSet(storeName, key, value, opts) {
  try { await getStore(storeName).set(key, value, opts); } catch (e) { console.error('blobSet error', key, e.message); }
}

// ── Posts ─────────────────────────────────────────────────────────────────────
async function getPosts() {
  const raw = await blobGet('cwa-data', 'posts');
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) { memPosts = parsed; return parsed; }
    } catch {}
  }
  return memPosts || STATIC_POSTS;
}
async function savePosts(posts) {
  memPosts = posts;
  await blobSet('cwa-data', 'posts', JSON.stringify(posts));
}

// ── Catalog ───────────────────────────────────────────────────────────────────
async function getCatalog() {
  const raw = await blobGet('cwa-data', 'catalog');
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && Object.values(parsed).some(c => c?.products?.length > 0)) {
        memCatalog = parsed;
        return parsed;
      }
    } catch {}
  }
  return memCatalog || STATIC_CATALOG;
}
async function saveCatalog(catalog) {
  memCatalog = catalog;
  await blobSet('cwa-data', 'catalog', JSON.stringify(catalog));
}

// ── Handler ───────────────────────────────────────────────────────────────────
export default async function handler(req, context) {
  const method = req.method;

  if (method === 'OPTIONS') {
    return new Response('', { status: 204, headers: CORS });
  }

  const url   = new URL(req.url);
  const route = url.pathname.replace(/^\/api/, '');
  let body = {};
  try {
    if (method !== 'GET' && method !== 'HEAD' && method !== 'DELETE') {
      body = await req.json();
    }
  } catch {}

  // ── Auth ─────────────────────────────────────────────────────────────────────
  if (route === '/auth/login' && method === 'POST') {
    if (body.username === ADMIN_USER && body.password === ADMIN_PASS)
      return ok({ ok: true, token: signToken({ user: body.username }) });
    return err('Invalid credentials', 401);
  }
  if (route === '/auth/check')
    return ok({ authenticated: !!verifyToken(getToken(req)) });
  if (route === '/auth/logout' && method === 'POST')
    return ok({ ok: true });

  // ── Public read-only routes ───────────────────────────────────────────────────
  if (route === '/posts' && method === 'GET')
    return ok(await getPosts());
  if (route === '/catalog' && method === 'GET')
    return ok(await getCatalog());

  // ── Serve uploaded images (public) ───────────────────────────────────────────
  if (route.startsWith('/images/') && method === 'GET') {
    const name = route.replace('/images/', '');
    const raw  = await blobGet('cwa-images', name);
    if (!raw) return err('Not found', 404);
    try {
      const meta   = await getStore('cwa-images').getMetadata(name);
      const ct     = meta?.metadata?.contentType || 'image/jpeg';
      const binary = Buffer.from(raw, 'base64');
      return new Response(binary, {
        status: 200,
        headers: { 'Content-Type': ct, 'Cache-Control': 'public, max-age=31536000', ...CORS },
      });
    } catch { return err('Not found', 404); }
  }

  // ── Auth wall ────────────────────────────────────────────────────────────────
  if (!verifyToken(getToken(req))) return err('Unauthorized', 401);

  // ── Posts CRUD ───────────────────────────────────────────────────────────────
  if (route === '/posts' && method === 'POST') {
    const posts = await getPosts();
    const post  = { id: Date.now(), ...body, createdAt: new Date().toISOString() };
    posts.unshift(post);
    await savePosts(posts);
    return ok({ ok: true, post });
  }

  const postMatch = route.match(/^\/posts\/(\d+)$/);
  if (postMatch) {
    const id    = parseInt(postMatch[1]);
    const posts = await getPosts();
    const idx   = posts.findIndex(p => p.id === id);
    if (idx === -1) return err('Post not found', 404);
    if (method === 'PUT') {
      posts[idx] = { ...posts[idx], ...body, id };
      await savePosts(posts);
      return ok({ ok: true, post: posts[idx] });
    }
    if (method === 'DELETE') {
      posts.splice(idx, 1);
      await savePosts(posts);
      return ok({ ok: true });
    }
  }

  // ── Catalog CRUD ─────────────────────────────────────────────────────────────
  const catMatch = route.match(/^\/catalog\/([^/]+)(?:\/(\d+))?$/);
  if (catMatch) {
    const slug    = catMatch[1];
    const index   = catMatch[2] !== undefined ? parseInt(catMatch[2]) : null;
    const catalog = await getCatalog();
    if (!catalog[slug]) return err('Category not found', 404);

    if (method === 'POST' && index === null) {
      const { name, price, imgs } = body;
      catalog[slug].products.push({ name, price: price !== '' ? parseFloat(price) : null, imgs: imgs || [] });
      await saveCatalog(catalog);
      return ok({ ok: true });
    }
    if (method === 'PUT' && index !== null) {
      const p = catalog[slug].products[index];
      if (!p) return err('Product not found', 404);
      catalog[slug].products[index] = {
        ...p, ...body,
        price: body.price !== '' && body.price != null ? parseFloat(body.price) : null,
        imgs: body.imgs || p.imgs,
      };
      await saveCatalog(catalog);
      return ok({ ok: true });
    }
    if (method === 'DELETE' && index !== null) {
      if (!catalog[slug].products[index]) return err('Product not found', 404);
      catalog[slug].products.splice(index, 1);
      await saveCatalog(catalog);
      return ok({ ok: true });
    }
  }

  // ── Image upload ─────────────────────────────────────────────────────────────
  if (route === '/upload' && method === 'POST') {
    const { imageData, filename, contentType } = body;
    if (!imageData) return err('No image data');
    const safeName = `upload_${Date.now()}_${(filename || 'image').replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    await blobSet('cwa-images', safeName, imageData, { metadata: { contentType: contentType || 'image/jpeg' } });
    return ok({ path: `/api/images/${safeName}` });
  }

  return err('Not found', 404);
}
