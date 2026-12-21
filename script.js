const IMAGE_PATHS = {
  coversDir: 'img/covers/',
  gamesDir: 'img/games/',
  placeholder: 'img/placeholder.png',
};

const PROJECT_COLORS = {
  websites: '#9e5338', // terracotta
  games: '#4d5d46',    // moss
  mods: '#7b7267',     // lichen
};

const STATIC_PROJECT_COUNTS = {
  websites: 1,
  mods: 2,
};

const VALID_PROJECT_FILTERS = new Set(['all', 'websites', 'games', 'mods']);

function resolveAssetPath(src, baseDir) {
  if (!src) return IMAGE_PATHS.placeholder;
  if (/^(https?:\/\/|data:|\/|img\/)/i.test(src)) {
    return src;
  }
  return `${baseDir}${src}`;
}

function attachImageFallback(img, fallbackSrc = IMAGE_PATHS.placeholder) {
  img.addEventListener('error', () => {
    if (img.dataset.fallbackApplied) return;
    img.dataset.fallbackApplied = 'true';
    img.src = fallbackSrc;
  });
}

// Project category filtering (projects.html)
const filterButtons = document.querySelectorAll('.filter-btn');

function applyProjectFilter(filter) {
  const projectCards = document.querySelectorAll('#page-projects .card[data-category]');
  projectCards.forEach((card) => {
    const match = filter === 'all' || card.dataset.category === filter;
    card.style.display = match ? '' : 'none';
  });
}

function getRequestedProjectFilter() {
  const params = new URLSearchParams(window.location.search);
  const paramFilter = params.get('filter');
  if (paramFilter && VALID_PROJECT_FILTERS.has(paramFilter)) {
    return paramFilter;
  }
  return document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
}

function setActiveProjectFilter(filter, { updateUrl = false } = {}) {
  const safeFilter = VALID_PROJECT_FILTERS.has(filter) ? filter : 'all';

  filterButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === safeFilter);
  });

  applyProjectFilter(safeFilter);

  if (updateUrl && document.body.dataset.page === 'projects') {
    const url = new URL(window.location.href);
    if (safeFilter === 'all') {
      url.searchParams.delete('filter');
    } else {
      url.searchParams.set('filter', safeFilter);
    }
    window.history.replaceState({}, '', url);
  }
}

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    setActiveProjectFilter(btn.dataset.filter, { updateUrl: true });
  });
});

// If already on projects.html, intercept project sub-link clicks to filter in place
document.querySelectorAll('.nav-sub-btn[href*="projects.html?filter="]').forEach((link) => {
  link.addEventListener('click', (e) => {
    if (document.body.dataset.page !== 'projects') return;
    const targetUrl = new URL(link.href, window.location.href);
    const filter = targetUrl.searchParams.get('filter');
    if (!filter || !VALID_PROJECT_FILTERS.has(filter)) return;
    e.preventDefault();
    setActiveProjectFilter(filter, { updateUrl: true });
  });
});

function formatStars(rating) {
  const safe = Math.max(0, Math.min(5, Number(rating) || 0));
  return '★'.repeat(safe) + '☆'.repeat(5 - safe);
}

function getProjectCounts(gamesCount = 0) {
  const cards = document.querySelectorAll('#page-projects .card[data-category]');
  if (cards.length > 0) {
    const counts = { games: 0, websites: 0, mods: 0 };
    cards.forEach((card) => {
      const cat = card.dataset.category;
      if (cat in counts) counts[cat] += 1;
    });
    return counts;
  }

  return {
    websites: STATIC_PROJECT_COUNTS.websites,
    mods: STATIC_PROJECT_COUNTS.mods,
    games: gamesCount,
  };
}

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return [
    `M ${cx} ${cy}`,
    `L ${start.x.toFixed(2)} ${start.y.toFixed(2)}`,
    `A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function renderProjectsPie(gamesCount = 0) {
  const wrap = document.getElementById('projects-pie');
  if (!wrap) return;

  const counts = getProjectCounts(gamesCount);
  const slices = [
    { key: 'websites', value: counts.websites, color: PROJECT_COLORS.websites },
    { key: 'games', value: counts.games, color: PROJECT_COLORS.games },
    { key: 'mods', value: counts.mods, color: PROJECT_COLORS.mods },
  ];

  slices.forEach((slice) => {
    const row = document.querySelector(`.mini-list li[data-project-row="${slice.key}"]`);
    if (row) row.style.setProperty('--slice-color', slice.color);
  });

  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('role', 'img');
  svg.setAttribute(
    'aria-label',
    `Projects: ${counts.games} games, ${counts.websites} websites, ${counts.mods} mods`
  );

  if (total === 0) {
    const empty = document.createElementNS(svgNS, 'circle');
    empty.setAttribute('cx', '50');
    empty.setAttribute('cy', '50');
    empty.setAttribute('r', '46');
    empty.setAttribute('fill', '#d4cab9');
    svg.appendChild(empty);
  } else {
    let currentAngle = 0;
    slices.forEach((slice) => {
      if (slice.value <= 0) return;
      const sweep = (slice.value / total) * 360;

      if (sweep >= 359.99) {
        const circle = document.createElementNS(svgNS, 'circle');
        circle.setAttribute('cx', '50');
        circle.setAttribute('cy', '50');
        circle.setAttribute('r', '46');
        circle.setAttribute('fill', slice.color);
        svg.appendChild(circle);
      } else {
        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', describeSlice(50, 50, 46, currentAngle, currentAngle + sweep));
        path.setAttribute('fill', slice.color);
        path.setAttribute('stroke', '#fbf8f2');
        path.setAttribute('stroke-width', '1.5');
        svg.appendChild(path);
      }

      currentAngle += sweep;
    });
  }

  wrap.replaceChildren(svg);
}

function renderGames(games) {
  const container = document.getElementById('games-container');
  if (container) {
    container.innerHTML = '';

    games.forEach((game) => {
      const card = document.createElement('article');
      card.className = 'card span-6';
      card.dataset.category = 'games';

      const eyebrow = document.createElement('span');
      eyebrow.className = 'eyebrow';
      eyebrow.textContent = `Games · ${game.navLabel || game.id}`;

      const title = document.createElement('h3');
      title.textContent = game.title;

      card.append(eyebrow, title);

      (game.paragraphs || []).forEach((text) => {
        const p = document.createElement('p');
        p.textContent = text;
        card.appendChild(p);
      });

      if (Array.isArray(game.images) && game.images.length > 0) {
        const gallery = document.createElement('div');
        gallery.className = 'game-gallery';

        game.images.forEach((imgData) => {
          const img = document.createElement('img');
          img.src = resolveAssetPath(imgData.src, IMAGE_PATHS.gamesDir);
          img.alt = imgData.alt || game.title;
          img.loading = 'lazy';
          attachImageFallback(img);
          gallery.appendChild(img);
        });

        card.appendChild(gallery);
      }

      if (game.repoUrl) {
        const link = document.createElement('a');
        link.className = 'card-link';
        link.href = game.repoUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = `${game.repoText || 'View code'} →`;
        card.appendChild(link);
      }

      container.appendChild(card);
    });
  }

  const gamesCountEl = document.getElementById('home-games-count');
  const gamesPreviewEl = document.getElementById('home-games-preview');
  if (gamesCountEl) gamesCountEl.textContent = String(games.length);
  if (gamesPreviewEl) {
    gamesPreviewEl.textContent = games.slice(0, 2).map((g) => g.navLabel || g.title).join(', ') || 'None';
  }

  renderProjectsPie(games.length);
}

function renderBooks(books) {
  const container = document.getElementById('books-container');
  if (container) {
    container.innerHTML = '';

    books.forEach((book) => {
      const card = document.createElement('article');
      card.className = 'card span-6 book-card';

      const top = document.createElement('div');
      top.className = 'book-top';

      const cover = document.createElement('img');
      cover.className = 'book-cover';
      cover.src = resolveAssetPath(book.cover, IMAGE_PATHS.coversDir);
      cover.alt = `${book.title} cover`;
      cover.loading = 'lazy';
      attachImageFallback(cover);

      const meta = document.createElement('div');
      meta.className = 'book-meta';

      const title = document.createElement('h3');
      title.textContent = book.title;

      const author = document.createElement('p');
      author.textContent = book.author;

      const rating = document.createElement('div');
      rating.className = 'book-rating';
      rating.textContent = `${formatStars(book.rating)} (${book.rating}/5)`;

      meta.append(title, author, rating);
      top.append(cover, meta);

      const review = document.createElement('p');
      review.className = 'book-review';
      review.textContent = book.review;

      card.append(top, review);
      container.appendChild(card);
    });
  }

  const booksCountEl = document.getElementById('home-books-count');
  const booksPreviewEl = document.getElementById('home-books-preview');
  if (booksCountEl) booksCountEl.textContent = String(books.length);
  if (booksPreviewEl) {
    booksPreviewEl.textContent = books.slice(0, 2).map((b) => b.title).join(', ') || 'None';
  }
}

function renderRecipes(recipes) {
  const container = document.getElementById('recipes-container');
  if (container) {
    container.innerHTML = '';

    recipes.forEach((recipe) => {
      const card = document.createElement('article');
      card.className = 'card span-4';

      const eyebrow = document.createElement('span');
      eyebrow.className = 'eyebrow';
      eyebrow.textContent = recipe.category || 'Recipe';

      const title = document.createElement('h3');
      title.textContent = recipe.title;

      const notes = document.createElement('p');
      notes.textContent = recipe.notes || '';

      const tags = document.createElement('div');
      tags.className = 'tags';

      if (recipe.time) {
        const timeTag = document.createElement('span');
        timeTag.className = 'tag';
        timeTag.textContent = recipe.time;
        tags.appendChild(timeTag);
      }

      card.append(eyebrow, title, notes, tags);
      container.appendChild(card);
    });
  }

  const recipesCountEl = document.getElementById('home-recipes-count');
  const recipesPreviewEl = document.getElementById('home-recipes-preview');
  if (recipesCountEl) recipesCountEl.textContent = String(recipes.length);
  if (recipesPreviewEl) {
    recipesPreviewEl.textContent = recipes.slice(0, 2).map((r) => r.title).join(', ') || 'None';
  }
}

async function loadJsonSafe(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path}`);
  return res.json();
}

async function loadData() {
  const [gamesRes, booksRes, recipesRes] = await Promise.allSettled([
    loadJsonSafe('data/games.json'),
    loadJsonSafe('data/books.json'),
    loadJsonSafe('data/recipes.json'),
  ]);

  const fallbackMsg = 'Could not load JSON data. Run a local server (e.g. python -m http.server) so fetch() works.';

  if (gamesRes.status === 'fulfilled') {
    renderGames(gamesRes.value);
  } else {
    const gamesContainer = document.getElementById('games-container');
    if (gamesContainer) gamesContainer.innerHTML = `<div class="error-note span-12">${fallbackMsg}</div>`;
    console.error(gamesRes.reason);
  }

  if (booksRes.status === 'fulfilled') {
    renderBooks(booksRes.value);
  } else {
    const booksContainer = document.getElementById('books-container');
    if (booksContainer) booksContainer.innerHTML = `<div class="error-note span-12">${fallbackMsg}</div>`;
    console.error(booksRes.reason);
  }

  if (recipesRes.status === 'fulfilled') {
    renderRecipes(recipesRes.value);
  } else {
    const recipesContainer = document.getElementById('recipes-container');
    if (recipesContainer) recipesContainer.innerHTML = `<div class="error-note span-12">Add a recipes.json file to render recipes here.</div>`;
    console.error(recipesRes.reason);
  }

  const requestedFilter = getRequestedProjectFilter();
  setActiveProjectFilter(requestedFilter);
  renderProjectsPie(gamesRes.status === 'fulfilled' ? gamesRes.value.length : 0);
}

const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCaption = document.getElementById('lightbox-caption');
const lightboxClose = lightbox?.querySelector('.lightbox-close');
let lastFocusedEl = null;

function openLightbox(img) {
  if (!lightbox || !lightboxImg) return;
  lastFocusedEl = document.activeElement;
  lightboxImg.src = img.currentSrc || img.src;
  lightboxImg.alt = img.alt || '';
  if (lightboxCaption) lightboxCaption.textContent = img.alt || '';
  lightbox.hidden = false;
  lightboxClose?.focus();
}

function closeLightbox() {
  if (!lightbox || lightbox.hidden) return;
  lightbox.hidden = true;
  if (lightboxImg) lightboxImg.src = '';
  lastFocusedEl?.focus();
  lastFocusedEl = null;
}

document.addEventListener('click', (e) => {
  const img = e.target.closest('.game-gallery img, .book-cover, .pixel-box img');
  if (img) {
    openLightbox(img);
    return;
  }
  if (e.target === lightbox || e.target === lightboxClose) {
    closeLightbox();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeLightbox();
});

renderProjectsPie();
loadData();