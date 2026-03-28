// ── Auth ──────────────────────────────────────────────────────────────────────
const TOKEN_KEY = 'cwa_token';

function getToken() { return localStorage.getItem(TOKEN_KEY) || ''; }

function authHeaders() {
  return { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` };
}

async function apiFetch(path, options = {}) {
  return fetch(`/api${path}`, {
    ...options,
    headers: { ...authHeaders(), ...(options.headers || {}) }
  });
}

// Check auth on load
(async () => {
  const token = getToken();
  if (!token) { window.location.href = '/admin/'; return; }
  const res  = await fetch('/api/auth/check', { headers: { Authorization: `Bearer ${token}` } });
  const data = await res.json();
  if (!data.authenticated) { localStorage.removeItem(TOKEN_KEY); window.location.href = '/admin/'; }
})();

// ── Helpers ───────────────────────────────────────────────────────────────────
function toast(msg, type = 'success') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast show ${type}`;
  clearTimeout(el._t);
  el._t = setTimeout(() => el.className = 'toast', 3000);
}

function formatDate(str) {
  if (!str) return '';
  return new Date(str + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function tagClass(tag) {
  if (!tag) return '';
  const t = tag.toLowerCase();
  if (t.includes('salt')) return 'tag-sw';
  if (t.includes('plant')) return 'tag-plant';
  if (t.includes('coral')) return 'tag-coral';
  return '';
}

// ── Navigation ────────────────────────────────────────────────────────────────
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', e => {
    e.preventDefault();
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    item.classList.add('active');
    document.getElementById(`section-${item.dataset.section}`).classList.add('active');
    if (item.dataset.section === 'inventory' && !catalogLoaded) loadCatalog().then(updateMainCatCounts);
  });
});

document.getElementById('logout-btn').addEventListener('click', () => {
  localStorage.removeItem(TOKEN_KEY);
  window.location.href = '/admin/';
});

document.getElementById('regenerate-btn').addEventListener('click', () => {
  toast('To publish changes, redeploy from Netlify dashboard or run: netlify deploy --dir _deploy --prod', 'success');
});

// ════════════════════════════════════════════════════════════════════════════
// POSTS
// ════════════════════════════════════════════════════════════════════════════
let posts = [];

async function loadPosts() {
  const res = await apiFetch('/posts');
  posts = await res.json();
  renderPosts();
}

function renderPosts() {
  const list = document.getElementById('posts-list');
  if (!posts.length) {
    list.innerHTML = `<div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
      No posts yet. Create your first one!
    </div>`;
    return;
  }
  list.innerHTML = posts.map(p => `
    <div class="post-card">
      <div class="post-card-header">
        <div class="post-card-title">${p.title}</div>
        <div class="post-card-actions">
          <button class="btn-edit" onclick="editPost(${p.id})">Edit</button>
          <button class="btn-danger" onclick="deletePost(${p.id})">Delete</button>
        </div>
      </div>
      <div class="post-card-meta">
        <span class="post-date">${formatDate(p.date)}</span>
        <span class="post-tag-pill ${tagClass(p.tag)}">${p.tag || ''}</span>
      </div>
      <div class="post-card-content">${p.content}</div>
    </div>`).join('');
}

function openEditor(post = null) {
  document.getElementById('editor-title').textContent = post ? 'Edit Post' : 'New Post';
  document.getElementById('post-id').value = post ? post.id : '';
  document.getElementById('post-title').value = post ? post.title : '';
  document.getElementById('post-date').value = post ? post.date : new Date().toISOString().split('T')[0];
  document.getElementById('post-tag').value = post ? (post.tag || 'Freshwater') : 'Freshwater';
  document.getElementById('post-content').value = post ? post.content : '';
  document.getElementById('post-image-path').value = post ? (post.image || '') : '';
  const preview = document.getElementById('post-image-preview');
  const placeholder = document.getElementById('post-upload-placeholder');
  if (post && post.image) {
    preview.src = post.image.startsWith('http') || post.image.startsWith('/') ? post.image : '/' + post.image;
    preview.style.display = 'block';
    placeholder.style.display = 'none';
  } else {
    preview.style.display = 'none';
    placeholder.style.display = 'block';
  }
}

function closeEditor() {
  document.getElementById('post-form').reset();
  document.getElementById('post-image-preview').style.display = 'none';
  document.getElementById('post-upload-placeholder').style.display = 'block';
}

document.getElementById('new-post-btn').addEventListener('click', () => openEditor());
document.getElementById('editor-close').addEventListener('click', closeEditor);
document.getElementById('editor-cancel').addEventListener('click', closeEditor);

document.getElementById('post-form').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = document.getElementById('post-save-btn');
  btn.textContent = 'Saving...'; btn.disabled = true;

  const id   = document.getElementById('post-id').value;
  const data = {
    title:   document.getElementById('post-title').value,
    date:    document.getElementById('post-date').value,
    tag:     document.getElementById('post-tag').value,
    content: document.getElementById('post-content').value,
    image:   document.getElementById('post-image-path').value || null,
  };

  const res = await apiFetch(id ? `/posts/${id}` : '/posts', {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify(data)
  });

  btn.textContent = 'Save Post'; btn.disabled = false;

  if (res.ok) {
    const result = await res.json();
    if (id) {
      const idx = posts.findIndex(p => String(p.id) === String(id));
      if (idx !== -1) posts[idx] = { ...posts[idx], ...data, id: posts[idx].id };
    } else {
      posts.unshift(result.post);
    }
    renderPosts();
    closeEditor();
    toast(id ? 'Post updated!' : 'Post created!');
  } else {
    toast('Failed to save post', 'error');
  }
});

function editPost(id) {
  const post = posts.find(p => p.id === id);
  if (post) openEditor(post);
}

async function deletePost(id) {
  if (!confirm('Delete this post?')) return;
  const res = await apiFetch(`/posts/${id}`, { method: 'DELETE' });
  if (res.ok) {
    posts = posts.filter(p => p.id !== id);
    renderPosts();
    toast('Post deleted');
  }
  else {
    let errMsg = 'Failed to delete';
    try { const d = await res.json(); errMsg = d.error || errMsg; } catch {}
    toast(`${errMsg} (${res.status})`, 'error');
  }
}

// Post image upload
document.getElementById('post-upload-area').addEventListener('click', () =>
  document.getElementById('post-image-file').click()
);
document.getElementById('post-image-file').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  await uploadImage(file, 'post-image-path', 'post-image-preview', 'post-upload-placeholder');
});

// ════════════════════════════════════════════════════════════════════════════
// INVENTORY
// ════════════════════════════════════════════════════════════════════════════

const MAIN_CATEGORIES = {
  freshwater: {
    label: 'Freshwater Fish',
    icon: '🐟',
    subs: [
      ['freshwater-cichlids','Cichlids'],
      ['freshwater-betta','Bettas'],
      ['freshwater-goldfish','Goldfish'],
      ['freshwater-angelfish','Angelfish'],
      ['freshwater-barb-fish','Barbs'],
      ['freshwater-livebearers-guppy-molly-platy','Livebearers'],
      ['freshwater-catfish','Catfish'],
      ['freshwater-corydora','Corydoras'],
      ['freshwater-pleco','Plecos'],
      ['freshwater-gobies','Gobies'],
      ['freshwater-killifish','Killifish'],
      ['freshwater-rainbowfish','Rainbowfish'],
      ['freshwater-pufferfish','Pufferfish'],
      ['freshwater-koi','Koi'],
      ['freshwater-monster-fish','Monster Fish'],
      ['freshwater-snails','Snails'],
      ['misc-freshwater-algae-eaters','Algae Eaters'],
      ['copy-of-neocaridina','Neocaridina'],
    ]
  },
  saltwater: {
    label: 'Saltwater Fish',
    icon: '🌊',
    subs: [
      ['saltwater-angelfish','Angelfish'],
      ['saltwater-tangs','Tangs'],
      ['saltwater-wrasses','Wrasses'],
      ['saltwater-hermit-crabs-snails','Hermit Crabs & Snails'],
      ['saltwater-gobies','Gobies I'],
      ['saltwater-gobies-1','Gobies II'],
      ['saltwater-gobies-2','Gobies III'],
    ]
  },
  coral: {
    label: 'Coral',
    icon: '🪸',
    subs: [
      ['soft','Soft Coral'],
      ['anemone','Anemones'],
      ['coral','Coral'],
      ['copy-of-coral','Coral II'],
      ['copy-of-soft','Soft II'],
      ['copy-of-soft-1','Soft III'],
      ['copy-of-soft-2','Soft IV'],
      ['copy-of-sps','SPS'],
    ]
  },
  drygoods: {
    label: 'Dry Goods',
    icon: '📦',
    subs: [
      ['drygoods','Dry Goods']
    ]
  }
};

let catalog = {};
let catalogLoaded = false;
let currentMainCat = null;
let currentSubSlug = null;

// ── Load catalog ───────────────────────────────────────────────────────────
async function loadCatalog() {
  if (catalogLoaded) return;
  document.getElementById('products-grid').innerHTML = '<div class="loading">Loading catalog…</div>';

  // Step 1: always load the static catalog.json first (guaranteed to exist)
  try {
    const res = await fetch('/catalog.json');
    if (res.ok) catalog = await res.json();
  } catch {}

  // Step 2: if the API has admin edits (Blobs), prefer that instead
  try {
    const res = await apiFetch('/catalog');
    if (res.ok) {
      const data = await res.json();
      if (data && !data.error && Object.values(data).some(c => c?.products?.length > 0)) {
        catalog = data;
      }
    }
  } catch {}

  catalogLoaded = true;
  updateMainCatCounts();
}

function updateMainCatCounts() {
  for (const [key, cfg] of Object.entries(MAIN_CATEGORIES)) {
    const total = cfg.subs.reduce((n, [slug]) => n + (catalog[slug]?.products?.length || 0), 0);
    const el = document.getElementById(`count-${key}`);
    if (el) el.textContent = `${total} item${total !== 1 ? 's' : ''}`;
  }
}

// ── Main category tab selection ────────────────────────────────────────────
document.querySelectorAll('.main-cat-tab').forEach(btn => {
  btn.addEventListener('click', async () => {
    if (!catalogLoaded) await loadCatalog();
    selectMainCategory(btn.dataset.cat);
  });
});

function selectMainCategory(cat) {
  currentMainCat = cat;
  currentSubSlug = null;
  document.querySelectorAll('.main-cat-tab').forEach(b =>
    b.classList.toggle('active', b.dataset.cat === cat)
  );
  document.getElementById('add-product-btn').style.display = '';
  renderSubCatBar();
  renderInventoryProducts();
}

// ── Subcategory dropdown ───────────────────────────────────────────────────
function renderSubCatBar() {
  const bar  = document.getElementById('sub-cat-bar');
  const subs = MAIN_CATEGORIES[currentMainCat].subs;
  // Include all subcategories that exist in the catalog (even 0-product ones)
  const available = subs.filter(([slug]) => catalog.hasOwnProperty(slug));
  if (available.length <= 1) { bar.style.visibility = 'hidden'; return; }

  const total = available.reduce((n, [slug]) => n + (catalog[slug]?.products?.length || 0), 0);
  bar.style.visibility = 'visible';
  bar.innerHTML = `
    <label class="sub-cat-label">Sub-category</label>
    <select class="sub-cat-select" id="sub-cat-select">
      <option value="">All (${total} items)</option>
      ${available.map(([slug, label]) => {
        const cnt = catalog[slug]?.products?.length || 0;
        return `<option value="${slug}">${label} — ${cnt} item${cnt !== 1 ? 's' : ''}</option>`;
      }).join('')}
    </select>
  `;
  const sel = document.getElementById('sub-cat-select');
  sel.value = currentSubSlug || '';
  sel.addEventListener('change', () => {
    currentSubSlug = sel.value || null;
    renderInventoryProducts();
  });
}

function selectSubCat(val) {
  currentSubSlug = val || null;
  renderInventoryProducts();
}

// ── Product grid render ────────────────────────────────────────────────────
function renderInventoryProducts() {
  const grid = document.getElementById('products-grid');
  const subs = MAIN_CATEGORIES[currentMainCat].subs;

  const groups = currentSubSlug
    ? subs.filter(([s]) => s === currentSubSlug)
    : subs.filter(([slug]) => catalog.hasOwnProperty(slug));

  const totalProducts = groups.reduce((n, [slug]) => n + (catalog[slug]?.products?.length || 0), 0);
  if (totalProducts === 0) {
    const msg = currentSubSlug ? 'No products in this sub-category yet.' : 'No products in this category yet.';
    grid.innerHTML = `<div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
      ${msg}
    </div>`;
    return;
  }

  const nonEmpty = groups.filter(([s]) => (catalog[s]?.products?.length || 0) > 0);
  const showHeaders = !currentSubSlug && nonEmpty.length > 1;
  let html = '';
  for (const [slug, label] of nonEmpty) {
    const products = catalog[slug].products;
    if (showHeaders) {
      html += `<div class="product-group-header">
        <span class="product-group-label">${label}</span>
        <span class="product-group-line"></span>
        <span class="product-group-count">${products.length}</span>
      </div>`;
    }
    html += products.map((p, i) => buildProductCard(p, slug, i)).join('');
  }
  grid.innerHTML = html;
}

function buildProductCard(p, slug, idx) {
  const src = p.imgs?.[0]
    ? (p.imgs[0].startsWith('http') || p.imgs[0].startsWith('/') ? p.imgs[0] : '/' + p.imgs[0])
    : null;
  const priceStr = p.price != null ? '$' + parseFloat(p.price).toFixed(2) : 'Price varies';
  const imgHtml = src
    ? `<img class="product-card-img" src="${src}" alt="" loading="lazy" onerror="this.style.display='none'">`
    : `<div class="product-card-img-placeholder">🐟</div>`;

  return `
    <div class="product-card" id="pcard-${slug}-${idx}">
      <div class="admin-img-wrap" onclick="triggerImgReplace('${slug}',${idx})">
        ${imgHtml}
        <div class="img-replace-overlay">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
          Replace Image
        </div>
        <input type="file" id="imgfile-${slug}-${idx}" accept="image/*" style="display:none"
          onchange="handleImgReplace(event,'${slug}',${idx})">
      </div>
      <div class="product-card-body">
        <div class="product-card-name">${p.name}</div>
        <div class="price-row">
          <div class="price-display" id="pdisplay-${slug}-${idx}">
            <span>${priceStr}</span>
            <button class="btn-price-edit" onclick="event.stopPropagation();startPriceEdit('${slug}',${idx})" title="Edit price">✎</button>
          </div>
          <div class="price-edit-row" id="pedit-${slug}-${idx}" style="display:none">
            <input class="price-input" type="number" id="pinput-${slug}-${idx}"
              value="${p.price ?? ''}" step="0.01" min="0" placeholder="varies">
            <button class="btn-price-save" onclick="savePriceEdit('${slug}',${idx})">✓</button>
            <button class="btn-price-cancel" onclick="cancelPriceEdit('${slug}',${idx})">✕</button>
          </div>
        </div>
        <div class="admin-card-actions">
          <button class="btn-edit" onclick="openProductModal('${slug}',${idx})">Edit</button>
          <button class="btn-danger" onclick="confirmDelete('${slug}',${idx})">Delete</button>
        </div>
      </div>
    </div>`;
}

// ── Inline price editing ───────────────────────────────────────────────────
function startPriceEdit(slug, idx) {
  document.getElementById(`pdisplay-${slug}-${idx}`).style.display = 'none';
  const editRow = document.getElementById(`pedit-${slug}-${idx}`);
  editRow.style.display = 'flex';
  document.getElementById(`pinput-${slug}-${idx}`).focus();
}

function cancelPriceEdit(slug, idx) {
  document.getElementById(`pdisplay-${slug}-${idx}`).style.display = 'flex';
  document.getElementById(`pedit-${slug}-${idx}`).style.display = 'none';
}

async function savePriceEdit(slug, idx) {
  const input    = document.getElementById(`pinput-${slug}-${idx}`);
  const newPrice = input.value !== '' ? parseFloat(input.value) : null;
  const p        = catalog[slug].products[idx];
  const res = await apiFetch(`/catalog/${slug}/${idx}`, {
    method: 'PUT',
    body: JSON.stringify({ ...p, price: newPrice === null ? '' : newPrice })
  });
  if (res.ok) {
    catalog[slug].products[idx] = { ...p, price: newPrice };
    const displayEl = document.getElementById(`pdisplay-${slug}-${idx}`);
    displayEl.querySelector('span').textContent =
      newPrice != null ? '$' + newPrice.toFixed(2) : 'Price varies';
    cancelPriceEdit(slug, idx);
    updateMainCatCounts();
    toast('Price updated!');
  } else {
    toast('Failed to update price', 'error');
  }
}

// ── Image replacement ──────────────────────────────────────────────────────
function triggerImgReplace(slug, idx) {
  document.getElementById(`imgfile-${slug}-${idx}`).click();
}

async function handleImgReplace(event, slug, idx) {
  const file = event.target.files[0];
  if (!file) return;
  toast('Uploading image…');
  const reader = new FileReader();
  reader.onload = async ev => {
    const base64 = ev.target.result.split(',')[1];
    const uploadRes = await apiFetch('/upload', {
      method: 'POST',
      body: JSON.stringify({ imageData: base64, filename: file.name, contentType: file.type })
    });
    if (!uploadRes.ok) { toast('Upload failed', 'error'); return; }
    const { path } = await uploadRes.json();
    const p = catalog[slug].products[idx];
    const saveRes = await apiFetch(`/catalog/${slug}/${idx}`, {
      method: 'PUT',
      body: JSON.stringify({ ...p, imgs: [path] })
    });
    if (saveRes.ok) {
      catalog[slug].products[idx] = { ...p, imgs: [path] };
      const card = document.getElementById(`pcard-${slug}-${idx}`);
      if (card) {
        const tmp = document.createElement('div');
        tmp.innerHTML = buildProductCard(catalog[slug].products[idx], slug, idx);
        card.replaceWith(tmp.firstElementChild);
      }
      toast('Image updated!');
    } else {
      toast('Failed to save image', 'error');
    }
  };
  reader.readAsDataURL(file);
}

// ── Delete confirmation ────────────────────────────────────────────────────
let pendingDelete = null;

function confirmDelete(slug, idx) {
  const p = catalog[slug]?.products?.[idx];
  if (!p) return;
  pendingDelete = { slug, idx };
  document.getElementById('confirm-msg').innerHTML =
    `Are you sure you want to delete this product? This cannot be undone.
     <div class="confirm-product-name">"${p.name}"</div>`;
  document.getElementById('confirm-modal').style.display = 'flex';
}

document.getElementById('confirm-close').addEventListener('click', () => closeConfirm());
document.getElementById('confirm-cancel').addEventListener('click', () => closeConfirm());
document.getElementById('confirm-modal').addEventListener('click', e => { if (e.target === e.currentTarget) closeConfirm(); });

function closeConfirm() {
  document.getElementById('confirm-modal').style.display = 'none';
  pendingDelete = null;
}

document.getElementById('confirm-delete-btn').addEventListener('click', async () => {
  if (!pendingDelete) return;
  const { slug, idx } = pendingDelete;
  closeConfirm();
  const res = await apiFetch(`/catalog/${slug}/${idx}`, { method: 'DELETE' });
  if (res.ok) {
    catalog[slug].products.splice(idx, 1);
    updateMainCatCounts();
    renderSubCatBar();
    renderInventoryProducts();
    toast('Product deleted');
  } else {
    toast('Failed to delete product', 'error');
  }
});

// ── Product modal (add / edit) ─────────────────────────────────────────────
function openProductModal(slug = null, index = null) {
  const product = slug !== null && index !== null ? catalog[slug]?.products?.[index] : null;
  document.getElementById('modal-title').textContent = product ? 'Edit Product' : 'Add Product';
  document.getElementById('product-slug').value  = slug || '';
  document.getElementById('product-index').value = index !== null ? index : '';
  document.getElementById('product-name').value  = product?.name || '';
  document.getElementById('product-price').value = product?.price != null ? product.price : '';
  document.getElementById('product-image-path').value = product?.imgs?.[0] || '';

  // Sub-category dropdown — always shown when adding a new product
  const subcatRow = document.getElementById('product-subcat-row');
  if (!product && currentMainCat) {
    const subs   = MAIN_CATEGORIES[currentMainCat].subs.filter(([s]) => catalog.hasOwnProperty(s));
    const select = document.getElementById('product-subcat');
    select.innerHTML = subs.map(([s, label]) => {
      const cnt = catalog[s]?.products?.length || 0;
      return `<option value="${s}">${label} (${cnt} items)</option>`;
    }).join('');
    if (slug && select.querySelector(`option[value="${slug}"]`)) select.value = slug;
    document.getElementById('product-slug').value = select.value;
    select.onchange = () => { document.getElementById('product-slug').value = select.value; };
    subcatRow.style.display = '';
  } else {
    subcatRow.style.display = 'none';
  }

  const preview     = document.getElementById('product-image-preview');
  const placeholder = document.getElementById('product-upload-placeholder');
  if (product?.imgs?.[0]) {
    preview.src = product.imgs[0].startsWith('http') || product.imgs[0].startsWith('/') ? product.imgs[0] : '/' + product.imgs[0];
    preview.style.display = 'block'; placeholder.style.display = 'none';
  } else {
    preview.style.display = 'none'; placeholder.style.display = 'block';
  }
  document.getElementById('product-modal').style.display = 'flex';
}

function closeProductModal() {
  document.getElementById('product-modal').style.display = 'none';
  document.getElementById('product-form').reset();
  document.getElementById('product-image-preview').style.display = 'none';
  document.getElementById('product-upload-placeholder').style.display = 'block';
}

document.getElementById('modal-close').addEventListener('click', closeProductModal);
document.getElementById('modal-cancel').addEventListener('click', closeProductModal);
document.getElementById('product-modal').addEventListener('click', e => { if (e.target === e.currentTarget) closeProductModal(); });

document.getElementById('add-product-btn').addEventListener('click', () => {
  if (!currentMainCat) { toast('Select a category first', 'error'); return; }
  openProductModal(currentSubSlug, null);
});

document.getElementById('product-form').addEventListener('submit', async e => {
  e.preventDefault();
  const btn   = document.querySelector('#product-form .btn-primary');
  btn.textContent = 'Saving…'; btn.disabled = true;

  const slug    = document.getElementById('product-slug').value;
  const index   = document.getElementById('product-index').value;
  const imgPath = document.getElementById('product-image-path').value;
  const existingImgs = index !== '' ? (catalog[slug]?.products?.[parseInt(index)]?.imgs || []) : [];
  const data = {
    name:  document.getElementById('product-name').value,
    price: document.getElementById('product-price').value,
    imgs:  imgPath ? [imgPath] : existingImgs,
  };

  const res = await apiFetch(index !== '' ? `/catalog/${slug}/${index}` : `/catalog/${slug}`, {
    method: index !== '' ? 'PUT' : 'POST',
    body: JSON.stringify(data),
  });

  btn.textContent = 'Save Product'; btn.disabled = false;

  if (res.ok) {
    const price = data.price !== '' && data.price != null ? parseFloat(data.price) : null;
    const product = { name: data.name, price, imgs: data.imgs };
    if (index !== '') {
      catalog[slug].products[parseInt(index)] = { ...catalog[slug].products[parseInt(index)], ...product };
    } else {
      catalog[slug].products.push(product);
    }
    updateMainCatCounts();
    renderSubCatBar();
    renderInventoryProducts();
    closeProductModal();
    toast(index !== '' ? 'Product updated!' : 'Product added!');
  } else {
    let errMsg = 'Failed to save product';
    try { const d = await res.json(); errMsg = d.error || errMsg; } catch {}
    toast(`${errMsg} (${res.status})`, 'error');
  }
});

// Product image upload in modal
document.getElementById('product-upload-area').addEventListener('click', () =>
  document.getElementById('product-image-file').click()
);
document.getElementById('product-image-file').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  await uploadImage(file, 'product-image-path', 'product-image-preview', 'product-upload-placeholder');
});

// ── Shared image upload ───────────────────────────────────────────────────────
async function uploadImage(file, pathInputId, previewId, placeholderId) {
  toast('Uploading...');
  const reader = new FileReader();
  reader.onload = async ev => {
    const base64 = ev.target.result.split(',')[1];
    const res = await apiFetch('/upload', {
      method: 'POST',
      body: JSON.stringify({ imageData: base64, filename: file.name, contentType: file.type })
    });
    if (res.ok) {
      const { path } = await res.json();
      document.getElementById(pathInputId).value = path;
      const preview = document.getElementById(previewId);
      preview.src = path;
      preview.style.display = 'block';
      document.getElementById(placeholderId).style.display = 'none';
      toast('Image uploaded!');
    } else toast('Upload failed', 'error');
  };
  reader.readAsDataURL(file);
}

// ── Init ──────────────────────────────────────────────────────────────────────
loadPosts();
