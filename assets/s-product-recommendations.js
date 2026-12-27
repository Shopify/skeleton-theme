/**
 * <s-product-recommendations> — fills a "You may also like" row from Shopify's
 * related-product recommendations (Search & Discovery), shown only when results exist.
 *
 * Required markup:
 *   data-url            — routes.product_recommendations_url written by Liquid.
 *   data-product-id     — current product ID.
 *   data-limit          — max products to show.
 *   data-money-format   — shop.money_format, used to format prices from cents.
 *   [data-recommendations-list]     — list the cards are appended to.
 *   template[data-recommendation-card] — card markup with [data-card-link], [data-card-image],
 *                                        [data-card-title] and [data-card-price] hooks.
 */
class SProductRecommendations extends HTMLElement {
  #ac;

  connectedCallback() {
    this.#ac = new AbortController();
    this.#load(this.#ac.signal);
  }

  disconnectedCallback() {
    this.#ac?.abort();
  }

  async #load(signal) {
    const { url, productId, limit } = this.dataset;
    if (!url || !productId) return;

    // The .json suffix returns the recommendations as data instead of a rendered section.
    const requestUrl = new URL(`${url}.json`, window.location.origin);
    requestUrl.searchParams.set('product_id', productId);
    requestUrl.searchParams.set('limit', limit || '4');
    requestUrl.searchParams.set('intent', 'related');

    try {
      const response = await fetch(requestUrl, { signal });
      if (!response.ok) return;
      const data = await response.json();
      const products = (data.products || []).filter((product) => String(product.id) !== String(productId));
      if (!products.length) return;
      this.#render(products);
    } catch (error) {
      if (error.name !== 'AbortError') console.error('[s-product-recommendations]', error);
    }
  }

  #render(products) {
    const list = this.querySelector('[data-recommendations-list]');
    const template = this.querySelector('template[data-recommendation-card]');
    if (!list || !template) return;

    for (const product of products) {
      const card = template.content.cloneNode(true);
      const link = card.querySelector('[data-card-link]');
      const image = card.querySelector('[data-card-image]');
      const title = card.querySelector('[data-card-title]');
      const price = card.querySelector('[data-card-price]');

      link?.setAttribute('href', product.url);
      link?.setAttribute('aria-label', product.title);
      if (title) title.textContent = product.title;
      if (price) price.textContent = this.#formatMoney(product.price);

      const imageUrl = product.featured_image;
      if (image && imageUrl) {
        const src = new URL(imageUrl, window.location.origin);
        src.searchParams.set('width', '600');
        image.src = src.toString();
        image.alt = product.title;
      } else {
        image?.remove();
      }

      list.append(card);
    }

    this.hidden = false;
  }

  #formatMoney(cents) {
    const format = this.dataset.moneyFormat || '{{amount}}';
    const value = Number(cents) / 100;
    const withDelimiters = (amount, decimals, thousands, decimal) => {
      const [whole, fraction] = amount.toFixed(decimals).split('.');
      const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
      return fraction ? `${grouped}${decimal}${fraction}` : grouped;
    };

    return format.replace(/\{\{\s*(\w+)\s*\}\}/, (_, key) => {
      switch (key) {
        case 'amount_no_decimals':
          return withDelimiters(value, 0, ',', '.');
        case 'amount_with_comma_separator':
          return withDelimiters(value, 2, '.', ',');
        case 'amount_no_decimals_with_comma_separator':
          return withDelimiters(value, 0, '.', ',');
        case 'amount_with_apostrophe_separator':
          return withDelimiters(value, 2, "'", '.');
        default:
          return withDelimiters(value, 2, ',', '.');
      }
    });
  }
}

if (!customElements.get('s-product-recommendations')) {
  customElements.define('s-product-recommendations', SProductRecommendations);
}
