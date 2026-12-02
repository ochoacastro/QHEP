// v291: crea una página pequeña por cada producto (p/<tienda>/<producto>.html) y por cada color con foto propia
// (p/<tienda>/<producto>-<código del color>.html), para que WhatsApp, Facebook y Google muestren la foto, el nombre
// y el precio al compartir el enlace. Al abrirla, la persona pasa al producto dentro de Mi Pradera.
// Lee las tiendas y productos públicos de Firestore (lectura pública) sin claves. La ejecuta la acción
// .github/workflows/noticias.yml cada hora; también se puede correr a mano:  node tools/productos.mjs
// Prueba sin internet: STORES_JSON=tiendas.json PRODUCTS_JSON=productos.json node tools/productos.mjs
import fs from 'fs'; import path from 'path';
import { authHeaders } from './fs-auth.mjs'; // v379: lectura identificada si existe el secreto FB_SA
const SITE = 'https://mipradera.com.co/', PROJECT = 'qhep-b812f', ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'p'), IMG = path.join(OUT, 'img'), GRACE = 3 * 864e5;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const okId = s => /^[A-Za-z0-9_-]{1,80}$/.test(String(s || ''));
const money = n => Number(n) > 0 ? new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Number(n)) : 'Consultar precio'; // v439: producto sin precio
// igual que csv(), vId() y pimgs() de la página: el código de cada color tiene que coincidir con el que muestra la página
const csv = v => String(v || '').split(',').map(x => x.replace(/\|/g, '').trim()).filter(Boolean).slice(0, 12);
const vId = (p, c) => { let h = 0; for (const ch of String(p.id) + '|' + c) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return String(1000000 + h % 9000000) };
const pimgs = p => Array.isArray(p.imgs) && p.imgs.length ? p.imgs : (p.img ? [p.img] : []);
function val(v) {
  if (!v) return null; if ('stringValue' in v) return v.stringValue; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue; if ('arrayValue' in v) return (v.arrayValue.values || []).map(val);
  if ('mapValue' in v) { const o = {}; for (const [k, x] of Object.entries(v.mapValue.fields || {})) o[k] = val(x); return o } return null
}
async function load(coll, env) {
  if (process.env[env]) return JSON.parse(fs.readFileSync(process.env[env], 'utf8'));
  const L = []; let tok = '';
  do {
    const u = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/${coll}?pageSize=300${tok ? '&pageToken=' + encodeURIComponent(tok) : ''}`;
    const r = await fetch(u, { headers: await authHeaders() }); if (!r.ok) throw new Error('Firestore respondió ' + r.status + ': ' + (await r.text()).slice(0, 300));
    const j = await r.json(); for (const d of j.documents || []) { const o = {}; for (const [k, x] of Object.entries(d.fields || {})) o[k] = val(x); o._doc = d.name.split('/').pop(); L.push(o) }
    tok = j.nextPageToken || ''
  } while (tok);
  return L
}
const written = new Set();
function put(file, data) { fs.mkdirSync(path.dirname(file), { recursive: true }); written.add(path.resolve(file)); const old = fs.existsSync(file) ? fs.readFileSync(file) : null; const buf = Buffer.isBuffer(data) ? data : Buffer.from(data); if (!old || !old.equals(buf)) fs.writeFileSync(file, buf) }
// las fotos guardadas dentro del documento (data:image/...) se vuelven archivos, para que WhatsApp las pueda ver
function imgUrl(u, name) {
  if (!u || typeof u !== 'string') return '';
  const m = u.match(/^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/);
  if (m) { const ext = m[1] === 'jpeg' ? 'jpg' : m[1], f = name + '.' + ext; put(path.join(IMG, f), Buffer.from(m[2], 'base64')); return SITE + 'p/img/' + f }
  if (/^https:\/\//.test(u)) return u;
  return ''
}
const CSS = `:root{--bg:#f5f5f7;--card:#fff;--ink:#1d1d1f;--muted:#6e6e73;--blue:#0071e3;color-scheme:light dark}
@media (prefers-color-scheme:dark){:root{--bg:#000;--card:#1c1c1e;--ink:#f5f5f7;--muted:#a1a1a6}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:'Rubik',-apple-system,BlinkMacSystemFont,system-ui,'Segoe UI',Roboto,sans-serif;line-height:1.5}
main{max-width:560px;margin:0 auto;padding:16px}.card{background:var(--card)}img{display:block;width:100%;max-height:70vh;object-fit:contain;background:#000}
.in{padding:18px 20px 22px}h1{font-size:26px;line-height:1.2;margin:0 0 6px}.pr{font-size:24px;font-weight:800;margin:0 0 6px}.by{color:var(--muted);margin:0 0 16px}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:10px 22px;background:var(--blue);color:#fff;font-weight:800;text-decoration:none;text-transform:uppercase;letter-spacing:.03em}`;
function page({ title, desc, url, img, go, name, price, store, color }) {
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(url)}"><link rel="icon" href="/icon-192.png">
<meta property="og:type" content="product"><meta property="og:site_name" content="Mi Pradera"><meta property="og:locale" content="es_CO"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(img || SITE + 'og-image.png?v=2')}"><meta name="twitter:card" content="summary_large_image">
<style>${CSS}</style>
<script>(function(){var q=location.search.slice(1);location.replace(${JSON.stringify(go)}+(q?(${JSON.stringify(go)}.indexOf('?')<0?'?':'&')+q:''))})()</script>
</head><body><main><div class="card">${img ? `<img src="${esc(img)}" alt="${esc(name)}">` : ''}<div class="in"><h1>${esc(name)}${color ? ' · ' + esc(color) : ''}</h1><p class="pr">${esc(money(price))}</p><p class="by">Vendido por ${esc(store)} en Mi Pradera</p><a class="btn" href="${esc(go)}">Ver el producto</a></div></div></main></body></html>
`
}
const [stores, prods] = await Promise.all([load('stores', 'STORES_JSON'), load('products', 'PRODUCTS_JSON')]);
const now = Date.now(), live = s => !s.hidden && !s.age && (!('pexp' in s) || (Number(s.pexp) || 0) + GRACE > now);
const S = {}; for (const s of stores) { const id = s.id || s._doc; if (okId(id) && live(s)) S[id] = s }
let n = 0; const LIST = [];/* v305: lista de páginas creadas (la página la usa para el enlace del pedido) */
for (const p of prods) {
  const sid = p.sid, s = S[sid]; if (!s || !okId(p.id) || !p.name) continue;
  const base = SITE + 'p/' + sid + '/' + p.id, go = SITE + '?producto=' + encodeURIComponent(sid) + '/' + encodeURIComponent(p.id)/* v304: formato sin «#» */, main0 = pimgs(p)[0];
  const desc = (p.out ? 'Agotado. ' : '') + 'Vendido por ' + s.name + ' en Mi Pradera, Pradera (Valle del Cauca).';
  LIST.push(sid + '/' + p.id); put(path.join(OUT, sid, p.id + '.html'), page({ title: p.name + ' – ' + money(p.price), desc, url: base + '.html', img: imgUrl(main0, sid + '-' + p.id), go, name: p.name, price: p.price, store: s.name }));
  n++;
  // una página por color que tenga su propia foto
  for (const c of csv(p.color)) {
    const ci = (Array.isArray(p.cimgs) ? p.cimgs : []).find(x => x && x.c === c), im = ci && (ci.i || (Array.isArray(ci.g) && ci.g[0])); if (!im) continue;
    const v = vId(p, c);
    LIST.push(sid + '/' + p.id + '-' + v); put(path.join(OUT, sid, p.id + '-' + v + '.html'), page({ title: p.name + ' (' + c + ') – ' + money(p.price), desc, url: base + '-' + v + '.html', img: imgUrl(im, sid + '-' + p.id + '-' + v), go: go + '&v=' + v, name: p.name, price: p.price, store: s.name, color: c }));
    n++
  }
}
put(path.join(OUT, 'lista.json'), JSON.stringify(LIST.sort()));
// v512: una página por tienda (p/<tienda>.html) para que Google encuentre cada tienda y WhatsApp muestre su foto y su nombre.
// Es una página de verdad (nombre, categoría, barrio, dirección, horario, teléfono y productos, con datos para Google);
// solo pasa sola a la tienda de Mi Pradera si el enlace trae ?a=1 (el que comparte la página, v512 en src/). Así Google
// lee la página y quien recibe el enlace por WhatsApp entra directo. p/tiendas.json lista las tiendas con página.
const DSEM = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
function horas(s) {
  const o = []; const h = s.hrs && typeof s.hrs === 'object' ? s.hrs : null;
  if (h) for (let d = 0; d < 7; d++) { const v = String(h[d] || '').split(',').map(p => p.split('-')).filter(p => /^\d\d:\d\d$/.test(p[0]) && /^\d\d:\d\d$/.test(p[1])); if (v.length) o.push([d, v]) }
  else if (Array.isArray(s.days) && /^\d\d:\d\d$/.test(s.open || '') && /^\d\d:\d\d$/.test(s.close || '')) for (const d of s.days) if (d >= 0 && d < 7) o.push([d, [[s.open, s.close]]]);
  return o
}
const h12 = t => { let [H, M] = t.split(':').map(Number); const pm = H >= 12; H = H % 12 || 12; return H + ':' + String(M).padStart(2, '0') + (pm ? ' p. m.' : ' a. m.') };
const telTxt = t => { const d = String(t || '').replace(/\D/g, '').slice(-10); return d.length === 10 ? d.slice(0, 3) + ' ' + d.slice(3, 6) + ' ' + d.slice(6) : '' };
const CSS_T = `.lg{width:96px;height:96px;object-fit:contain;background:#fff;border-radius:18px;margin:0 0 12px}.cat{color:var(--muted);margin:0 0 10px}
.dl{margin:14px 0;display:grid;gap:6px}.dl b{display:block}.ps{list-style:none;padding:0;margin:8px 0 0}.ps li{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid #8883}
.ps a{color:inherit}.dl a,.by a{color:var(--blue)}h2{font-size:19px;margin:22px 0 4px}.row{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}.btn.g{background:transparent;color:var(--blue);border:2px solid var(--blue)}`;
function tiendaPage(s, sid, ps) {
  const url = SITE + 'p/' + sid + '.html', go = SITE + '?tienda=' + encodeURIComponent(sid), cat = s.cat || 'Tienda', zona = s.zone ? s.zone + ', ' : '';
  const gal = (Array.isArray(s.gal) ? s.gal : []).map(x => typeof x === 'string' ? x : x && (x.u || x.i)).filter(Boolean);
  const logo = s.logo ? imgUrl(s.logo, 't-' + sid + '-logo') : '', foto = imgUrl(gal[0] || s.cover || (ps.map(p => pimgs(p)[0]).find(Boolean)) || '', 't-' + sid);
  const img = logo || foto/* v532: al compartir la tienda sale su logo (si no tiene, la foto del lugar o de un producto) */;
  const title = s.name + ' – ' + cat + ' en ' + zona + 'Pradera';
  const desc = (s.desc ? String(s.desc).trim().replace(/\.?$/, '. ') : '') + cat + ' en ' + zona + 'Pradera (Valle del Cauca). Mira sus productos y escríbele por WhatsApp en Mi Pradera.';
  const H = horas(s), tel = s.notel === true ? ''/* v533: la tienda no muestra su número */ : telTxt(s.wa), dir = [s.addr, s.zone].filter(Boolean).join(', ');
  const ld = { '@context': 'https://schema.org', '@type': 'Store', name: s.name, url, description: desc, image: img || undefined, telephone: tel ? '+57 ' + tel : undefined,
    address: { '@type': 'PostalAddress', streetAddress: s.addr || undefined, addressLocality: 'Pradera', addressRegion: 'Valle del Cauca', addressCountry: 'CO' },
    geo: isFinite(s.lat) && isFinite(s.lng) && s.lat != null && s.lng != null ? { '@type': 'GeoCoordinates', latitude: +s.lat, longitude: +s.lng } : undefined,
    openingHoursSpecification: H.length ? H.flatMap(([d, v]) => v.map(([a, b]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: DSEM[d], opens: a, closes: b }))) : undefined };
  const prods = ps.slice(0, 60).map(p => `<li><a href="${esc(SITE + 'p/' + sid + '/' + p.id + '.html')}">${esc(p.name)}</a><span>${esc(money(p.price))}</span></li>`).join('');
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(url)}"><link rel="icon" href="/icon-192.png">
<meta property="og:type" content="business.business"><meta property="og:site_name" content="Mi Pradera"><meta property="og:locale" content="es_CO"><meta property="og:title" content="${esc(s.name + ' en Mi Pradera')}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(img || SITE + 'og-image.png?v=2')}"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<style>${CSS}${CSS_T}</style>
<script>(function(){if(/[?&]a=1(&|$)/.test(location.search))location.replace(${JSON.stringify(go)})})()</script>
</head><body><main><div class="card">${foto ? `<img src="${esc(foto)}" alt="${esc(s.name)}">` : ''}<div class="in">${logo ? `<img class="lg" src="${esc(logo)}" alt="Logo de ${esc(s.name)}">` : ''}<h1>${esc(s.name)}</h1><p class="cat">${esc(cat)}${s.zone ? ' · ' + esc(s.zone) : ''} · Pradera, Valle del Cauca</p>${s.desc ? `<p>${esc(s.desc)}</p>` : ''}
<div class="dl">${dir ? `<div><b>Dirección</b>${esc(dir)}${s.ref ? ' (' + esc(s.ref) + ')' : ''}</div>` : ''}${tel ? `<div><b>Teléfono y WhatsApp</b><a href="tel:+57${tel.replace(/ /g, '')}">${esc(tel)}</a></div>` : ''}${H.length ? `<div><b>Horario</b>${H.map(([d, v]) => esc(DIAS[d] + ': ' + v.map(([a, b]) => h12(a) + ' a ' + h12(b)).join(' y '))).join('<br>')}</div>` : ''}${s.delivery ? `<div><b>Domicilios</b>${esc(s.delivery)}</div>` : ''}</div>
<div class="row"><a class="btn" href="${esc(go)}">Ver la tienda en Mi Pradera</a>${tel ? `<a class="btn g" href="https://wa.me/57${tel.replace(/ /g, '')}">WhatsApp</a>` : ''}</div>
${prods ? `<h2>Productos</h2><ul class="ps">${prods}</ul>` : ''}</div></div><p class="by" style="text-align:center;margin-top:18px"><a href="${SITE}">Mi Pradera</a>: tiendas, servicios, arriendos y clasificados de Pradera.</p></main></body></html>
`
}
const TL = [], SM = [];
for (const [sid, s] of Object.entries(S)) {
  if (!s.name) continue;
  const ps = prods.filter(p => p.sid === sid && okId(p.id) && p.name && !p.hidden);
  put(path.join(OUT, sid + '.html'), tiendaPage(s, sid, ps)); TL.push(sid); SM.push(SITE + 'p/' + sid + '.html');
}
for (const k of LIST) SM.push(SITE + 'p/' + k + '.html');
// v528: una página por anuncio (p/c/<clasificado>.html y p/a/<arriendo, venta o vehículo>.html) para que WhatsApp muestre la foto,
// el título y el precio del anuncio al compartirlo (antes salía la foto de la página: WhatsApp no lee lo que va después de «#»).
// Al abrirla, la persona pasa sola al anuncio dentro de Mi Pradera. p/anuncios.json lista las que existen (la usa v528 en src/).
const AL = [];
try {
  const [com, ads] = await Promise.all([load('community', 'COMMUNITY_JSON'), load('ads', 'ADS_JSON')]);
  const TIPO = { arr: ' en arriendo', casa: ' en venta', veh: ' en venta' }, UNO = { arr: 'Arriendo', casa: 'Venta de inmueble', veh: 'Venta de vehículo' };
  // v529: inmueble o vehículo sin fotos → la imagen de muestra de su tipo en JPG (img/muestra/og/, 1200 x 630), con la misma regla
  // de la página (clave() en src/codigo/v485-anuncio-sin-foto.js). El local no tiene imagen todavía: sale la de Mi Pradera.
  const muestra = a => {
    const t = String((a.f && (a.f.ptype || a.f.vtype)) || ''); let k;
    if (a.type === 'veh') k = /moto/i.test(t) ? 'moto' : /bici/i.test(t) ? 'bicicleta' : /camioneta|campero/i.test(t) ? 'camioneta' : 'carro';
    else k = /apartaestudio/i.test(t) ? 'apartaestudio' : /oficina/i.test(t) ? 'oficina' : /apart/i.test(t) ? 'apartamento' : /habitaci/i.test(t) ? 'habitacion' : /local/i.test(t) ? '' : /bodega/i.test(t) ? 'bodega' : /finca/i.test(t) ? 'finca' : /lote/i.test(t) ? 'lote' : 'casa';
    return k ? SITE + 'img/muestra/og/' + k + '.jpg' : ''
  };
  const corto = t => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > 160 ? t.slice(0, 157).replace(/\s\S*$/, '') + '…' : t };
  const anuncio = ({ k, id, title, label, price, zone, text, img }) => {
    const url = SITE + 'p/' + k + '/' + id + '.html', go = SITE + (k === 'c' ? '?clasificado=' : '?anuncio=') + encodeURIComponent(id)/* v530: sin «#» (WhatsApp y la app instalada lo pierden) */, pr = Number(price) > 0 ? money(price) + (label.mes ? ' al mes' : '') : '';
    const sub = [label.t, pr, (zone ? zone + ', ' : '') + 'Pradera'].filter(Boolean).join(' · '), desc = corto(text) || sub + '. Míralo en Mi Pradera.';
    return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title + (pr ? ' – ' + pr : ''))}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(url)}"><link rel="icon" href="/icon-192.png">
<meta property="og:type" content="article"><meta property="og:site_name" content="Mi Pradera"><meta property="og:locale" content="es_CO"><meta property="og:title" content="${esc(title + (pr ? ' – ' + pr : ''))}"><meta property="og:description" content="${esc(sub + (corto(text) ? '. ' + corto(text) : ''))}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(img || SITE + 'og-image.png?v=2')}"><meta name="twitter:card" content="summary_large_image">
<style>${CSS}</style>
<script>location.replace(${JSON.stringify(go)})</script>
</head><body><main><div class="card">${img ? `<img src="${esc(img)}" alt="${esc(title)}">` : ''}<div class="in"><h1>${esc(title)}</h1>${pr ? `<p class="pr">${esc(pr)}</p>` : ''}<p class="by">${esc(sub)}</p>${text ? `<p>${esc(corto(text))}</p>` : ''}<a class="btn" href="${esc(go)}">Ver el anuncio</a></div></div></main></body></html>
`
  };
  for (const c of com) {
    const id = c.id || c._doc; if (!okId(id) || !c.title || c.hidden || c.hid || !(Number(c.exp) > now)) continue;
    const img = imgUrl(c.img || (Array.isArray(c.imgs) && c.imgs[0]) || '', 'c-' + id);
    put(path.join(OUT, 'c', id + '.html'), anuncio({ k: 'c', id, title: c.title, label: { t: 'Clasificado' }, price: c.price, zone: c.zone, text: c.text, img }));
    AL.push('c/' + id);
  }
  for (const a of ads) {
    const id = a.id || a._doc, f = a.f && typeof a.f === 'object' ? a.f : {};
    if (!okId(id) || !a.title || !UNO[a.type] || a.hidden || a.closed || !((Number(a.renewed || a.ts) || 0) + 60 * 864e5 > now)) continue;
    const t = f.ptype || f.vtype, img = imgUrl(pimgs(a)[0] || '', 'a-' + id) || muestra(a)/* v529: sin fotos, la imagen de muestra de su tipo */;
    put(path.join(OUT, 'a', id + '.html'), anuncio({ k: 'a', id, title: a.title, label: { t: t ? t + TIPO[a.type] : UNO[a.type], mes: a.type === 'arr' }, price: a.price, zone: a.zone, text: a.desc, img }));
    AL.push('a/' + id); SM.push(SITE + 'p/a/' + id + '.html');
  }
  put(path.join(OUT, 'anuncios.json'), JSON.stringify(AL.sort()));
  console.log(AL.length + ' páginas de anuncios listas');
} catch (e) { // si falla la lectura, se conservan las páginas y fotos de anuncios que ya había (la limpieza de abajo no las toca)
  console.log('v528: no se pudieron crear las páginas de anuncios: ' + e.message);
  for (const d of ['a', 'c']) { const dir = path.join(OUT, d); if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) written.add(path.resolve(dir, f)) }
  if (fs.existsSync(IMG)) for (const f of fs.readdirSync(IMG)) if (/^[ac]-/.test(f)) written.add(path.resolve(IMG, f));
}
put(path.join(OUT, 'tiendas.json'), JSON.stringify(TL.sort()));
put(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${SM.map(u => `  <url><loc>${esc(u)}</loc><changefreq>weekly</changefreq><priority>${/\/p\/[^/]+\.html$/.test(u) ? '0.7' : '0.5'}</priority></url>`).join('\n')}
</urlset>
`);
console.log(TL.length + ' páginas de tiendas listas');
// borra páginas y fotos de productos que ya no existen o que ya no están a la vista
function sweep(dir) { if (!fs.existsSync(dir)) return; for (const f of fs.readdirSync(dir)) { const fp = path.resolve(dir, f), st = fs.statSync(fp); if (st.isDirectory()) { sweep(fp); if (!fs.readdirSync(fp).length) fs.rmdirSync(fp) } else if (!written.has(fp) && /\.(html|jpg|png|webp)$/.test(f)) { fs.unlinkSync(fp); console.log('borrada', path.relative(ROOT, fp)) } } }
sweep(OUT);
console.log(n + ' páginas de productos listas');
