function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(value = "") {
  return escapeHtml(value).replace(/'/g, "&#39;");
}

const PLACEHOLDER_IMG = "img/placeholder.png";

export class BookCard extends HTMLElement {
  static get observedAttributes() {
    return ["hidden"];
  }

  constructor(book = null) {
    super();
    this.classList.add("book-card");
    this._book = book;
  }

  set book(value) {
    this._book = value;
    if (this.isConnected) {
      this.render();
    }
  }

  get book() {
    return this._book;
  }

  connectedCallback() {
    this._syncDisplay();

    if (!this._initialized) {
      this._initialized = true;
      this.addEventListener("click", () => {
        this.classList.toggle("flipped");
      });
    }

    if (this._book && !this._rendered) {
      this.render();
    }
  }

  attributeChangedCallback(name) {
    if (name === "hidden") {
      this._syncDisplay();
    }
  }

  _syncDisplay() {
    const isHidden = this.hasAttribute("hidden") || this.classList.contains("hidden");
    this.style.display = isHidden ? "none" : "flex";
  }

  setSelected(selected) {
    this.classList.toggle("selected", selected);
    this.classList.toggle("hidden", !selected);
    this.toggleAttribute("hidden", !selected);
    if (!selected) {
      this.classList.remove("flipped");
    }
    this._syncDisplay();
  }

  render() {
    if (!this._book) return;
    this._rendered = true;
    this._syncDisplay();

    const {
      id = "",
      title = "",
      author = "",
      rating = 0,
      pageCount = 0,
      review = "",
      cover = "",
    } = this._book;

    if (id !== "") {
      this.dataset.id = String(id);
    }

    const safeRating = Math.max(0, Math.min(5, Number(rating) || 0));
    const coverSrc = cover ? `./covers/${escapeAttr(cover)}` : PLACEHOLDER_IMG;
    const stars = "★".repeat(safeRating) + "☆".repeat(5 - safeRating);

    this.innerHTML = `
      <div class="cover-wrapper">
        <div class="cover-inner">
          <div class="cover-face cover-front">
            <img
              class="cover"
              src="${coverSrc}"
              alt="${escapeAttr(title)} cover"
              onerror="this.onerror=null;this.src='${PLACEHOLDER_IMG}';"
            >
          </div>
          <div class="cover-face cover-back">
            <p class="review">${escapeHtml(review)}</p>
          </div>
        </div>
      </div>
      <div class="content">
        <h3 class="title">${escapeHtml(title)}</h3>
        <p class="author">by ${escapeHtml(author)}</p>
        <div class="meta">
          <div class="rating" aria-label="${safeRating} out of 5 stars">${stars}</div>
          <span class="page-count">${escapeHtml(pageCount)} pages</span>
        </div>
      </div>
    `;
  }
}

customElements.define("book-card", BookCard);