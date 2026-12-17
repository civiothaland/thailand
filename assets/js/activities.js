(() => {
  const root = document.documentElement;
  let category = 'all';
  let shown = 9;
  let cards = [];
  let tabs = [];
  let grid = null;
  let ink = null;
  let more = null;
  let empty = null;
  let search = null;
  let resultCount = null;
  let initialized = false;

  const stepSize = () => window.matchMedia('(max-width:760px)').matches ? 6 : 9;
  const getType = card => card.dataset.type || 'activity';
  const getSubcategory = card => card.dataset.subcat || card.dataset.cat || 'activity';

  function matchesCategory(card, filter) {
    if (filter === 'all') return true;
    if (filter === 'news' || filter === 'article') return getType(card) === filter;
    return getType(card) === 'activity' && getSubcategory(card) === filter;
  }

  function getMatches() {
    const query = (search?.value || '').trim().toLocaleLowerCase('th-TH');
    return cards.filter(card => {
      if (!matchesCategory(card, category)) return false;
      if (!query) return true;
      const text = `${card.getAttribute('aria-label') || ''} ${card.textContent || ''}`.toLocaleLowerCase('th-TH');
      return text.includes(query);
    });
  }

  function updateCounts() {
    tabs.forEach(tab => {
      const badge = tab.querySelector('em');
      if (badge) badge.textContent = cards.filter(card => matchesCategory(card, tab.dataset.filter || 'all')).length;
    });
  }

  function moveInk() {
    const active = document.querySelector('.act-tab.is-on');
    if (!active || !ink) return;
    ink.style.width = `${active.offsetWidth}px`;
    ink.style.transform = `translateX(${active.offsetLeft}px)`;
  }

  function render(replay = false) {
    const matches = getMatches();
    cards.forEach(card => { card.hidden = true; });
    matches.forEach((card, index) => {
      const visible = index < shown;
      card.hidden = !visible;
      if (!visible) return;
      if (replay) {
        card.classList.remove('is-seen');
        card.style.transitionDelay = `${(index % 3) * 55}ms`;
        requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add('is-seen')));
      } else {
        card.classList.add('is-seen');
        card.style.transitionDelay = '0ms';
      }
    });

    if (empty) {
      empty.hidden = matches.length > 0;
      if (empty.hidden === false) empty.textContent = (search?.value || '').trim()
        ? 'ไม่พบกิจกรรมที่ตรงกับคำค้นหา ลองใช้คำอื่นดูนะ'
        : 'ยังไม่มีกิจกรรมในหมวดนี้';
    }
    if (more) more.hidden = matches.length <= shown;
    if (resultCount) {
      const query = (search?.value || '').trim();
      resultCount.innerHTML = query
        ? `พบ <strong>${matches.length}</strong> รายการจากคำค้นหา`
        : `แสดง <strong>${Math.min(shown, matches.length)}</strong> จาก <strong>${matches.length}</strong> รายการ`;
    }
  }

  function chooseCategory(tab) {
    tabs.forEach(item => {
      const active = item === tab;
      item.classList.toggle('is-on', active);
      item.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    category = tab.dataset.filter || 'all';
    shown = stepSize();
    moveInk();
    render(true);
  }

  function refreshCards() {
    if (!grid) return;
    cards = [...grid.querySelectorAll('.act-card')];
    cards.forEach(card => card.classList.add('is-seen'));
    updateCounts();
    shown = stepSize();
    render(false);
    moveInk();
  }

  function init() {
    grid = document.getElementById('actGrid');
    if (!grid || initialized) return;
    initialized = true;
    root.classList.add('js-act');
    tabs = [...document.querySelectorAll('.act-tab')];
    ink = document.querySelector('.act-ink');
    more = document.getElementById('actMore');
    empty = document.getElementById('actEmpty');
    search = document.getElementById('actSearch');
    resultCount = document.getElementById('actResultCount');

    tabs.forEach(tab => tab.addEventListener('click', () => chooseCategory(tab)));
    if (search) search.addEventListener('input', () => {
      shown = stepSize();
      render(false);
    });
    if (more) more.addEventListener('click', () => {
      shown += stepSize();
      render(true);
    });
    window.addEventListener('resize', moveInk, { passive: true });
    window.addEventListener('load', moveInk, { once: true });
    window.addEventListener('civio-posts-rendered', refreshCards);
    refreshCards();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
