export class BookCard extends HTMLElement {
  constructor(book = {}) {
    super();
    this.book = book;
  }

  connectedCallback() {
    if (!this.dataset.rendered) {
      this.render();
    }
  }

  setSelected(isSelected) {
    this.classList.toggle("selected", Boolean(isSelected));
    this.classList.toggle("hidden", !isSelected);
  }

  render() {
    this.dataset.rendered = "true";
    const book = this.book || {};
    const ratingText =
      book.rating != null && book.rating !== "" ? `${book.rating}/5` : "";
    const pagesText =
      book.pageCount != null && book.pageCount !== "" ? `${book.pageCount} pages` : "";

    this.classList.add("book-card");
    this.innerHTML = `
      <div class="book-card-content">
        <div class="book-card-top">
          <div class="book-card-text">
            <div class="book-card-header">
              <h3 class="title">${book.title ?? "Untitled"}</h3>
              ${book.author ? `<span class="author">by ${book.author}</span>` : ""}
            </div>
            <div class="book-card-meta">
              ${ratingText ? `<span class="rating">${ratingText}</span>` : ""}
              ${pagesText ? `<span class="badge">${pagesText}</span>` : ""}
            </div>
          </div>
          ${
            book.cover
              ? `<div class="book-card-media"><img class="cover" src="${book.cover}" alt="${book.title ?? "Book"} cover" loading="lazy" /></div>`
              : ""
          }
        </div>
        <div class="book-card-review">
          <p class="review">${book.review ?? "No review added yet."}</p>
        </div>
      </div>
    `;
  }
}

if (!customElements.get("book-card")) {
  customElements.define("book-card", BookCard);
}