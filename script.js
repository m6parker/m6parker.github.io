import { GameCard } from "./components/game-card.js";
import { BookCard } from "./components/book-card.js";

const PAGE_ELEMENT_IDS = {
  home: "home",
  games: "games-page",
  books: "books-page",
  recipes: "recipes-page",
  websites: "websites-page",
};

const PAGE_FILES = [
  { key: "home", url: "pages/home.html" },
  { key: "games", url: "pages/games.html" },
  { key: "books", url: "pages/books.html" },
  { key: "recipes", url: "pages/recipes.html" },
  { key: "websites", url: "pages/websites.html" },
];

const GAMES_JSON_PATH = "data/games.json";
const BOOKS_JSON_PATH = "data/books.json";

let dropdownCloseInitialized = false;

export function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatRating(rating) {
  if (rating == null || rating === "") return "";
  const num = Number(rating);
  if (!Number.isNaN(num) && num > 0 && num <= 5) {
    const filled = Math.round(num);
    return `${"★".repeat(filled)}${"☆".repeat(5 - filled)} (${num}/5)`;
  }
  return String(rating);
}

function createBookDetailCard(book, isSelected) {
  let card;
  try {
    card = new BookCard(book);
  } catch {
    card = document.createElement("article");
    card.className = "book-card";
  }

  card.classList.add("book-card");

  const ratingText = formatRating(book.rating);
  const pagesText =
    book.pageCount != null && book.pageCount !== ""
      ? `${escapeHtml(book.pageCount)} pages`
      : "";
  const coverHtml = book.cover
    ? `
      <div class="book-card-media">
        <img
          class="cover"
          src="${escapeHtml(book.cover)}"
          alt="${escapeHtml(book.title || "Book")} cover"
          loading="lazy"
        />
      </div>
    `
    : "";

  card.innerHTML = `
    <div class="book-card-content">
      <div class="book-card-top">
        <div class="book-card-text">
          <div class="book-card-header">
            <h3 class="title">${escapeHtml(book.title || "Untitled")}</h3>
            ${book.author ? `<span class="author">by ${escapeHtml(book.author)}</span>` : ""}
          </div>
          <div class="book-card-meta">
            ${ratingText ? `<span class="rating">${escapeHtml(ratingText)}</span>` : ""}
            ${pagesText ? `<span class="badge">${pagesText}</span>` : ""}
          </div>
        </div>
        ${coverHtml}
      </div>
      <div class="book-card-review">
        ${book.review ? `<p class="review">${escapeHtml(book.review)}</p>` : `<p class="review">No review added yet.</p>`}
      </div>
    </div>
  `;

  if (typeof card.setSelected === "function") {
    card.setSelected(isSelected);
  } else {
    card.classList.toggle("selected", isSelected);
    card.classList.toggle("hidden", !isSelected);
  }

  return card;
}

function resolvePageKey(pageOrKey) {
  if (PAGE_ELEMENT_IDS[pageOrKey]) return pageOrKey;
  const entry = Object.entries(PAGE_ELEMENT_IDS).find(([, elId]) => elId === pageOrKey);
  return entry ? entry[0] : null;
}

function showPage(pageOrKey) {
  const pageKey = resolvePageKey(pageOrKey);
  if (!pageKey) return;

  const targetPageId = PAGE_ELEMENT_IDS[pageKey];
  const pages = [...document.querySelectorAll(".page")];
  const navButtons = [...document.querySelectorAll(".nav-button")];

  pages.forEach((page) => {
    page.classList.toggle("hidden", page.id !== targetPageId);
  });

  navButtons.forEach((btn) => {
    const btnKey = btn.dataset.page || btn.id;
    btn.classList.toggle("selected", btnKey === pageKey || btn.dataset.page === targetPageId);
  });
}

async function loadPages() {
  const mainEl = document.querySelector(".main");
  if (!mainEl) return;

  const htmlFragments = await Promise.all(
    PAGE_FILES.map(async ({ key, url }) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Failed to load ${url} (${response.status})`);
      return { key, html: await response.text() };
    })
  );

  mainEl.innerHTML = htmlFragments.map(({ html }) => html).join("\n");
}

function setupSplitSelection(listContainer, detailsContainer, itemSelector, infoSelector, activeId) {
  const items = [...listContainer.querySelectorAll(itemSelector)];
  const infos = [...detailsContainer.querySelectorAll(infoSelector)];

  function selectById(id) {
    items.forEach((item) => {
      item.classList.toggle("selected", item.dataset.id === id);
    });
    infos.forEach((info) => {
      const isMatch = info.dataset.id === id;
      if (typeof info.setSelected === "function") {
        info.setSelected(isMatch);
      } else {
        info.classList.toggle("selected", isMatch);
        info.classList.toggle("hidden", !isMatch);
      }
    });
  }

  listContainer.addEventListener("click", (event) => {
    const clickedItem = event.target.closest(itemSelector);
    if (!clickedItem || !listContainer.contains(clickedItem)) return;
    selectById(clickedItem.dataset.id);
  });

  if (activeId) {
    selectById(activeId);
  }
}

async function loadGames() {
  const navContainer = document.getElementById("game-nav-list");
  const detailsContainer = document.getElementById("game-details-list");
  if (!navContainer || !detailsContainer) return;

  const response = await fetch(GAMES_JSON_PATH);
  if (!response.ok) throw new Error(`Failed to load games.json (${response.status})`);
  const games = await response.json();

  navContainer.innerHTML = "";
  detailsContainer.innerHTML = "";

  const navFragment = document.createDocumentFragment();
  const cardsFragment = document.createDocumentFragment();

  games.forEach((game, index) => {
    const isFirst = index === 0;
    const gameId = String(game.id ?? index);

    const navItem = document.createElement("div");
    navItem.className = `game-item ${escapeHtml(game.id || "")}${isFirst ? " selected" : ""}`.trim();
    navItem.dataset.id = gameId;
    navItem.textContent = game.navLabel || game.title || `Game ${index + 1}`;
    navFragment.appendChild(navItem);

    const card = new GameCard(game);
    card.dataset.id = gameId;
    card.setSelected(isFirst);
    cardsFragment.appendChild(card);
  });

  navContainer.appendChild(navFragment);
  detailsContainer.appendChild(cardsFragment);

  if (games.length > 0) {
    setupSplitSelection(
      navContainer,
      detailsContainer,
      ".game-item",
      ".game-card",
      String(games[0].id ?? 0)
    );
  }
}

function getSelectedFields() {
  return [...document.querySelectorAll('input[name="field"]:checked')]
    .map((input) => input.value);
}

function bookMatches(book, query, fields) {
  if (!query) return true;
  if (fields.length === 0) return false;

  return fields.some((field) => {
    const value = book[field];
    if (value == null) return false;
    return String(value).toLowerCase().includes(query);
  });
}

function sortBooks(books, sortField, sortOrder = "asc") {
  return [...books].sort((a, b) => {
    let valA = a[sortField];
    let valB = b[sortField];

    let comparison = 0;
    if (typeof valA === "string" || typeof valB === "string") {
      valA = valA ? String(valA).toLowerCase() : "";
      valB = valB ? String(valB).toLowerCase() : "";
      comparison = valA.localeCompare(valB);
    } else {
      comparison = (Number(valA) || 0) - (Number(valB) || 0);
    }

    return sortOrder === "desc" ? -comparison : comparison;
  });
}

function renderBookSplit(books, listContainer, detailsContainer) {
  const navFragment = document.createDocumentFragment();
  const cardsFragment = document.createDocumentFragment();

  books.forEach((book, index) => {
    const bookId = String(book.id ?? index);
    const isFirst = index === 0;

    const navItem = document.createElement("div");
    navItem.className = `book-item${isFirst ? " selected" : ""}`;
    navItem.dataset.id = bookId;
    navItem.textContent = book.title || `Book ${index + 1}`;
    navFragment.appendChild(navItem);

    const card = createBookDetailCard(book, isFirst);
    card.dataset.id = bookId;
    cardsFragment.appendChild(card);
  });

  listContainer.replaceChildren(navFragment);
  detailsContainer.replaceChildren(cardsFragment);

  if (books.length === 0) {
    detailsContainer.innerHTML = `<p class="desc">No matching books found.</p>`;
    return;
  }

  setupSplitSelection(
    listContainer,
    detailsContainer,
    ".book-item",
    ".book-card",
    String(books[0].id ?? 0)
  );
}

function filterBooks(books) {
  const query = document.querySelector(".books-search")?.value.trim().toLowerCase() ?? "";
  const fields = getSelectedFields();
  const sortField = document.querySelector('input[name="sort"]:checked')?.value ?? "title";
  const sortOrder = document.querySelector('input[name="order"]:checked')?.value ?? "asc";
  const listContainer =
    document.getElementById("book-nav-list") || document.querySelector(".book-list");
  const detailsContainer =
    document.getElementById("book-details-list") || document.querySelector(".books-section");
  const booksCount = document.querySelector(".books-count");

  const matchedBooks = books.filter((book) => bookMatches(book, query, fields));

  if (booksCount) {
    booksCount.textContent =
      matchedBooks.length === books.length
        ? `${books.length} books`
        : `${matchedBooks.length} of ${books.length} books`;
  }

  const sortedBooks = sortBooks(matchedBooks, sortField, sortOrder);

  if (listContainer && detailsContainer) {
    renderBookSplit(sortedBooks, listContainer, detailsContainer);
  } else if (detailsContainer) {
    const fragment = document.createDocumentFragment();
    sortedBooks.forEach((book, index) => {
      const card = createBookDetailCard(book, index === 0);
      fragment.appendChild(card);
    });
    detailsContainer.replaceChildren(fragment);
  }
}

function setupDropdownCloseHandler() {
  if (dropdownCloseInitialized) return;
  dropdownCloseInitialized = true;

  document.addEventListener("click", (event) => {
    const dropdowns = document.querySelectorAll(".books-fields, .books-sort, .books-order");
    dropdowns.forEach((dropdown) => {
      if (dropdown.hasAttribute("open") && !dropdown.contains(event.target)) {
        dropdown.removeAttribute("open");
      }
    });
  });
}

async function loadBooksShelf() {
  const detailsContainer =
    document.getElementById("book-details-list") || document.querySelector(".books-section");
  if (!detailsContainer) return;

  setupDropdownCloseHandler();

  const response = await fetch(BOOKS_JSON_PATH);
  if (!response.ok) throw new Error(`Failed to load books.json (${response.status})`);
  const books = await response.json();

  document.querySelector(".books-search")?.addEventListener("input", () => filterBooks(books));
  document.querySelector(".books-fields-list")?.addEventListener("change", () => filterBooks(books));
  document.querySelector(".books-sort-list")?.addEventListener("change", () => filterBooks(books));
  document.querySelector(".books-order-list")?.addEventListener("change", () => filterBooks(books));

  filterBooks(books);
}

function setupNavigation() {
  showPage("home");

  document.querySelector(".nav")?.addEventListener("click", (event) => {
    const btn = event.target.closest(".nav-button");
    if (!btn) return;
    const target = btn.dataset.page || btn.id;
    if (target) showPage(target);
  });

  document.querySelectorAll("[data-target-page], #home .item-container").forEach((el) => {
    el.addEventListener("click", () => {
      const target = el.dataset.targetPage || el.id;
      if (target) showPage(target);
    });
  });
}

async function init() {
  const mainEl = document.querySelector(".main");
  try {
    await loadPages();
    setupNavigation();
    await Promise.all([loadGames(), loadBooksShelf()]);
  } catch (err) {
    console.error("Initialization error:", err);
    if (mainEl) {
      mainEl.innerHTML = `<p class="desc">Unable to load site content (${escapeHtml(err.message)}). Check file paths and ensure you are running on a local server.</p>`;
    }
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}

document.addEventListener("DOMContentLoaded", () => {
  // Create the lightbox overlay once and append it to the body
  const overlay = document.createElement("div");
  overlay.className = "game-lightbox-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Expanded game image view");

  const enlargedImg = document.createElement("img");
  enlargedImg.className = "game-lightbox-img";
  overlay.appendChild(enlargedImg);

  document.body.appendChild(overlay);

  const openLightbox = (sourceEl) => {
    // Support either an <img> tag directly or a container holding an <img>
    const targetImg = sourceEl.tagName === "IMG" ? sourceEl : sourceEl.querySelector("img");
    const src = targetImg?.src || sourceEl.dataset.fullSrc;
    if (!src) return;

    enlargedImg.src = src;
    enlargedImg.alt = targetImg?.alt || "Expanded game image";
    overlay.classList.add("is-open");
    document.body.style.overflow = "hidden"; // Prevent background scroll while open
  };

  const closeLightbox = () => {
    overlay.classList.remove("is-open");
    enlargedImg.src = "";
    document.body.style.overflow = "";
  };

  // Delegate clicks so dynamically added .game-card-img elements work too
  document.addEventListener("click", (event) => {
    if (overlay.contains(event.target)) {
      closeLightbox();
      return;
    }

    const clickedCardImg = event.target.closest(".game-card-img");
    if (clickedCardImg) {
      openLightbox(clickedCardImg);
    }
  });

  // Allow closing with the Escape key
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && overlay.classList.contains("is-open")) {
      closeLightbox();
    }
  });
});