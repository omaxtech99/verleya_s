// Packs html-version/ into ONE self-contained file: velreya-showcase.html
// (CSS and JS inlined; each image embedded once as a data URI and assigned to its <img> tags on load).
// Usage: node build-showcase.js ../html-version ../html-version/velreya-showcase.html
const fs = require('fs');
const path = require('path');

const [dir, out] = process.argv.slice(2);
let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');

// 1. Inline stylesheets
html = html.replace(/<link rel="stylesheet" href="assets\/([^"]+\.css)"[^>]*>/g, (m, f) =>
  `<style>/* ${f} */\n${fs.readFileSync(path.join(dir, 'assets', f), 'utf8')}\n</style>`);

// 2. Move the deferred theme script inline, just before </body> (same timing as defer)
const jsTag = /<script src="assets\/theme\.js" defer="defer"><\/script>/;
if (!jsTag.test(html)) throw new Error('theme.js tag not found');
html = html.replace(jsTag, '');
const js = fs.readFileSync(path.join(dir, 'assets', 'theme.js'), 'utf8').replace(/<\/script/gi, '<\\/script');

// 3. Embed each image once; <img> tags reference it by key
const images = {};
const mime = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
html = html.replace(/src="assets\/([^"]+\.(?:webp|png|jpg))"/g, (m, f) => {
  const key = path.basename(f, path.extname(f));
  if (!images[key]) images[key] = `data:${mime[path.extname(f)]};base64,${fs.readFileSync(path.join(dir, 'assets', f)).toString('base64')}`;
  return `src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" data-img="${key}"`;
});
const imgScript = `<script>(function(){var I=${JSON.stringify(images)};document.querySelectorAll('img[data-img]').forEach(function(el){var s=I[el.getAttribute('data-img')];if(s)el.src=s;});})();</script>`;

html = html.replace('</body>', () => `${imgScript}\n<script>\n${js}\n</script>\n</body>`);
if (/assets\//.test(html.replace(/data:[^"']+/g, ''))) throw new Error('an assets/ reference is left');
fs.writeFileSync(out, html);
console.log('wrote', out, (fs.statSync(out).size / 1024).toFixed(0) + ' KB', 'images:', Object.keys(images).join(', '));
