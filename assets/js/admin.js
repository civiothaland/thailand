/* CiViO Staff Portal v4 */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const cfg = window.CIVIO_SUPABASE_CONFIG || {};
  const FALLBACK_IMG = 'assets/images/farm-greenhouse.webp';
  const MAX_UPLOAD = 8 * 1024 * 1024;
  const IDLE_LIMIT = 60 * 60 * 1000;
  const STEPS = ['info', 'body', 'photos', 'preview'];
  const CAT = { activity: 'กิจกรรม', news: 'ข่าวสาร', article: 'บทความ' };
  const SUB = { award: 'รางวัล', expo: 'งานแสดง', course: 'คอร์สเรียนรู้และฝึกอบรมปลูกผัก', school: 'โรงเรียน', visit: 'เยี่ยมชม', customer: 'ลูกค้า', community: 'ชุมชน' };
  const VIEW_TITLE = { all: 'เนื้อหาทั้งหมด', activity: 'กิจกรรม', news: 'ข่าวสาร', article: 'บทความ' };
  const DEFAULT_HEADING = { activity: 'เกี่ยวกับกิจกรรมนี้', news: 'รายละเอียดข่าว', article: 'เนื้อหาบทความ' };
  const DEFAULT_HL = { activity: 'ประเด็นสำคัญจากกิจกรรม', news: 'ประเด็นสำคัญ', article: 'ประเด็นสำคัญ' };

  let client = null, posts = [], loadState = 'loading', loadErr = '';
  let filter = { cat: 'all', sub: '', q: '', sort: 'new' };
  let editing = null, mode = 'structured', step = 'info', dirty = false, saving = false;
  let cover = { url: '', file: null, blob: '' };
  let gallery = [], highlights = [], hlTitle = '', lockMissing = false;
  let failCount = 0, lockUntil = 0, lastActive = Date.now();

  /* ---------- helpers ---------- */
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const show = (el, on) => { if (el) el.hidden = !on; };
  const label = p => p.category === 'activity' ? (SUB[p.subcategory] || 'กิจกรรม') : (CAT[p.category] || p.category);
  const icon = id => `<svg class="ic"><use href="#i-${id}"/></svg>`;
  const fmtDate = d => {
    if (!d) return 'ไม่ระบุวันที่';
    const x = new Date(`${d}T00:00:00`);
    return isNaN(x) ? d : x.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  function safeImg(v) {
    if (!v) return FALLBACK_IMG;
    const raw = String(v).trim();
    if (/^blob:/.test(raw)) return raw;
    if (/^assets\/[\w./%-]+$/i.test(raw)) return raw;
    try { const u = new URL(raw, document.baseURI); return /^https?:$/.test(u.protocol) ? u.href : FALLBACK_IMG; }
    catch { return FALLBACK_IMG; }
  }
  function toast(text, bad = false) {
    const t = document.createElement('div');
    t.className = 'toast' + (bad ? ' err' : '');
    t.innerHTML = icon(bad ? 'alert' : 'check') + `<span>${esc(text)}</span>`;
    $('toastHost').appendChild(t);
    setTimeout(() => t.remove(), bad ? 6500 : 3800);
  }
  function msg(id, text, ok = false) { const e = $(id); if (e) { e.textContent = text; e.classList.toggle('success', ok); } }
  function friendly(err) {
    const m = String(err?.message || err || '');
    const code = String(err?.code || '');
    if (code === '23505' || /duplicate key/i.test(m)) return 'มีหัวข้อนี้ในหมวดเดียวกันอยู่แล้ว กรุณาเปลี่ยนชื่อหัวข้อเล็กน้อย';
    if (code === '42501' || /row-level security|permission denied|not allowed/i.test(m)) return 'บัญชีนี้ไม่มีสิทธิ์แก้ไขข้อมูล (อนุญาตเฉพาะ 2 บัญชีของบริษัท)';
    if (code === 'PGRST116') return 'บันทึกไม่สำเร็จ: ไม่พบรายการหรือไม่มีสิทธิ์แก้ไข';
    if (/jwt|expired|401/i.test(m)) return 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่';
    if (/failed to fetch|network|load failed/i.test(m)) return 'เชื่อมต่ออินเทอร์เน็ตไม่ได้ กรุณาตรวจสอบสัญญาณแล้วลองใหม่';
    return m || 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง';
  }
  function confirmDialog(title, text, yes = 'ยืนยัน') {
    return new Promise(resolve => {
      $('confirmTitle').textContent = title; $('confirmText').textContent = text; $('confirmYes').textContent = yes;
      show($('confirmModal'), true); $('confirmNo').focus();
      const done = v => { show($('confirmModal'), false); $('confirmYes').onclick = $('confirmNo').onclick = null; resolve(v); };
      $('confirmYes').onclick = () => done(true); $('confirmNo').onclick = () => done(false);
    });
  }
  const markDirty = () => { if (!dirty) { dirty = true; show($('dirtyChip'), true); } };

  /* ---------- list ---------- */
  function counts() {
    const c = { all: posts.length, activity: 0, news: 0, article: 0 };
    posts.forEach(p => { if (c[p.category] !== undefined) c[p.category]++; });
    return c;
  }
  function renderList() {
    const c = counts();
    $('countAll').textContent = c.all; $('countActivity').textContent = c.activity; $('countNews').textContent = c.news; $('countArticle').textContent = c.article;
    $('navAll').textContent = c.all; $('navActivity').textContent = c.activity; $('navNews').textContent = c.news; $('navArticle').textContent = c.article;
    $('viewTitle').textContent = VIEW_TITLE[filter.cat];
    document.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('is-active', b.dataset.nav === filter.cat));
    document.querySelectorAll('[data-stat]').forEach(b => b.classList.toggle('is-active', b.dataset.stat === filter.cat));

    // sub-category chips (activities only)
    const chips = $('subChips');
    if (filter.cat === 'activity') {
      const subs = posts.filter(p => p.category === 'activity');
      const n = k => subs.filter(p => (p.subcategory || '') === k).length;
      chips.innerHTML = `<button type="button" class="chip${filter.sub === '' ? ' is-active' : ''}" data-sub="">ทั้งหมด ${subs.length}</button>` +
        Object.entries(SUB).map(([k, v]) => `<button type="button" class="chip${filter.sub === k ? ' is-active' : ''}" data-sub="${k}">${esc(v.length > 16 ? 'คอร์สปลูกผัก' : v)} ${n(k)}</button>`).join('');
      show(chips, true);
    } else show(chips, false);

    if (loadState === 'loading') { $('postsList').innerHTML = '<div class="skeleton"></div>'.repeat(6); $('listCount').textContent = 'กำลังโหลด…'; return; }
    if (loadState === 'error') {
      $('postsList').innerHTML = `<div class="empty">${icon('alert')}<b>โหลดข้อมูลไม่สำเร็จ</b><span id="loadErrText"></span><button class="btn btn-primary" type="button" id="retryLoad">ลองอีกครั้ง</button></div>`;
      $('loadErrText').textContent = loadErr; $('listCount').textContent = ''; return;
    }
    const q = filter.q.toLocaleLowerCase('th-TH');
    let rows = posts.filter(p => (filter.cat === 'all' || p.category === filter.cat) &&
      (filter.cat !== 'activity' || filter.sub === '' || (p.subcategory || '') === filter.sub) &&
      (!q || `${p.title} ${p.summary || ''} ${label(p)}`.toLocaleLowerCase('th-TH').includes(q)));
    const dv = p => p.event_date || '';
    rows.sort(filter.sort === 'title' ? (a, b) => a.title.localeCompare(b.title, 'th')
      : filter.sort === 'old' ? (a, b) => dv(a).localeCompare(dv(b)) : (a, b) => dv(b).localeCompare(dv(a)));
    $('listCount').textContent = `${rows.length} รายการ`;
    $('postsList').innerHTML = rows.length ? rows.map(p => `
      <article class="card">
        <div class="card-img"><img src="${esc(safeImg(p.cover_image))}" alt="" loading="lazy" decoding="async"><span class="badge badge-${esc(p.category)}">${esc(label(p))}</span></div>
        <div class="card-body">
          <div class="card-meta"><span>${esc(fmtDate(p.event_date))}</span><span>${esc(CAT[p.category] || '')}</span></div>
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.summary || 'ยังไม่มีคำอธิบายสั้น')}</p>
        </div>
        <div class="card-actions">
          <button type="button" class="btn btn-soft btn-sm" data-edit="${esc(p.id)}">${icon('edit')}แก้ไข</button>
          <a class="btn btn-ghost btn-sm view" href="activity-detail.html?id=${encodeURIComponent(p.id)}" target="_blank" rel="noopener" title="ดูบนเว็บไซต์" aria-label="ดูบนเว็บไซต์">${icon('ext')}<span>ดูบนเว็บ</span></a>
          <button type="button" class="btn btn-sm del" data-delete="${esc(p.id)}" title="ลบ" aria-label="ลบ">${icon('trash')}<span>ลบ</span></button>
        </div>
      </article>`).join('')
      : `<div class="empty">${icon('img')}<b>${q ? 'ไม่พบเนื้อหาที่ตรงกับคำค้นหา' : 'ยังไม่มีเนื้อหาในหมวดนี้'}</b><span>${q ? 'ลองเปลี่ยนคำค้นหา' : 'กดปุ่ม “เพิ่มเนื้อหาใหม่” เพื่อเริ่มต้น'}</span></div>`;
  }
  async function loadPosts() {
    loadState = 'loading'; renderList();
    const { data, error } = await client.from('posts')
      .select('id,title,category,subcategory,summary,content,cover_image,event_date')
      .order('event_date', { ascending: false, nullsFirst: false });
    if (error) { loadState = 'error'; loadErr = friendly(error); renderList(); throw error; }
    posts = data || []; loadState = 'ok'; renderList();
  }

  /* ---------- content <-> structured fields ---------- */
  const clean = (html, preview = false) => DOMPurify.sanitize(html || '', preview
    ? { USE_PROFILES: { html: true }, ALLOWED_URI_REGEXP: /^(?:(?:https?|blob):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i }
    : { USE_PROFILES: { html: true } });
  function parseContent(raw) {
    const html = clean(raw);
    if (/nx-/.test(html)) return { mode: 'legacy', html };
    const doc = new DOMParser().parseFromString(`<div id="r">${html}</div>`, 'text/html');
    let root = doc.getElementById('r');
    const wrap = root.querySelector(':scope > .ad-text');
    if (wrap && root.children.length === 1 && !root.textContent.replace(wrap.textContent, '').trim()) root = wrap;
    const out = { mode: 'structured', heading: '', paras: [], images: [], hlTitle: '', hl: [] };
    for (const n of root.childNodes) if (n.nodeType === 3 && n.textContent.trim()) return { mode: 'legacy', html };
    for (const el of root.children) {
      const t = el.tagName, tx = el.textContent.trim();
      if (t === 'H2') { if (!out.heading && !out.paras.length) out.heading = tx; else out.paras.push('## ' + tx); }
      else if (t === 'H3') out.paras.push('## ' + tx);
      else if (t === 'P') {
        if ([...el.children].some(c => c.tagName !== 'BR')) return { mode: 'legacy', html };
        const c = el.cloneNode(true); c.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
        if (c.textContent.trim()) out.paras.push(c.textContent.trim());
      } else if (el.matches('.ad-gallery,.civio-content-gallery')) {
        el.querySelectorAll('img').forEach(img => {
          const url = img.getAttribute('src'); if (!url) return;
          const cap = img.closest('figure')?.querySelector('figcaption')?.textContent.trim();
          out.images.push({ url, alt: img.getAttribute('alt') || cap || '' });
        });
      } else if (el.matches('.ad-highlight-panel')) {
        out.hlTitle = el.querySelector('h3')?.textContent.trim() || '';
        out.hl = [...el.querySelectorAll('li')].map(li => li.textContent.trim()).filter(Boolean);
      } else return { mode: 'legacy', html };
    }
    return out;
  }
  const galleryHtml = (preview = false) => {
    const rows = gallery.filter(g => (preview ? (g.blob || g.url) : g.url));
    if (!rows.length) return '';
    return `<div class="ad-gallery">${rows.map((g, i) => `<figure><img src="${esc(preview ? (g.blob || g.url) : g.url)}" alt="${esc(g.alt || `รูปประกอบ ${i + 1}`)}" loading="lazy" decoding="async"></figure>`).join('')}</div>`;
  };
  function composeContent(preview = false) {
    const cat = $('postCategory').value;
    if (mode === 'legacy') return clean(`${$('postContent').innerHTML.trim()}${galleryHtml(preview)}`, preview);
    const heading = $('postHeading').value.trim() || DEFAULT_HEADING[cat];
    const body = $('postBody').value.replace(/\r/g, '').split(/\n\s*\n/).map(s => s.trim()).filter(Boolean).map(block =>
      /^##\s+/.test(block) && !block.includes('\n') ? `<h3>${esc(block.replace(/^##\s+/, ''))}</h3>` : `<p>${esc(block).replace(/\n/g, '<br>')}</p>`).join('');
    const hl = highlights.map(s => s.trim()).filter(Boolean);
    const panel = hl.length ? `<section class="ad-highlight-panel"><h3>${esc(hlTitle || DEFAULT_HL[cat])}</h3><ul class="ad-highlight-list">${hl.map(s => `<li>${esc(s)}</li>`).join('')}</ul></section>` : '';
    return clean(`<div class="ad-text"><h2>${esc(heading)}</h2>${body}${galleryHtml(preview)}${panel}</div>`, preview);
  }

  /* ---------- images ---------- */
  async function prepareImage(file) {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) throw new Error(`ไฟล์ ${file.name} ไม่ใช่รูป JPG / PNG / WEBP / GIF`);
    if (file.size > 25 * 1024 * 1024) throw new Error(`รูป ${file.name} ใหญ่เกิน 25 MB`);
    if (file.type !== 'image/gif') {
      try {
        const bmp = await createImageBitmap(file);
        const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
        if (scale < 1 || file.size > 1.5 * 1024 * 1024) {
          const cv = document.createElement('canvas');
          cv.width = Math.round(bmp.width * scale); cv.height = Math.round(bmp.height * scale);
          cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height); bmp.close?.();
          const blob = await new Promise(r => cv.toBlob(r, 'image/webp', 0.86));
          if (blob && blob.type === 'image/webp' && (blob.size < file.size || scale < 1))
            return new File([blob], file.name.replace(/\.\w+$/, '') + '.webp', { type: 'image/webp' });
        } else bmp.close?.();
      } catch { /* fall back to original */ }
    }
    if (file.size > MAX_UPLOAD) throw new Error(`รูป ${file.name} ใหญ่เกิน 8 MB และย่อให้อัตโนมัติไม่ได้ กรุณาใช้รูปที่เล็กลง`);
    return file;
  }
  async function uploadImage(file, folder) {
    const f = await prepareImage(file);
    const ext = (f.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`;
    const bucket = cfg.bucket || 'images';
    for (let i = 0; i < 2; i++) {
      const { error } = await client.storage.from(bucket).upload(path, f, { contentType: f.type, upsert: false });
      if (!error) return client.storage.from(bucket).getPublicUrl(path).data.publicUrl;
      if (i === 1 || /row-level|permission|jwt/i.test(error.message)) throw error;
      await new Promise(r => setTimeout(r, 700));
    }
  }
  function setCoverFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { toast('กรุณาเลือกไฟล์รูปภาพ', true); return; }
    if (cover.blob) URL.revokeObjectURL(cover.blob);
    cover = { url: '', file, blob: URL.createObjectURL(file) };
    $('coverUrl').value = ''; renderCover(); markDirty();
  }
  function renderCover() {
    const src = cover.blob || cover.url;
    $('coverPreview').innerHTML = src ? `<img src="${esc(safeImg(src))}" alt="ตัวอย่างรูปหน้าปก">`
      : `<div class="cover-empty">${icon('img')}<span>ยังไม่มีรูปหน้าปก</span></div>`;
    show($('clearCoverBtn'), !!src);
  }
  function addGalleryFiles(files) {
    const list = [...files].filter(f => /^image\//.test(f.type));
    if (!list.length) { if (files.length) toast('เลือกได้เฉพาะไฟล์รูปภาพ', true); return; }
    list.forEach(file => gallery.push({ url: '', alt: '', file, blob: URL.createObjectURL(file) }));
    renderGallery(); markDirty();
  }
  function renderGallery() {
    $('galleryCount').textContent = gallery.length;
    $('galleryGrid').innerHTML = gallery.map((g, i) => `
      <article class="g-item">
        <div class="g-photo"><img src="${esc(safeImg(g.blob || g.url))}" alt="" loading="lazy"><span class="g-no">${String(i + 1).padStart(2, '0')}</span>${g.file ? '<span class="g-new">ใหม่</span>' : ''}</div>
        <div class="g-body">
          <input type="text" data-alt="${i}" maxlength="160" value="${esc(g.alt)}" placeholder="คำอธิบายรูป (ไม่บังคับ)">
          <div class="g-tools">
            <button type="button" data-g="up" data-i="${i}" ${i === 0 ? 'disabled' : ''} title="เลื่อนขึ้น">${icon('up')}</button>
            <button type="button" data-g="down" data-i="${i}" ${i === gallery.length - 1 ? 'disabled' : ''} title="เลื่อนลง">${icon('down')}</button>
            <button type="button" data-g="cover" data-i="${i}" title="ตั้งเป็นรูปหน้าปก">${icon('star')}</button>
            <button type="button" class="g-del" data-g="del" data-i="${i}" title="ลบรูปนี้">${icon('trash')}</button>
          </div>
        </div>
      </article>`).join('');
  }
  function renderHighlights() {
    $('highlightList').innerHTML = highlights.length ? highlights.map((h, i) => `
      <div class="hl-item"><span class="no">${i + 1}</span><input type="text" data-hl="${i}" maxlength="200" value="${esc(h)}" placeholder="เช่น ผ่านการตรวจรับรองมาตรฐาน…"><button type="button" data-hl-del="${i}" aria-label="ลบข้อนี้">${icon('x')}</button></div>`).join('')
      : '<div class="hl-empty">ยังไม่มีประเด็นสำคัญ กด “เพิ่มข้อ” เพื่อเพิ่ม</div>';
  }

  /* ---------- editor ---------- */
  function setStep(name) {
    step = name; if (!saving) msg('editorMessage', '');
    document.querySelectorAll('[data-step]').forEach(b => { const on = b.dataset.step === name; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on); });
    document.querySelectorAll('[data-panel]').forEach(p => show(p, p.dataset.panel === name));
    const i = STEPS.indexOf(name);
    show($('prevStepBtn'), i > 0); show($('nextStepBtn'), i < STEPS.length - 1);
    if (name === 'preview') renderPreview();
  }
  function categoryUI() {
    const cat = $('postCategory').value;
    show($('subcategoryWrap'), cat === 'activity');
    $('postHeading').placeholder = DEFAULT_HEADING[cat];
  }
  function setMode(m) { mode = m; show($('structuredBody'), m === 'structured'); show($('legacyBody'), m === 'legacy'); }
  function resetState() {
    editing = null; dirty = false; show($('dirtyChip'), false);
    gallery.forEach(g => g.blob && URL.revokeObjectURL(g.blob)); if (cover.blob) URL.revokeObjectURL(cover.blob);
    cover = { url: '', file: null, blob: '' }; gallery = []; highlights = []; hlTitle = '';
    $('postForm').reset(); $('postId').value = ''; $('postContent').innerHTML = ''; $('coverFile').value = ''; $('contentImages').value = '';
    $('summaryCount').textContent = '0'; msg('editorMessage', '');
    document.querySelectorAll('.is-bad').forEach(e => e.classList.remove('is-bad'));
    setMode('structured'); renderCover(); renderGallery(); renderHighlights(); categoryUI();
  }
  function openEditor(post) {
    resetState();
    if (post) {
      editing = post.id; $('postId').value = post.id;
      $('editorTitle').textContent = 'แก้ไขเนื้อหา'; $('editorKicker').textContent = 'EDIT CONTENT';
      $('savePostBtn').querySelector('span').textContent = 'บันทึกการแก้ไข';
      $('postCategory').value = post.category || 'activity'; $('postSubcategory').value = post.subcategory || '';
      $('postTitle').value = post.title || ''; $('postSummary').value = post.summary || ''; $('postDate').value = post.event_date || '';
      $('summaryCount').textContent = ($('postSummary').value).length;
      cover.url = post.cover_image || ''; renderCover(); $('coverUrl').value = /^https?:/.test(cover.url) ? cover.url : '';
      const p = parseContent(post.content);
      if (p.mode === 'legacy') { setMode('legacy'); $('postContent').innerHTML = p.html; }
      else {
        $('postHeading').value = p.heading; $('postBody').value = p.paras.join('\n\n');
        highlights = p.hl; hlTitle = p.hlTitle; gallery = p.images.map(i => ({ url: i.url, alt: i.alt }));
      }
    } else {
      $('editorTitle').textContent = 'เพิ่มเนื้อหาใหม่'; $('editorKicker').textContent = 'NEW CONTENT';
      $('savePostBtn').querySelector('span').textContent = 'บันทึกเนื้อหา';
      const d = new Date(); $('postDate').value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (filter.cat !== 'all') $('postCategory').value = filter.cat;
    }
    categoryUI(); renderGallery(); renderHighlights();
    show($('editorOverlay'), true); document.body.classList.add('lock'); setStep('info'); renderReady();
    dirty = false; show($('dirtyChip'), false);
    setTimeout(() => $('postTitle').focus(), 120);
  }
  async function closeEditor(force = false) {
    if ($('editorOverlay').hidden) return;
    if (!force && dirty && !(await confirmDialog('ปิดโดยไม่บันทึก?', 'มีการแก้ไขที่ยังไม่ได้บันทึก ถ้าปิดตอนนี้ข้อมูลที่กรอกจะหายไป', 'ปิดโดยไม่บันทึก'))) return;
    show($('editorOverlay'), false); document.body.classList.remove('lock'); resetState();
  }
  function renderPreview() {
    const cat = $('postCategory').value;
    let content = '';
    try { content = composeContent(true); } catch (e) { content = '<p>แสดงตัวอย่างไม่ได้</p>'; }
    const lbl = cat === 'activity' ? (SUB[$('postSubcategory').value] || 'กิจกรรม') : CAT[cat];
    const d = $('postDate').value; const dtxt = d ? new Date(d + 'T00:00:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    const img = safeImg(cover.blob || cover.url || $('coverUrl').value);
    const base = new URL('../', location.href).href;
    const css = ['style', 'effects', 'polish', 'refine', 'mobile', 'staff-link', 'supabase-public', 'activities-fit'].map(n => `<link rel="stylesheet" href="assets/css/${n}.css">`).join('');
    $('previewFrame').srcdoc = `<!doctype html><html lang="th"><head><meta charset="utf-8"><base href="${base}"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sarabun:wght@300;400;500;600;700;800&family=Manrope:wght@500;700&display=swap">${css}<style>.reveal{opacity:1!important;transform:none!important}</style></head><body class="page-activity"><main><section class="ad-hero"><div class="ad-hero-inner page-width"><span class="ad-chip">${esc(lbl)}</span><h1>${esc($('postTitle').value.trim() || 'หัวข้อเนื้อหา')}</h1><div class="ad-meta"><span>${dtxt ? '📅 ' + esc(dtxt) : ''}</span><span>CiViO Thailand</span></div></div></section><section class="ad-layout page-width"><article class="ad-main"><div class="ad-photo post-cover"><img alt="" src="${esc(img)}"></div><div class="ad-text post-content">${content || '<p>ยังไม่มีเนื้อหา</p>'}</div></article></section></main></body></html>`;
  }
  function renderReady() {
    const text = mode === 'legacy' ? $('postContent').textContent : $('postBody').value;
    const items = [['info', 'หัวข้อ', $('postTitle').value], ['info', 'คำอธิบายสั้น', $('postSummary').value], ['info', 'วันที่', $('postDate').value],
      ['body', 'เนื้อหา', text], ['photos', 'รูปหน้าปก', cover.blob || cover.url || $('coverUrl').value]];
    $('readyList').innerHTML = items.map(([s, name, v]) => {
      const ok = !!String(v || '').trim();
      return `<li><button type="button" class="${ok ? 'ok' : ''}" data-go="${s}">${icon(ok ? 'check' : 'alert')}${name}${ok ? '' : ' (ยังไม่ใส่)'}</button></li>`;
    }).join('');
  }
  function setView(v) {
    $('postsList').classList.toggle('rows', v === 'rows');
    document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('is-active', b.dataset.view === v));
    try { localStorage.setItem('civioView', v); } catch { /* private mode */ }
  }
  function initExtras() {
    let v = 'grid'; try { v = localStorage.getItem('civioView') || v; } catch { /* private mode */ }
    setView(v);
    document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
    $('helpBtn').addEventListener('click', () => { show($('helpModal'), true); $('helpClose').focus(); });
    $('helpClose').addEventListener('click', () => show($('helpModal'), false));
    $('helpModal').addEventListener('click', e => { if (e.target === $('helpModal')) show($('helpModal'), false); });
    ['input', 'change', 'click'].forEach(t => $('editorOverlay').addEventListener(t, () => setTimeout(renderReady, 0)));
    $('readyList').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) setStep(b.dataset.go); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') show($('helpModal'), false);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !$('editorOverlay').hidden) { e.preventDefault(); if ($('confirmModal').hidden) savePost(); }
    });
  }

  function validate() {
    const t = $('postTitle'); t.classList.remove('is-bad');
    if (!t.value.trim()) { t.classList.add('is-bad'); setStep('info'); t.focus(); throw new Error('กรุณากรอกหัวข้อเนื้อหา'); }
    const u = $('coverUrl').value.trim();
    if (u && !/^https?:\/\//i.test(u)) { setStep('photos'); $('coverUrl').focus(); throw new Error('ลิงก์รูปต้องขึ้นต้นด้วย https:// หรือ http://'); }
  }
  async function savePost(ev) {
    ev?.preventDefault(); if (saving) return;
    const btn = $('savePostBtn'); const was = !!editing;
    try {
      validate(); saving = true; btn.disabled = true;
      if (cover.file) { msg('editorMessage', 'กำลังอัปโหลดรูปหน้าปก…'); cover.url = await uploadImage(cover.file, 'posts/covers'); URL.revokeObjectURL(cover.blob); cover.file = null; cover.blob = ''; }
      else if ($('coverUrl').value.trim()) cover.url = $('coverUrl').value.trim();
      const pending = gallery.filter(g => g.file);
      for (let i = 0; i < pending.length; i++) {
        msg('editorMessage', `กำลังอัปโหลดรูปประกอบ ${i + 1}/${pending.length}…`);
        const g = pending[i]; g.url = await uploadImage(g.file, 'posts/gallery'); URL.revokeObjectURL(g.blob); g.file = null; g.blob = '';
      }
      renderGallery(); renderCover();
      msg('editorMessage', 'กำลังบันทึกข้อมูล…');
      const content = composeContent();
      if (/blob:/.test(content)) throw new Error('มีรูปที่ยังอัปโหลดไม่เสร็จ กรุณากดบันทึกอีกครั้ง');
      const cat = $('postCategory').value;
      const payload = { title: $('postTitle').value.trim(), category: cat, subcategory: cat === 'activity' ? ($('postSubcategory').value || null) : null,
        summary: $('postSummary').value.trim(), content, cover_image: cover.url || null, event_date: $('postDate').value || null };
      const r = editing ? await client.from('posts').update(payload).eq('id', editing).select('id').single() : await client.from('posts').insert(payload).select('id').single();
      if (r.error) throw r.error;
      dirty = false; await closeEditor(true);
      try { await loadPosts(); } catch (e) { /* list shows its own error */ }
      toast(was ? 'บันทึกการแก้ไขเรียบร้อยแล้ว' : 'เพิ่มเนื้อหาเรียบร้อยแล้ว');
    } catch (e) {
      console.error('CiViO save:', e); const m = friendly(e); msg('editorMessage', m); toast(m, true);
    } finally { saving = false; btn.disabled = false; }
  }
  async function deletePost(id) {
    const p = posts.find(x => String(x.id) === String(id)); if (!p) return;
    if (!(await confirmDialog('ลบเนื้อหานี้?', `“${p.title}” จะหายจากเว็บไซต์ทันทีและกู้คืนไม่ได้`, 'ลบเนื้อหา'))) return;
    const { error } = await client.from('posts').delete().eq('id', id);
    if (error) { toast(friendly(error), true); return; }
    posts = posts.filter(x => String(x.id) !== String(id)); renderList(); toast('ลบเนื้อหาเรียบร้อยแล้ว');
  }

  /* ---------- auth ---------- */
  async function isStaff(session) {
    const { data, error } = await client.rpc('is_civio_staff');
    if (!error) { lockMissing = false; return data === true; }
    if (/is_civio_staff|PGRST202|404|schema cache/i.test(`${error.code} ${error.message}`)) {
      lockMissing = true;
      const list = (cfg.allowedEmails || []).map(s => String(s).toLowerCase());
      return !list.length || list.includes(String(session.user?.email || '').toLowerCase());
    }
    throw error;
  }
  async function enterApp(session, note = '') {
    if (session) {
      try {
        if (!(await isStaff(session))) {
          await client.auth.signOut(); session = null;
          note = 'บัญชีนี้ไม่มีสิทธิ์ใช้งานหลังบ้าน (อนุญาตเฉพาะ 2 บัญชีของบริษัท)';
        }
      } catch (e) { await client.auth.signOut(); session = null; note = `ตรวจสอบสิทธิ์ไม่สำเร็จ: ${friendly(e)}`; }
    }
    show($('loginPanel'), !session); show($('appPanel'), !!session);
    if (session) {
      const email = session.user?.email || '';
      $('staffIdentity').textContent = email; $('staffName').textContent = email.split('@')[0] || 'เจ้าหน้าที่';
      $('avatar').textContent = (email[0] || 'C').toUpperCase(); show($('lockWarning'), lockMissing);
      msg('loginMessage', ''); try { await loadPosts(); } catch (e) { console.error(e); }
    } else { posts = []; await closeEditor(true); msg('loginMessage', note); $('loginPassword').value = ''; }
  }
  async function login(ev) {
    ev.preventDefault();
    const now = Date.now(); if (now < lockUntil) { msg('loginMessage', `ลองผิดหลายครั้ง กรุณารอ ${Math.ceil((lockUntil - now) / 1000)} วินาที`); return; }
    const email = $('loginEmail').value.trim(), pw = $('loginPassword').value;
    if (!email || !pw) { msg('loginMessage', 'กรุณากรอกอีเมลและรหัสผ่าน'); return; }
    $('loginBtn').disabled = true; msg('loginMessage', 'กำลังเข้าสู่ระบบ…', true);
    try {
      const { data, error } = await client.auth.signInWithPassword({ email, password: pw });
      if (error) {
        if (++failCount >= 5) { lockUntil = Date.now() + 30000; failCount = 0; }
        msg('loginMessage', /failed to fetch|network/i.test(error.message) ? friendly(error) : 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'); return;
      }
      failCount = 0; await enterApp(data.session);
    } finally { $('loginBtn').disabled = false; }
  }

  /* ---------- wiring ---------- */
  document.addEventListener('DOMContentLoaded', async () => {
    document.querySelectorAll('.js-year').forEach(e => e.textContent = new Date().getFullYear());
    const on = (id, ev, fn) => $(id).addEventListener(ev, fn);
    on('togglePw', 'click', () => { const i = $('loginPassword'); i.type = i.type === 'password' ? 'text' : 'password'; });
    if (!window.CIVIO_SUPABASE_READY) { show($('configNotice'), true); $('loginBtn').disabled = true; return; }
    try { client = window.getCivioSupabase(); } catch (e) { show($('configNotice'), true); msg('loginMessage', e.message); return; }

    on('loginForm', 'submit', login);
    on('logoutBtn', 'click', async () => { if (dirty && !(await confirmDialog('ออกจากระบบ?', 'มีการแก้ไขที่ยังไม่ได้บันทึก', 'ออกจากระบบ'))) return; await client.auth.signOut(); await enterApp(null); });
    on('newPostBtn', 'click', () => openEditor(null));
    on('cancelEditBtn', 'click', () => closeEditor()); on('editorBackdrop', 'click', () => closeEditor());
    on('postForm', 'submit', savePost);
    on('prevStepBtn', 'click', () => setStep(STEPS[Math.max(0, STEPS.indexOf(step) - 1)]));
    on('nextStepBtn', 'click', () => setStep(STEPS[Math.min(STEPS.length - 1, STEPS.indexOf(step) + 1)]));
    document.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => setStep(b.dataset.step)));
    on('postCategory', 'change', categoryUI);
    on('postSummary', 'input', () => $('summaryCount').textContent = $('postSummary').value.length);
    on('postForm', 'input', markDirty); on('postForm', 'change', markDirty);
    on('postTitle', 'input', () => $('postTitle').classList.remove('is-bad'));

    document.querySelectorAll('[data-nav],[data-stat]').forEach(b => b.addEventListener('click', () => { filter.cat = b.dataset.nav || b.dataset.stat; filter.sub = ''; renderList(); window.scrollTo({ top: 0, behavior: 'smooth' }); }));
    on('subChips', 'click', e => { const b = e.target.closest('[data-sub]'); if (b) { filter.sub = b.dataset.sub; renderList(); } });
    let t; on('postSearch', 'input', () => { clearTimeout(t); t = setTimeout(() => { filter.q = $('postSearch').value.trim(); renderList(); }, 180); });
    on('listSort', 'change', () => { filter.sort = $('listSort').value; renderList(); });
    on('postsList', 'click', e => {
      const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-delete]');
      if (ed) openEditor(posts.find(p => String(p.id) === ed.dataset.edit));
      if (del) deletePost(del.dataset.delete);
      if (e.target.closest('#retryLoad')) loadPosts().catch(() => {});
    });
    $('postsList').addEventListener('error', e => { if (e.target.tagName === 'IMG' && !e.target.dataset.f) { e.target.dataset.f = 1; e.target.src = FALLBACK_IMG; } }, true);
    $('galleryGrid').addEventListener('error', e => { if (e.target.tagName === 'IMG' && !e.target.dataset.f) { e.target.dataset.f = 1; e.target.src = FALLBACK_IMG; } }, true);
    $('coverPreview').addEventListener('error', e => { if (e.target.tagName === 'IMG' && !e.target.dataset.f) { e.target.dataset.f = 1; e.target.src = FALLBACK_IMG; } }, true);

    on('coverFile', 'change', () => { setCoverFile($('coverFile').files[0]); $('coverFile').value = ''; });
    on('coverUrl', 'change', () => { const v = $('coverUrl').value.trim(); if (cover.blob) URL.revokeObjectURL(cover.blob); cover = { url: v, file: null, blob: '' }; renderCover(); });
    on('clearCoverBtn', 'click', () => { if (cover.blob) URL.revokeObjectURL(cover.blob); cover = { url: '', file: null, blob: '' }; $('coverUrl').value = ''; renderCover(); markDirty(); });
    on('contentImages', 'change', () => { addGalleryFiles($('contentImages').files); $('contentImages').value = ''; });
    const dz = $('dropZone');
    ['dragenter', 'dragover'].forEach(n => dz.addEventListener(n, e => { e.preventDefault(); dz.classList.add('is-over'); }));
    ['dragleave', 'drop'].forEach(n => dz.addEventListener(n, e => { e.preventDefault(); dz.classList.remove('is-over'); }));
    dz.addEventListener('drop', e => addGalleryFiles(e.dataTransfer.files));
    $('galleryGrid').addEventListener('input', e => { const f = e.target.closest('[data-alt]'); if (f && gallery[f.dataset.alt]) { gallery[f.dataset.alt].alt = f.value; markDirty(); } });
    $('galleryGrid').addEventListener('click', e => {
      const b = e.target.closest('[data-g]'); if (!b) return; const i = +b.dataset.i, g = gallery[i]; if (!g) return;
      if (b.dataset.g === 'del') { if (g.blob) URL.revokeObjectURL(g.blob); gallery.splice(i, 1); }
      if (b.dataset.g === 'up' && i > 0) [gallery[i - 1], gallery[i]] = [gallery[i], gallery[i - 1]];
      if (b.dataset.g === 'down' && i < gallery.length - 1) [gallery[i + 1], gallery[i]] = [gallery[i], gallery[i + 1]];
      if (b.dataset.g === 'cover') { if (cover.blob) URL.revokeObjectURL(cover.blob); cover = g.file ? { url: '', file: g.file, blob: URL.createObjectURL(g.file) } : { url: g.url, file: null, blob: '' }; $('coverUrl').value = ''; renderCover(); toast('ตั้งเป็นรูปหน้าปกแล้ว'); }
      renderGallery(); markDirty();
    });
    on('addHighlight', 'click', () => { highlights.push(''); renderHighlights(); markDirty(); $('highlightList').querySelector('.hl-item:last-child input')?.focus(); });
    $('highlightList').addEventListener('input', e => { const f = e.target.closest('[data-hl]'); if (f) highlights[f.dataset.hl] = f.value; });
    $('highlightList').addEventListener('click', e => { const b = e.target.closest('[data-hl-del]'); if (b) { highlights.splice(+b.dataset.hlDel, 1); renderHighlights(); markDirty(); } });
    document.querySelectorAll('.rt-toolbar button').forEach(b => { b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('click', () => { $('postContent').focus(); document.execCommand(b.dataset.cmd, false, b.dataset.value || null); markDirty(); }); });
    $('postContent').addEventListener('paste', e => { e.preventDefault(); const tx = (e.clipboardData || window.clipboardData).getData('text/plain'); document.execCommand('insertText', false, tx); });
    document.querySelectorAll('[data-device]').forEach(b => b.addEventListener('click', () => { document.querySelectorAll('[data-device]').forEach(x => x.classList.toggle('is-active', x === b)); $('previewStage').classList.toggle('is-mobile', b.dataset.device === 'mobile'); }));

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { if (!$('confirmModal').hidden) $('confirmNo').click(); else closeEditor(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !$('editorOverlay').hidden) { e.preventDefault(); savePost(); }
    });
    window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
    ['pointerdown', 'keydown', 'scroll'].forEach(n => document.addEventListener(n, () => lastActive = Date.now(), { passive: true }));
    setInterval(async () => { if (!$('appPanel').hidden && !dirty && Date.now() - lastActive > IDLE_LIMIT) { await client.auth.signOut(); await enterApp(null, 'ออกจากระบบอัตโนมัติเพราะไม่ได้ใช้งานนาน เพื่อความปลอดภัย'); } }, 60000);

    client.auth.onAuthStateChange((evt, s) => { if (evt === 'SIGNED_OUT' && !$('appPanel').hidden) enterApp(null, 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่'); });
    const { data } = await client.auth.getSession();
    await enterApp(data.session);
  });
  initExtras();
})();
