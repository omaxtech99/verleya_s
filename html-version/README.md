# VELREYA — HTML version

A standalone HTML copy of the VELREYA homepage (Boutique layout). Open `index.html` in any browser — no Shopify, server or build step needed.

- Built from the Shopify theme in `../velreya-theme`, so the design matches the store exactly.
- **No prices or cart**: prices only exist in Shopify. The Discovery Atelier works for browsing — choose four fragrances and the "Your discovery set is ready" screen appears — but nothing is purchased.
- Links to store pages (collections, products, policies) point to `#`, because those pages exist only in Shopify.
- Fonts load from Google Fonts (Outfit); without internet the page falls back to a system sans-serif.
- Fragrance names, taglines and notes are the official catalogue from the theme settings.

To regenerate after changing the theme:

```bash
cd tools
npm install
npm run build-html
```
