# VELREYA — HTML version

**`velreya-showcase.html` — one single file for showcasing.** CSS, JavaScript and images are all inside it: open it, email it or upload it on its own, no other files needed (fonts still load from Google Fonts when online).

`index.html` + `assets/` is the same page as separate files, easier to edit.

A standalone HTML copy of the VELREYA homepage (Boutique layout). Open `index.html` in any browser — no Shopify, server or build step needed.

- Built from the Shopify theme in `../velreya-theme`, so the design matches the store exactly.
- **No prices or cart**: prices only exist in Shopify. The Discovery Atelier works for browsing — choose four fragrances and the "Your discovery set is ready" screen appears — but nothing is purchased.
- Links to store pages (collections, products, policies) point to `#`, because those pages exist only in Shopify.
- Fonts load from Google Fonts (Outfit); without internet the page falls back to a system sans-serif.
- Fragrance names, taglines and notes are the official catalogue from the theme settings.
- **Bottles:** each fragrance has its own lighter, colour-tinted bottle with its name on the label (`tools/showcase-bottles/`). These are **illustrative**, digitally made from the single Velour photograph — replace them with real product photography when available (`tools/make-showcase-bottles.py` regenerates them).

To regenerate after changing the theme:

```bash
cd tools
npm install
npm run build-html
npm run build-showcase
```
