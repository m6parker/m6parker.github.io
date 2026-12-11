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

function isSafeUrl(url = "") {
  const trimmed = String(url).trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) return true;
  if (trimmed.startsWith("./") || trimmed.startsWith("../") || trimmed.startsWith("/")) return true;
  return !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
}

const PLACEHOLDER_IMG = "img/placeholder.png";

export class GameCard extends HTMLElement {
  static get observedAttributes() {
    return ["hidden"];
  }

  constructor(game = null) {
    super();
    this.classList.add("game-card");
    this._game = game;
  }

  set game(value) {
    this._game = value;
    if (this.isConnected) {
      this.render();
    }
  }

  get game() {
    return this._game;
  }

  connectedCallback() {
    this._syncDisplay();
    if (this._game && !this._rendered) {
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
    this.style.display = isHidden ? "none" : "block";
  }

  setSelected(selected) {
    this.classList.toggle("selected", selected);
    this.classList.toggle("hidden", !selected);
    this.toggleAttribute("hidden", !selected);
    this._syncDisplay();
  }

  render() {
    if (!this._game) return;
    this._rendered = true;
    this._syncDisplay();

    const {
      id = "",
      navLabel = "",
      title = "",
      paragraphs = [],
      repoUrl = "",
      repoText = "check out the code!",
      images = [],
    } = this._game;

    if (id) {
      this.dataset.id = String(id);
    }

    const safeParagraphs = Array.isArray(paragraphs) ? paragraphs : [];
    const bodyHtml = safeParagraphs
      .map(
        (text, index) =>
          `${index > 0 ? "<br>" : ""}<p class="desc">${escapeHtml(text)}</p>`
      )
      .join("\n");

    const footerHtml =
      repoUrl && isSafeUrl(repoUrl)
        ? `
          <div class="game-card-footer">
            <hr />
            <p class="desc"><a href="${escapeAttr(repoUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(repoText || "check out the code!")}</a></p>
          </div>
        `
        : "";

    const safeImages = Array.isArray(images) ? images : [];
    const imagesHtml = safeImages
      .filter((img) => img && img.src && isSafeUrl(img.src))
      .map(
        (img) =>
          `<img class="game-card-img" src="${escapeAttr(img.src)}" alt="${escapeAttr(img.alt || title || navLabel || "Game screenshot")}" loading="lazy" onerror="this.onerror=null;this.src='${PLACEHOLDER_IMG}';">`
      )
      .join("\n");

    const mediaHtml = imagesHtml
      ? `<div class="game-card-media vertical">\n${imagesHtml}\n</div>`
      : "";

    this.innerHTML = `
      <div class="game-card-content">
        <div class="game-card-text">
          <div class="game-card-header">
            <h3 class="title">${escapeHtml(title || navLabel)}</h3>
            ${navLabel && navLabel !== title ? `<span class="badge">${escapeHtml(navLabel)}</span>` : ""}
          </div>
          ${bodyHtml}
          ${footerHtml}
        </div>
        ${mediaHtml}
      </div>
    `;
  }
}

customElements.define("game-card", GameCard);