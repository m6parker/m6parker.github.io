const IMAGE_PATHS = {
  coversDir: 'img/covers/',
  gamesDir: 'img/games/',
  placeholder: 'img/placeholder.png',
};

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

const navButtons = document.querySelectorAll('.nav-btn');
const pages = document.querySelectorAll('.page');

function showPage(name) {
  pages.forEach((page) => {
    page.classList.toggle('active', page.id === `page-${name}`);
  });

  navButtons.forEach((btn) => {
    if (btn.dataset.page === name) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });
}

navButtons.forEach((btn) => {
  btn.addEventListener('click', () => showPage(btn.dataset.page));
});

document.querySelectorAll('[data-go]').forEach((el) => {
  el.addEventListener('click', () => showPage(el.dataset.go));
});

// Project category filtering (includes dynamically rendered game cards)
const filterButtons = document.querySelectorAll('.filter-btn');

function applyProjectFilter(filter) {
  const projectCards = document.querySelectorAll('#page-projects .card[data-category]');
  projectCards.forEach((card) => {
    const match = filter === 'all' || card.dataset.category === filter;
    card.style.display = match ? '' : 'none';
  });
}

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const filter = btn.dataset.filter;
    filterButtons.forEach((b) => b.classList.toggle('active', b === btn));
    applyProjectFilter(filter);
  });
});

function formatStars(rating) {
  const safe = Math.max(0, Math.min(5, Number(rating) || 0));
  return '★'.repeat(safe) + '☆'.repeat(5 - safe);
}

function renderGames(games) {
  const container = document.getElementById('games-container');
  if (!container) return;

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

  const gamesCountEl = document.getElementById('home-games-count');
  const gamesPreviewEl = document.getElementById('home-games-preview');
  if (gamesCountEl) gamesCountEl.textContent = String(games.length);
  if (gamesPreviewEl) {
    gamesPreviewEl.textContent = games.slice(0, 2).map((g) => g.navLabel || g.title).join(', ') || 'None';
  }
}

function renderBooks(books) {
  const container = document.getElementById('books-container');
  if (!container) return;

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

  const booksCountEl = document.getElementById('home-books-count');
  const booksPreviewEl = document.getElementById('home-books-preview');
  if (booksCountEl) booksCountEl.textContent = String(books.length);
  if (booksPreviewEl) {
    booksPreviewEl.textContent = books.slice(0, 2).map((b) => b.title).join(', ') || 'None';
  }
}

function renderRecipes(recipes) {
  const container = document.getElementById('recipes-container');
  if (!container) return;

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

  const activeFilter = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
  applyProjectFilter(activeFilter);
}

loadData();