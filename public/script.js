(() => {
  const grid = document.getElementById('videoGrid');
  const empty = document.getElementById('emptyState');
  const catBar = document.getElementById('catBar');
  const modal = document.getElementById('modal');
  const player = document.getElementById('player');
  const modalTitle = document.getElementById('modalTitle');
  const modalMeta = document.getElementById('modalMeta');
  const modalClose = document.getElementById('modalClose');
  const downloadBtn = document.getElementById('downloadBtn');
  const statVideos = document.getElementById('statVideos');
  const statVisits = document.getElementById('statVisits');

  let activeCat = 'Semua';

  function fmtDate(ts) {
    try {
      const d = new Date(ts);
      return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch { return ''; }
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    }[c]));
  }

  async function loadStats() {
    try {
      const r = await fetch('/api/stats');
      const j = await r.json();
      statVideos.textContent = j.totalVideos || 0;
      statVisits.textContent = j.totalVisits || 0;
    } catch {}
  }

  async function loadVideos() {
    grid.innerHTML = '<div class="empty">Memuat...</div>';
    try {
      const r = await fetch('/api/videos?category=' + encodeURIComponent(activeCat));
      const j = await r.json();
      render(j.videos || []);
    } catch (e) {
      grid.innerHTML = '<div class="empty">Gagal memuat video.</div>';
    }
  }

  function render(videos) {
    if (!videos.length) {
      grid.innerHTML = '<div class="empty"><p>Belum ada video di kategori ini.</p></div>';
      return;
    }
    grid.innerHTML = videos.map(v => `
      <article class="card" data-file="${escapeHtml(v.filename)}" data-title="${escapeHtml(v.title)}" data-cat="${escapeHtml(v.category)}" data-date="${v.uploadedAt}">
        <div class="thumb">
          <video src="/uploads/${encodeURIComponent(v.filename)}#t=0.5" preload="metadata" muted playsinline></video>
          <span class="badge">${escapeHtml(v.category)}</span>
          <div class="play-icon">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z"/>
            </svg>
          </div>
        </div>
        <div class="card-body">
          <h3 class="card-title">${escapeHtml(v.title)}</h3>
          <p class="card-meta"><span>${escapeHtml(v.uploaderName || '')}</span><span>${fmtDate(v.uploadedAt)}</span></p>
        </div>
      </article>
    `).join('');
  }

  catBar.addEventListener('click', (e) => {
    const btn = e.target.closest('.cat-btn');
    if (!btn) return;
    document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeCat = btn.dataset.cat;
    loadVideos();
  });

  grid.addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (!card) return;
    const file = card.dataset.file;
    const title = card.dataset.title;
    const cat = card.dataset.cat;
    const date = Number(card.dataset.date);
    openPlayer(file, title, cat, date);
  });

  function openPlayer(file, title, cat, date) {
    modalTitle.textContent = title;
    modalMeta.textContent = `${cat} • ${fmtDate(date)}`;
    player.src = '/uploads/' + encodeURIComponent(file);
    downloadBtn.href = '/download/' + encodeURIComponent(file);
    modal.hidden = false;
    setTimeout(() => player.play().catch(() => {}), 80);
  }

  function closePlayer() {
    modal.hidden = true;
    player.pause();
    player.removeAttribute('src');
    player.load();
  }

  modalClose.addEventListener('click', closePlayer);
  modal.addEventListener('click', (e) => { if (e.target === modal) closePlayer(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closePlayer(); });

  loadStats();
  loadVideos();
  setInterval(() => { loadStats(); }, 30000);
})();
