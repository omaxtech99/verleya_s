// Builds html-version/ — a standalone HTML copy of the VELREYA homepage, rendered from the Shopify theme with no Shopify data (no prices, no cart).
const { Liquid, Tag } = require('liquidjs');
const fs = require('fs');
const path = require('path');

const THEME = process.argv[2];
const OUT = process.argv[3];
fs.mkdirSync(OUT, { recursive: true });
const locale = JSON.parse(fs.readFileSync(path.join(THEME, 'locales/en.default.json'), 'utf8'));
const settingsSchema = JSON.parse(fs.readFileSync(path.join(THEME, 'config/settings_schema.json'), 'utf8'));
const settingsData = JSON.parse(fs.readFileSync(path.join(THEME, 'config/settings_data.json'), 'utf8')).presets.Default;

class Color {
  constructor(hex) { this.hex = hex; const n = parseInt(hex.slice(1), 16); this.red = (n >> 16) & 255; this.green = (n >> 8) & 255; this.blue = n & 255; }
  toString() { return this.hex; }
}
const font = (family, fb, weight) => ({ family, fallback_families: fb, weight, 'system?': false, style: 'normal', toString() { return family; } });

// ---------- mock data (8 of the 12 catalog fragrances exist as "products") ----------
const HANDLES = ['nova', 'azure', 'solara', 'blanc', 'rouge', 'ember', 'cuir', 'terra'];
let vid = 1000;
const money = (c) => '₹' + (c / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 });
const products = HANDLES.map((handle, i) => {
  const variants = [['12ml', 89900], ['50ml', 349900], ['100ml', 549900]].map(([size, price], j) => ({
    id: ++vid, title: size, options: [size], option1: size, price, compare_at_price: null, available: !(i === 7 && j === 0),
    inventory_management: 'shopify', inventory_policy: 'deny', inventory_quantity: 10, image: null, featured_media: null
  }));
  return {
    id: 7000 + i, title: handle.toUpperCase(), handle, url: `/products/${handle}`, available: true,
    price: 89900, price_min: 89900, price_max: 549900, price_varies: true, has_only_default_variant: false,
    variants, selected_or_first_available_variant: variants.find((v) => v.available), first_available_variant: variants[0],
    options_with_values: [{ name: 'Size', values: ['12ml', '50ml', '100ml'], selected_value: '12ml' }],
    media: [], featured_media: null, featured_image: null, description: '<p>Sample description — replace with real product copy in Shopify admin.</p>',
    metafields: { velreya: {} }
  };
});
const bundle = { id: 8000, title: 'Discovery Set', handle: 'discovery-set', url: '/products/discovery-set', price: 249900, price_min: 249900, price_varies: false, available: true, metafields: { velreya: {} } };
bundle.selected_or_first_available_variant = { id: 9999, price: 249900, available: true, title: 'Default Title' };
const collection = { id: 1, title: 'All fragrances', handle: 'all', url: '/collections/all', products, products_count: products.length, filters: [
  { label: 'Size', type: 'list', active_values: [], values: [{ label: '12ml', value: '12ml', param_name: 'filter.v.option.size', count: 8, active: false }, { label: '50ml', value: '50ml', param_name: 'filter.v.option.size', count: 8, active: false }] },
  { label: 'Availability', type: 'boolean', active_values: [], values: [{ label: 'In stock', value: '1', param_name: 'filter.v.availability', count: 8, active: false }] }
], sort_options: [{ value: 'manual', name: 'Featured' }, { value: 'price-ascending', name: 'Price, low to high' }], sort_by: 'manual', description: '<p>Twelve distinctive creations.</p>' };

collection.products = []; collection.products_count = 0;
const settings = {};
for (const g of settingsSchema) for (const s of g.settings || []) if ('default' in s) settings[s.id] = s.default;
Object.assign(settings, settingsData);
for (const k of Object.keys(settings)) if (/^color_/.test(k)) settings[k] = new Color(settings[k]);
settings.font_heading = font('Outfit', 'sans-serif', 300);
settings.font_body = font('Outfit', 'sans-serif', 300);
settings.discovery_product = null;
settings.discovery_collection = collection;
settings.social_instagram = 'https://instagram.com/';

const cartItems = [];
const globals = {
  settings, collections: { all: collection }, blogs: { news: { articles: [], url: '/blogs/news', title: 'Journal' } },
  shop: { name: 'Velreya', money_format: '₹{{amount}}', customer_accounts_enabled: true, email: '',
    shipping_policy: { url: '/policies/shipping-policy', title: 'Shipping policy' }, refund_policy: { url: '/policies/refund-policy', title: 'Refund policy' },
    privacy_policy: { url: '/policies/privacy-policy', title: 'Privacy policy' }, terms_of_service: { url: '/policies/terms-of-service', title: 'Terms of service' }, enabled_payment_types: [] },
  routes: { root_url: '/', cart_url: '/cart', cart_add_url: '/cart/add', cart_change_url: '/cart/change', cart_update_url: '/cart/update', predictive_search_url: '/search/suggest', search_url: '/search', all_products_collection_url: '/collections/all', account_url: '/account', account_login_url: '/account/login', product_recommendations_url: '/recommendations/products' },
  cart: { item_count: 0, items: cartItems, total_price: 0, currency: { iso_code: 'INR' }, cart_level_discount_applications: [], 'empty?': true, note: '' },
  request: { locale: { iso_code: 'en' }, design_mode: false, page_type: 'index' }, localization: { available_countries: [], country: { name: 'India' } },
  linklists: {}, canonical_url: 'http://localhost/', page_title: 'Velreya', content_for_header: ''
};
const mainMenu = { title: 'Main menu', links: [{ title: 'Fragrances', url: '/collections/all', links: [] }, { title: 'Discovery set', url: '/pages/discovery', links: [] }, { title: 'Explore', url: '/pages/explore', links: [] }, { title: 'Our story', url: '/pages/our-story', links: [] }, { title: 'Contact', url: '/pages/contact', links: [] }] };
const footerMenu = { title: 'Shop', links: [{ title: 'All fragrances', url: '/collections/all', links: [] }, { title: 'Discovery set', url: '/pages/discovery', links: [] }, { title: 'Explore', url: '/pages/explore', links: [] }, { title: 'Our story', url: '/pages/our-story', links: [] }, { title: 'FAQ', url: '/pages/faq', links: [] }, { title: 'Contact', url: '/pages/contact', links: [] }] };

// ---------- engine ----------
const engine = new Liquid({ root: [path.join(THEME, 'snippets')], extname: '.liquid', globals, jsTruthy: false, strictFilters: false, ownPropertyOnly: false });
const pass = (n) => engine.registerTag(n, class extends Tag { constructor(t, r, l, p) { super(t, r, l, p); this.tpl = []; const s = p.parseStream(r).on(`tag:end${n}`, () => s.stop()).on('template', (x) => this.tpl.push(x)).on('end', () => { throw new Error(`${n} not closed`); }); s.start(); } * render(ctx, e) { yield this.liquid.renderer.renderTemplates(this.tpl, ctx, e); } });
['style', 'javascript', 'stylesheet'].forEach(pass);
engine.registerTag('schema', class extends Tag { constructor(t, r, l, p) { super(t, r, l, p); const s = p.parseStream(r).on('tag:endschema', () => s.stop()).on('template', () => {}).on('end', () => {}); s.start(); } render() { return ''; } });
engine.registerTag('form', class extends Tag {
  constructor(t, r, l, p) { super(t, r, l, p); this.args = t.args; this.tpl = []; const s = p.parseStream(r).on('tag:endform', () => s.stop()).on('template', (x) => this.tpl.push(x)); s.start(); }
  * render(ctx, e) { ctx.push({ form: { errors: null, 'posted_successfully?': false } }); e.write(`<form method="post" class="${/class: '([^']+)'/.exec(this.args)?.[1] || ''}">`); yield this.liquid.renderer.renderTemplates(this.tpl, ctx, e); e.write('</form>'); ctx.pop(); }
});
engine.registerTag('paginate', class extends Tag {
  constructor(t, r, l, p) { super(t, r, l, p); this.tpl = []; const s = p.parseStream(r).on('tag:endpaginate', () => s.stop()).on('template', (x) => this.tpl.push(x)); s.start(); }
  * render(ctx, e) { ctx.push({ paginate: { pages: 1 } }); yield this.liquid.renderer.renderTemplates(this.tpl, ctx, e); ctx.pop(); }
});
engine.registerTag('sections', class extends Tag {
  constructor(t, r, l, p) { super(t, r, l, p); this.group = t.args.replace(/['"\s]/g, ''); }
  * render(ctx, e) { e.write(yield renderJson(path.join(THEME, 'sections', `${this.group}.json`), {})); }
});

const tr = (key, opts = {}) => {
  let v = key.split('.').reduce((o, k) => (o ? o[k] : undefined), locale);
  if (v && typeof v === 'object') v = opts.count === 1 ? v.one : v.other;
  if (typeof v !== 'string') return `[missing ${key}]`;
  return v.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => opts[k] ?? '');
};
const F = {
  asset_url: (f) => `assets/${f}`, stylesheet_tag: (u) => `<link rel="stylesheet" href="${u}">`,
  money: (c) => money(c), money_with_currency: (c) => money(c) + ' INR', money_without_currency: (c) => (c / 100).toFixed(2),
  json: (v) => JSON.stringify(v === undefined ? null : (v instanceof Color ? v.hex : v)),
  font_face: () => '', font_url: () => '', font_modify: (f) => f,
  image_url: (img) => (img && img.src) || '',
  handle: (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  structured_data: () => '{}', payment_type_svg_tag: () => '', time_tag: (d) => String(d), default_errors: () => '', format_address: () => '',
  url_encode: (s) => encodeURIComponent(s), payment_button: () => '', newline_to_br: (s) => String(s).replace(/\n/g, '<br />\n')
};
for (const [n, fn] of Object.entries(F)) engine.registerFilter(n, fn);
engine.registerFilter('t', (k, ...args) => { const o = {}; for (const a of args) if (Array.isArray(a)) o[a[0]] = a[1]; return tr(k, o); });
engine.registerFilter('image_tag', (u) => `<img src="${u}" alt="">`);

function sectionSchema(type) {
  const src = fs.readFileSync(path.join(THEME, 'sections', `${type}.liquid`), 'utf8');
  const m = /\{% schema %\}([\s\S]*?)\{% endschema %\}/.exec(src);
  return { src, schema: m ? JSON.parse(m[1]) : {} };
}
function resolve(v) {
  if (v === 'main-menu') return mainMenu;
  if (v === 'footer') return footerMenu;
  return v;
}
async function renderSection(id, cfg, extra = {}) {
  const { src, schema } = sectionSchema(cfg.type);
  const d = {}; for (const s of schema.settings || []) d[s.id] = s.default ?? (s.type === 'checkbox' ? false : null);
  const bd = {}; for (const b of schema.blocks || []) { bd[b.type] = {}; for (const s of b.settings || []) bd[b.type][s.id] = s.default ?? null; }
  const st = { ...d, ...(cfg.settings || {}) };
  for (const k of Object.keys(st)) st[k] = resolve(st[k]);
  if ('collection' in st) st.collection = collection;
  const blocks = (cfg.block_order || []).map((bid) => { const b = cfg.blocks[bid]; const s = { ...(bd[b.type] || {}), ...(b.settings || {}) }; for (const k of Object.keys(s)) s[k] = resolve(s[k]); if ('collection' in s) s.collection = null; return { id: bid, type: b.type, settings: s, shopify_attributes: '' }; });
  const section = { id, settings: st, blocks };
  const html = await engine.parseAndRender(src, { section, ...extra });
  return `<div id="shopify-section-${id}" class="shopify-section${schema.class ? ' ' + schema.class : ''}">${html}</div>`;
}
async function renderJson(file, extra = {}) {
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  let out = '';
  for (const id of j.order) out += await renderSection(id, j.sections[id], extra);
  return out;
}
async function page(name, templateFile, extra = {}, templateName = name) {
  const content = await renderJson(path.join(THEME, 'templates', templateFile), extra);
  const layout = fs.readFileSync(path.join(THEME, 'layout/theme.liquid'), 'utf8').replace('{{ content_for_layout }}', '___CONTENT___');
  let html = await engine.parseAndRender(layout, { template: { name: templateName, suffix: null }, ...extra });
  html = html.replace('___CONTENT___', content)
    .replace('</head>', `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@200;300;400;500&display=swap"><style>:root{--font-heading:'Outfit',sans-serif;--font-body:'Outfit',sans-serif}</style></head>`);
  fs.writeFileSync(path.join(OUT, `${name}.html`), html);
}

(async () => {
  fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
  const keep = ['base.css', 'velreya.css', 'boutique.css', 'theme.js', 'velreya-logo.png', 'velreya-logo-dark.png'];
  for (const f of keep) fs.copyFileSync(path.join(THEME, 'assets', f), path.join(OUT, 'assets', f));
  await page('index', 'index.json');
  const builder = await renderSection('discovery-builder', { type: 'discovery-builder', settings: { context: 'modal' } });
  let html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
  // put the atelier straight into the dialog (no Section Rendering API offline)
  html = html.replace(/(<div class="atelier-dialog__inner" data-discovery-target>)[\s\S]*?(<\/div>\s*<\/dialog>)/, (m, a, b) => a + builder + b);
  // Shopify-only routes have no page here: point them at '#'
  html = html.replace(/href="\/(?!\/)[^"]*"/g, 'href="#"').replace(/action="\/[^"]*"/g, 'action="#"');
  html = html.replace('<title>', '<meta name="robots" content="noindex">\n    <title>');
  // showcase only: give every tagged bottle its own fragrance bottle (tools/showcase-bottles)
  const bottleDir = path.join(__dirname, 'showcase-bottles');
  if (fs.existsSync(bottleDir)) {
    for (const f of fs.readdirSync(bottleDir)) fs.copyFileSync(path.join(bottleDir, f), path.join(OUT, 'assets', f));
    html = html.replace(/<img src="assets\/velreya-bottle\.webp"([^>]*?) data-fragrance="([a-z0-9-]+)">/g, (m, attrs, h) =>
      fs.existsSync(path.join(bottleDir, `bottle-${h}.webp`)) ? `<img src="assets/bottle-${h}.webp"${attrs}>` : m);
  }
  // no real bag offline: honest wording on the confirmation screen
  html = html.replace('Added to your bag', 'Your selection');
  html = html.replace('"Add discovery set to bag"', '"Confirm my selection"');
  html = html.replace(/<a class="btn btn--gold" href="#">View bag<\/a>\s*/, '');
  fs.writeFileSync(path.join(OUT, 'index.html'), html);
  // offline behaviour for the copied script: no fetch for the atelier, confirmation instead of a cart
  let js = fs.readFileSync(path.join(OUT, 'assets', 'theme.js'), 'utf8');
  const a1 = "    if (dialogLoaded) return;";
  const a2 = "      if (!this.bundleReady || !this.variantId || ids.some((id) => !id)) return this.flash(S.notReady);";
  if (!js.includes(a1) || !js.includes(a2)) throw new Error('theme.js patch anchors not found');
  js = js.replace(a1, "    if (dialogLoaded || $('discovery-builder', dialog)) return;");
  js = js.replace(a2, "      if (window.VelreyaStatic) { const chosen = this.selection.slice(); this.selection = []; this.render(); return this.showDone(chosen); }\n" + a2);
  fs.writeFileSync(path.join(OUT, 'assets', 'theme.js'), js);
  html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8').replace('<script src="assets/theme.js"', '<script>window.VelreyaStatic = true;</script>\n    <script src="assets/theme.js"');
  fs.writeFileSync(path.join(OUT, 'index.html'), html);
  const missing = html.match(/\[missing [^\]]+\]/g);
  console.log('static build done', missing ? missing : 'no missing translations');
})().catch((e) => { console.error(e.message); process.exit(1); });
