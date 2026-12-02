// Pruebas automáticas de la página (index.html) con un navegador de verdad (Playwright) y un Firebase falso
// (firebase-falso.js): no toca la base de datos real ni internet. Cada prueba abre la página en tamaño celular.
// Uso:  cd tests && npm install && npx playwright install chromium && node pagina/pruebas.cjs
// Si una prueba falla, termina con error y dice cuál. Cada bloque dice qué versión de la página cubre.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), FB = fs.readFileSync(path.join(__dirname, 'firebase-falso.js'), 'utf8');
const ADMIN_UID = 'KUowZZ25CePVc9IXGmhCLVbbSIB3';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.css': 'text/css' };

// servidor local de la carpeta del proyecto
function serve() {
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, u === '/' ? 'index.html' : u);
      if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end() }
      fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end() } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(b) });
    }).listen(0, '127.0.0.1', () => ok(s));
  });
}

let browser, base, fallas = 0, total = 0;
const check = (nombre, ok, detalle) => { total++; if (ok) console.log('  ✔ ' + nombre); else { fallas++; console.log('  ✘ ' + nombre + (detalle ? '  → ' + detalle : '')) } };

// abre la página: dark = modo oscuro; admin = modo administrador con sesión; user = sesión de Firebase; seed = documentos iniciales
async function abrir({ dark = false, admin = false, user = null, seed = {}, ruta = '', ancho = 390, alto = 844 } = {}) { // ancho/alto: tamaño de pantalla (v430) // ruta: por ejemplo '?panel#/clasificado' (v429)
  const ctx = await browser.newContext({ viewport: { width: ancho, height: alto }, colorScheme: dark ? 'dark' : 'light', serviceWorkers: 'block' });
  await ctx.route(/gstatic\.com\/firebasejs\//, r => r.fulfill({ body: /app-compat/.test(r.request().url()) ? FB : '', contentType: 'application/javascript' }));
  const pedidos = { recaptcha: 0 };
  await ctx.route(/google\.com\/recaptcha/, r => { pedidos.recaptcha++; r.fulfill({ contentType: 'application/javascript', body: 'window.grecaptcha={ready:f=>f(),execute:async()=>"TOKEN"}' }) });
  await ctx.route(/workers\.dev|googleapis|firebaseio|accounts\.google|cdnjs|ytimg|fonts\.|maps\./, r => r.fulfill({ status: 500, body: '' }));
  if (admin) await ctx.route(/\/index\.html/, async r => { const res = await r.fetch(); let t = await res.text(); t = t.replace("if(k&&sha256(k)===ADMIN_HASH)return'admin'", "if(k)return'admin'"); r.fulfill({ response: res, body: t }) });
  await ctx.addInitScript(([d, u, s]) => { localStorage.setItem('qh_cookies', '1'); if (d) localStorage.setItem('qh_theme', 'dark'); window.__authUser = u; window.__seed = s }, [dark, admin ? { uid: ADMIN_UID, isAnonymous: false, email: 'admin@x.co' } : user, seed]);
  const p = await ctx.newPage(); p.errores = []; p.danados = [];
  p.on('pageerror', e => p.errores.push(e.message));
  p.on('console', m => { if (/Content Security Policy|Refused to/.test(m.text())) p.errores.push(m.text().slice(0, 160)); if (/^v413:/.test(m.text())) p.danados.push(m.text().slice(0, 160)) }); // v413: ninguna publicación bien hecha debe ser corregida
  await p.goto(base + '/index.html' + (admin ? '?admin=x' : ruta)); await p.waitForTimeout(3000);
  await p.evaluate(() => document.querySelectorAll('.qtour,.qhb').forEach(x => x.remove()));
  p.pedidos = pedidos; p.cerrar = () => ctx.close(); return p;
}
const sinErrores = (p, quien) => check(quien + ': sin errores', !p.errores.length && (p.raros || !(p.danados || []).length), p.errores.concat(p.raros ? [] : p.danados || []).join(' | '));
const conCuenta = p => p.evaluate(() => { roleShown = true; S.user = { id: 'd', name: 'Ana Pérez', email: 'ana@x.co', wa: '3155555233', pw: 1, k: 'kA' }; save(); try { syncUI() } catch (e) {} });

const PRUEBAS = {
  async inicio() { // v370 inicio limpio, v375 «Lo más reciente», v378 logo y reCAPTCHA bajo demanda
    for (const dark of [false, true]) {
      const p = await abrir({ dark }), m = dark ? 'oscuro' : 'claro';
      check('Inicio (' + m + ') se dibuja', await p.evaluate(() => !!document.querySelector('.hub .hubhero h2')));
      check('Primera pestaña es «Lo más reciente»', await p.evaluate(() => /Lo más reciente/.test((document.querySelector('.hswt button') || {}).textContent || '')));
      check('Carrusel: primero «Inscribe tu negocio» (v493, lleva a /inscribir), después «Te lo publicamos» (v504, lleva a /publicar) y «Publica tu anuncio gratis»', await p.evaluate(() => { const c = [...document.querySelectorAll('.bzcs > .bzc')], h = c.map(x => (x.querySelector('h3') || {}).textContent || ''), a = c[0] && c[0].querySelector('a.bzb'), d = document.querySelectorAll('.bzcd [data-bzdot]').length;
        return h[0] === 'Inscribe tu negocio' && h[1] === 'Te lo publicamos' && /\/publicar$/.test((c[1].querySelector('a.bzb') || {}).href || '') && /Publica tu anuncio gratis/.test(h[2]) && !!a && /\/inscribir$/.test(a.href) && d === c.length && document.querySelector('.bzcd [data-bzdot="0"]').getAttribute('aria-current') === 'true' }));
      check('Sin la tarjeta «¿Tienes un negocio en Pradera?»: queda solo el formulario de inscripción', await p.evaluate(() => !document.querySelector('.bzcs .bzf') && !/Tienes un negocio en Pradera/.test(document.querySelector('.bzcar').textContent) && bizCta('none') === ''));
      check('Abajo, «Te lo publicamos» (v504) va debajo de «Inscribe tu negocio» y lleva a /publicar', await p.evaluate(() => { const i = document.querySelector('.qhins:not(.qhpub)'), b = document.querySelector('.qhpub'); return !!i && !!b && i.nextElementSibling === b && /\/publicar$/.test(b.href) && /Te lo publicamos/.test(b.textContent) }));
      check('El logo carga desde su archivo', await p.evaluate(() => { const i = document.querySelector('#home img'); return !!i && /logo-mp(-oscuro)?\.webp$/.test(i.src) && i.complete && i.naturalWidth > 0 }));
      check('Las imágenes de categorías y pagos existen como archivos', await p.evaluate(async () => { const l = ['img/cat-moda.webp', 'img/cat-inmuebles.webp', 'img/pago-bre.jpg', 'img/pago-nequi.jpg']; for (const u of l) { const r = await fetch(u); if (!r.ok) return false } return /img\/cat-/.test(JSON.stringify(MLIMG)) }));
      check('reCAPTCHA no se descarga al abrir', p.pedidos.recaptcha === 0, p.pedidos.recaptcha + ' pedidos');
      sinErrores(p, 'Inicio ' + m); await p.cerrar();
    }
  },
  async admin() { // las 12 pestañas del panel
    for (const dark of [false, true]) {
      const p = await abrir({ dark, admin: true });
      const tabs = await p.evaluate(() => [...new Set([...document.querySelectorAll('[data-act="at"]')].map(x => x.dataset.v))]);
      for (const t of tabs) { await p.evaluate(t => { const e = document.querySelector('[data-act="at"][data-v="' + t + '"]'); e && e.click() }, t); await p.waitForTimeout(250) }
      check('Admin (' + (dark ? 'oscuro' : 'claro') + '): abre ' + tabs.length + ' pestañas', tabs.length >= 12, tabs.join(','));
      sinErrores(p, 'Admin'); await p.cerrar();
    }
  },
  async registro() { // v368 registro en un paso, v371 celular ya usado
    const p = await abrir({ seed: { 'tels/3009998877': { uid: 'otro', k: 'kO' } } });
    await p.evaluate(() => {
      window.rcToken = async () => 't'; window.__log = [];
      const mk = em => ({ email: em, emailVerified: false, displayName: '', async updateProfile(o) { this.displayName = o.displayName }, async sendEmailVerification() { __log.push('enlace') }, async reload() { if (window.__ok) this.emailVerified = true }, async delete() { __log.push('borrada') } });
      const A = { currentUser: null, async createUserWithEmailAndPassword(em) { this.currentUser = mk(em); __log.push('creada'); return { user: this.currentUser } }, async signOut() { this.currentUser = null } };
      window.authB = async () => A; firebase.auth = Object.assign(() => ({ currentUser: { uid: 'anon', isAnonymous: true }, signInWithEmailAndPassword: async () => {}, onAuthStateChanged() {}, signOut: async () => {} }), firebase.auth);
      regForm();
    });
    await p.waitForTimeout(300);
    check('Registro sin «Repite la contraseña»', await p.evaluate(() => !document.getElementById('r-pw2') && !!document.getElementById('r-pw')));
    const llenar = async tel => { await p.fill('#r-name', 'Ana Pérez'); await p.fill('#r-em', 'ana@x.co'); await p.fill('#r-tel', tel); await p.fill('#r-pw', 'Clave1234'); await p.check('#u-ok') };
    await llenar('3009998877'); await p.click('#reg-go'); await p.waitForTimeout(500);
    check('No deja registrar un celular de otra cuenta', /otra cuenta/.test(await p.evaluate(() => document.getElementById('err').textContent)));
    await p.fill('#r-tel', '3155555233'); await p.click('#reg-go'); await p.waitForTimeout(600);
    check('Después de «Registrarme» pide abrir el enlace', await p.evaluate(() => !!document.getElementById('rw')));
    await p.evaluate(() => { closeModal(1); window.__ok = true }); await p.waitForTimeout(3800);
    const u = await p.evaluate(() => S.user && S.user.email + '|' + S.user.wa);
    check('Al confirmar el correo entra solo', u === 'ana@x.co|3155555233', u);
    sinErrores(p, 'Registro'); await p.cerrar();
  },
  async pedido() { // pedir por WhatsApp sin cuenta (v416) y con cuenta (v424: ya no se pide la dirección con mapa)
    const p = await abrir();
    await p.evaluate(() => { QH.push = () => {}; window.open = u => { window.__wa = decodeURIComponent(u) }; S.stores.push({ id: 'sw', name: 'Tienda WA', wa: '3001234567', pays: ['cash'], products: [{ id: 'p2', name: 'Arroz', price: 4000, imgs: [] }] }); S.cart = { 'sw|p2||': 2 }; save(); openCart() });
    await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('[data-act="order"][data-id="sw"]').click()); await p.waitForTimeout(400);
    check('Sin cuenta, pedir abre «Tus datos para el pedido» (v416), no «Registrarme»', /Tus datos para el pedido/.test(await p.evaluate(() => (document.querySelector('#ov h2') || {}).textContent || '')));
    await p.evaluate(() => { closeModal(1); S.user = { id: 'u9', name: 'Ana Pérez', email: 'a@x.co', wa: '3112223344', pw: 1, k: 'kN' }; save(); syncUI() }); await p.waitForTimeout(400);
    await p.evaluate(() => { openCart(); document.querySelector('[data-act="order"][data-id="sw"]').click() }); await p.waitForTimeout(600);
    check('Con cuenta, pedir abre «Tus datos para el pedido», sin dirección con mapa (v424)', /Tus datos para el pedido/.test(await p.evaluate(() => (document.querySelector('#ov h2') || {}).textContent || '')) && await p.evaluate(() => !document.querySelector('#ov #ad-map, #ov .adq')));
    check('La ventana queda encima del carrito (v416)', await p.evaluate(() => { const h = document.querySelector('#ov h2'), r = h.getBoundingClientRect(), t = document.elementFromPoint(r.x + 5, r.y + 5); return !!t && !!t.closest('#ov') }));
    await p.evaluate(() => { const z = document.querySelector('#ov .znsel'); z.value = 'Centro'; z.dispatchEvent(new Event('change', { bubbles: true })); document.getElementById('iv-d').value = 'Calle 5 # 3-20'; document.querySelector('[data-ivgo="ped"]').click() });
    await p.waitForTimeout(1200);
    const wa = await p.evaluate(() => window.__wa || '');
    check('El WhatsApp lleva cliente, teléfono y dirección', /Cliente: Ana Pérez/.test(wa) && /3112223344/.test(wa) && /Calle 5/.test(wa), wa.slice(0, 120));
    sinErrores(p, 'Pedido'); await p.cerrar();
  },
  async direccion() { // v372 la pregunta del mapa no se repite si ya se respondió
    const p = await abrir(); await conCuenta(p);
    const st = () => p.evaluate(() => { const v = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none' }; return v('#ov .adq') });
    await p.evaluate(() => adrForm('main')); await p.waitForTimeout(300); await p.evaluate(() => qhPasos.ver('.adq')); // v417: la pregunta está en el paso del mapa
    check('Dirección nueva: sale la pregunta del mapa', await st());
    await p.evaluate(() => qhPasos.ver('#ad-dir')); await p.evaluate(() => { const s = document.querySelector('#ov .znsel'); s.value = 'Centro'; s.dispatchEvent(new Event('change', { bubbles: true })) }); await p.fill('#ad-dir', 'Calle 5 # 3-20');
    await p.evaluate(() => qhPasos.ver('.adq')); await p.evaluate(() => document.querySelector('[data-adok="1"]').click()); await p.click('[data-adsave]'); await p.waitForTimeout(300);
    await p.evaluate(() => adrForm('main')); await p.waitForTimeout(300); await p.evaluate(() => qhPasos.ver('.adq')); 
    check('Ya respondida: la pregunta no sale', !(await st()));
    await p.evaluate(() => qhPasos.ver('#ad-dir')); await p.fill('#ad-dir', 'Calle 7 # 2-10'); await p.waitForTimeout(100); await p.evaluate(() => qhPasos.ver('.adq')); 
    check('Si cambia la dirección, vuelve a preguntar', await st());
    sinErrores(p, 'Dirección'); await p.cerrar();
  },
  async anuncio() { // v380 ubicación del anuncio desde la dirección registrada
    const p = await abrir({ user: { uid: 'uA', isAnonymous: false, email: 'ana@x.co' } }); await conCuenta(p);
    await p.evaluate(() => { window.adrGet = w => w === 'main' ? { zone: 'Centro', dir: 'Calle 5' } : null; comForm() }); await p.waitForTimeout(800);
    const op = await p.evaluate(() => [...document.querySelectorAll('.cml input')].map(i => i.value + (i.checked ? '*' : '')).join(','));
    check('Ubicación: «Mi barrio», «Otro» y «No mostrar»', op === 'mine*,otro,none', op);
    check('Usa el barrio de la dirección', await p.evaluate(() => document.getElementById('cm-z').value === 'Centro'));
    await p.evaluate(() => document.querySelector('.cml input[value="none"]').click()); await p.waitForTimeout(150);
    check('«No mostrar» deja el barrio vacío', await p.evaluate(() => document.getElementById('cm-z').value === ''));
    sinErrores(p, 'Anuncio'); await p.cerrar();
  },
  async notificaciones() { // v381-v383 avisos dentro de Notificaciones y número en la pestaña
    const p = await abrir({ user: { uid: 'uA', isAnonymous: false, email: 'ana@x.co' } });
    const n = () => p.evaluate(() => { const e = document.querySelector('#bnav .bnb'); return e && !e.hidden ? +e.textContent : 0 });
    check('Sin cuenta no hay número en «Mi cuenta»', (await n()) === 0);
    await conCuenta(p); await p.waitForTimeout(1800);
    check('Con cuenta: 1 aviso sin leer, «Publica tu anuncio gratis» (v493: sin «¿Tienes un negocio en Pradera?»)', (await n()) === 1 && !/Tienes un negocio en Pradera/.test(await p.evaluate(() => nfPromos())), String(await n()));
    await p.evaluate(() => nfOpen()); await p.waitForTimeout(200); await p.evaluate(() => closeModal(1)); await p.waitForTimeout(1700);
    check('Al abrirlas queda solo «Publica tu anuncio gratis»', (await n()) === 1, String(await n()));
    await p.evaluate(() => { __fake.docs['community/c1'] = { id: 'c1', ownerKey: QH.key(), pl: 'free', ts: Date.now(), exp: Date.now() + 864e5, title: 'Vendo nevera', cat: 'hog', op: 'venta' }; __fake.notify('community/c1') }); await p.waitForTimeout(1700);
    check('Al publicar el anuncio gratis se apaga', (await n()) === 0, String(await n()));
    await p.evaluate(() => { const a = __fake.docs['community/c1']; a.ts = Date.now() - 30 * 36e5; a.exp = Date.now() - 6 * 36e5; __fake.notify('community/c1') }); await p.waitForTimeout(1700);
    check('Anuncio vencido: aviso «venció» con «Renovar ahora»', await p.evaluate(() => /venció/.test(nfPromos()) && /cmxRenew/.test(nfPromos())));
    sinErrores(p, 'Notificaciones'); await p.cerrar();
  },
  async appcheck() { // v379/v385 App Check con Fraud Defense (en mipradera.com.co; aquí se fuerza con ?appcheck=1)
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const AC = 'firebase.appCheck=function(app){return{activate:function(p,a){(window.__ac=window.__ac||[]).push((app&&app.name)+"|"+p.tipo+"|"+p.k+"|"+a)}}};firebase.appCheck.ReCaptchaEnterpriseProvider=function(k){this.k=k;this.tipo="enterprise"};firebase.appCheck.ReCaptchaV3Provider=function(k){this.k=k;this.tipo="v3"};';
    await ctx.route(/gstatic\.com\/firebasejs\//, r => { const u = r.request().url(); r.fulfill({ body: /app-compat/.test(u) ? FB : /app-check-compat/.test(u) ? AC : '', contentType: 'application/javascript' }) });
    await ctx.route(/google\.com\/recaptcha|workers\.dev|googleapis|firebaseio|accounts\.google|cdnjs|ytimg|fonts\.|maps\./, r => r.fulfill({ status: 500, body: '' }));
    const RC = 'window.grecaptcha={enterprise:{ready:function(c){c()},execute:function(){return Promise.resolve("t")},render:function(){return 0}}};';
    await ctx.route(/google\.com\/recaptcha\/enterprise\.js/, r => r.fulfill({ body: RC, contentType: 'application/javascript' })); // v541: reCAPTCHA carga
    await ctx.addInitScript(() => localStorage.setItem('qh_cookies', '1'));
    const p = await ctx.newPage(); p.errores = []; p.on('pageerror', e => p.errores.push(e.message));
    await p.goto(base + '/index.html?appcheck=1'); await p.waitForTimeout(2500);
    const ac = await p.evaluate(() => (window.__ac || []).join(' '));
    check('App Check usa Fraud Defense con la clave del proyecto', /\[DEFAULT\]\|enterprise\|6LcaDhguAAAAAEuRH9ah74jx2wRLAY4UY6xvUf18\|true/.test(ac), ac);
    const t0 = Date.now(), tok = await p.evaluate(() => rcToken('rc-login'));
    check('Con App Check el inicio de sesión no espera reCAPTCHA', tok === 'appcheck' && Date.now() - t0 < 1000, tok + ' en ' + (Date.now() - t0) + ' ms');
    await p.evaluate(() => { firebase.app = n => { if (n) throw new Error('no existe'); return { options: {} } }; return authB() }); await p.waitForTimeout(200);
    check('La conexión de inicio de sesión también queda protegida', /sms\|enterprise/.test(await p.evaluate(() => (window.__ac || []).join(' '))));
    sinErrores(p, 'App Check'); await ctx.close();
    // v541: si reCAPTCHA no carga (bloqueador, Brave, la red), App Check no se activa y la página no se queda esperando
    const ctx2 = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
    await ctx2.route(/gstatic\.com\/firebasejs\//, r => { const u = r.request().url(); r.fulfill({ body: /app-compat/.test(u) ? FB : /app-check-compat/.test(u) ? AC : '', contentType: 'application/javascript' }) });
    await ctx2.route(/workers\.dev|googleapis|firebaseio|accounts\.google|cdnjs|ytimg|fonts\.|maps\./, r => r.fulfill({ status: 500, body: '' }));
    await ctx2.route(/google\.com\/recaptcha/, r => r.abort('blockedbyclient'));
    await ctx2.addInitScript(() => localStorage.setItem('qh_cookies', '1'));
    const q = await ctx2.newPage(); q.errores = []; q.on('pageerror', e => q.errores.push(e.message));
    await q.goto(base + '/index.html?appcheck=1'); await q.waitForTimeout(2500);
    const r2 = await q.evaluate(() => ({ ac: (window.__ac || []).join(' '), estado: window.qhRecaptchaEstado ? qhRecaptchaEstado() : '', flag: window.__APPCHECK }));
    check('v541: con reCAPTCHA bloqueado, App Check no se activa y la página no se queda esperando', r2.ac === '' && r2.estado === 'error' && r2.flag === 0, JSON.stringify(r2));
    sinErrores(q, 'App Check sin reCAPTCHA'); await ctx2.close();
  },
  async guias() { // v366/v387 las guías abren «Hazlo conmigo» (sin visor de fotos)
    const p = await abrir(); await conCuenta(p);
    await p.evaluate(() => helpOpen()); await p.waitForTimeout(400);
    const items = await p.evaluate(() => [...document.querySelectorAll('#ov .qhl [data-guide]')].map(b => b.dataset.guide).join(','));
    check('Ayuda y guías muestra las guías', items.split(',').length >= 7, items);
    await p.evaluate(() => document.querySelector('#ov .qhl [data-guide="cla"]').click()); await p.waitForTimeout(1200);
    check('Una guía abre «Hazlo conmigo» y no el visor de fotos', await p.evaluate(() => !!document.getElementById('qco') && !document.querySelector('.qtour')));
    sinErrores(p, 'Guías'); await p.cerrar();
  },
  async avisos() { // v318 aviso emergente y v321 notificaciones, ahora como ganchos de toast (v389)
    const p = await abrir({ user: { uid: 'uA', isAnonymous: false, email: 'ana@x.co' } }); await conCuenta(p); await p.waitForTimeout(800);
    const n0 = await p.evaluate(() => nfUnread());
    await p.evaluate(() => toast('Tu pedido fue enviado a la tienda')); await p.waitForTimeout(400);
    check('Un aviso sale en la ventanita de arriba', /pedido fue enviado/.test(await p.evaluate(() => (document.getElementById('qpop') || {}).textContent || '')));
    check('Y queda guardado en Notificaciones', (await p.evaluate(() => nfUnread())) === n0 + 1);
    await p.evaluate(() => toast('Copiado')); await p.waitForTimeout(300);
    check('Un aviso sin importancia no se guarda', (await p.evaluate(() => nfUnread())) === n0 + 1);
    sinErrores(p, 'Avisos'); await p.cerrar();
  },
  async letrero() { // v411 letrero Abierto / Cerrado de la tienda (reemplaza la pausa de v310)
    const tienda = (id, x) => Object.assign({ id, name: 'Tienda ' + id, ownerKey: 'kOtro', cat: 'Otros', wa: '3001234567', products: [{ id: 'p1', name: 'Arroz', price: 4000 }] }, x);
    const p = await abrir({ seed: { 'stores/s1': tienda('s1', { _o: 1, shut: 1, shutN: 'Hoy no hay atención' }), 'stores/s2': tienda('s2', { _o: 2 }), 'stores/s3': tienda('s3', { _o: 3, pause: Date.now() + 864e5 }) } });
    const ver = async id => { await p.evaluate(i => { closeModal(1); view = 'store'; cur = i; render() }, id); await p.waitForTimeout(300); return p.evaluate(() => { const l = document.querySelector('#app .ltr'); return l ? (l.classList.contains('off') ? 'CERRADO ' : 'ABIERTO ') + l.innerText : '' }) };
    const c = await ver('s1');
    check('Con el letrero de cerrado, el cliente ve «cerrada» y la nota', /^CERRADO/.test(c) && /Hoy no hay atención/.test(c), c);
    check('El cliente sigue viendo la sección de productos', await p.evaluate(() => { const h = [...document.querySelectorAll('#app h3.ptitle')].find(x => /Productos/.test(x.textContent)); return !!h && getComputedStyle(h).display !== 'none' }));
    check('La insignia del horario dice cerrado', await p.evaluate(() => /Cerrado ahora/.test(openBadge(S.stores.find(x => x.id === 's1')))));
    check('El cliente no ve el botón «Cambiar letrero»', await p.evaluate(() => !document.querySelector('[data-ltr="menu"]')));
    check('Sin letrero de cerrado, se ve abierto', /^ABIERTO/.test(await ver('s2')));
    check('Una tienda con la pausa vieja ya no se ve en pausa', /^ABIERTO/.test(await ver('s3')) && await p.evaluate(() => !/en pausa/i.test(document.getElementById('app').innerText)));
    await conCuenta(p); await p.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<i class="qtour" hidden></i>')); // así no se abre sola «Tu dirección principal» (v322) en medio de la prueba
    await p.evaluate(() => { S.mine.push('s2') }); await ver('s2');
    check('El dueño ve «Cambiar letrero» y ya no «Pausar tienda»', await p.evaluate(() => !!document.querySelector('[data-ltr="menu"]') && !/Pausar tienda/.test(document.getElementById('app').innerText)));
    await p.click('[data-ltr="menu"]'); await p.waitForTimeout(300);
    await p.click('[data-ltr="pick"][data-v="1"]'); await p.click('[data-ltr="nota"][data-k="otro"]'); await p.fill('#ltr-o', 'Volvemos a las 3'); await p.waitForTimeout(200);
    await p.click('[data-ltr="ok"]'); await p.waitForTimeout(400);
    check('El dueño pone cerrado con su propia nota', await p.evaluate(() => { const s = S.stores.find(x => x.id === 's2'); return s.shut === 1 && s.shutN === 'Volvemos a las 3' && /Volvemos a las 3/.test(document.querySelector('#app .ltr.off').innerText) }));
    await p.click('[data-ltr="menu"]'); await p.click('[data-ltr="nota"][data-k="none"]'); await p.click('[data-ltr="ok"]'); await p.waitForTimeout(400);
    check('Puede dejar solo el letrero, sin nota', await p.evaluate(() => { const s = S.stores.find(x => x.id === 's2'); return s.shut === 1 && s.shutN === '' }));
    await p.click('[data-ltr="menu"]'); await p.click('[data-ltr="pick"][data-v="0"]'); await p.click('[data-ltr="ok"]'); await p.waitForTimeout(400);
    check('El dueño vuelve a poner abierto', await p.evaluate(() => { const s = S.stores.find(x => x.id === 's2'); return !s.shut && !!document.querySelector('#app .ltr.on') }));
    // v421: abrir fuera del horario
    await p.evaluate(() => { const hoy = (new Date().getDay() + 6) % 7; S.stores.push({ id: 's4', name: 'Tienda s4', ownerKey: 'kA', cat: 'Otros', wa: '3001234567', products: [], days: [(hoy + 1) % 7], open: '08:00', close: '18:00' }); S.mine.push('s4') });
    check('Una tienda cerrada por horario se ve cerrada', /^CERRADO/.test(await ver('s4')) && await p.evaluate(() => /horario dice cerrado/.test(document.querySelector('#app .ltr').innerText)));
    await p.click('[data-ltr="menu"]'); await p.waitForTimeout(300);
    check('Al elegir «Abierto» con el horario cerrado, el menú lo explica y ofrece «Abrir ahora (vale por hoy)» ya marcado', await p.evaluate(() => { const b = [...document.querySelectorAll('[data-ltr="forz"]')]; return b.length === 2 && b[0].getAttribute('aria-pressed') === 'true' && /Abrir ahora \(vale por hoy\)/.test(b[0].textContent) && /Tu horario dice cerrado/.test(document.getElementById('ltr-b').innerText) }));
    await p.click('[data-ltr="ok"]'); await p.waitForTimeout(400);
    check('Guardar el letrero de abierto abre la tienda aunque el horario diga cerrado', await p.evaluate(() => { const x = S.stores.find(y => y.id === 's4'); return !x.shut && x.opn > Date.now() && x.opn < Date.now() + 25 * 36e5 && !!document.querySelector('#app .ltr.on') && /Abierto ahora/.test(openBadge(x)) && /Vale por hoy/.test(document.querySelector('#app .ltr').innerText) }));
    await p.evaluate(() => { S.stores.find(y => y.id === 's4').opn = Date.now() - 1000 });
    check('Cuando pasa el día, vuelve sola al horario (cerrada)', /^CERRADO/.test(await ver('s4')));
    await p.click('[data-ltr="menu"]'); await p.waitForTimeout(200); await p.click('[data-ltr="forz"][data-v="0"]'); await p.click('[data-ltr="ok"]'); await p.waitForTimeout(400);
    check('Con «Seguir mi horario» la tienda sigue cerrada', await p.evaluate(() => { const x = S.stores.find(y => y.id === 's4'); return !x.opn && !!document.querySelector('#app .ltr.off') }));
    await p.evaluate(() => { const x = S.stores.find(y => y.id === 's4'); x.opn = Date.now() + 36e5; x.shut = 1 });
    check('El letrero de cerrado sigue mandando sobre todo', /^CERRADO/.test(await ver('s4')) && await p.evaluate(() => /Cerrado ahora/.test(openBadge(S.stores.find(y => y.id === 's4')))));
    await ver('s2'); await p.click('[data-ltr="menu"]'); await p.waitForTimeout(200);
    check('Si el horario no dice cerrado, el menú no ofrece abrir por hoy', await p.evaluate(() => !document.querySelector('[data-ltr="forz"]')));
    await p.evaluate(() => closeModal(1));
    sinErrores(p, 'Letrero'); await p.cerrar();
  },
  async carrusel() { // v391 el carrusel avanza solo en celulares táctiles y con «reducir movimiento»
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs\//, r => r.fulfill({ body: /app-compat/.test(r.request().url()) ? FB : '', contentType: 'application/javascript' }));
    await ctx.route(/google\.com\/recaptcha|workers\.dev|googleapis|firebaseio|accounts\.google|cdnjs|ytimg|fonts\.|maps\./, r => r.fulfill({ status: 500, body: '' }));
    await ctx.addInitScript(() => localStorage.setItem('qh_cookies', '1'));
    const p = await ctx.newPage(); p.errores = []; p.on('pageerror', e => p.errores.push(e.message));
    await p.goto(base + '/index.html'); await p.waitForTimeout(3000);
    await p.evaluate(() => document.querySelectorAll('.qtour,.qhb').forEach(x => x.remove()));
    await p.evaluate(() => document.querySelector('.bzcs').scrollIntoView({ block: 'center' }));
    const pos = () => p.evaluate(() => Math.round(document.querySelector('.bzcs').scrollLeft));
    const a0 = await pos(); await p.waitForTimeout(7600); const a1 = await pos();
    check('El carrusel avanza solo (táctil y con «reducir movimiento»)', a1 > a0, a0 + ' → ' + a1);
    sinErrores(p, 'Carrusel'); await ctx.close();
  },
  async celular() { // v371 un celular por cuenta
    const p = await abrir({ user: { uid: 'uA', isAnonymous: false, email: 'ana@x.co' }, seed: { 'tels/3155555233': { uid: 'otro', k: 'kO' } } });
    await p.evaluate(() => { S.user = { id: 'd', name: 'Julia', email: 'julia@x.co', wa: '3001234567' } });
    check('Con correo, la ficha usa la llave del correo', await p.evaluate(() => QH.key() === sha256('mail:julia@x.co')));
    await p.evaluate(() => { const k = QH.key(); __fake.docs['plans/' + k] = { k, name: 'Julia', wa: '3001234567', uid: 'uA' }; __fake.notify('plans/' + k); S.plan = __fake.docs['plans/' + k] });
    await p.evaluate(() => { S.user.wa = '3155555233'; QH.planProf('Julia', '3155555233') }); await p.waitForTimeout(500);
    check('No deja guardar el celular de otra cuenta', await p.evaluate(() => __fake.docs['plans/' + QH.key()].wa === '3001234567'));
    await p.evaluate(() => { S.user.wa = '3009998877'; QH.planProf('Julia', '3009998877') }); await p.waitForTimeout(500);
    check('Un celular libre se reserva', await p.evaluate(() => (__fake.docs['tels/3009998877'] || {}).uid === 'uA'));
    sinErrores(p, 'Celular'); await p.cerrar();
  },
  async codigoPlus() { // v394 el código plus del negocio solo lo pone el administrador
    const tienda = { id: 's1', name: 'Panadería', cat: 'Otros', wa: '3112223344', ownerKey: 'kA', addr: 'Calle 5 # 3-20', zone: 'Centro', products: [] };
    const p = await abrir({ seed: { 'stores/s1': tienda } }); await conCuenta(p);
    await p.evaluate(() => { window.qhSinMapa = false }); // v462 apaga el mapa y la pregunta; aquí se prueban encendidos
    await p.evaluate(() => { closeModal(1); view = 'store'; cur = 's1'; render(); editShop() }); await p.waitForTimeout(500);
    check('El dueño no ve el campo del código plus ni el video', await p.evaluate(() => !document.querySelector('#x-plus:not([type=hidden]),#ov [data-act="plusVid"]')));
    check('Debajo de la dirección se ve el mapa de Google Maps', await p.evaluate(() => /maps\.google\.com\/maps\?q=Calle%205/.test((document.querySelector('#x-map iframe') || {}).src || '')));
    await p.waitForTimeout(300); await p.evaluate(() => qhPasos.ver('.mq')); await p.click('.mq [data-v="0"]'); // v417: la pregunta está en «Ubicación»; v402: botones «Sí, está bien» / «No, no aparece bien»
    check('Si Google Maps no lo ubica, queda pendiente', await p.evaluate(() => readHours().mapfix === true));
    sinErrores(p, 'Formulario del negocio'); await p.cerrar();
    const q = await abrir({ admin: true, seed: { 'stores/s1': Object.assign({}, tienda, { mapfix: true }) } });
    await q.evaluate(() => { closeModal(1); at = 'usr'; view = 'admin'; render() }); await q.waitForTimeout(500);
    check('El administrador ve el negocio por ubicar', await q.evaluate(() => /Panadería/.test((document.querySelector('.aadp') || {}).textContent || '')));
    sinErrores(q, 'Negocios por ubicar'); await q.cerrar();
  },
  async inmuebleUbicacion() { // v396 dirección del inmueble, mapa y aviso al administrador
    const p = await abrir(); await conCuenta(p);
    await p.evaluate(() => { window.qhSinMapa = false }); // v462 apaga el mapa y la pregunta; aquí se prueban encendidos
    await p.evaluate(() => { closeModal(1); adForm('arr') }); await p.waitForTimeout(400);
    check('El inmueble pide su dirección (vacía, no la personal)', await p.evaluate(() => document.getElementById('af-addr').value === ''));
    await p.fill('#af-addr', 'Carrera 10 # 7-45'); await p.waitForTimeout(1300);
    check('Debajo de la dirección del inmueble se ve el mapa', await p.evaluate(() => /Carrera%2010/.test((document.querySelector('#af-map iframe') || {}).src || '')));
    check('Tiene la pregunta de Google Maps', await p.evaluate(() => !!document.getElementById('af-mapok')));
    sinErrores(p, 'Formulario del inmueble'); await p.cerrar();
    const q = await abrir({ admin: true, seed: { 'ads/i1': { id: 'i1', type: 'arr', title: 'Casa en arriendo', price: 900000, zone: 'Centro', desc: '', imgs: [], f: { addr: 'Carrera 10 # 7-45', mapok: 'No lo ubica bien' }, ts: Date.now(), ownerKey: 'kA' } } });
    await q.evaluate(() => { closeModal(1); at = 'usr'; view = 'admin'; render() }); await q.waitForTimeout(500);
    check('El administrador ve el inmueble por ubicar', await q.evaluate(() => !!document.querySelector('[data-adplus="i1"]')));
    sinErrores(q, 'Inmuebles por ubicar'); await q.cerrar();
  },
  async mapaInmueble() { // v409 el visitante ve el mapa del inmueble en el anuncio
    const ad = (id, x) => Object.assign({ id, type: 'arr', title: 'Casa en arriendo', price: 900000, zone: 'Centro', desc: '', imgs: [], ts: Date.now(), ownerKey: 'kA' }, x);
    const p = await abrir({ seed: { 'ads/i1': ad('i1', { f: { addr: 'Carrera 10 # 7-45', mapok: 'Sí, lo ubica bien' } }), 'ads/i2': ad('i2', { f: { addr: 'Calle 1 # 2-3', mapok: 'No lo ubica bien' } }), 'ads/i3': ad('i3', { type: 'casa', lat: 3.42, lng: -76.24, plus: 'CQ94+H47', f: { addr: 'Calle 9 # 1-1', mapok: 'Sí, lo ubica bien' } }) } });
    const ver = async id => { await p.evaluate(i => { closeModal(1); curAd = i; view = 'ad'; render() }, id); await p.waitForTimeout(400); return p.evaluate(() => (document.querySelector('.adview .advmap iframe') || {}).src || '') };
    check('El anuncio del inmueble muestra el mapa de su dirección', /Carrera%2010.*Centro/.test(await ver('i1')));
    check('Tiene el enlace «Abrir en Google Maps»', await p.evaluate(() => /google\.com\/maps\/search/.test((document.querySelector('.advmap a') || {}).href || '')));
    check('Si el dueño dijo que no lo ubica bien, no se muestra el mapa', await ver('i2') === '');
    check('Con el punto del administrador, el mapa usa ese punto', /q=3\.42(%2C|,)-76\.24/.test(await ver('i3')));
    await p.evaluate(() => render()); await p.waitForTimeout(400);
    check('El mapa no se repite al volver a dibujar', await p.evaluate(() => document.querySelectorAll('.advmap').length === 1));
    sinErrores(p, 'Mapa del inmueble'); await p.cerrar();
  },
  async sistecredito() { // v410 medio de pago Sistecrédito
    const p = await abrir();
    check('Sistecrédito está entre los medios de pago', await p.evaluate(() => paysTxt({ pays: ['cash', 'siste'] }) === 'Efectivo · Sistecrédito'));
    check('El logo de Sistecrédito existe como archivo', await p.evaluate(async () => (await fetch(PAYIMG.siste)).ok));
    check('El formulario de la tienda lo ofrece con su logo', await p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = extraFields({ pays: ['siste'] }, 1); const i = d.querySelector('#x-pays input[value=siste]'); return !!i && i.checked && !!i.parentNode.querySelector('img[alt="Sistecrédito"]') }));
    sinErrores(p, 'Sistecrédito'); await p.cerrar();
  },
  async borradores() { // v399 borradores solo para emergencias; v412 al salir se pregunta si guardar
    const p = await abrir(); await conCuenta(p);
    await p.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<i class="qtour" hidden></i>')); // así no se abre sola «Tu dirección principal» (v322, cada 2,5 s si no hay ventana abierta) en medio de la prueba
    const abre = async () => { await p.evaluate(() => { closeModal(1); adForm('arr') }); await p.waitForTimeout(400) };
    const hay = sel => p.evaluate(s => !!document.querySelector(s), sel);
    await abre(); await p.evaluate(() => document.querySelector('#ov [data-act=close]').click()); await p.waitForTimeout(300);
    check('Sin cambios, la ventana se cierra sin preguntar', !(await hay('#sgq')) && !(await hay('#ov')));
    await abre(); await p.mouse.click(5, 5); await p.waitForTimeout(300);
    check('Sin cambios, un toque afuera tampoco cierra el formulario', await hay('#ov [data-act="saveAd"]'));
    await p.evaluate(() => { closeModal(1); modal('<h2>Aviso</h2><button class="btn" data-act="close">Cerrar</button>') }); await p.waitForTimeout(200); await p.mouse.click(5, 5); await p.waitForTimeout(300);
    check('Las ventanas que no son formularios se siguen cerrando al tocar afuera', !(await hay('#ov')));
    await abre(); await p.fill('#af-title', 'Casa con patio'); await p.waitForTimeout(700);
    await p.evaluate(() => document.querySelector('#ov [data-act=close]').click()); await p.waitForTimeout(300);
    check('Con cambios, al cerrar pregunta si guardar', await p.evaluate(() => /Guardar los cambios/.test((document.getElementById('sgq') || {}).textContent || '') && document.querySelectorAll('#sgq [data-sgq]').length === 3));
    await p.click('#sgq [data-sgq="x"]'); await p.waitForTimeout(200);
    check('«Seguir editando» deja el formulario con lo escrito', !(await hay('#sgq')) && await p.evaluate(() => ($('#af-title') || {}).value === 'Casa con patio'));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    check('La tecla Escape también pregunta', await hay('#sgq'));
    await p.click('#sgq [data-sgq="si"]'); await p.waitForTimeout(500);
    check('«Guardar cambios» usa el botón de guardar del formulario (avisa lo que falta)', !(await hay('#sgq')) && await p.evaluate(() => !!document.querySelector('#ov [data-act="saveAd"]') && ((document.querySelector('#ov #err') || {}).textContent || '').trim().length > 0));
    await p.mouse.click(5, 5); await p.waitForTimeout(300);
    check('Un toque afuera no cierra el formulario ni pregunta', !(await hay('#sgq')) && await p.evaluate(() => ($('#af-title') || {}).value === 'Casa con patio'));
    await p.evaluate(() => document.querySelector('#ov [data-act=close]').click()); await p.waitForTimeout(300);
    await p.click('#sgq [data-sgq="no"]'); await p.waitForTimeout(500);
    check('«No guardar» cierra y no deja «Continuar»', !(await hay('#ov')) && !(await hay('#brbar')) && await p.evaluate(() => !/Casa con patio/.test(localStorage.getItem('qh_borr') || '')));
    await abre(); await p.fill('#af-title', 'Lote esquinero'); await p.waitForTimeout(700);
    await p.evaluate(() => closeModal(1)); await p.waitForTimeout(500); // la ventana desaparece sin que la persona la cierre (emergencia)
    check('En una emergencia queda «Continuar»', await p.evaluate(() => /sin terminar/.test((document.getElementById('brbar') || {}).textContent || '')));
    await p.click('#brbar [data-brk]'); await p.waitForTimeout(500);
    check('«Continuar» abre el formulario con lo escrito', await p.evaluate(() => ($('#af-title') || {}).value === 'Lote esquinero'));
    await p.evaluate(() => document.querySelector('#ov [data-act=close]').click()); await p.waitForTimeout(300);
    check('Después de «Continuar», al cerrar también pregunta', await hay('#sgq'));
    await p.click('#sgq [data-sgq="no"]'); await p.waitForTimeout(300);
    await p.evaluate(() => regForm()); await p.waitForTimeout(400); await p.fill('#r-pw', 'secreta123'); await p.fill('#r-name', 'Julia'); await p.waitForTimeout(700);
    check('Nunca guarda contraseñas', await p.evaluate(() => !/secreta/.test(localStorage.getItem('qh_borr') || '')));
    sinErrores(p, 'Borradores'); await p.cerrar();
  },
  async horarioYPregunta() { // v401 solo horario por día con listas; v402 pregunta del mapa con botones
    const p = await abrir({ seed: { 'stores/s1': { id: 's1', name: 'Panadería', cat: 'Otros', wa: '3112223344', ownerKey: 'kA', addr: 'Calle 5', products: [] } } }); await conCuenta(p);
    await p.evaluate(() => { window.qhSinMapa = false }); // v462 apaga la pregunta; aquí se prueba encendida
    await p.evaluate(() => { closeModal(1); view = 'store'; cur = 's1'; render(); editShop() }); await p.waitForTimeout(600);
    check('Ya no está la casilla «El horario cambia según el día» ni las horas del navegador', await p.evaluate(() => !document.querySelector('label.chk #x-hpd') && ![...document.querySelectorAll('#ov input[type=time]')].some(i => i.offsetParent) && document.querySelectorAll('#x-hrs select.ho').length === 14));
    await p.evaluate(() => qhPasos.ver('#x-hrs')); // v417: el horario está en su propia sección
    check('Sin el botón grande del final y con «Aplicar este horario…» solo en el primer día marcado', await p.evaluate(() => !document.querySelector('.hcopy') && [...document.querySelectorAll('#x-hrs .hcp')].filter(b => b.offsetParent).length === 1));
    await p.evaluate(() => { const r = document.querySelector('#x-hrs .hrow.first'); const s = r.querySelector('select.ho'); s.value = '09:30'; s.dispatchEvent(new Event('change', { bubbles: true })); r.querySelector('.hcp').click() }); await p.waitForTimeout(200);
    check('«Aplicar este horario…» lo copia a los días marcados', await p.evaluate(() => Object.values(readHrs() || {}).every(v => v.startsWith('09:30'))));
    await p.evaluate(() => qhPasos.ver('.mq')); await p.click('.mq [data-v="1"]');
    check('La pregunta del mapa tiene botones y guarda la respuesta', await p.evaluate(() => $('#x-mapok').value === '1' && readHours().mapfix === false && getComputedStyle(document.querySelector('label[for=x-mapok]')).display === 'none'));
    sinErrores(p, 'Horario y pregunta'); await p.cerrar();
  },
  async conoceElLugar() { // v403 sin portada; «Conoce el lugar»: gratis 3 fotos, con el rol 10 y video
    const R2 = i => 'https://pub-419ea53b95de40199910716cc66fd035.r2.dev/u/a/' + i + '-abcdef12.webp';
    const base = { name: 'Acabados', cat: 'Ferreterías', wa: '3112223344', products: [] };
    const p = await abrir({ seed: { 'stores/s1': { id: 's1', ...base, ownerKey: 'kO', gal: [0, 1, 2, 3, 4].map(R2), vid: 'MQ6c-4SBo9Y', pexp: Date.now() + 9e9 }, 'stores/s2': { id: 's2', ...base, ownerKey: 'kO', gal: [0, 1, 2, 3, 4].map(R2), vid: 'MQ6c-4SBo9Y', pexp: 1 } } });
    await p.evaluate(() => { closeModal(1); view = 'store'; cur = 's1'; render() }); await p.waitForTimeout(300);
    check('Ya no hay espacio de portada', await p.evaluate(() => !document.querySelector('#app .cover')));
    check('Tienda al día: se ven el video y las 5 fotos', await p.evaluate(() => document.querySelectorAll('.clug .clz').length === 6 && !!document.querySelector('.clug .clt.v')));
    await p.click('[data-clopen="1"]'); await p.waitForTimeout(300);
    check('Tocar una foto la abre en grande', await p.evaluate(() => !!document.getElementById('lb')));
    await p.evaluate(() => { lbClose(); cur = 's2'; render() }); await p.waitForTimeout(300);
    check('Con el pago vencido se ven solo 3 fotos y sin video', await p.evaluate(() => document.querySelectorAll('.clug .clz').length === 3 && !document.querySelector('.clug .clt.v')));
    sinErrores(p, 'Conoce el lugar'); await p.cerrar();
    const q = await abrir({ seed: { 'stores/s3': { id: 's3', ...base, ownerKey: 'kA' } } }); await conCuenta(q);
    await q.evaluate(() => { closeModal(1); if (!S.mine.includes('s3')) S.mine.push('s3'); view = 'store'; cur = 's3'; render() }); await q.waitForTimeout(300);
    check('El dueño gratis ve «Agregar fotos 0 de 3» y el candado de más fotos y video', await q.evaluate(() => /0 de 3/.test(document.querySelector('.clug').textContent) && !!document.querySelector('.clug .cla.lock') && !document.querySelector('[data-clvid]')));
    sinErrores(q, 'Conoce el lugar (dueño)'); await q.cerrar();
  },
  async rolesPorRecuperar() { // v406 el administrador devuelve los roles a una ficha que quedó sin ellos
    const fin = Date.now() + 300 * 864e5, cod = (c, o) => Object.assign({ c, use: 'merc', months: 12, days: 365, used: true, usedBy: 'kA', usedAt: Date.now() - 65 * 864e5, end: fin, ts: 1 }, o);
    const seed = { 'plans/kA': { k: 'kA', name: 'Ana Pérez', email: 'ana@x.co', plan: 'free' }, 'plans/kB': { k: 'kB', name: 'Beto', email: 'beto@x.co', plan: 'free', acc: { news: fin } },
      'codes/AAAABBBBCCCC': cod('AAAABBBBCCCC'), 'codes/DDDDEEEEFFFF': cod('DDDDEEEEFFFF', { use: 'news', months: 0 }), 'codes/GGGGHHHHJJJJ': cod('GGGGHHHHJJJJ', { use: 'news', months: 0, usedBy: 'kB' }),
      'codes/KKKKLLLLMMMM': cod('KKKKLLLLMMMM', { use: 'serv', end: Date.now() - 864e5 }), 'codes/NNNNPPPPQQQQ': cod('NNNNPPPPQQQQ', { use: 'car', used: false, usedBy: '' }),
      'codes/RRRRSSSSTTTT': cod('RRRRSSSSTTTT', { use: 'comu', months: 12, why: 'gratis', end: Date.now() + 5000 * 864e5 }) }; // fecha inflada a mano
    const p = await abrir({ admin: true, seed });
    await p.evaluate(() => { closeModal(1); at = 'usr'; view = 'admin'; render() }); await p.waitForTimeout(500);
    const caja = () => p.evaluate(() => { const h = [...document.querySelectorAll('.aadp')].find(x => /Roles por recuperar/.test(x.textContent)); return h ? h.textContent : '' });
    const t = await caja();
    check('El administrador ve la cuenta con roles por recuperar', /Ana Pérez/.test(t) && /Redactor|Noticias/i.test(t), t.slice(0, 200));
    check('No aparecen la cuenta que ya tiene su rol ni los códigos vencidos o sin usar', !/Beto/.test(t) && (t.match(/hasta el/g) || []).length === 3, t.slice(0, 300));
    await p.click('[data-rolesfix]'); await p.waitForTimeout(900);
    const acc = await p.evaluate(() => (QH.plans().find(x => x.k === 'kA') || {}).acc || {});
    check('Al tocar «Recuperar» la ficha queda con los roles y sus fechas', acc.merc === fin && acc.mercF === fin && acc.news === fin && !acc.serv && !acc.car, JSON.stringify(acc));
    check('Una fecha inflada en el código no sube el rol más allá de sus días', acc.comu > Date.now() + 299 * 864e5 && acc.comu < Date.now() + 301 * 864e5, String((acc.comu - Date.now()) / 864e5));
    check('Después ya no hay roles por recuperar', (await caja()) === '');
    sinErrores(p, 'Roles por recuperar'); await p.cerrar();
  },
  async datosRaros() { // v413 una publicación con campos de tipo equivocado (escrita por fuera de la página) no tumba la página
    const raro = { desc: { a: 1 }, cat: 123, wa: ['x'], zone: { z: 1 }, addr: 5, products: 'x', hours: 'x', rates: 'zz', gal: 'x', vid: 9, pay: 'x', imgs: 'x', img: {}, price: 'caro', f: 'x', title: ['t'], text: ['a', 'b'], owner: { o: 1 }, link: { l: 1 }, type: 7, sub: 3, op: {}, cond: [], tags: 'x', cover: 4, logo: [], ts: 'ayer', exp: Date.now() + 864e5 };
    const seed = { 'stores/s1': Object.assign({ id: 's1', name: 'Tienda rara', ownerKey: 'kZ', _o: 1 }, raro), 'stores/s2': { id: 's2', name: 'Panadería buena', cat: 'Otros', wa: '3112223344', ownerKey: 'kA', addr: 'Calle 5', products: [], _o: 2 },
      'products/s2__p1': Object.assign({ id: 'p1', name: 'Producto raro', sid: 's2', ownerKey: 'kZ' }, raro), 'products/s2__p2': { id: 'p2', sid: 's2' }, 'stores/s3': { id: 's3', _o: 3 }, 'services/v2': { id: 'v2' }, 'ads/a2': { id: 'a2' }, 'community/c3': { id: 'c3', exp: Date.now() + 864e5 }, 'services/v1': Object.assign({ id: 'v1', name: 'Servicio raro', ownerKey: 'kZ' }, raro),
      'ads/a1': Object.assign({ id: 'a1', name: 'Anuncio raro', ownerKey: 'kZ' }, raro), 'community/c1': Object.assign({ id: 'c1', ownerKey: 'kZ', pl: 'free' }, raro),
      'community/c2': { id: 'c2', ownerKey: 'kA', pl: 'free', title: 'Vendo bicicleta', text: 'Casi nueva', img: '', cat: 'var', ts: Date.now(), exp: Date.now() + 864e5 } };
    const p = await abrir({ seed }); p.raros = true;
    const ir = async (v, c, c2) => { await p.evaluate(([v, c, c2]) => { closeModal(1); view = v; if (v === 'ad') curAd = c; else { cur = c || null; curP = c2 || null } render() }, [v, c, c2]); await p.waitForTimeout(400) };
    check('El inicio se dibuja', await p.evaluate(() => !!document.querySelector('.hub .hubhero h2')));
    for (const [v, c, c2] of [['cats'], ['store', 's1'], ['store', 's2'], ['store', 's3'], ['prod', 's2', 'p1'], ['prod', 's2', 'p2'], ['serv'], ['ad', 'a1'], ['ad', 'a2'], ['map'], ['com'], ['home']]) { let e = ''; try { await ir(v, c, c2) } catch (x) { e = String(x.message).split('\n')[0] } if (e) check('Pantalla ' + v + ' ' + (c || '') + ' ' + (c2 || ''), false, e) }
    check('Las publicaciones dañadas quedan anotadas', await p.evaluate(() => (window.docFixLog || []).length >= 8 && !window.docFixLog.some(x => /s2$|c2$/.test(x))), await p.evaluate(() => (window.docFixLog || []).join(',')));
    await ir('com'); check('Clasificados sigue mostrando el anuncio bueno', await p.evaluate(() => /Vendo bicicleta/.test(document.getElementById('app').textContent)));
    await ir('cats'); check('Las categorías se dibujan', await p.evaluate(() => /Categorías/.test(document.getElementById('app').textContent)));
    await ir('store', 's2'); check('La tienda buena se abre con sus productos', await p.evaluate(() => /Panadería buena/.test(document.getElementById('app').textContent)));
    await p.evaluate(() => { const i = document.querySelector('#q,input[type=search]'); if (i) { i.value = 'raro'; i.dispatchEvent(new Event('input', { bubbles: true })) } }); await p.waitForTimeout(600);
    sinErrores(p, 'Datos raros'); await p.cerrar();
  },
  async salirMisDatos() { // v415 «Mis datos» y «Mis direcciones» también preguntan al salir con cambios
    const p = await abrir(); await conCuenta(p);
    await p.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<i class="qtour" hidden></i>')); // igual que en «borradores»
    const hay = sel => p.evaluate(s => !!document.querySelector(s), sel);
    await p.evaluate(() => { closeModal(1); pfForm() }); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('#ov [data-act=close]').click()); await p.waitForTimeout(300);
    check('«Mis datos» sin cambios se cierra sin preguntar', !(await hay('#sgq')) && !(await hay('#ov')));
    await p.evaluate(() => { closeModal(1); pfForm() }); await p.waitForTimeout(400);
    await p.fill('#pf-n', 'Ana María Pérez'); await p.evaluate(() => document.querySelector('#ov [data-act=close]').click()); await p.waitForTimeout(300);
    check('«Mis datos» con cambios pregunta si guardar', await hay('#sgq'));
    await p.click('#sgq [data-sgq="si"]'); await p.waitForTimeout(600);
    check('«Guardar cambios» guarda el nombre nuevo', await p.evaluate(() => S.user.name === 'Ana María Pérez'), await p.evaluate(() => S.user.name + ' / ' + (($('#err') || {}).textContent || '')));
    await p.evaluate(() => { closeModal(1); adrForm('new') }); await p.waitForTimeout(500);
    check('Se abre el formulario de dirección', await hay('#ov [data-adsave]'));
    await p.fill('#ad-dir', 'Calle 5 # 3-20'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    check('La dirección con cambios pregunta si guardar', await hay('#sgq'));
    await p.click('#sgq [data-sgq="no"]'); await p.waitForTimeout(300);
    check('«No guardar» cierra el formulario de dirección', !(await hay('#sgq')) && !(await hay('#ov [data-adsave]')));
    sinErrores(p, 'Salir de Mis datos'); await p.cerrar();
  },
  async sinRegistro() { // v416 pedir y preguntar por WhatsApp sin crear cuenta
    const p = await abrir();
    await p.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<i class="qtour" hidden></i>'));
    const txt = sel => p.evaluate(s => (document.querySelector(s) || {}).textContent || '', sel);
    await p.evaluate(() => { QH.push = () => {}; window.open = u => { window.__wa = decodeURIComponent(u) };
      S.stores.push({ id: 'sw', name: 'Tienda WA', wa: '3001234567', pays: ['cash'], products: [{ id: 'p2', name: 'Arroz', price: 4000, imgs: [] }] });
      S.stores.push({ id: 'sa', name: 'Tienda App', wa: '3007654321', pays: ['cash'], om: 'app', ownerUid: 'uT', pexp: Date.now() + 30 * 864e5, products: [{ id: 'p3', name: 'Pan', price: 500, imgs: [] }] });
      S.services.push({ id: 'v1', name: 'Luis Plomero', job: 'Plomería', wa: '3009998877' });
      S.cart = { 'sw|p2||': 2, 'sa|p3||': 1 }; save(); openCart() }); await p.waitForTimeout(400);
    check('Sin cuenta, la tienda que recibe por la aplicación ofrece «Pedir por WhatsApp»', /Pedir por WhatsApp/.test(await txt('[data-act="order"][data-id="sa"]')));
    await p.evaluate(() => document.querySelector('[data-act="order"][data-id="sw"]').click()); await p.waitForTimeout(500);
    check('Se abre «Tus datos para el pedido» con nombre, WhatsApp, barrio, dirección y mensaje', await p.evaluate(() => ['iv-n', 'iv-w', 'iv-zone', 'iv-d', 'iv-r', 'iv-m'].every(i => document.getElementById(i)) && !!document.querySelector('#ov .znsel')));
    await p.click('[data-ivgo="ped"]'); await p.waitForTimeout(200);
    check('Sin nombre no se envía y lo dice', /nombre/i.test(await txt('#iv-err')) && !(await p.evaluate(() => window.__wa)));
    await p.fill('#iv-n', 'Ana Pérez'); await p.fill('#iv-w', '300 111 22'); await p.click('[data-ivgo="ped"]'); await p.waitForTimeout(200);
    check('Con el WhatsApp incompleto no se envía', /WhatsApp/.test(await txt('#iv-err')) && !(await p.evaluate(() => window.__wa)));
    await p.fill('#iv-w', '300 111 2233'); await p.selectOption('#ov .znsel', { index: 1 }); await p.fill('#iv-d', 'Calle 5 # 3-20'); await p.fill('#iv-r', 'Casa azul'); await p.fill('#iv-m', 'Sin cebolla');
    const barrio = await p.evaluate(() => document.getElementById('iv-zone').value);
    await p.click('[data-ivgo="ped"]'); await p.waitForTimeout(1200);
    const wa = await p.evaluate(() => window.__wa || '');
    check('El WhatsApp va a la tienda con el pedido y el total', /wa\.me\/573001234567/.test(wa) && /2 x Arroz/.test(wa) && /Total:/.test(wa), wa.slice(0, 160));
    check('Lleva cliente, teléfono, dirección, barrio, indicaciones y el mensaje', /Cliente: Ana Pérez/.test(wa) && /Teléfono: 3001112233/.test(wa) && wa.includes('Dirección de entrega: Calle 5 # 3-20, ' + barrio) && /Indicaciones: Casa azul/.test(wa) && /Nota: Sin cebolla/.test(wa) && barrio.length > 1, wa.slice(-260));
    check('No se creó ninguna cuenta y el carrito de esa tienda quedó vacío', await p.evaluate(() => !S.user && !Object.keys(S.cart).some(k => k.indexOf('sw|') === 0) && !localStorage.getItem('qh_pend_order')));
    check('Después de enviar se invita (sin obligar) a crear la cuenta', /Crear mi cuenta gratis/.test(await txt('#ov')) && /Ahora no/.test(await txt('#ov')));
    await p.evaluate(() => { closeModal(1); window.__wa = ''; document.querySelector('[data-act="order"][data-id="sa"]').click() }); await p.waitForTimeout(500);
    check('La próxima vez el formulario sale lleno', await p.evaluate(() => document.getElementById('iv-n').value === 'Ana Pérez' && document.getElementById('iv-w').value === '3001112233' && document.getElementById('iv-d').value === 'Calle 5 # 3-20'));
    await p.click('[data-ivgo="ped"]'); await p.waitForTimeout(1200);
    check('El pedido de la tienda «por la aplicación» también sale por WhatsApp, sin invitar otra vez', /wa\.me\/573007654321/.test(await p.evaluate(() => window.__wa || '')) && !(await p.evaluate(() => !!document.getElementById('ov'))));
    // información
    const preguntar = async () => { await p.evaluate(() => { window.__wa = ''; closeModal(1); document.querySelectorAll('#t-ct').forEach(x => x.remove()); document.body.insertAdjacentHTML('beforeend', '<button id="t-ct" class="btn" data-act="contact" data-id="v1">Contactar</button>'); document.getElementById('t-ct').click() }); await p.waitForTimeout(400) };
    await preguntar();
    let w2 = await p.evaluate(() => window.__wa || '');
    check('Preguntar con los datos ya guardados abre WhatsApp directo y agrega nombre y WhatsApp', /wa\.me\/573009998877/.test(w2) && /quisiera más información/.test(w2) && /Mi nombre: Ana Pérez/.test(w2) && /Mi WhatsApp: 3001112233/.test(w2) && !(await p.evaluate(() => !!document.getElementById('ov'))), w2.slice(0, 200));
    await p.evaluate(() => localStorage.removeItem('qh_invitado')); await preguntar();
    check('La primera vez, preguntar pide nombre y WhatsApp y muestra el mensaje', await p.evaluate(() => /Tus datos/.test(document.querySelector('#ov h2').textContent) && /Plomería/.test(document.getElementById('iv-m').value) && !document.getElementById('iv-d') && !window.__wa));
    await p.fill('#iv-n', 'Beto Ruiz'); await p.fill('#iv-w', '3105556677'); await p.fill('#iv-m', 'Hola, ¿trabaja los domingos?'); await p.click('[data-ivgo="info"]'); await p.waitForTimeout(400);
    w2 = await p.evaluate(() => window.__wa || '');
    check('Envía el mensaje cambiado con el nombre y el WhatsApp', /trabaja los domingos/.test(w2) && /Mi nombre: Beto Ruiz/.test(w2) && /Mi WhatsApp: 3105556677/.test(w2), w2.slice(0, 200));
    await p.evaluate(() => { S.cart = { 'sw|p2||': 1 }; save(); openCart() }); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('[data-act="order"][data-id="sw"]').click()); await p.waitForTimeout(400);
    await p.click('[data-ivdel]'); await p.waitForTimeout(200);
    check('«Borrar mis datos» vacía el formulario y el teléfono', await p.evaluate(() => !localStorage.getItem('qh_invitado') && document.getElementById('iv-n').value === '' && document.getElementById('iv-w').value === ''));
    await conCuenta(p); await preguntar();
    w2 = await p.evaluate(() => window.__wa || '');
    check('Con cuenta, preguntar sigue igual que antes (WhatsApp directo, sin datos agregados)', /quisiera más información/.test(w2) && !/Mi nombre/.test(w2));
    sinErrores(p, 'Sin registro'); await p.cerrar();
  },
  async sinDireccion() { // v424 la cuenta ya no pide dirección ni mapa: los datos personales son nombre, correo y teléfono
    const p = await abrir(); let mapas = 0; p.on('request', r => { if (/maps\.google|google\.com\/maps/.test(r.url())) mapas++ });
    const txt = sel => p.evaluate(s => (document.querySelector(s) || {}).textContent || '', sel);
    await conCuenta(p); await p.waitForTimeout(4000); // antes, a los 2,5 s se abría sola «Tu dirección principal»
    check('Con cuenta y sin dirección, ya no se abre sola la ventana de la dirección', await p.evaluate(() => !document.getElementById('ov')), await txt('#ov h2'));
    check('Mi cuenta ya no ofrece «Mis direcciones» y el carrito no pregunta a dónde enviar', await p.evaluate(() => adrMenu(() => 'X') === '' && adrFoot('sw') === ''));
    await p.evaluate(() => pfForm()); await p.waitForTimeout(400);
    const campos = await p.evaluate(() => [...document.querySelectorAll('#ov label[for]')].map(l => l.htmlFor).filter(i => /^pf-[nwe]$/.test(i)).join());
    check('«Mis datos» pide nombre, teléfono y correo, sin dirección ni mapa', campos === 'pf-n,pf-w,pf-e' && await p.evaluate(() => !document.querySelector('#ov iframe, #ov #ad-map, #ov .adq, #ov #ad-dir')), campos);
    await p.evaluate(() => { closeModal(1); QH.push = () => {}; window.open = u => { window.__wa = decodeURIComponent(u) };
      S.stores.push({ id: 'sw', name: 'Tienda WA', wa: '3001234567', pays: ['cash'], products: [{ id: 'p2', name: 'Arroz', price: 4000, imgs: [] }] });
      S.cart = { 'sw|p2||': 2 }; save(); openCart() }); await p.waitForTimeout(400);
    check('El carrito no muestra «¿A dónde lo enviamos?»', await p.evaluate(() => !/A dónde lo enviamos/.test(document.getElementById('drawer').innerText)));
    await p.evaluate(() => document.querySelector('[data-act="order"][data-id="sw"]').click()); await p.waitForTimeout(500);
    check('Al pedir con cuenta se abre «Tus datos para el pedido», no la dirección con mapa', /Tus datos para el pedido/.test(await txt('#ov h2')) && await p.evaluate(() => !document.querySelector('#ov iframe, #ov #ad-map, #ov .adq')), await txt('#ov h2'));
    check('El nombre y el teléfono de la cuenta ya vienen puestos', await p.evaluate(() => document.getElementById('iv-n').value === 'Ana Pérez' && document.getElementById('iv-w').value === '3155555233'));
    check('No le habla de crear cuenta ni de entrar: ya tiene cuenta', await p.evaluate(() => !/No necesitas crear una cuenta|Ya tienes cuenta/.test(document.getElementById('ov').innerText)));
    await p.click('[data-ivgo="ped"]'); await p.waitForTimeout(200);
    check('Sin barrio ni dirección no se envía y lo dice', /barrio/i.test(await txt('#iv-err')) && !(await p.evaluate(() => window.__wa)));
    await p.selectOption('#ov .znsel', { index: 1 }); await p.fill('#iv-d', 'Calle 5 # 3-20'); await p.fill('#iv-r', 'Casa azul');
    await p.click('[data-ivgo="ped"]'); await p.waitForTimeout(1200);
    const wa = await p.evaluate(() => window.__wa || '');
    check('El WhatsApp sale con el pedido, el cliente, el teléfono y la dirección escrita', /wa\.me\/573001234567/.test(wa) && /2 x Arroz/.test(wa) && /Cliente: Ana Pérez/.test(wa) && /Teléfono: 3155555233/.test(wa) && /Dirección de entrega: Calle 5 # 3-20, /.test(wa) && /Indicaciones: Casa azul/.test(wa), wa.slice(-260));
    check('El cliente y el teléfono salen una sola vez y no va ningún enlace de mapa', wa.split('Cliente:').length === 2 && wa.split('Teléfono:').length === 2 && !/Ubicación en el mapa|google\.com\/maps/.test(wa), wa.slice(-260));
    check('El carrito de esa tienda quedó vacío y no se invita a crear cuenta', await p.evaluate(() => !Object.keys(S.cart).some(k => k.indexOf('sw|') === 0) && !document.getElementById('ov')));
    await p.evaluate(() => { S.cart = { 'sw|p2||': 1 }; save(); openCart() }); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('[data-act="order"][data-id="sw"]').click()); await p.waitForTimeout(400);
    check('La próxima vez la dirección ya viene escrita (guardada en el teléfono)', await p.evaluate(() => document.getElementById('iv-d').value === 'Calle 5 # 3-20' && document.getElementById('iv-r').value === 'Casa azul'));
    check('En todo el recorrido no se cargó Google Maps', mapas === 0, String(mapas));
    sinErrores(p, 'Sin dirección'); await p.cerrar();
  },
  async registroParaPublicar() { // v425 sin cuenta no se puede publicar nada: primero «Registrarme»
    const p = await abrir();
    const ov = () => p.evaluate(() => { const o = document.getElementById('ov'); return o ? (o.querySelector('h2') || {}).textContent + ' | ' + ((o.querySelector('.rgpn') || {}).textContent || '') : '' });
    const pide = async (nombre, abre, campo) => { await p.evaluate(a => { closeModal(1); after = null; eval(a) }, abre); await p.waitForTimeout(400); const x = await ov();
      check('Sin cuenta, ' + nombre + ' pide registrarse y dice por qué', /Registrarme/.test(x) && /Para publicar necesitas una cuenta/.test(x) && await p.evaluate(c => !document.querySelector(c), campo), x) };
    await pide('publicar un clasificado', 'comForm()', '#cm-t');
    await p.evaluate(() => { closeModal(1); after = null; window.__qhIrInscribir = u => { window.__fue = u }; window.__fue = ''; gdOpen('shop') }); await p.waitForTimeout(400);
    check('Sin cuenta, registrar una tienda lleva al formulario de inscripción, sin pedir registro (v494)', await p.evaluate(() => window.__fue === 'inscribir' && !document.querySelector('#ov .rgpn')), await ov());
    await pide('publicar un vehículo', "gdOpen('veh')", '#a-wa');
    await pide('publicar un inmueble', "gdOpen('arr')", '[data-gdad]');
    check('El aviso sale una sola vez y la pestaña «Iniciar sesión» sigue ahí', await p.evaluate(() => document.querySelectorAll('#ov .rgpn').length === 1 && !!document.querySelector('#ov [data-act="loginForm"]')));
    await p.evaluate(() => { closeModal(1); after = null }); await conCuenta(p); // v434: la ventana de sugerencias ya no existe (se unió con «Escríbenos»)
    await p.evaluate(() => { closeModal(1); comForm() }); await p.waitForTimeout(400);
    check('Con cuenta, el clasificado abre su formulario directo, sin aviso', await p.evaluate(() => !!document.querySelector('#ov #cm-t') && !document.querySelector('#ov .rgpn')), await ov());
    await p.evaluate(() => { closeModal(1); window.__fue = ''; gdOpen('shop') }); await p.waitForTimeout(700);
    check('Con cuenta, la tienda también va al formulario de inscripción (v494)', await p.evaluate(() => window.__fue === 'inscribir' && !document.querySelector('#ov #f-name')), await ov());
    await p.evaluate(() => { closeModal(1); S.user = null; save(); try { syncUI() } catch (e) {} comForm() }); await p.waitForTimeout(400);
    await conCuenta(p); await p.evaluate(() => { closeModal(1); const f = after; after = null; f() }); await p.waitForTimeout(500);
    check('Después de registrarse se abre solo el formulario del clasificado', await p.evaluate(() => !!document.querySelector('#ov #cm-t')), await ov());
    sinErrores(p, 'Registro para publicar'); await p.cerrar();
  },
  async rolesYPrecios() { // v426 página pública «Roles y precios» (#/roles), sin necesidad de cuenta
    const p = await abrir();
    check('El pie de la página tiene el enlace «Planes y precios» (v432)', await p.evaluate(() => /Planes y precios/.test((document.querySelector('footer [data-rolv]') || {}).textContent || '')));
    await p.evaluate(() => document.querySelector('footer [data-rolv]').click()); await p.waitForTimeout(400);
    const txt = () => p.evaluate(() => document.getElementById('app').innerText);
    let t = await txt();
    check('Sin cuenta se abre la página, con su dirección #/roles', /Planes y precios/.test(t) && await p.evaluate(() => location.hash === '#/roles' && !document.getElementById('ov')), await p.evaluate(() => location.hash));
    const roles = await p.evaluate(() => [...document.querySelectorAll('.rlpc')].map(c => c.dataset.rol).join());
    check('Muestra lo gratis y los seis roles', roles === 'free,merc,home,car,com,comu,news', roles);
    const visto = () => p.evaluate(() => [...document.querySelectorAll('.rlpc')].filter(c => c.offsetParent).map(c => c.dataset.rol).join() + ' | ' + (document.querySelector('.rlpk[aria-selected="true"]') || {}).textContent);
    check('Se ve un rol a la vez y empieza por «Gratis»; la página ya no mide varias pantallas', (await visto()) === 'free | Gratis' && await p.evaluate(() => document.querySelector('.rlp').scrollHeight < 1500), await visto());
    check('La barra tiene los siete roles y dos flechas; la de la izquierda empieza apagada', await p.evaluate(() => document.querySelectorAll('.rlps .rlpk').length === 7 && document.querySelectorAll('.rlpb .rlpf').length === 2 && document.querySelector('.rlpb .rlpf').disabled && !document.querySelectorAll('.rlpb .rlpf')[1].disabled));
    check('En el primer rol «Anterior» está apagado y «Siguiente» dice a dónde va', await p.evaluate(() => { const b = document.querySelectorAll('.rlpc[data-rol="free"] .rlpv button'); return b[0].disabled && /Comerciante/.test(b[1].textContent) && /1 de 7/.test(document.querySelector('.rlpc[data-rol="free"] .rlpx').textContent) }));
    await p.click('.rlpc[data-rol="free"] .rlpv button:last-child'); await p.waitForTimeout(500);
    check('«Siguiente» pasa a Comerciante y lo marca en la barra', (await visto()) === 'merc | Comerciante', await visto());
    await p.click('.rlpb .rlpf:last-child'); await p.waitForTimeout(700);
    check('La flecha de la derecha corre la barra de roles', await p.evaluate(() => document.querySelector('.rlps').scrollLeft > 20 && !document.querySelector('.rlpb .rlpf').disabled));
    await p.evaluate(() => [...document.querySelectorAll('.rlps .rlpk')].find(b => /Noticias/.test(b.textContent)).click()); await p.waitForTimeout(400);
    check('Tocar un rol de la barra lo abre; en el último «Siguiente» está apagado', (await visto()) === 'news | Noticias' && await p.evaluate(() => document.querySelector('.rlpc[data-rol="news"] .rlpv button:last-child').disabled), await visto());
    await p.click('.rlpc[data-rol="news"] .rlpv button:first-child'); await p.waitForTimeout(400);
    check('«Anterior» vuelve al rol de antes', (await visto()) === 'comu | Comunidad', await visto());
    await p.evaluate(() => qhRolIr('merc')); await p.waitForTimeout(200);
    check('Comerciante trae los precios de «Un negocio» y «Varios negocios» por duración', await p.evaluate(() => { const r = [...document.querySelectorAll('.rlpc[data-rol="merc"] tbody tr')]; return r.length === 5 && /1 mes/.test(r[0].innerText) && /1 año/.test(r[4].innerText) && r.every(x => [...x.querySelectorAll('td')].length === 2 && [...x.querySelectorAll('td')].every(d => /\$\s?[\d.]+/.test(d.innerText))) }));
    check('El precio es el mismo de la ventana «Roles»', await p.evaluate(() => document.querySelector('.rlpc[data-rol="merc"] tbody tr td:last-child').innerText.replace(/\s+/g, ' ') === money(codePriceNow('merc', 1)).replace(/\s+/g, ' ')));
    check('Clasificados muestra el plan gratis y los pagados; Comunidad y Redactor dicen «Gratis»', await p.evaluate(() => document.querySelectorAll('.rlpc[data-rol="com"] tbody tr').length === 5 && /Gratis/.test(document.querySelector('.rlpc[data-rol="comu"] .rlpg').textContent) && /Gratis/.test(document.querySelector('.rlpc[data-rol="news"] .rlpg').textContent)));
    check('Sin cuenta ofrece «Crear mi cuenta gratis» y «Ya tengo cuenta», y nada para comprar', await p.evaluate(() => !!document.querySelector('.rlpa [data-act="regForm"]') && !!document.querySelector('.rlpa [data-act="loginForm"]') && !document.querySelector('.rlp [data-act="codeBuy"], .rlp [data-act="cmxGo"]')));
    check('La página cabe en el celular, sin desbordarse a los lados', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), String(await p.evaluate(() => document.documentElement.scrollWidth)));
    await p.evaluate(() => { S.site = Object.assign({}, S.site, { accPrices: { merc_1: 33000 } }); render(true) }); await p.waitForTimeout(300);
    check('Si el administrador cambia un precio, la página lo muestra', /33\.000/.test(await p.evaluate(() => document.querySelector('.rlpc[data-rol="merc"] tbody tr td:last-child').innerText)));
    await p.evaluate(() => document.querySelector('.rlp [data-act="hubHome"]').click()); await p.waitForTimeout(300);
    check('«← Inicio» vuelve a la página principal', await p.evaluate(() => view === 'home' && !document.querySelector('.rlp')));
    await p.evaluate(() => { closeModal(1); comForm() }); await p.waitForTimeout(400);
    await p.click('#ov [data-rolv]'); await p.waitForTimeout(400);
    check('El aviso de «Para publicar necesitas una cuenta» lleva a la página de roles', await p.evaluate(() => view === 'roles' && !document.getElementById('ov') && !!document.querySelector('.rlp')));
    await conCuenta(p); await p.evaluate(() => render(true)); await p.waitForTimeout(300);
    check('Con cuenta, la página ofrece «Activar un rol»', await p.evaluate(() => !!document.querySelector('.rlpa [data-act="codesModal"]') && !document.querySelector('.rlpa [data-act="regForm"]')));
    sinErrores(p, 'Roles y precios'); await p.cerrar();
    // v432: «Planes» en el menú principal, también sin cuenta
    const m = await abrir();
    await m.click('#hmb'); await m.waitForTimeout(300);
    const menu = await m.evaluate(() => [...document.querySelectorAll('#ov [data-act="hmtab"]')].map(b => b.textContent.trim()));
    check('El menú principal dice «Planes» y ya no «Roles»', menu.includes('Planes') && !menu.includes('Roles'), menu.join(', '));
    await m.evaluate(() => [...document.querySelectorAll('#ov [data-act="hmtab"]')].find(b => b.textContent.trim() === 'Planes').click()); await m.waitForTimeout(400);
    check('Sin cuenta, «Planes» abre la página de planes y precios sin pedir registro', await m.evaluate(() => view === 'roles' && !!document.querySelector('.rlp') && !document.getElementById('ov') && /Planes y precios/.test(document.getElementById('app').innerText)));
    await m.evaluate(() => { moreOpen = true; view = 'home'; render() }); await m.waitForTimeout(200);
    const b2 = await m.evaluate(() => { const b = document.querySelector('[data-act="menuPlanes"]'); return b ? b.textContent.trim() : '(no se muestra)' });
    check('La barra de secciones tampoco dice «Roles»', b2 !== 'Roles', b2);
    if (b2 === 'Planes') { await m.evaluate(() => document.querySelector('[data-act="menuPlanes"]').click()); await m.waitForTimeout(400);
      check('«Planes» de la barra de secciones abre la misma página', await m.evaluate(() => view === 'roles' && !document.getElementById('ov'))) }
    sinErrores(m, 'Menú: Planes'); await m.cerrar();
  },
  async movimiento() { // v427 transiciones entre ventanas, pantallas y pasos
    const p = await abrir(); await conCuenta(p);
    await p.evaluate(() => { S.stores.push({ id: 'sm', name: 'Tienda M', wa: '3001234567', pays: ['cash'], products: [{ id: 'p2', name: 'Arroz', price: 4000, imgs: [] }] }); modal('<h2 id="t-h">Uno</h2><button data-act="close" id="t-b" data-x="1">Cerrar</button>') });
    check('Al abrir una ventana, el fondo se funde', await p.evaluate(() => /mv-fade/.test(getComputedStyle(document.getElementById('ov')).animationName) && !document.getElementById('ov').classList.contains('mv-swap')));
    await p.evaluate(() => modal('<h2>Dos</h2><p>Otra ventana</p>')); await p.waitForTimeout(60);
    check('De una ventana a otra, el fondo se queda y solo cambia el contenido', await p.evaluate(() => { const o = document.getElementById('ov'); return o.classList.contains('mv-swap') && getComputedStyle(o).animationName === 'none' && /mv-swap/.test(getComputedStyle(o.querySelector('.modal')).animationName) && !document.querySelector('.mvg') }));
    await p.evaluate(() => closeModal(1)); await p.waitForTimeout(40);
    check('Al cerrar, queda un instante una copia que se desvanece y no se puede tocar', await p.evaluate(() => { const g = document.querySelector('.mvg'); return !document.getElementById('ov') && !!g && g.hasAttribute('inert') && g.getAttribute('aria-hidden') === 'true' && /Dos/.test(g.textContent) && getComputedStyle(g).pointerEvents === 'none' && !g.classList.contains('overlay') }));
    await p.evaluate(() => { closeModal(1); modal('<h2 id="t-h">Uno</h2><button data-act="close" id="t-b" data-x="1">Cerrar</button>'); closeModal(1) }); await p.waitForTimeout(40);
    check('La copia no lleva id ni data-*, para que nada de la página la confunda con una ventana', await p.evaluate(() => !!document.querySelector('.mvg') && !document.querySelector('.mvg [id], .mvg [data-act], .mvg [data-x], [id="t-h"]')));
    await p.waitForTimeout(350);
    check('La copia se quita sola', await p.evaluate(() => !document.querySelector('.mvg')));
    const app = () => p.evaluate(() => document.getElementById('app').className);
    await p.evaluate(() => { view = 'store'; cur = 'sm'; render() }); await p.waitForTimeout(60);
    check('Al entrar a una tienda, la pantalla entra suave', /mv-go/.test(await app()), await app());
    await p.waitForTimeout(400); await p.evaluate(() => render(true)); await p.waitForTimeout(60);
    check('Volver a dibujar la misma pantalla no la anima otra vez', !/mv-/.test(await app()), await app());
    await p.evaluate(() => { view = 'home'; render() }); await p.waitForTimeout(60);
    check('Al volver al inicio, entra desde el otro lado', /mv-back/.test(await app()), await app());
    await p.waitForTimeout(400);
    check('La clase se quita al terminar', !/mv-/.test(await app()), await app());
    await p.evaluate(() => { closeModal(1); window.qhTiendaPropia = true; shopForm() }); await p.waitForTimeout(700);
    await p.fill('#f-name', 'Dulces'); await p.fill('#f-desc', 'Dulces caseros'); await p.click('[data-wz="sigue"]'); await p.waitForTimeout(80);
    const m = () => p.evaluate(() => document.querySelector('#ov .modal').className + ' | ' + (document.querySelector('.wzk') || {}).textContent);
    check('«Continuar» en un formulario por pasos trae el paso nuevo desde la derecha', /mv-next/.test(await m()) && /Paso 2/.test(await m()), await m());
    await p.waitForTimeout(350); await p.evaluate(() => [...document.querySelectorAll('.wzr button')].find(b => /Atrás/.test(b.textContent)).click()); await p.waitForTimeout(80);
    check('«Atrás» lo trae desde la izquierda', /mv-prev/.test(await m()) && /Paso 1/.test(await m()), await m());
    await p.emulateMedia({ reducedMotion: 'reduce' }); await p.evaluate(() => { closeModal(1); modal('<h2>Tres</h2>'); modal('<h2>Cuatro</h2>') }); await p.waitForTimeout(60);
    const sw = await p.evaluate(() => document.getElementById('ov').classList.contains('mv-swap'));
    await p.evaluate(() => { closeModal(1); view = 'store'; cur = 'sm'; render() }); await p.waitForTimeout(60);
    check('Con «reducir movimiento» no hay copia ni animaciones', !sw && await p.evaluate(() => !document.querySelector('.mvg')) && !/mv-/.test(await app()), await app());
    sinErrores(p, 'Movimiento'); await p.cerrar();
  },
  async ajustesVisuales() { // v428 inicio sin hueco bajo las pestañas, nombre del negocio completo, marco en producto sin foto, carrusel
    const st = (id, n, o) => ({ id, name: n, desc: 'x', ownerKey: 'k' + id, cat: 'Otros', wa: '3001234567', pexp: Date.now() + 30 * 864e5, _o: o, pays: ['cash'], products: [] });
    const p = await abrir({ seed: { 'stores/s1': st('s1', 'Ferretería La Tuerca de Oro', 1), 'stores/s2': st('s2', 'Panadería El Trigal', 2), 'stores/s3': st('s3', 'Dulces de la Abuela', 3), 'products/s1__p1': { id: 'p1', sid: 's1', name: 'Martillo', price: 28000, imgs: [], ownerKey: 'ks1', _o: 1 } } });
    await p.evaluate(() => { window.qhInicioCompleto = true; render() }); /* v455: vuelven las pestañas para medirlas */ await p.waitForTimeout(500);
    const m = () => p.evaluate(() => { const w = document.querySelector('#app .hswp'), c = [...w.children].map(x => x.offsetHeight), i = Math.round(w.scrollLeft / (w.children[0].offsetWidth + 14)); return { h: w.offsetHeight, c, i, max: Math.max(...c) } });
    let x = await m();
    check('Las pestañas del inicio miden lo que mide la pestaña abierta, no la más larga', x.i === 0 && Math.abs(x.h - x.c[0]) <= 2 && x.max > x.c[0] + 100, JSON.stringify(x));
    check('Ya no queda un hueco grande antes del pie de la página', await p.evaluate(() => { const w = document.querySelector('#app .hsw'), f = document.querySelector('footer'); return f.getBoundingClientRect().top - w.getBoundingClientRect().bottom < 200 }));
    await p.evaluate(() => { const w = document.querySelector('#app .hswp'); w.scrollLeft = (w.children[0].offsetWidth + 14) * (w.children.length - 1) }); await p.waitForTimeout(500);
    x = await m();
    check('Al pasar a otra pestaña, la caja toma la altura de esa pestaña', x.i === x.c.length - 1 && Math.abs(x.h - x.c[x.i]) <= 2, JSON.stringify(x));
    check('El nombre del negocio sale completo, en dos líneas, sin «…»', await p.evaluate(() => { const s = [...document.querySelectorAll('.hnegc .hnegt>strong')].find(e => /Tuerca de Oro/.test(e.textContent)); return !!s && s.scrollWidth <= s.clientWidth + 1 && s.offsetHeight > 30 && s.scrollHeight <= s.clientHeight + 1 }));
    check('En el carrusel, el botón queda al fondo de cada tarjeta', await p.evaluate(() => [...document.querySelectorAll('.bzc')].every(c => { const t = c.querySelector('.bzt'), b = t.lastElementChild; return !!b.querySelector('button, a') || b.matches('button, a') ? t.getBoundingClientRect().bottom - b.getBoundingClientRect().bottom < 6 : true }) && document.querySelectorAll('.bzc').length >= 2));
    await p.evaluate(() => { view = 'store'; cur = 's1'; render() }); await p.waitForTimeout(500);
    check('Un producto sin foto tiene marco e ícono', await p.evaluate(() => { const c = document.querySelector('.prod .pic'), n = c.querySelector('.nop'); return parseFloat(getComputedStyle(c).borderTopWidth) >= 1 && getComputedStyle(n, '::before').width === '44px' && /Sin foto/.test(n.textContent) }));
    sinErrores(p, 'Ajustes visuales'); await p.cerrar();
  },
  async auditoria() { // v429 errores encontrados en la revisión del 15 de noviembre de 2026
    // 1. «Categorías» en una tienda que nunca tuvo categorías (toda tienda recién creada)
    let p = await abrir({ seed: { 'stores/s1': { id: 's1', name: 'Tienda nueva', ownerKey: 'kOtro', cat: 'Otros', wa: '3001234567', pexp: Date.now() + 30 * 864e5, _o: 1, products: [] } } });
    await conCuenta(p); await p.evaluate(() => { S.mine.push('s1'); closeModal(1); view = 'store'; cur = 's1'; render() }); await p.waitForTimeout(300);
    await p.click('[data-act="mcats"]'); await p.waitForTimeout(400);
    check('«Categorías» abre en una tienda sin categorías guardadas', await p.evaluate(() => /Categorías del menú/.test((document.querySelector('#ov h2') || {}).textContent || '') && /Aún no tienes categorías/.test(document.getElementById('ov').innerText)), p.errores.join(' | '));
    await p.fill('#mc-new', 'Dulces'); await p.evaluate(() => document.querySelector('[data-act="mcAdd"]').click()); await p.waitForTimeout(400);
    check('Se puede crear la primera categoría', await p.evaluate(() => { const s = S.stores.find(x => x.id === 's1'); return Array.isArray(s.mc) && s.mc.length === 1 && s.mc[0].n === 'Dulces' }));
    sinErrores(p, 'Categorías'); await p.cerrar();
    // 2. llegar al panel por el enlace del botón «Publicar» sin cuenta: debe pedir la cuenta (v425), no abrir el formulario
    for (const ruta of ['?panel#/negocio', '?panel&reg=1#/negocio']) { // v494: el negocio se inscribe en el formulario, sin cuenta
      p = await abrir({ ruta }); await p.waitForTimeout(300);
      check('Sin cuenta, ' + ruta + ' lleva al formulario de inscripción (v494)', /\/inscribir$/.test(p.url()), p.url()); await p.cerrar();
    }
    for (const ruta of ['?panel#/clasificado', '?panel#/publicar-inmueble']) {
      p = await abrir({ ruta }); const x = await p.evaluate(() => { const o = document.getElementById('ov'); return o ? (o.querySelector('h2') || {}).textContent + (o.querySelector('.rgpn') ? ' +aviso' : '') + (o.querySelector('#cm-t,#f-name,#a-wa') ? ' +FORMULARIO' : '') : '(sin ventana)' });
      check('Sin cuenta, ' + ruta + ' pide registrarse', x === 'Registrarme +aviso', x);
      if (ruta === '?panel#/clasificado') { await conCuenta(p); await p.evaluate(() => { closeModal(1); const f = after; after = null; f && f() }); await p.waitForTimeout(500);
        check('Al entrar, se abre el formulario del clasificado', await p.evaluate(() => !!document.querySelector('#ov #cm-t'))) }
      sinErrores(p, 'Panel ' + ruta); await p.cerrar();
    }
  },
  async disenoEscritorio() { // v430 diseño de tienda en línea en computador y sin desbordes en ningún tamaño
    const now = Date.now();
    const seed = { 'stores/s1': { id: 's1', name: 'Dulces de la Abuela', desc: 'Dulces', cat: 'Otros', wa: '3001234567', ownerKey: 'kO', pexp: now + 30 * 864e5, pays: ['cash'], products: [], _o: 1 },
      'products/s1__p1': { id: 'p1', sid: 's1', name: 'Arequipe casero', price: 9000, imgs: [], ownerKey: 'kO', _o: 1 }, 'products/s1__p2': { id: 'p2', sid: 's1', name: 'Torta de la casa', price: 28000, old: 32000, imgs: [], ownerKey: 'kO', _o: 2 } };
    let p = await abrir({ seed, ancho: 1280, alto: 800 });
    const caja = s => p.evaluate(x => { const e = document.querySelector(x); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } }, s);
    const lg = await caja('#home'), qw = await caja('header .qw'), us = await caja('#userBtn'), ct = await caja('#cartBtn');
    check('Computador: logo, buscador, cuenta y carrito en una sola fila del encabezado', !!lg && !!qw && Math.abs(lg.y + lg.h / 2 - (qw.y + qw.h / 2)) < 12 && qw.x > lg.x && us.x > qw.x && ct.x > us.x && qw.w > 400, JSON.stringify({ lg, qw, us, ct }));
    check('Computador: en el inicio el buscador sigue arriba, no baja al centro', await p.evaluate(() => document.querySelector('.qw').parentNode.tagName === 'HEADER' && !document.body.classList.contains('qinhub')));
    check('Computador: los enlaces van en el encabezado, sin «Buscar» y con «Publicar» al final', await p.evaluate(() => { const b = document.getElementById('bnav'); const v = [...b.querySelectorAll('button')].filter(x => x.offsetParent).map(x => x.dataset.v); return b.parentNode.tagName === 'HEADER' && v.join() === 'home,com,me,pub' || v.join() === 'home,pub,com,me' && getComputedStyle(b.querySelector('.bnp')).order === '9' }));
    await p.fill('header #q', 'torta'); await p.press('header #q', 'Enter'); await p.waitForTimeout(500);
    check('Computador: buscar desde el encabezado funciona', await p.evaluate(() => /Torta de la casa/.test(document.getElementById('app').innerText)));
    await p.evaluate(() => { view = 'prod'; cur = 's1'; curP = 'p2'; render(); scrollTo(0, 0) }); await p.waitForTimeout(400);
    const gal = await caja('.pvg'), buy = await caja('.pvbuy');
    check('Computador: la ficha de producto va en dos columnas, fotos a la izquierda y caja de compra a la derecha', !!gal && !!buy && buy.x > gal.x + gal.w && buy.w >= 300 && Math.abs(buy.y - gal.y) < 80, JSON.stringify({ gal, buy }));
    check('Computador: la caja de compra tiene título, precio y «Comprar ahora»', await p.evaluate(() => { const b = document.querySelector('.pvbuy'); return !!b.querySelector('.pvt') && /28\.000/.test(b.querySelector('.pvp').innerText) && /Comprar ahora/i.test(b.innerText) }));
    await p.evaluate(() => { view = 'store'; cur = 's1'; render() }); await p.waitForTimeout(300);
    check('Computador: dentro de una tienda no aparecen los enlaces del encabezado', await p.evaluate(() => !document.getElementById('bnav').offsetParent));
    await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => { view = 'home'; render() }); await p.waitForTimeout(500);
    check('Al pasar a celular, la barra vuelve abajo y el buscador sigue arriba (v431)', await p.evaluate(() => document.getElementById('bnav').parentNode.tagName !== 'HEADER' && document.querySelector('.qw').parentNode.tagName === 'HEADER'));
    sinErrores(p, 'Diseño computador'); await p.cerrar();
    // tableta: categorías del inicio en 6 columnas
    p = await abrir({ seed, ancho: 768, alto: 1024 });
    check('Tableta: las categorías del inicio van en 6 columnas', await p.evaluate(() => getComputedStyle(document.querySelector('.hubg.hubg2')).gridTemplateColumns.split(' ').length === 6));
    await p.cerrar();
    // v431 celular: encabezado compacto y productos en filas, como las tiendas grandes
    for (const w of [320, 360, 390]) {
      p = await abrir({ seed, ancho: w, alto: 780 });
      const c = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); const lg = r('#home'), ct = r('#cartBtn'), q = r('header .qw'), u = document.getElementById('ut');
        return { fila: Math.abs((lg.top + lg.bottom) / 2 - (ct.top + ct.bottom) / 2) < 10, debajo: q.top > lg.bottom - 2, enHeader: document.querySelector('.qw').parentNode.tagName === 'HEADER', corta: u.offsetParent ? (u.scrollWidth > u.clientWidth + 1 || u.scrollHeight > u.clientHeight + 1) : false, alto: document.querySelector('header').offsetHeight } });
      check(`Celular ${w}px: logo y carrito en una fila, buscador debajo y «Iniciar sesión» sin cortarse`, c.fila && c.debajo && c.enHeader && !c.corta && c.alto < 150, JSON.stringify(c));
      await p.evaluate(() => { view = 'store'; cur = 's1'; render(); scrollTo(0, 0) }); await p.waitForTimeout(300);
      const f = await p.evaluate(() => { const pr = document.querySelector('.pgrid .prod'); const r = s => pr.querySelector(s).getBoundingClientRect(); const pic = r('.pic'), h = r('h3'), b = r('.plus');
        return { lado: h.left > pic.right - 1 && b.left > pic.right - 1, boton: getComputedStyle(pr.querySelector('.plus'), '::before').content, ancho: Math.round(b.width), cols: getComputedStyle(document.querySelector('.pgrid')).gridTemplateColumns.split(' ').length } });
      check(`Celular ${w}px: productos en filas con la foto a la izquierda y «Agregar al carrito»`, f.lado && /Agregar al carrito/.test(f.boton) && f.ancho > 100 && f.cols === 1, JSON.stringify(f));
      if (w === 360) { await p.click('.pgrid .prod .plus'); await p.waitForTimeout(300); check('Celular: «Agregar al carrito» agrega el producto', await p.evaluate(() => Object.values(S.cart).reduce((a, b) => a + b, 0) === 1)) }
      sinErrores(p, `Celular ${w}px`); await p.cerrar();
    }
    // la revisión de GitHub no tiene la letra Inter: con una letra más ancha «Iniciar sesión» tampoco debe cortarse
    for (const w of [360, 390]) {
      p = await abrir({ seed, ancho: w, alto: 780 });
      await p.addStyleTag({ content: ':root,html,body{--font-rubik:"DejaVu Sans",sans-serif!important}' }); await p.waitForTimeout(200);
      const u = await p.evaluate(() => { const e = document.getElementById('ut'); return { corta: e.offsetParent ? (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) : false, letra: getComputedStyle(e).fontFamily } });
      check(`Celular ${w}px con una letra más ancha: «Iniciar sesión» no se corta`, !u.corta && /DejaVu/.test(u.letra), JSON.stringify(u));
      await p.cerrar();
    }
    // v433: el cuadro rojo de avisos va sobre la esquina de la campana (en la v431 se iba a la esquina del encabezado)
    for (const [w, h] of [[390, 844], [1280, 800]]) {
      p = await abrir({ seed, ancho: w, alto: h }); await conCuenta(p);
      await p.evaluate(() => { const b = document.getElementById('nfBtn'); b.style.display = ''; const e = b.querySelector('em'); e.hidden = false; e.textContent = '1' }); await p.waitForTimeout(200);
      const r = await p.evaluate(() => { const b = document.getElementById('nfBtn').getBoundingClientRect(), e = document.querySelector('#nfBtn em').getBoundingClientRect();
        return { campana: [Math.round(b.right), Math.round(b.top)], cuadro: [Math.round(e.right), Math.round(e.top)], visible: b.width > 0 } });
      check(`${w}px: el cuadro rojo de avisos queda sobre la esquina de la campana`, r.visible && Math.abs(r.cuadro[0] - r.campana[0]) <= 12 && Math.abs(r.cuadro[1] - r.campana[1]) <= 12, JSON.stringify(r));
      await p.cerrar();
    }
    // v431: el botón de emergencias es solo la sirena, más pequeño, y conserva su nombre
    p = await abrir({ seed });
    const sos = await p.evaluate(() => { const b = document.getElementById('emgfab'); if (!b) return null; const r = b.getBoundingClientRect(), s = b.querySelector('span');
      return { w: Math.round(r.width), h: Math.round(r.height), letras: s ? s.getBoundingClientRect().width > 2 : false, nombre: b.getAttribute('aria-label') || '' } });
    check('El botón de emergencias se ve sin las letras «SOS», de 44 px, y sigue diciendo para qué es', !!sos && sos.w <= 46 && sos.h <= 46 && !sos.letras && /Emergencias/.test(sos.nombre), JSON.stringify(sos));
    await p.cerrar();
    // celular: la ficha conserva su orden de siempre
    p = await abrir({ seed });
    await p.evaluate(() => { view = 'prod'; cur = 's1'; curP = 'p2'; render(); scrollTo(0, 0) }); await p.waitForTimeout(400);
    check('Celular: la ficha conserva el orden de siempre (título, foto, precio, comprar, tienda, preguntar)', await p.evaluate(() => { const y = s => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().top : -1 }; const a = [y('.pvt'), y('.pvg'), y('.pvp'), y('.pvbuy .pvbtn'), y('.pvs'), y('.pvmain .pvbtn')]; return a.every(v => v >= 0) && a.every((v, i) => !i || v > a[i - 1]) }));
    sinErrores(p, 'Ficha celular'); await p.cerrar();
    // ningún tamaño se desborda a los lados, en claro y en oscuro
    const malos = [];
    for (const dark of [false, true]) for (const [w, h] of [[320, 640], [360, 780], [768, 1024], [1024, 768], [1280, 800], [1920, 1080]]) {
      p = await abrir({ seed, dark, ancho: w, alto: h });
      for (const v of ['home', 'store', 'prod', 'com']) { await p.evaluate(v => { closeModal(1); view = v; cur = 's1'; curP = 'p2'; render() }, v); await p.waitForTimeout(150);
        const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > w + 1) malos.push(`${dark ? 'oscuro' : 'claro'} ${w}px ${v}: ${sw}`) }
      await p.cerrar();
    }
    check('Ninguna pantalla se desborda a los lados, de 320 px a 1920 px, en claro y oscuro', !malos.length, malos.join(' | '));
  },
  async escribenosMenu() { // v434 «Sugerencias» se une con «Escríbenos», el formulario del pie de la página
    const p = await abrir();
    const abierto = () => p.evaluate(() => { const w = document.querySelector('.qctw'), n = document.getElementById('qct-n'); return !!w && !w.classList.contains('qcl-h') && !!n && n.offsetParent !== null && !document.getElementById('ov') });
    await p.click('#hmb'); await p.waitForTimeout(300);
    const menu = await p.evaluate(() => [...document.querySelectorAll('#ov [data-act="hmtab"]')].map(b => b.textContent.trim()));
    check('El menú principal tiene «Escríbenos» y ya no «Sugerencias»', menu.includes('Escríbenos') && !menu.includes('Sugerencias'), menu.join(', '));
    await p.evaluate(() => [...document.querySelectorAll('#ov [data-act="hmtab"]')].find(b => b.textContent.trim() === 'Escríbenos').click()); await p.waitForTimeout(700);
    check('«Escríbenos» del menú abre el formulario del pie, ya desplegado', await abierto());
    check('El formulario trae nombre, correo, teléfono, asunto (con «Sugerencia») y mensaje', await p.evaluate(() => ['qct-n', 'qct-c', 'qct-t', 'qct-a', 'qct-m'].every(i => document.getElementById(i)) && [...document.querySelectorAll('#qct-a option')].some(o => /Sugerencia/.test(o.textContent))));
    await p.evaluate(() => { const b = document.querySelector('.qcl-ct'); if (b && b.getAttribute('aria-expanded') === 'true') b.click(); location.hash = '#/sugerencias' }); await p.waitForTimeout(900);
    check('Un enlace viejo a #/sugerencias lleva al inicio y abre «Escríbenos»', await p.evaluate(() => view === 'home') && await abierto());
    await p.evaluate(() => { const b = document.querySelector('.qcl-ct'); if (b && b.getAttribute('aria-expanded') === 'true') b.click(); view = 'sug'; render() }); await p.waitForTimeout(600);
    check('Ningún botón puede abrir la ventana vieja de sugerencias', await p.evaluate(() => view === 'home' && !document.getElementById('g-txt')) && await abierto());
    await p.evaluate(() => { const b = document.querySelector('.qcl-ct'); if (b && b.getAttribute('aria-expanded') === 'true') b.click(); document.body.insertAdjacentHTML('beforeend', '<button id="t-mn" data-act="menu">m</button>'); document.getElementById('t-mn').click() }); await p.waitForTimeout(300);
    const m2 = await p.evaluate(() => [...document.querySelectorAll('#ov [data-v]')].map(b => b.dataset.v).join());
    check('El otro menú (Inicio, Tiendas…) también tiene «Escríbenos» en vez de «Sugerencias»', /escribenos/.test(m2) && !/\bsug\b/.test(m2), m2);
    // v435: el signo del botón cambia de «+» a «−» y de vuelta (antes se trababa en «+» al primer toque)
    await p.evaluate(() => closeModal(1));
    const signo = () => p.evaluate(() => { const b = document.querySelector('.qcl-ct'), s = b.querySelector('.qcl-s'), w = document.querySelector('.qctw');
      return (s ? s.textContent : '?') + ' ' + b.getAttribute('aria-expanded') + ' ' + (getComputedStyle(w).display !== 'none' ? 'abierto' : 'cerrado') + ' ' + (s ? getComputedStyle(s).color : '') });
    await p.evaluate(() => { const b = document.querySelector('.qcl-ct'); if (b.getAttribute('aria-expanded') === 'true') b.click() }); await p.waitForTimeout(200);
    const s0 = await signo();
    await p.click('.qcl-ct'); await p.waitForTimeout(250); const s1 = await signo();
    await p.click('.qcl-ct'); await p.waitForTimeout(250); const s2 = await signo();
    await p.evaluate(() => qhEscribenos()); await p.waitForTimeout(500); const s3 = await signo();
    check('El botón de «Escríbenos» cambia de «+» a «−» al abrir y de «−» a «+» al cerrar, también desde el menú',
      /^\+ false cerrado/.test(s0) && /^− true abierto/.test(s1) && /^\+ false cerrado/.test(s2) && /^− true abierto/.test(s3), [s0, s1, s2, s3].join(' | '));
    check('El signo conserva su color blanco después de tocarlo', /rgb\(255, 255, 255\)/.test(s1) && /rgb\(255, 255, 255\)/.test(s2), [s1, s2].join(' | '));
    sinErrores(p, 'Escríbenos en el menú'); await p.cerrar();
    // v435: los indicadores del carrusel de banners de arriba son rayas debajo de la imagen, como los demás carruseles
    const q = await abrir();
    const im = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="300"><rect width="800" height="300" fill="#0071e3"/></svg>');
    await q.evaluate(im => { S.topAds = [{ img: im }, { img: im }, { img: im }]; render() }, im); await q.waitForTimeout(500);
    const ind = await q.evaluate(() => { const d = document.querySelector('.tbd'); if (!d) return null; const t = document.querySelector('.tbt').getBoundingClientRect(), r = d.getBoundingClientRect(), is = [...d.children].map(i => { const k = i.getBoundingClientRect(); return [Math.round(k.width), Math.round(k.height), getComputedStyle(i).borderRadius, getComputedStyle(i).backgroundColor] });
      return { debajo: r.top >= t.bottom - 1, fondo: getComputedStyle(d).backgroundColor, is } });
    check('Los indicadores del carrusel de banners son rayas (verde la que se ve, grises las demás) debajo de la imagen',
      !!ind && ind.debajo && /rgba\(0, 0, 0, 0\)|transparent/.test(ind.fondo) && ind.is.length === 3 && ind.is[0][0] === 40 && ind.is[0][1] === 6 && ind.is[0][2] === '0px' && /22, 163, 74/.test(ind.is[0][3]) && ind.is.slice(1).every(i => i[0] === 26 && i[1] === 6), JSON.stringify(ind));
    sinErrores(q, 'Rayas del carrusel'); await q.cerrar();
  },
  async terminosGoogle() { // v436 la primera vez que se entra con Google salen los Términos y condiciones con sus casillas
    const p = await abrir();
    // Google falso: la ventana de Google responde con una cuenta nueva o una que ya existía
    const google = (nuevo, dn) => p.evaluate(([nv, dn]) => { firebase.auth.GoogleAuthProvider = function () { this.addScope = () => {}; this.setCustomParameters = () => {} };
      smsApp = { auth: () => ({ languageCode: '', signOut: async () => {}, signInWithPopup: async () => ({ user: { email: 'nuevo@gmail.com', providerData: [], displayName: dn || 'Ana Nueva' }, additionalUserInfo: { isNewUser: nv }, credential: null }) }) } }, [nuevo, dn]);
    const entrar = async () => { await p.evaluate(() => { closeModal(1); S.user = null; save(); loginForm() }); await p.waitForTimeout(300);
      await p.evaluate(() => { const b = [...document.querySelectorAll('#ov button')].find(x => /Continuar con Google/.test(x.textContent)); b.click() }); await p.waitForTimeout(600) };
    const est = () => p.evaluate(() => { const ov = document.getElementById('ov'), ok = document.querySelector('[data-tyc="ok"]');
      return { titulo: ov ? (ov.querySelector('h2') || {}).textContent : '', casillas: document.querySelectorAll('.tyc input[type=checkbox]').length, aceptar: ok ? (ok.disabled ? 'apagado' : 'encendido') : 'no', dentro: !!S.user } });
    await google(true); await entrar();
    let e = await est();
    check('La primera vez con Google sale «Términos y condiciones» con dos casillas y «Aceptar» apagado, y todavía no entra', e.titulo === 'Términos y condiciones' && e.casillas === 2 && e.aceptar === 'apagado' && !e.dentro, JSON.stringify(e));
    check('Un toque afuera no la cierra', await p.evaluate(() => document.getElementById('ov').dataset.lock === '1'));
    await p.check('#tyc-1'); await p.waitForTimeout(100); e = await est();
    check('Con una sola casilla, «Aceptar» sigue apagado', e.aceptar === 'apagado', JSON.stringify(e));
    await p.check('#tyc-2'); await p.waitForTimeout(100); e = await est();
    check('Con las dos casillas, «Aceptar» se enciende', e.aceptar === 'encendido', JSON.stringify(e));
    await p.click('[data-tyc="ok"]'); await p.waitForTimeout(400);
    check('Al aceptar entra, con su nombre y la fecha en que aceptó', await p.evaluate(() => !!S.user && S.user.email === 'nuevo@gmail.com' && S.user.consent > Date.now() - 60000 && !document.getElementById('ov')));
    // cuenta que ya existía y ya había aceptado (v437: la fecha «t» en su perfil): entra directo
    await google(false, JSON.stringify({ n: 'Ana Nueva', t: 1 })); await entrar(); e = await est();
    check('Si la cuenta ya existía, entra directo sin preguntar', e.dentro && e.titulo !== 'Términos y condiciones', JSON.stringify(e));
    // cancelar: no entra, y en este teléfono se vuelve a preguntar la próxima vez aunque la cuenta ya no sea nueva
    await google(true); await entrar(); await p.click('[data-tyc="no"]'); await p.waitForTimeout(300); e = await est();
    check('Si cancela, no entra', !e.dentro && !await p.evaluate(() => !!document.querySelector('.tyc')), JSON.stringify(e));
    await google(false); await entrar(); e = await est();
    check('Después de cancelar, la próxima vez vuelve a preguntar', e.titulo === 'Términos y condiciones' && !e.dentro, JSON.stringify(e));
    sinErrores(p, 'Términos con Google'); await p.cerrar();
  },
  async terminosCuenta() { // v437 los términos salen a toda cuenta de Google que no los haya aceptado, no solo a la nueva
    const p = await abrir();
    const google = (user) => p.evaluate(u => { firebase.auth.GoogleAuthProvider = function () { this.addScope = () => {}; this.setCustomParameters = () => {} };
      smsApp = { auth: () => ({ languageCode: '', signOut: async () => {}, signInWithPopup: async () => ({ user: u, additionalUserInfo: { isNewUser: false }, credential: null }) }) };
      // la conexión principal ya entró con esa cuenta de Google: guarda lo que se escribe en su perfil
      window.__perfil = null; const fa = firebase.auth(); fa.currentUser = { uid: 'g1', isAnonymous: false, email: u.email, displayName: u.displayName, updateProfile: async o => { window.__perfil = o.displayName } } }, user);
    const entrar = async () => { await p.evaluate(() => { closeModal(1); S.user = null; save(); loginForm() }); await p.waitForTimeout(300);
      await p.evaluate(() => { const b = [...document.querySelectorAll('#ov button')].find(x => /Continuar con Google/.test(x.textContent)); b.click() }); await p.waitForTimeout(600) };
    const pide = () => p.evaluate(() => !!document.querySelector('.tyc') && !S.user);
    await google({ email: 'vieja@gmail.com', providerData: [{ providerId: 'google.com' }], displayName: 'Ana Vieja' }); await entrar();
    check('Una cuenta de Google que ya existía pero nunca aceptó ve «Términos y condiciones»', await pide());
    await p.check('#tyc-1'); await p.check('#tyc-2'); await p.click('[data-tyc="ok"]'); await p.waitForTimeout(400);
    const pf = await p.evaluate(() => { try { return JSON.parse(window.__perfil) } catch (e) { return null } });
    check('Al aceptar entra y la fecha queda guardada en el perfil de la cuenta, sin perder el nombre', await p.evaluate(() => !!S.user) && !!pf && pf.n === 'Ana Vieja' && pf.t > Date.now() - 60000, JSON.stringify(pf));
    await google({ email: 'vieja@gmail.com', providerData: [{ providerId: 'google.com' }], displayName: JSON.stringify(pf) }); await entrar();
    check('Con la fecha guardada en la cuenta entra directo (también en otro teléfono)', await p.evaluate(() => !!S.user && !document.querySelector('.tyc')));
    await google({ email: 'clave@gmail.com', providerData: [{ providerId: 'password' }, { providerId: 'google.com' }], displayName: JSON.stringify({ n: 'Ana Clave', e: 'clave@gmail.com', w: '3001234567' }) }); await entrar();
    check('Quien se registró con correo y clave (ya marcó la casilla) entra directo con Google', await p.evaluate(() => !!S.user && !document.querySelector('.tyc')));
    const src = await p.evaluate(() => [...document.querySelectorAll('script')].map(s => s && s.textContent || '').join(''));
    check('«Mis datos» y el cambio de teléfono conservan la fecha al reescribir el perfil', (src.match(/t:o\.t\/\* v437/g) || []).length === 2);
    sinErrores(p, 'Términos por cuenta'); await p.cerrar();
  },
  async descargarApp() { // v438 «Descargar la app» en el menú ☰ y en el pie; la tarjeta de instalar ya no sale sola
    const p = await abrir();
    // el navegador ofrece instalar (Chrome): antes salía sola la tarjeta «Instala Mi Pradera»
    await p.evaluate(() => { const ev = new Event('beforeinstallprompt'); ev.prompt = () => { window.__instalo = (window.__instalo || 0) + 1 }; ev.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(ev) });
    await p.waitForTimeout(5000);
    check('La tarjeta «Instala Mi Pradera» ya no sale sola al entrar', await p.evaluate(() => !document.querySelector('.qhb[aria-label="Instalar la app"]')));
    const pie = await p.evaluate(() => { const b = document.querySelector('footer [data-qapp]'); return b ? b.textContent.trim() : '' });
    check('El pie de la página tiene «Descargar la app»', pie === 'Descargar la app', pie);
    await p.click('footer [data-qapp]'); await p.waitForTimeout(300);
    check('Si el navegador permite instalar, «Descargar la app» abre su ventana «Instalar»', await p.evaluate(() => window.__instalo === 1 && !document.querySelector('.qapp')));
    // sin la ventana del navegador (ya se usó, o iPhone): salen las instrucciones
    await p.evaluate(() => { const b = document.querySelector('[data-act="hmenu"]'); b.click() }); await p.waitForTimeout(300);
    const fila = await p.evaluate(() => [...document.querySelectorAll('#ov .mrow')].map(x => x.textContent.trim()));
    check('El menú principal (☰) tiene «Descargar la app»', fila.includes('Descargar la app'), JSON.stringify(fila));
    await p.evaluate(() => [...document.querySelectorAll('#ov .mrow')].find(x => /Descargar la app/.test(x.textContent)).click()); await p.waitForTimeout(400);
    const v = await p.evaluate(() => { const m = document.querySelector('.qapp'); return m ? { t: m.querySelector('h2').textContent, h: [...m.querySelectorAll('h3')].map(h => h.textContent) } : null });
    check('Sin instalador del navegador, el menú abre «Descargar la app» con los pasos para Android, iPhone y computador', !!v && v.t === 'Descargar la app' && v.h.join() === 'En Android,En iPhone,En computador', JSON.stringify(v));
    await p.evaluate(() => document.querySelector('.qapp [data-act="close"]').click()); await p.waitForTimeout(300);
    check('«Entendido» cierra la ventana', await p.evaluate(() => !document.querySelector('.qapp')));
    sinErrores(p, 'Descargar la app'); await p.cerrar();
  },
  async enlaceApp() { // v438 enlace directo mipradera.com.co/app → /?app=1: abre «Descargar la app»
    let p = await abrir({ ruta: '?app=1' }); await p.waitForTimeout(1500);
    let v = await p.evaluate(() => ({ abierta: !!document.querySelector('.qapp'), pasos: document.querySelectorAll('.qapp h3').length, url: location.search }));
    check('Con ?app=1 se abre sola «Descargar la app» (sin instalador del navegador: con los pasos) y la dirección queda limpia', v.abierta && v.pasos === 3 && !/app/.test(v.url), JSON.stringify(v));
    // el permiso de instalar llega después: la ventana pasa a mostrar «Instalar», y el toque abre el instalador
    await p.evaluate(() => { const ev = new Event('beforeinstallprompt'); ev.prompt = () => { window.__instalo = (window.__instalo || 0) + 1 }; ev.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(ev) }); await p.waitForTimeout(400);
    check('Cuando el navegador permite instalar, la ventana muestra el botón «Instalar»', await p.evaluate(() => { const b = document.querySelector('[data-qapp-in]'); return !!b && b.textContent === 'Instalar' && !window.__instalo }));
    await p.click('[data-qapp-in]'); await p.waitForTimeout(300);
    check('El botón «Instalar» abre el instalador del navegador y cierra la ventana', await p.evaluate(() => window.__instalo === 1 && !document.querySelector('.qapp')));
    sinErrores(p, 'Enlace de la app'); await p.cerrar();
    check('La página del enlace corto (app/index.html) lleva a /?app=1', /location\.replace\('\/\?app=1'\)/.test(require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'app', 'index.html'), 'utf8')));
  },
  async porPasos() { // v417 «Crea tu tienda» y «Tus datos» por pasos, con Continuar, Omitir y Atrás
    const p = await abrir(); await conCuenta(p);
    await p.evaluate(() => { closeModal(1); window.qhTiendaPropia = true; shopForm() }); await p.waitForTimeout(700);
    const ve = sel => p.evaluate(s => { const e = document.querySelector(s); return !!e && !!e.offsetParent }, sel);
    const paso = () => p.evaluate(() => (document.querySelector('.wzk') || {}).textContent + ' · ' + (document.querySelector('.wzt') || {}).textContent);
    const bot = () => p.evaluate(() => [...document.querySelectorAll('.wzr button')].map(b => b.textContent).join(','));
    await p.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<div class="qtour" id="t-tour"></div>')); await p.waitForTimeout(300);
    check('Mientras corre «Hazlo conmigo» el formulario se muestra completo', await ve('#f-name') && await ve('#x-hrs') && await ve('[data-act="saveShop"]') && !(await p.evaluate(() => !!document.querySelector('.wzh'))));
    await p.evaluate(() => document.getElementById('t-tour').remove()); await p.waitForTimeout(300);
    check('La tienda empieza en «Paso 1 de 6 · Tu negocio»', (await paso()) === 'Paso 1 de 6 · Tu negocio', await paso());
    check('Solo se ven los campos de ese paso', await ve('#f-name') && !(await ve('#f-cats')) && !(await ve('#f-wa')) && !(await ve('#x-hrs')) && !(await ve('[data-act="saveShop"]')));
    check('En el primer paso hay «Cancelar» y «Continuar», sin «Omitir»', (await bot()) === 'Cancelar,Continuar', await bot());
    check('La ventana ya no mide varias pantallas', await p.evaluate(() => document.querySelector('#ov .modal').scrollHeight < 1300), String(await p.evaluate(() => document.querySelector('#ov .modal').scrollHeight)));
    await p.click('[data-wz="sigue"]'); await p.waitForTimeout(200);
    check('Sin nombre no deja continuar y dice qué falta', /nombre/i.test(await p.evaluate(() => document.querySelector('.wze').textContent)) && /Paso 1/.test(await paso()));
    await p.fill('#f-name', 'Dulces de la Abuela'); await p.fill('#f-desc', 'Postres caseros'); await p.click('[data-wz="sigue"]'); await p.waitForTimeout(250);
    check('Con los datos, «Continuar» pasa a «Categoría»', (await paso()) === 'Paso 2 de 6 · Categoría' && await ve('#f-cats') && !(await ve('#f-name')), await paso());
    await p.click('[data-wz="sigue"]'); await p.waitForTimeout(200);
    check('Sin categoría no deja continuar', /categor/i.test(await p.evaluate(() => document.querySelector('.wze').textContent)));
    await p.evaluate(() => { const d = document.querySelector('#f-cats details'); d.open = true; d.querySelector('.cgr button, .cgr .chip').click() }); await p.waitForTimeout(250);
    await p.click('[data-wz="sigue"]'); await p.waitForTimeout(250);
    check('Elegida la categoría, pasa a «Contacto»', /Paso 3 de 6 · Contacto/.test(await paso()), await paso());
    await p.click('[data-wz="atras"]'); await p.waitForTimeout(200);
    check('«Atrás» vuelve al paso anterior sin perder lo escrito', /Paso 2/.test(await paso()) && await p.evaluate(() => document.getElementById('f-name').value === 'Dulces de la Abuela'));
    await p.click('[data-wz="sigue"]'); await p.waitForTimeout(200); await p.evaluate(() => { const b = document.querySelector('.bizo button'); if (b) b.click() }); await p.fill('#f-wa', '3001234567'); await p.click('[data-wz="sigue"]'); await p.waitForTimeout(250);
    check('«Ubicación» es opcional: tiene «Omitir»', /Paso 4 de 6 · Ubicación/.test(await paso()) && (await bot()) === 'Atrás,Omitir,Continuar' && await ve('#x-addr') && !(await ve('#x-hrs')), (await paso()) + ' ' + (await bot()));
    await p.click('[data-wz="omitir"]'); await p.waitForTimeout(200);
    check('«Omitir» pasa a «Horario»', /Paso 5 de 6 · Horario/.test(await paso()) && await ve('#x-hrs') && !(await ve('#x-addr')));
    await p.click('[data-wz="omitir"]'); await p.waitForTimeout(200);
    const fila = () => p.evaluate(() => { const r = document.querySelector('#ov .modal > .row.wz-fin'); if (!r) return 'sin fila'; const B = [...r.querySelectorAll('.btn')].filter(x => x.offsetParent).map(x => ({ t: x.textContent, r: x.getBoundingClientRect() })).sort((a, b) => a.r.top - b.r.top || a.r.left - b.r.left); return B.map(x => x.t).join(',') + '|' + (B.length > 1 && B[0].r.bottom <= B[1].r.top && B[0].r.width >= B[1].r.width && B[0].r.width > r.getBoundingClientRect().width - 2 ? 'arriba' : 'no') });
    check('En el último paso ya no hay «Continuar» y «Abrir tienda» va arriba a todo el ancho, con «Atrás» y «Cancelar» debajo (v420)', /Paso 6 de 6/.test(await paso()) && (await bot()) === '' && (await fila()) === 'Abrir tienda,Atrás,Cancelar|arriba', (await paso()) + ' [' + (await bot()) + '] ' + (await fila()));
    await p.click('#ov .modal > .row [data-wz="atras"]'); await p.waitForTimeout(200);
    check('Ese «Atrás» vuelve al paso anterior y desaparece de la fila de guardar', /Paso 5 de 6/.test(await paso()) && !(await p.evaluate(() => !!document.querySelector('#ov .modal > .row [data-wz]'))));
    await p.evaluate(() => qhPasos.ir(5)); await p.waitForTimeout(200);
    await p.evaluate(() => { document.getElementById('f-wa').value = '' }); await p.click('[data-act="saveShop"]'); await p.waitForTimeout(400);
    check('Si al guardar falta un dato, vuelve solo al paso donde está', /Paso 3 de 6 · Contacto/.test(await paso()) && /tel[eé]fono|WhatsApp/i.test(await p.evaluate(() => document.getElementById('err').textContent)), await paso());
    await p.fill('#f-wa', '3001234567'); await p.evaluate(() => qhPasos.ir(5)); await p.click('[data-act="saveShop"]'); await p.waitForTimeout(900);
    check('Al terminar, la tienda se crea con lo escrito en los pasos', await p.evaluate(() => S.stores.some(s => s.name === 'Dulces de la Abuela' && s.desc === 'Postres caseros' && s.wa === '3001234567' && !!s.cat)), await p.evaluate(() => (document.getElementById('err') || {}).textContent || ''));
    // datos personales
    await p.evaluate(() => { closeModal(1); adrForm('main', null, true) }); await p.waitForTimeout(600);
    check('«Tus datos» va por pasos: primero la dirección, sin «Cancelar» cuando es obligatoria', /Paso 1 de 2 · Tu dirección/.test(await paso()) && (await bot()) === 'Continuar' && await ve('#ad-dir') && !(await ve('.adq')) && !(await ve('[data-adsave]')), (await paso()) + ' ' + (await bot()));
    await p.click('[data-wz="sigue"]'); await p.waitForTimeout(200);
    check('Sin barrio no deja continuar', /barrio/i.test(await p.evaluate(() => document.querySelector('.wze').textContent)));
    await p.evaluate(() => { const s = document.querySelector('#ov .znsel'); s.value = 'Centro'; s.dispatchEvent(new Event('change', { bubbles: true })) }); await p.fill('#ad-dir', 'Calle 5 # 3-20'); await p.click('[data-wz="sigue"]'); await p.waitForTimeout(250);
    check('El último paso es el mapa, con «Guardar mis datos»', /Paso 2 de 2 · Tu casa en el mapa/.test(await paso()) && await ve('.adq') && await ve('[data-adsave]') && !(await ve('#ad-dir')) && (await fila()) === 'Guardar mis datos,Atrás|arriba', await fila());
    // editar tienda: pestañas
    await p.evaluate(() => { closeModal(1); const s = S.stores.find(x => x.name === 'Dulces de la Abuela'); view = 'store'; cur = s.id; render(); editShop() }); await p.waitForTimeout(700);
    check('«Editar tienda» muestra las secciones como pestañas y «Guardar» siempre a la vista', await p.evaluate(() => [...document.querySelectorAll('.wztab [role=tab]')].map(b => b.textContent).join(',') === 'Tu negocio,Contacto,Ubicación,Horario,Entregas y pagos') && await ve('[data-act="saveEditShop"]') && await ve('#e-name') && !(await ve('#x-hrs')));
    await p.click('.wztab [data-wzir="3"]'); await p.waitForTimeout(200);
    check('Tocar «Horario» muestra solo el horario', await ve('#x-hrs') && !(await ve('#e-name')) && await ve('[data-act="saveEditShop"]') && await p.evaluate(() => document.querySelector('.wztab [aria-selected="true"]').textContent === 'Horario'));
    sinErrores(p, 'Por pasos'); await p.cerrar();
  },
  async listaProductos() { // v422 «Lista de productos» en vez de «Eliminar tienda»: editar o eliminar productos desde una lista
    const tienda = { id: 's1', name: 'Tienda s1', ownerKey: 'kOtro', cat: 'Otros', wa: '3001234567', pexp: Date.now() + 30 * 864e5, _o: 1, products: [] }, pr = (id, x) => Object.assign({ id, sid: 's1', imgs: [], ownerKey: 'kOtro' }, x);
    const p = await abrir({ seed: { 'stores/s1': tienda, 'products/s1__p1': pr('p1', { name: 'Arroz', price: 4000, c1: 'Granos', _o: 1 }), 'products/s1__p2': pr('p2', { name: 'Panela', price: 3500, out: 1, _o: 2 }), 'products/s1__p3': pr('p3', { name: 'Café', price: 12000, _o: 3 }) } });
    const ver = async () => { await p.evaluate(() => { closeModal(1); view = 'store'; cur = 's1'; render() }); await p.waitForTimeout(300) };
    await ver();
    check('El cliente no ve «Lista de productos» ni «Eliminar tienda»', await p.evaluate(() => !document.querySelector('[data-lpv]') && !document.querySelector('[data-act="delShop"]')));
    await conCuenta(p); await p.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<i class="qtour" hidden></i>')); // así no se abre sola «Tu dirección principal» (v322)
    await p.evaluate(() => { S.mine.push('s1') }); await ver();
    check('El dueño ve «Lista de productos» entre los botones y ya no el botón «Eliminar tienda»', await p.evaluate(() => { const g = document.querySelector('#app .acts-grid'); return !!g.querySelector('[data-lpv="open"]') && !g.querySelector('[data-act="delShop"]') && /Lista de productos/i.test(g.innerText) }));
    check('«Eliminar tienda» queda como enlace pequeño debajo de los botones', await p.evaluate(() => { const x = document.querySelector('#app .lpvx[data-act="delShop"]'); return !!x && !x.closest('.acts-grid') && x.getBoundingClientRect().height >= 44 }));
    await p.click('[data-lpv="open"]'); await p.waitForTimeout(300);
    const filas = () => p.evaluate(() => [...document.querySelectorAll('#ov .lpvr')].map(r => r.querySelector('.lpvt').innerText.replace(/\s+/g, ' ')).join(' | '));
    const f = await filas();
    check('La lista muestra los tres productos con precio, categoría y «Agotado»', /Arroz .*4\.000 Granos \| Panela .*3\.500 · Agotado \| Café .*12\.000/.test(f), f);
    check('Cada producto tiene «Editar» y «Eliminar»', await p.evaluate(() => [...document.querySelectorAll('#ov .lpvr')].every(r => r.querySelector('[data-act="editProd"]') && r.querySelector('[data-lpv="del"]'))));
    check('La lista cabe en el celular, sin desbordarse a los lados', await p.evaluate(() => { const m = document.querySelector('#ov .modal'); return m.scrollWidth <= m.clientWidth + 1 }));
    await p.click('#ov .lpvr:nth-child(3) [data-act="editProd"]'); await p.waitForTimeout(400);
    check('«Editar» abre el formulario del producto', await p.evaluate(() => { const i = document.querySelector('#ov input[id$="-name"]'); return !!i && i.value === 'Café' }));
    await p.evaluate(() => { closeModal(1); qhListaProductos() }); await p.waitForTimeout(300);
    await p.click('#ov .lpvr:nth-child(2) [data-lpv="del"]'); await p.waitForTimeout(300);
    check('«Eliminar» pregunta antes de borrar', await p.evaluate(() => /¿Eliminar «Panela»/.test((document.getElementById('cfm-t') || {}).textContent || '')));
    await p.click('#cfm-no'); await p.waitForTimeout(200);
    check('Si cancela, no se borra nada', await p.evaluate(() => S.stores.find(x => x.id === 's1').products.length === 3 && document.querySelectorAll('#ov .lpvr').length === 3));
    await p.click('#ov .lpvr:nth-child(2) [data-lpv="del"]'); await p.waitForTimeout(300); await p.click('#cfm-ok'); await p.waitForTimeout(400);
    const f2 = await filas();
    check('Al confirmar se borra el producto y la lista sigue abierta sin él', await p.evaluate(() => S.stores.find(x => x.id === 's1').products.map(x => x.id).join() === 'p1,p3') && /^Arroz[^|]*\| Café[^|]*$/.test(f2) && await p.evaluate(() => /Tienes 2 productos/.test(document.querySelector('#ov').innerText)), f2);
    await p.evaluate(() => closeModal(1)); await p.click('#app .lpvx'); await p.waitForTimeout(300);
    check('El enlace «Eliminar tienda» sigue preguntando antes de eliminar', await p.evaluate(() => /¿Eliminar tu tienda/.test((document.getElementById('cfm-t') || {}).textContent || '')));
    await p.click('#cfm-no'); await p.waitForTimeout(200);
    check('Si cancela, la tienda sigue', await p.evaluate(() => !!S.stores.find(x => x.id === 's1')));
    // v423: los botones que borraban sin preguntar ahora preguntan
    const preg = () => p.evaluate(() => (document.getElementById('cfm-t') || {}).textContent || '');
    await p.click('#app .prod .x[data-act="delProd"]'); await p.waitForTimeout(300);
    check('v423: la ✕ de un producto pregunta antes de borrar', /¿Eliminar «Arroz» de tu tienda/.test(await preg()), await preg());
    await p.click('#cfm-no'); await p.waitForTimeout(200);
    check('v423: si cancela, el producto sigue', await p.evaluate(() => S.stores.find(x => x.id === 's1').products.length === 2));
    await p.click('#app .prod .x[data-act="delProd"]'); await p.waitForTimeout(300); await p.click('#cfm-ok'); await p.waitForTimeout(400);
    check('v423: si acepta, el producto se borra', await p.evaluate(() => S.stores.find(x => x.id === 's1').products.map(x => x.id).join() === 'p3' && !document.getElementById('cfm-t')));
    await p.evaluate(() => { S.services.push({ id: 'vv1', name: 'Luis Plomero', job: 'Plomería', wa: '3009998877' }); S.myServ.push('vv1'); S.ideas.push({ id: 'ii1', txt: 'Más bancas en el parque', ts: 1 }); S.myIdeas.push('ii1');
      document.body.insertAdjacentHTML('beforeend', '<button id="t-serv" data-act="delServ" data-id="vv1">Quitar</button><button id="t-sug" data-act="delSug" data-id="ii1">Quitar la mía</button>') });
    await p.evaluate(() => document.getElementById('t-serv').click()); await p.waitForTimeout(300);
    check('v423: «Quitar» un servicio pregunta, con el nombre', /¿Quitar el servicio de «Luis Plomero»/.test(await preg()), await preg());
    await p.click('#cfm-no'); await p.waitForTimeout(200);
    check('v423: si cancela, el servicio sigue', await p.evaluate(() => S.services.some(x => x.id === 'vv1')));
    await p.evaluate(() => document.getElementById('t-serv').click()); await p.waitForTimeout(300); await p.click('#cfm-ok'); await p.waitForTimeout(300);
    check('v423: si acepta, el servicio se quita', await p.evaluate(() => !S.services.some(x => x.id === 'vv1')));
    await p.evaluate(() => document.getElementById('t-sug').click()); await p.waitForTimeout(300);
    check('v423: quitar una sugerencia pregunta', /¿Eliminar esta sugerencia/.test(await preg()), await preg());
    await p.click('#cfm-no'); await p.waitForTimeout(200);
    check('v423: si cancela, la sugerencia sigue', await p.evaluate(() => S.ideas.some(x => x.id === 'ii1')));
    await p.evaluate(() => document.getElementById('t-sug').click()); await p.waitForTimeout(300); await p.click('#cfm-ok'); await p.waitForTimeout(300);
    check('v423: si acepta, la sugerencia se quita', await p.evaluate(() => !S.ideas.some(x => x.id === 'ii1')));
    // la caja de opiniones (v225) se vuelve a dibujar sola: el botón se pone justo antes de cada toque
    const caja = () => { let c = document.getElementById('t-cm'); if (!c) { document.body.insertAdjacentHTML('beforeend', '<div class="cmfb" id="t-cm" data-ad="zz"></div>'); c = document.getElementById('t-cm') } c.innerHTML = '<button data-fbd="otro">Borrar comentario</button>'; return c.firstChild };
    await p.evaluate(c => { window.__fb = 0; addEventListener('click', e => { if (e.target.closest('[data-fbd]')) window.__fb++ }, true); eval('(' + c + ')')().click() }, caja.toString()); await p.waitForTimeout(300);
    check('v423: «Borrar comentario» pregunta y no borra todavía', /¿Borrar este comentario/.test(await preg()) && await p.evaluate(() => window.__fb === 0), await preg());
    await p.evaluate(c => { eval('(' + c + ')')(); document.getElementById('cfm-ok').click() }, caja.toString()); await p.waitForTimeout(300);
    check('v423: al aceptar, el toque llega al botón de borrar aunque la caja se haya vuelto a dibujar', await p.evaluate(() => window.__fb === 1 && !document.getElementById('cfm-t')), String(await p.evaluate(() => window.__fb)));
    sinErrores(p, 'Lista de productos'); await p.cerrar();
  },
  async soloWhatsapp() { // v418 sin pagos entre usuarios ni pedidos por la aplicación; los roles siguen igual
    const U = { uid: 'uA', isAnonymous: false, email: 'ana@x.co', emailVerified: true };
    const tienda = { id: 'sa', name: 'Tienda App', wa: '3007654321', pays: ['cash', 'bre'], om: 'app', ownerUid: 'uT', ownerKey: 'kT', pexp: Date.now() + 30 * 864e5, cat: 'Otros', products: [], _o: 1 };
    const base = { 'stores/sa': tienda, 'products/sa__p3': { id: 'p3', sid: 'sa', name: 'Pan', price: 500, imgs: [], ownerKey: 'kT' }, 'services/v1': { id: 'v1', name: 'Luis Plomero', job: 'Plomería', wa: '3009998877', ownerUid: 'uT', ownerKey: 'kT' },
      'breb/uT': { key: 'llave-tienda', name: 'Tienda', ts: 1 }, ['breb/' + ADMIN_UID]: { key: 'llave-mipradera', name: 'Mi Pradera', ts: 1 } };
    const p = await abrir({ user: U, seed: base }); await conCuenta(p);
    await p.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<i class="qtour" hidden></i>'));
    await p.evaluate(() => { S.cart = { 'sa|p3||': 1 }; save(); openCart() }); await p.waitForTimeout(500);
    check('La tienda que tenía «por la aplicación» ahora ofrece «Pedir por WhatsApp»', await p.evaluate(() => { const b = document.querySelector('[data-act="order"][data-id="sa"]'); return !!b && /Pedir por WhatsApp/.test(b.textContent) && b.dataset.om === 'wa' }));
    await p.evaluate(() => { document.getElementById('drawer').classList.remove('open'); closeModal(1); view = 'serv'; render() }); await p.waitForTimeout(900);
    check('Junto al WhatsApp de una publicación ya no sale «Pagar con Bre-B»', await p.evaluate(() => !!document.querySelector('[data-act="contact"]') && !document.querySelector('.qbb')));
    const menu = await p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = pnlMenu(); return d.textContent });
    check('En Mi cuenta no están «Pagos Bre-B y Nequi», «Mis pedidos» ni «Pedidos de mi tienda»', menu.length > 50 && !/Pagos Bre-B y Nequi/.test(menu) && !/Mis pedidos/.test(menu) && !/Pedidos de mi tienda/.test(menu), menu.slice(0, 200));
    check('«Mis códigos» y «Mis roles» siguen en Mi cuenta', /Mis códigos/.test(menu) && /Mis roles/.test(menu));
    await p.evaluate(() => { closeModal(1); brebPay({ to: 'uT', toName: 'Tienda', amt: 5000, what: 'Pan', kind: 'item', item: 'store:sa' }) }); await p.waitForTimeout(300);
    check('Ya no se puede abrir un pago a otro usuario', await p.evaluate(() => !document.getElementById('ov')));
    await p.evaluate(a => brebPay({ to: a, toName: 'Mi Pradera', amt: 20000, what: 'Rol Comerciante', kind: 'rol', use: 'merc', m: 12 }), ADMIN_UID); await p.waitForTimeout(500);
    check('El pago de un rol a Mi Pradera se sigue abriendo', await p.evaluate(() => !!document.getElementById('ov') && /Rol Comerciante|Mi Pradera/.test(document.getElementById('ov').textContent)), await p.evaluate(() => JSON.stringify({ u: QH.authCur() && QH.authCur().uid, on: brebOn(), role: brebRoleOn(), t: (document.querySelector('.toast,#toast') || {}).textContent }) + ((document.getElementById('ov') || {}).textContent || 'sin ventana').slice(0, 120)));
    await p.evaluate(() => { closeModal(1); window.qhTiendaPropia = true; shopForm() }); await p.waitForTimeout(700);
    check('El formulario de la tienda ya no pregunta cómo recibir los pedidos', await p.evaluate(() => !!document.getElementById('x-pays') && !document.getElementById('x-om') && !/Por la aplicación/.test(document.querySelector('#ov').textContent)));
    check('«Tarjeta débito» está entre los medios de pago, después de la de crédito (v419)', await p.evaluate(() => [...document.querySelectorAll('#x-pays input')].map(i => i.value).join(',') === 'cash,bre,nequi,card,debit,siste' && paysTxt({ pays: ['card', 'debit'] }) === 'Tarjeta de crédito · Tarjeta débito'), await p.evaluate(() => [...document.querySelectorAll('#x-pays input')].map(i => i.value).join(',') + ' / ' + paysTxt({ pays: ['card', 'debit'] })));
    await p.evaluate(() => qhPasos.ver('#x-pays')); await p.waitForTimeout(200);
    check('Los medios de pago van en una sola columna, todos del mismo ancho', await p.evaluate(() => { const r = [...document.querySelectorAll('#x-pays .dchip.pay')].map(e => e.getBoundingClientRect()); return r.length === 6 && r.every((x, i) => Math.abs(x.left - r[0].left) < 1 && Math.abs(x.width - r[0].width) < 1 && (!i || x.top >= r[i - 1].bottom)) }));
    check('Cada medio de pago tiene su casilla: vacía sin elegir y azul con chulo al elegirlo (v419)', await p.evaluate(() => { const i = document.querySelector('#x-pays input'), sp = i.nextElementSibling, c = () => getComputedStyle(sp, '::before'); const a = c().width === '22px' && !/0, 113, 227/.test(c().backgroundColor); i.click(); return a && /0, 113, 227/.test(c().backgroundColor) && /svg/.test(c().backgroundImage) && i.checked }));
    sinErrores(p, 'Solo WhatsApp'); await p.cerrar();
    // quien ya tenía pagos o pedidos guardados los sigue viendo para cerrarlos
    const q = await abrir({ user: U, seed: Object.assign({}, base, { 'pagos/g1': { from: 'uA', fromName: 'Ana', to: 'uT', toName: 'Tienda', amt: 5000, ref: '1234', what: 'Pan', kind: 'item', via: 'breb', st: 'pend', ts: Date.now() },
      'pedidos/o1': { sid: 'sa', sname: 'Tienda App', to: 'uT', from: 'uA', fromName: 'Ana', items: [{ n: 'Pan', q: 1, p: 500 }], total: 500, pay: 'cash', st: 'nuevo', pst: 'pend', ts: Date.now() } }) }); await conCuenta(q);
    await q.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<i class="qtour" hidden></i>'));
    await q.waitForTimeout(800);
    const m2 = await q.evaluate(() => { const d = document.createElement('div'); d.innerHTML = pnlMenu(); return d.textContent });
    check('Con un pago y un pedido ya guardados, sí se ven «Pagos Bre-B y Nequi» y «Mis pedidos»', /Pagos Bre-B y Nequi/.test(m2) && /Mis pedidos/.test(m2), await q.evaluate(() => JSON.stringify({ u: QH.authCur() && QH.authCur().uid, items: brebItems(), pag: /Pagos Bre-B/.test(pnlMenu()), ped: /Mis pedidos/.test(pnlMenu()) })));
    await q.evaluate(() => { closeModal(1); brebMy('sent') }); await q.waitForTimeout(500);
    check('El historial de pagos ya no tiene la pestaña «Cobrar»', await q.evaluate(() => [...document.querySelectorAll('#qb-tabs [role=tab]')].map(b => b.textContent.replace(/\d+/g, '')).join(',') === 'Recibidos,Enviados'), await q.evaluate(() => (document.getElementById('qb-tabs') || {}).textContent || ''));
    sinErrores(q, 'Solo WhatsApp (historial)'); await q.cerrar();
  },
  async sesionYAvisos() { // v400 entrar solo con el botón, campana solo con sesión, «Escríbenos» visible
    const p = await abrir();
    check('Sin sesión no se ve la campana', await p.evaluate(() => { const b = document.getElementById('nfBtn'); return !b || b.offsetParent === null }));
    await p.evaluate(() => { window.__login = 0; const f = passLogin; passLogin = async () => { window.__login++ }; closeModal(1); loginForm() }); await p.waitForTimeout(300);
    await p.fill('#l-id', 'ana@x.co'); await p.fill('#l-pw', 'clave123'); await p.press('#l-pw', 'Enter'); await p.waitForTimeout(300);
    check('Enter en la clave no inicia sesión', await p.evaluate(() => window.__login === 0 && !!document.getElementById('l-pw')));
    await p.evaluate(() => closeModal(1)); await conCuenta(p); await p.waitForTimeout(2300);
    check('Con sesión se ve la campana', await p.evaluate(() => { const b = document.getElementById('nfBtn'); return !!b && b.offsetParent !== null }));
    await p.evaluate(() => document.querySelector('.qcl-ct').click()); await p.waitForTimeout(200);
    check('«Escríbenos» abre el formulario y conserva su ícono', await p.evaluate(() => { const b = document.querySelector('.qcl-ct'); return b.getAttribute('aria-expanded') === 'true' && !!b.querySelector('.qcl-i svg') }));
    sinErrores(p, 'Sesión y avisos'); await p.cerrar();
  },
  async sinPrecio() { // v439 productos sin precio: «Consultar precio» en tarjetas, ficha, carrito y WhatsApp; el formulario no lo exige
    const tienda = { id: 's1', name: 'Tienda s1', ownerKey: 'kOtro', cat: 'Otros', wa: '3001234567', pays: ['cash'], pexp: Date.now() + 30 * 864e5, _o: 1, products: [] }, pr = (id, x) => Object.assign({ id, sid: 's1', imgs: [], ownerKey: 'kOtro' }, x);
    const p = await abrir({ seed: { 'stores/s1': tienda, 'products/s1__p1': pr('p1', { name: 'Arroz', price: 4000, _o: 1 }), 'products/s1__p2': pr('p2', { name: 'Torta por encargo', price: 0, _o: 2 }), 'products/s1__p3': pr('p3', { name: 'Ramo', price: 0, old: 9000, _o: 3 }) } });
    await p.evaluate(() => { closeModal(1); view = 'store'; cur = 's1'; render() }); await p.waitForTimeout(400);
    const app = await p.evaluate(() => document.getElementById('app').innerText);
    check('En la tienda, el producto sin precio dice «Consultar precio» y no «$ 0»', /Torta por encargo[\s\S]{0,80}Consultar precio/.test(app) && !/\$\s?0(?![\d.])/.test(app), app.slice(0, 300));
    check('Sin precio no sale descuento ni precio tachado', !/% OFF/.test(app) && !/9\.000/.test(app));
    await p.evaluate(() => { view = 'prod'; curP = 'p2'; pI = 0; pQ = 1; render() }); await p.waitForTimeout(400);
    check('La ficha del producto dice «Consultar precio»', await p.evaluate(() => /Consultar precio/.test((document.querySelector('.pvpr') || {}).textContent || '')));
    await p.evaluate(() => { QH.push = () => {}; window.open = u => { window.__wa = decodeURIComponent(u) }; S.cart = { 's1|p1||': 1, 's1|p2||': 2 }; save(); openCart() }); await p.waitForTimeout(300);
    const car = await p.evaluate(() => document.getElementById('drawer').innerText);
    check('El carrito muestra «Consultar precio» y el total «+ precios por consultar»', /Consultar precio/.test(car) && /4\.000 \+ precios por consultar/.test(car), car);
    await p.evaluate(() => { S.user = { id: 'u9', name: 'Ana Pérez', email: 'a@x.co', wa: '3112223344', pw: 1, k: 'kN' }; save(); syncUI(); openCart(); document.querySelector('[data-act="order"][data-id="s1"]').click() }); await p.waitForTimeout(600);
    await p.evaluate(() => { const z = document.querySelector('#ov .znsel'); z.value = 'Centro'; z.dispatchEvent(new Event('change', { bubbles: true })); document.getElementById('iv-d').value = 'Calle 5 # 3-20'; document.querySelector('[data-ivgo="ped"]').click() }); await p.waitForTimeout(1200);
    const wa = await p.evaluate(() => window.__wa || '');
    check('El WhatsApp dice «precio por consultar» y el total lo aclara', /Torta por encargo \(precio por consultar\)/.test(wa) && /Total: \$\s?4\.000 \+ precios por consultar/.test(wa), wa.slice(0, 300));
    await conCuenta(p); await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<i class="qtour" hidden></i>'); S.mine.push('s1'); planMsgExt = () => ''; closeModal(1); view = 'store'; cur = 's1'; render(); prodForm() }); await p.waitForTimeout(400);
    check('El formulario dice que el precio es opcional', /Precio \(COP, opcional\)/.test(await p.evaluate(() => document.querySelector('label[for="p-price"]').textContent)));
    await p.evaluate(() => { if (window.qhPasos) qhPasos.ver('#p-name'); document.getElementById('p-name').value = 'Arreglo floral'; document.querySelector('[data-act="saveProd"]').click() }); await p.waitForTimeout(600);
    check('Se guarda un producto sin precio', await p.evaluate(() => { const x = S.stores.find(s => s.id === 's1').products.find(q => q.name === 'Arreglo floral'); return !!x && !(x.price > 0) }), await p.evaluate(() => (document.getElementById('err') || {}).textContent || ''));
    sinErrores(p, 'Sin precio'); await p.cerrar();
  },
  async tiendasPorLimpiar() { // v440 tiendas vencidas: se guarda 3 meses; después el administrador borra lo pagado
    const D = 864e5, now = Date.now(), pr = (sid, id) => ({ id, sid, name: 'Producto ' + id, price: 1000, imgs: [], ownerKey: sid === 's1' ? 'kA' : sid === 's2' ? 'kB' : 'kC', _o: 1 });
    const tienda = (id, k, pexp, x) => Object.assign({ id, name: 'Tienda ' + id, ownerKey: k, cat: 'Otros', wa: '3001234567', pexp, _o: 1, gal: ['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg', 'e.jpg'], vid: 'dQw4w9WgXcQ' }, x);
    const seed = { 'plans/kA': { k: 'kA', name: 'Ana', email: 'ana@x.co', plan: 'free', acc: { merc: now - 100 * D } }, 'plans/kB': { k: 'kB', name: 'Beto', email: 'beto@x.co', plan: 'free', acc: { merc: now - 40 * D } }, 'plans/kC': { k: 'kC', name: 'Caro', email: 'caro@x.co', plan: 'free', acc: { merc: now + 20 * D } },
      'stores/s1': tienda('s1', 'kA', now - 100 * D), 'stores/s2': tienda('s2', 'kB', now - 40 * D), 'stores/s3': tienda('s3', 'kC', now - 100 * D), // s3: la fecha de la tienda está vieja, pero su dueño ya renovó
      'products/s1__p1': pr('s1', 'p1'), 'products/s1__p2': pr('s1', 'p2'), 'products/s2__p3': pr('s2', 'p3'), 'products/s3__p4': pr('s3', 'p4') };
    const p = await abrir({ admin: true, seed });
    await p.evaluate(() => { closeModal(1); at = 'usr'; view = 'admin'; render() }); await p.waitForTimeout(500);
    const caja = () => p.evaluate(() => { const h = [...document.querySelectorAll('.aadp')].find(x => /Tiendas por limpiar/.test(x.textContent)); return h ? h.textContent : '' });
    const t = await caja();
    check('Sale la tienda vencida hace más de 3 meses, con lo que se borraría', /Tienda s1/.test(t) && /2 productos, 2 fotos extra, el video/.test(t), t.slice(0, 300));
    check('No salen la tienda vencida hace 40 días ni la de quien ya renovó', !/Tienda s2/.test(t) && !/Tienda s3/.test(t));
    await p.click('[data-limpiar="s1"]'); await p.waitForTimeout(300);
    check('Pregunta antes de borrar', /¿Borrar 2 productos/.test(await p.evaluate(() => (document.getElementById('cfm-t') || {}).textContent || '')));
    await p.click('#cfm-ok'); await p.waitForTimeout(800);
    const s1 = await p.evaluate(() => { const s = S.stores.find(x => x.id === 's1'); return { n: s.products.length, g: (s.gal || []).length, v: s.vid || '' } });
    check('Se borran los productos, las fotos que pasan de 3 y el video; la tienda sigue', s1.n === 0 && s1.g === 3 && !s1.v, JSON.stringify(s1));
    check('Las otras tiendas no se tocan', await p.evaluate(() => S.stores.find(x => x.id === 's2').products.length === 1 && S.stores.find(x => x.id === 's3').products.length === 1));
    check('Ya no hay tiendas por limpiar', !(await caja()));
    sinErrores(p, 'Tiendas por limpiar'); await p.cerrar();
    const q = await abrir({ seed: { 'stores/s2': tienda('s2', 'kB', now - 40 * D) } });
    await conCuenta(q); await q.evaluate(() => { S.user.k = 'kB'; S.mine.push('s2'); closeModal(1); view = 'store'; cur = 's2'; render() }); await q.waitForTimeout(400);
    const n = await q.evaluate(() => (document.querySelector('.shpn') || {}).textContent || '');
    check('El dueño ve hasta qué fecha se guardan sus productos', /guardad[oa]s? hasta el/.test(n) && /Después se borra/.test(n), n);
    sinErrores(q, 'Aviso de la tienda vencida'); await q.cerrar();
  },
  async adminEditaTienda() { // v441 el administrador edita la tienda completa y sus productos sin quitársela al dueño
    const tienda = { id: 's1', name: 'Panadería', cat: 'Otros', wa: '3112223344', ownerKey: 'kA', ownerUid: 'uA', desc: 'Pan de la casa', _o: 1, products: [] };
    const p = await abrir({ admin: true, seed: { 'plans/kA': { k: 'kA', name: 'Ana Pérez', email: 'ana@x.co', plan: 'free' }, 'stores/s1': tienda, 'products/s1__p1': { id: 'p1', sid: 's1', name: 'Pan', price: 500, imgs: [], ownerKey: 'kA', ownerUid: 'uA', _o: 1 } } });
    await p.evaluate(() => { closeModal(1); at = 'usr'; view = 'admin'; render() }); await p.waitForTimeout(500);
    const b = await p.evaluate(() => { const x = document.querySelector('[data-admedit="s1"]'); if (x) x.scrollIntoView(); return !!x });
    if (!b) await p.evaluate(() => document.querySelector('#app').insertAdjacentHTML('beforeend', admShops('kA')));
    check('En la tarjeta de la persona sale «Editar tienda y productos»', await p.evaluate(() => !!document.querySelector('[data-admedit="s1"]')));
    await p.evaluate(() => document.querySelector('[data-admedit="s1"]').click()); await p.waitForTimeout(500);
    check('Se abre la tienda con los botones del dueño y la barra de edición', await p.evaluate(() => view === 'store' && cur === 's1' && !!document.querySelector('[data-act="editShop"]') && !!document.querySelector('[data-act="newProd"],[data-act="prodForm"],[data-act="addProd"]') && /Editando como administrador/.test((document.getElementById('aed') || {}).textContent || '')));
    await p.evaluate(() => { document.querySelector('[data-act="editShop"]').click() }); await p.waitForTimeout(400);
    if (process.env.FOTO_V483) { await p.evaluate(() => document.getElementById('e-cat').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await p.screenshot({ path: process.env.FOTO_V483 }) }
    check('v483: «Editar tienda» tiene «Categoría», con la de la tienda elegida y las subcategorías por grupo', await p.evaluate(() => { const s = document.getElementById('e-cat'); return !!s && s.value === 'Otros' && !!s.querySelector('optgroup[label="Hogar y decoración"] option[value="Hogar y decoración"]') && !!s.querySelector('optgroup[label="Construcción"] option[value="Ferreterías"]') }));
    await p.evaluate(() => { document.getElementById('e-name').value = 'Panadería Ana'; document.getElementById('e-cat').value = 'Hogar y decoración'; document.querySelector('[data-act="saveEditShop"]').click() }); await p.waitForTimeout(500);
    check('v483: al guardar, la tienda pasa a «Hogar y decoración» y toma el diseño de mueblería', await p.evaluate(() => S.stores.find(x => x.id === 's1').cat === 'Hogar y decoración' && view === 'store' && !!document.querySelector('.qhmue-m') && !document.querySelector('.qhfer-m')));
    await p.evaluate(() => prodForm()); await p.waitForTimeout(300);
    await p.evaluate(() => { if (window.qhPasos) qhPasos.ver('#p-name'); document.getElementById('p-name').value = 'Torta'; document.getElementById('p-price').value = '20.000'; document.querySelector('[data-act="saveProd"]').click() }); await p.waitForTimeout(1500);
    const g = await p.evaluate(() => { const s = S.stores.find(x => x.id === 's1'); return { n: s.name, ps: s.products.map(x => x.name + ':' + x.price).join(), err: (document.getElementById('err') || {}).textContent || '' } });
    check('El administrador cambia el nombre y agrega un producto', g.n === 'Panadería Ana' && g.ps === 'Pan:500,Torta:20000', JSON.stringify(g));
    const doc = await p.evaluate(async () => { const d = Object.values((QH.raw ? QH.raw() : {}).products || {}); const db = firebase.firestore(); const s = await db.collection('stores').doc('s1').get(), ps = await db.collection('products').get(); return { s: s.data(), ps: ps.docs.map(x => x.data()) } });
    check('En la base de datos la tienda y el producto nuevo siguen siendo del dueño', doc.s.name === 'Panadería Ana' && doc.s.ownerKey === 'kA' && doc.s.ownerUid === 'uA' && doc.ps.some(x => x.name === 'Torta' && x.ownerKey === 'kA' && x.ownerUid === 'uA'), JSON.stringify(doc).slice(0, 400));
    check('v483: en la base de datos la tienda quedó con la categoría nueva', doc.s.cat === 'Hogar y decoración', doc.s.cat);
    await p.evaluate(() => document.querySelector('[data-admedit-fin]').click()); await p.waitForTimeout(500);
    check('«Terminar» vuelve al panel y quita la tienda de «mías»', await p.evaluate(() => view === 'admin' && !S.mine.includes('s1') && !document.getElementById('aed')));
    sinErrores(p, 'Admin edita tienda'); await p.cerrar();
  },
  async muro() { // v442 «Muro» estilo Facebook: pestañas de categorías que se cambian deslizando, ventana «¿Qué quieres publicar?» y filtros en ventana
    const now = Date.now(), H = 36e5;
    const seed = { 'community/c1': { id: 'c1', ownerKey: 'kB', owner: 'Ana Pérez', pl: 'free', op: 'vendo', title: 'Vendo nevera', text: 'Poco uso', price: 450000, img: '', cat: 'var', ts: now - 2 * H, exp: now + 20 * H },
      'community/c2': { id: 'c2', ownerKey: 'kC', owner: 'Luis', pl: 'free', op: 'regalo', title: 'Regalo gatitos', text: '', img: '', cat: 'com', ts: now - 5 * H, exp: now + 18 * H },
      'stores/s1': { id: 's1', name: 'Canela Gastrobar', cat: 'Restaurantes', ownerKey: 'kD', wa: '3001234567', desc: 'Menú del día', ts: now - H, _o: 1, products: [] },
      'stores/s2': { id: 's2', name: 'Tienda Tomaticos', cat: 'Otros', ownerKey: 'kE', wa: '3001234568', desc: 'Frutas', ts: now - 3 * H, _o: 2, products: [] } };
    const p = await abrir({ seed });
    const sel = () => p.evaluate(() => (document.querySelector('.mutabs [aria-selected="true"]') || {}).textContent || '');
    await p.evaluate(() => { closeModal(1); document.querySelector('#bnav [data-v="com"]').click() }); await p.waitForTimeout(500);
    check('El botón de abajo se llama «Muro» y abre en «Todo»', await p.evaluate(() => document.querySelector('#bnav [data-v="com"]').innerText.trim() === 'Muro') && await sel() === 'Todo');
    check('v466: el ícono del Muro es la lista (cuadros y líneas), no el megáfono', await p.evaluate(() => { const g = document.querySelector('#bnav [data-v="com"] svg'); return !!g && g.querySelectorAll('rect').length === 2 && g.querySelectorAll('path').length === 4 }));
    const app = await p.evaluate(() => document.getElementById('app').innerText);
    check('«Todo» junta clasificados y tiendas en tarjetas, lo más nuevo arriba', /Canela Gastrobar[\s\S]*Vendo nevera[\s\S]*Tienda Tomaticos[\s\S]*Regalo gatitos/.test(app), app.slice(0, 300));
    check('Ya no están el título con «Gratis: 1 anuncio…», Obituario, Empleo ni los tipos (Vendo, Arriendo…)', await p.evaluate(() => !document.querySelector('#app .shead, #app .cmops, #app [data-obi], #app [data-empb], #app .cmct')));
    check('«¿Deseas publicar un anuncio?» va arriba, antes del buscador', await p.evaluate(() => { const a = document.querySelector('.mucomp'), b = document.querySelector('.mu #cq'); return !!a && !!b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) > 0 }));
    const sw = dx => p.evaluate(dx => { const el = document.querySelector('#mufeed'), y = Math.min(el.getBoundingClientRect().top + 150, 700); const T = (k, X) => { const t = new Touch({ identifier: 1, target: el, clientX: X, clientY: y }); el.dispatchEvent(new TouchEvent(k, { touches: k === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true })) }; T('touchstart', 220); T('touchend', 220 + dx) }, dx);
    await sw(-150); await p.waitForTimeout(400);
    check('Deslizar a la izquierda pasa a «Clasificados»', await sel() === 'Clasificados');
    check('En «Clasificados» solo salen los clasificados', await p.evaluate(() => document.querySelectorAll('#mufeed article.cmc[data-cid]').length === 2 && !/Canela/.test(document.getElementById('mufeed').innerText)));
    await sw(-150); await p.waitForTimeout(300); await sw(-150); await p.waitForTimeout(400);
    check('Dos veces más: «Comidas», con solo el restaurante', await sel() === 'Comidas' && await p.evaluate(() => { const t = document.getElementById('mufeed').innerText; return /Canela Gastrobar/.test(t) && !/Tomaticos/.test(t) }));
    await sw(150); await p.waitForTimeout(400);
    check('Deslizar a la derecha vuelve a «Tiendas»', await sel() === 'Tiendas');
    await sw(20); await p.waitForTimeout(300);
    check('Un movimiento corto no cambia de pestaña', await sel() === 'Tiendas');
    await p.evaluate(() => document.querySelector('[data-mutab="cm"]').click()); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('[data-mu="flt"]').click()); await p.waitForTimeout(300);
    await p.evaluate(() => { const s = document.getElementById('muf-op'); s.value = 'regalo'; document.querySelector('[data-mu="fok"]').click() }); await p.waitForTimeout(400);
    check('«Filtros» abre una ventana y filtra por tipo', await p.evaluate(() => { const l = [...document.querySelectorAll('#mufeed article.cmc[data-cid]')].map(x => x.dataset.cid); return l.join() === 'c2' && /Filtros \(1\)/.test(document.querySelector('[data-mu="flt"]').textContent) }));
    await p.evaluate(() => document.querySelector('[data-mu="clr"]').click()); await p.waitForTimeout(300);
    check('«Limpiar» quita los filtros', await p.evaluate(() => document.querySelectorAll('#mufeed article.cmc[data-cid]').length === 2));
    await p.evaluate(() => document.querySelector('#bnav [data-v="pub"]').click()); await p.waitForTimeout(400);
    const op = await p.evaluate(() => [...document.querySelectorAll('#ov .muop b')].map(b => b.textContent).join(','));
    check('«+ Publicar» abre «¿Qué quieres publicar?» con todas las opciones y «Otro tipo de anuncio»', op === 'Anuncio clasificado,Mi negocio o tienda,Inmueble,Vehículo,Servicio,Empleo,Obituario,Otro tipo de anuncio,Planes y precios', op);
    await p.evaluate(() => closeModal(1)); await p.waitForTimeout(250);
    await p.evaluate(() => document.querySelector('.mucomp').click()); await p.waitForTimeout(400);
    check('La barra «¿Deseas publicar un anuncio?» abre la misma ventana', await p.evaluate(() => /¿Qué quieres publicar\?/.test((document.querySelector('#ov h2') || {}).textContent || '')));
    sinErrores(p, 'Muro'); await p.cerrar();
  },
  async registroYaEntro() { // v443 si se llenó «Registrarme» por error y se entró por «Iniciar sesión», no queda el aviso «Tienes tu registro sin terminar»
    const p = await abrir();
    await p.evaluate(() => { closeModal(1); document.body.insertAdjacentHTML('beforeend', '<i class="qtour" hidden></i>'); regForm() }); await p.waitForTimeout(400);
    const campo = await p.evaluate(() => { const i = [...document.querySelectorAll('#ov input[type="text"],#ov input[type="email"],#ov input:not([type])')].find(x => x.offsetParent); return i ? i.id : '' });
    await p.fill('#' + campo, 'Ana Pérez'); await p.waitForTimeout(700);
    await p.evaluate(() => closeModal(1)); await p.waitForTimeout(600);
    check('Sin sesión, el aviso del registro sin terminar sí sale', await p.evaluate(() => /registro sin terminar/.test((document.getElementById('brbar') || {}).textContent || '')), campo);
    await conCuenta(p); await p.evaluate(() => { try { render(true) } catch (e) {} }); await p.waitForTimeout(800);
    check('Al entrar con la cuenta, el aviso desaparece y el borrador se borra', await p.evaluate(() => !document.getElementById('brbar') && !/doReg/.test(localStorage.getItem('qh_borr') || '')));
    sinErrores(p, 'Registro y ya entró'); await p.cerrar();
  },
  async productosAmazon() { // v444 tiendas con categorías: productos en filas como Amazon en celular (antes, tarjetas de dos columnas)
    const pr = (id, x) => Object.assign({ id, sid: 's1', imgs: [], ownerKey: 'kD', _o: 1 }, x);
    const seed = { 'stores/s1': { id: 's1', name: 'Heladería', cat: 'Otros', ownerKey: 'kD', wa: '3001234567', verified: true, pexp: Date.now() + 30 * 864e5, mc: [{ n: 'Helados', subs: [] }], _o: 1, products: [] },
      'products/s1__p1': pr('p1', { name: 'Helado', d: 'Dos bolas', price: 5000, c1: 'Helados', _o: 1 }), 'products/s1__p2': pr('p2', { name: 'Ensalada de frutas', price: 20000, old: 24000, c1: 'Helados', _o: 2 }), 'products/s1__p3': pr('p3', { name: 'Malteada', price: 12000, _o: 3 }) };
    const p = await abrir({ seed });
    await p.evaluate(() => { closeModal(1); view = 'store'; cur = 's1'; render() }); await p.waitForTimeout(500);
    const r = await p.evaluate(() => [...document.querySelectorAll('#app .psec .prod')].map(c => { const a = c.getBoundingClientRect(), f = c.querySelector('.pic').getBoundingClientRect(), h = c.querySelector('h3').getBoundingClientRect(), b = c.querySelector('.plus').getBoundingClientRect(); return { w: a.width, fotoIzq: f.right <= h.left, boton: b.left >= f.right && getComputedStyle(c.querySelector('.plus'), '::before').content.includes('Agregar al carrito') } }));
    check('En una tienda con categorías cada producto ocupa una fila entera', r.length >= 3 && r.every(x => x.w > 330), JSON.stringify(r));
    check('Foto a la izquierda; nombre y «Agregar al carrito» a la derecha', r.every(x => x.fotoIzq && x.boton), JSON.stringify(r));
    check('Las filas no se desbordan a los lados', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    sinErrores(p, 'Productos como Amazon'); await p.cerrar();
  },
  async mapaInmuebles() { // v445 «Mostrar» en el Mapa: tiendas o arriendos e inmuebles en venta; los sin punto, al administrador
    const PR = [3.4189, -76.2433], ad = (id, type, title, dl, x) => Object.assign({ id, type, title, price: 900000, zone: 'Centro', desc: '', imgs: [], f: { addr: 'Calle ' + id }, ts: Date.now(), ownerKey: 'kZ', lat: dl ? PR[0] + dl : null, lng: dl ? PR[1] + dl : null }, x);
    const seed = { 'ads/i1': ad('i1', 'arr', 'Casa de 3 habitaciones', 0.002), 'ads/i2': ad('i2', 'casa', 'Casa en venta con patio', -0.003), 'ads/i3': ad('i3', 'arr', 'Local comercial', null), 'ads/v1': ad('v1', 'veh', 'Moto', 0.001) };
    const p = await abrir({ seed });
    await p.evaluate(() => { closeModal(1); view = 'map'; render() }); await p.waitForTimeout(500);
    check('El mapa tiene «Mostrar» y sigue con las tiendas', await p.evaluate(() => !!document.getElementById('m-que') && /Mapa de tiendas/.test(document.getElementById('app').innerText) && !!document.getElementById('m-cat')));
    await p.selectOption('#m-que', 'inm'); await p.waitForTimeout(500);
    const t = await p.evaluate(() => document.getElementById('app').innerText);
    check('«Arriendos e inmuebles en venta» muestra los dos con punto y cuenta el que no lo tiene', /Mapa de arriendos e inmuebles en venta/.test(t) && /2 inmuebles ubicados/.test(t) && /1 aún no tiene su punto/.test(t) && /Casa de 3 habitaciones/.test(t) && /Casa en venta con patio/.test(t) && !/Moto/.test(t), t.slice(0, 400));
    await p.selectOption('#m-que', 'casa'); await p.waitForTimeout(400);
    check('«Solo ventas» deja solo la casa en venta', await p.evaluate(() => { const t = document.getElementById('app').innerText; return /1 inmueble ubicado/.test(t) && /Casa en venta/.test(t) && !/Casa de 3 habitaciones/.test(t) }));
    await p.evaluate(() => document.querySelector('.mlist [data-act="openAd"]').click()); await p.waitForTimeout(400);
    check('«Ver» de la lista abre el anuncio', await p.evaluate(() => view === 'ad' && curAd === 'i2'));
    sinErrores(p, 'Mapa de inmuebles'); await p.cerrar();
    const q = await abrir({ admin: true, seed });
    await q.evaluate(() => { closeModal(1); at = 'usr'; view = 'admin'; render() }); await q.waitForTimeout(500);
    check('El administrador ve el inmueble sin punto para ponerle el código plus', await q.evaluate(() => !!document.querySelector('[data-adplus="i3"]') && !document.querySelector('[data-adplus="i1"]') && /Aún no tiene su punto/.test(document.getElementById('app').innerText)));
    sinErrores(q, 'Mapa de inmuebles (administrador)'); await q.cerrar();
  },
  async busquedaRetardo() { // v446 el buscador de arriba espera a que se deje de escribir; Enter busca en el momento
    const seed = { 'stores/s1': { id: 's1', name: 'Dulces de la Abuela', desc: 'Dulces', cat: 'Otros', wa: '3001234567', ownerKey: 'kO', pexp: Date.now() + 30 * 864e5, products: [], _o: 1 },
      'products/s1__p1': { id: 'p1', sid: 's1', name: 'Arequipe casero', price: 9000, imgs: [], ownerKey: 'kO', _o: 1 } };
    const p = await abrir({ seed });
    // se anota cuándo se escribe cada letra y cuándo se busca: cada búsqueda debe llegar al menos 200 ms después de la última letra
    // (así no depende de lo rápida que sea la máquina: si una pausa entre letras pasa de 220 ms, buscar ahí también es correcto)
    await p.evaluate(() => { closeModal(1); window.__k = []; window.__b = []; window.addEventListener('input', e => { if (e.target.id === 'q' && e.isTrusted) __k.push(performance.now()) }, true); document.getElementById('q').addEventListener('input', () => __b.push(performance.now())) });
    await p.click('header #q'); await p.keyboard.type('arequipe', { delay: 30 }); await p.waitForTimeout(450);
    const t = await p.evaluate(() => { const last = x => Math.max(...__k.filter(k => k <= x)); return { letras: __k.length, busquedas: __b.length, esperas: __b.map(x => Math.round(x - last(x))) } });
    check('Mientras se escribe no busca en cada letra; busca al terminar', t.letras === 8 && t.busquedas >= 1 && t.busquedas < t.letras && t.esperas.every(w => w >= 200), JSON.stringify(t));
    check('La lista de resultados muestra lo escrito', await p.evaluate(() => { const b = document.getElementById('sr'); return !!b && !b.hidden && /Arequipe casero/.test(b.innerText) }));
    await p.fill('header #q', ''); await p.waitForTimeout(400);
    await p.click('header #q'); await p.keyboard.type('arequ', { delay: 10 }); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    check('Enter antes de la espera busca en el momento y abre el resultado', await p.evaluate(() => /Arequipe casero/.test(document.getElementById('app').innerText)));
    sinErrores(p, 'Búsqueda con retardo'); await p.cerrar();
  },
  async fuentesPropias() { // v447 la letra Rubik sale de fuentes/ y no de Google Fonts
    const p = await abrir();
    const r = await p.evaluate(async () => { await document.fonts.load('400 16px Outfit'); await document.fonts.load('700 16px Onest'); return { cargada: document.fonts.check('400 16px Outfit') && document.fonts.check('700 16px Onest'), google: !!document.querySelector('link[href*="fonts.googleapis"],link[href*="fonts.gstatic"]'), letra: getComputedStyle(document.body).fontFamily } });
    check('Las letras (Outfit y Onest desde la v457) cargan desde la propia página', r.cargada && /Outfit/.test(r.letra), JSON.stringify(r));
    check('No hay enlaces a Google Fonts al abrir la página', !r.google, JSON.stringify(r));
    const res = await p.evaluate(async () => { const x = await fetch('fuentes/outfit-latin.woff2'); return { ok: x.ok, n: (await x.arrayBuffer()).byteLength } });
    check('El archivo de la letra existe y pesa menos de 40 KB', res.ok && res.n > 10000 && res.n < 40000, JSON.stringify(res));
    sinErrores(p, 'Fuentes propias'); await p.cerrar();
  },
  async esqueletos() { // v448 en el inicio no sale la pantalla del logo: la página aparece y lo que espera datos sale en gris
    const seed = { 'stores/s1': { id: 's1', name: 'Dulces de la Abuela', desc: 'Dulces', cat: 'Otros', wa: '3001234567', ownerKey: 'kO', pexp: Date.now() + 30 * 864e5, products: [], _o: 1 } };
    const p = await abrir({ seed });
    await p.context().addInitScript(() => { window.__fbDemora = 2500 });
    await p.goto(base + '/index.html'); await p.waitForTimeout(150);
    const a = await p.evaluate(() => ({ splash: !!document.getElementById('splash') && getComputedStyle(document.getElementById('splash')).display !== 'none', esq: !!document.querySelector('#app .esq'), header: !!document.querySelector('header #q') }));
    check('Al abrir el inicio no tapa la pantalla del logo: se ve el encabezado y la forma de la página en gris', !a.splash && a.esq && a.header, JSON.stringify(a));
    await p.waitForTimeout(1000);
    const b = await p.evaluate(() => ({ vacio: [...document.querySelectorAll('#app .hswc>.empty')].length, filas: document.querySelectorAll('#app .hswc .esq-fila').length, neg: !!document.querySelector('#app .esq-neg'), cats: !!document.querySelector('#app .hubg') }));
    check('Mientras llegan los datos no dice «no hay publicaciones»: salen filas grises y el lugar de «Negocios»', b.vacio === 0 && b.filas >= 3 && b.neg && b.cats, JSON.stringify(b));
    await p.waitForTimeout(2500);
    const c = await p.evaluate(() => ({ esq: document.querySelectorAll('#app .esq').length, neg: !!document.querySelector('#app .hneg'), txt: /Dulces de la Abuela/.test(document.getElementById('app').innerText) }));
    check('Al llegar los datos se quitan los esqueletos y salen las tiendas', c.esq === 0 && c.neg && c.txt, JSON.stringify(c));
    // entrar a otra sección antes de que lleguen los datos
    await p.goto(base + '/index.html?r=1'); await p.waitForTimeout(1300);
    await p.evaluate(() => { location.hash = '#/servicios' }); await p.waitForTimeout(300);
    const d = await p.evaluate(() => ({ vista: !!document.querySelector('#app .esq-vista'), no: /Aún no hay|no hay/i.test(document.getElementById('app').innerText) }));
    check('En otra sección antes de los datos sale una lista gris, no «no hay…»', d.vista && !d.no, JSON.stringify(d));
    await p.waitForTimeout(2500);
    check('Al llegar los datos esa sección se dibuja con los datos', await p.evaluate(() => !document.querySelector('#app .esq') && view === 'serv'));
    // un enlace directo (una tienda) sigue con la pantalla del logo hasta que llegan los datos
    await p.goto(base + '/index.html?r=2#/t/s1'); await p.waitForTimeout(300);
    check('Con un enlace directo sigue la pantalla del logo', await p.evaluate(() => { const s = document.getElementById('splash'); return !!s && getComputedStyle(s).display !== 'none' && !document.documentElement.classList.contains('qh-esq') }));
    await p.waitForTimeout(3500);
    check('…y abre la tienda al llegar los datos', await p.evaluate(() => view === 'store' && /Dulces de la Abuela/.test(document.getElementById('app').innerText)));
    sinErrores(p, 'Esqueletos de carga'); await p.cerrar();
  },
  async oscuroBajoDemanda() { // v450 el generador del modo oscuro solo trabaja con el modo oscuro encendido
    const seed = { 'stores/s1': { id: 's1', name: 'Dulces de la Abuela', desc: 'Dulces', cat: 'Otros', wa: '3001234567', ownerKey: 'kO', pexp: Date.now() + 30 * 864e5, products: [], _o: 1 } };
    const colores = pg => pg.evaluate(() => ['body', 'header', '#app', '.hubg .hubt, .hubg button, .hubg a', '#bnav', 'header #q', '.hsw'].map(s => { const e = document.querySelector(s); if (!e) return s + ': -'; const c = getComputedStyle(e); return s + ': ' + c.backgroundColor + ' / ' + c.color + ' / ' + c.borderTopColor }));
    const p = await abrir({ seed });
    check('En modo claro no se genera la hoja oscura', await p.evaluate(() => !document.getElementById('v219-oscuro-generado')));
    await p.click('#themeBtn'); await p.waitForTimeout(300);
    check('Al pasar a oscuro se genera la hoja oscura', await p.evaluate(() => document.documentElement.classList.contains('dark') && !!document.getElementById('v219-oscuro-generado') && document.getElementById('v219-oscuro-generado').textContent.length > 10000));
    const a = await colores(p);
    const q = await abrir({ seed, dark: true });
    const b = await colores(q);
    check('Pasar a oscuro se ve igual que abrir la página ya en oscuro', JSON.stringify(a) === JSON.stringify(b), JSON.stringify({ a, b }));
    await p.click('#themeBtn'); await p.waitForTimeout(300);
    check('Al volver a claro el fondo vuelve a ser claro', await p.evaluate(() => !document.documentElement.classList.contains('dark') && getComputedStyle(document.body).backgroundColor !== 'rgb(0, 0, 0)' && /255|24\d|25\d/.test(getComputedStyle(document.querySelector('header')).backgroundColor)));
    sinErrores(p, 'Oscuro bajo demanda'); sinErrores(q, 'Oscuro desde el inicio'); await p.cerrar(); await q.cerrar();
  },
  async noticiasLivianas() { // v451 comentarios y reacciones solo de las noticias en pantalla; la lista de noticias se pide con una sola consulta
    const t = Date.now() - 3600e3, nw = (id, title, ts) => ({ id, title, txt: 'Texto de ' + title, ts, ownerKey: 'kR', ownerUid: 'uR', imgs: [] });
    const fb = (nwId, uid, x) => Object.assign({ nw: nwId, uid, ts: t }, x);
    const seed = { 'news/n1': nw('n1', 'Feria del pueblo', t), 'news/n2': nw('n2', 'Arreglo de la vía', t - 1000),
      'nwFb/n1_u1_c1': fb('n1', 'u1', { cid: 'c1', name: 'Ana', txt: 'Qué bien' }), 'nwFb/n1_u2_c2': fb('n1', 'u2', { cid: 'c2', name: 'Beto', txt: 'Allá estaré' }),
      'nwFb/n1_u3': fb('n1', 'u3', { re: 'like' }), 'nwFb/n2_u1_c3': fb('n2', 'u1', { cid: 'c3', name: 'Ana', txt: 'Por fin' }) };
    const p = await abrir({ seed });
    const enPantalla = () => p.evaluate(() => new Set([...document.querySelectorAll('.nwfb[data-nw],.nwcnt[data-nwc]')].map(e => e.dataset.nw || e.dataset.nwc)).size);
    const a = await p.evaluate(() => ({ oy: __fbOyentes('nwFb'), q: (window.__fbQ || []).filter(x => x[0] === 'news' && x[1] === 'limit').map(x => x[2]) }));
    check('Al abrir, solo escucha comentarios de las noticias que están en pantalla', a.oy === await enPantalla(), JSON.stringify(a) + ' en pantalla: ' + await enPantalla());
    check('La lista de noticias se pide con la misma consulta (60), no con dos distintas', a.q.length >= 1 && a.q.every(n => n === 60), JSON.stringify(a.q));
    await p.evaluate(() => { closeModal(1); curN = ''; view = 'news'; render() }); await p.waitForTimeout(600);
    const b = await p.evaluate(() => ({ oy: __fbOyentes('nwFb'), c1: (document.querySelector('.nwcnt[data-nwc="n1"]') || {}).textContent, c2: (document.querySelector('.nwcnt[data-nwc="n2"]') || {}).textContent }));
    check('En la lista de noticias cada tarjeta muestra sus reacciones y comentarios', b.c1 === '1 reacción · 2 comentarios' && b.c2 === '1 comentario' && b.oy === 2, JSON.stringify(b));
    await p.evaluate(() => { curN = 'n1'; view = 'news'; render() }); await p.waitForTimeout(600);
    const c = await p.evaluate(() => { const x = document.querySelector('.nwfb[data-nw="n1"]'); return { oy: __fbOyentes('nwFb'), en: x && x.querySelectorAll('.nwcm').length, txt: x && x.innerText } });
    check('La noticia abierta muestra sus 2 comentarios y deja de escuchar las que ya no están en pantalla', c.en === 2 && /Comentarios \(2\)/.test(c.txt) && /Allá estaré/.test(c.txt) && !/Por fin/.test(c.txt) && c.oy === await enPantalla(), JSON.stringify(c));
    await p.evaluate(() => { view = 'home'; render() }); await p.waitForTimeout(600);
    check('Al volver al inicio se quitan las escuchas de las noticias que salieron de la pantalla', await p.evaluate(() => __fbOyentes('nwFb')) === await enPantalla());
    sinErrores(p, 'Noticias livianas'); await p.cerrar();
  },
  async opinionesLivianas() { // v452 opiniones de la comunidad (cmFb) solo de los anuncios en pantalla
    const now = Date.now(), ad = (id, title) => ({ id, ownerKey: 'kZ', pl: 'free', title, text: 'Texto de ' + title, img: '', cat: 'var', ts: now, exp: now + 864e5 });
    const seed = { 'community/c1': ad('c1', 'Vendo bicicleta'), 'community/c2': ad('c2', 'Regalo gatitos'),
      'cmFb/c1_u1': { ad: 'c1', uid: 'u1', name: 'Ana', util: true, txt: 'Muy amable', ts: now }, 'cmFb/c1_u2': { ad: 'c1', uid: 'u2', name: 'Beto', util: false, ts: now },
      'cmFb/c2_u1': { ad: 'c2', uid: 'u1', name: 'Ana', util: true, ts: now } };
    const p = await abrir({ seed });
    const enPantalla = () => p.evaluate(() => new Set([...document.querySelectorAll('.cmfb[data-ad]')].filter(e => !e.closest('.cwz-card')).map(e => e.dataset.ad)).size);
    check('Al abrir, solo escucha opiniones de los anuncios que están en pantalla', await p.evaluate(() => __fbOyentes('cmFb')) === await enPantalla(), (await p.evaluate(() => __fbOyentes('cmFb'))) + ' / ' + await enPantalla());
    await p.evaluate(() => { closeModal(1); view = 'com'; render() }); await p.waitForTimeout(800);
    const a = await p.evaluate(() => { const x = document.querySelector('.cmfb[data-ad="c1"]'); return { oy: __fbOyentes('cmFb'), txt: x && x.innerText } });
    check('El anuncio muestra sus votos y comentarios', !!a.txt && /Sí\s*1/.test(a.txt) && /No\s*1/.test(a.txt) && /Comentarios \(1\)/.test(a.txt) && a.oy === await enPantalla(), JSON.stringify(a));
    await p.evaluate(() => document.querySelector('.cmfb[data-ad="c1"] [data-fbt]').click()); await p.waitForTimeout(300);
    check('Al abrir los comentarios se ve el de Ana', await p.evaluate(() => /Muy amable/.test(document.querySelector('.cmfb[data-ad="c1"]').innerText)));
    await p.evaluate(() => { view = 'home'; render() }); await p.waitForTimeout(800);
    check('Al salir se quitan las escuchas de los anuncios que ya no están en pantalla', await p.evaluate(() => __fbOyentes('cmFb')) === await enPantalla());
    sinErrores(p, 'Opiniones livianas'); await p.cerrar();
  },
  async negociosEnFila() { // v453 en celular, los negocios del inicio van en fila: logo a la izquierda y datos a la derecha
    const now = Date.now(), LG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
    const st = (id, name, x) => Object.assign({ id, name, desc: 'Descripción de ' + name, cat: 'Otros', zone: 'Centro', wa: '3001234567', ownerKey: 'k' + id, pexp: now + 30 * 864e5, products: [], _o: 1 }, x);
    const seed = { 'stores/s1': st('s1', 'Heladería Artesanal Gelatier', { logo: LG, cover: 'img/cat-hogar.webp', _o: 3 }), 'stores/s2': st('s2', 'Ferretería El Tornillo', { logo: LG, _o: 2 }), 'stores/s3': st('s3', 'Panadería del Parque', { _o: 1 }) };
    const medir = pg => pg.evaluate(() => [...document.querySelectorAll('.hsc')].filter(c => c.querySelector('.hsci') && c.offsetParent).map(c => { const r = e => e.getBoundingClientRect(), a = r(c.querySelector('.hsci')), b = r(c.querySelector('.hscbd')), w = c.querySelector('.hscw'), v = c.querySelector('.hscv');
      const vis = [...c.querySelectorAll('.hsci img')].filter(i => getComputedStyle(i).display !== 'none').map(i => (i.className || '').replace(/\bld\b/, '').trim() || 'portada');
      return { n: c.querySelector('.hsct').textContent, lado: b.left >= a.right - 1 && Math.abs(a.top - b.top) < 30, ancho: Math.round(a.width), vis, botones: !!v && v.getBoundingClientRect().right <= c.getBoundingClientRect().right + 1 && (!w || w.offsetHeight > 30) } }));
    let p = await abrir({ seed });
    await p.evaluate(() => { closeModal(1); window.qhInicioCompleto = true; render(); /* v455: vuelven las pestañas */ const t = [...document.querySelectorAll('.hswt button,.hswt [role=tab]')].find(x => /Tiendas/.test(x.textContent)); if (t) t.click() }); await p.waitForTimeout(600);
    const r = await medir(p);
    check('Celular: cada negocio en una fila, con el cuadro del logo a la izquierda y los datos a la derecha', r.length >= 3 && r.every(x => x.lado && x.ancho >= 100 && x.ancho <= 125 && x.botones), JSON.stringify(r));
    const g = r.find(x => /Gelatier/.test(x.n)), f = r.find(x => /Tornillo/.test(x.n));
    check('Con logo y portada se ve solo el logo; con solo logo, el logo', !!g && g.vis.join() === 'hscLb' && !!f && f.vis.join() === 'hscL', JSON.stringify({ g, f }));
    check('Celular: nada se sale de la pantalla a los lados', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    sinErrores(p, 'Negocios en fila'); await p.cerrar();
    p = await abrir({ seed, ancho: 1280, alto: 800 });
    await p.evaluate(() => { closeModal(1); window.qhInicioCompleto = true; render(); /* v455: vuelven las pestañas */ const t = [...document.querySelectorAll('.hswt button,.hswt [role=tab]')].find(x => /Tiendas/.test(x.textContent)); if (t) t.click() }); await p.waitForTimeout(600);
    check('Computador: las tarjetas de negocio del inicio no cambian (foto arriba)', await p.evaluate(() => { const c = [...document.querySelectorAll('.hsc')].find(x => x.querySelector('.hsci') && x.offsetParent); return !!c && getComputedStyle(c).display !== 'grid' && c.querySelector('.hscbd').getBoundingClientRect().top >= c.querySelector('.hsci').getBoundingClientRect().bottom - 1 }));
    await p.cerrar();
  },
  async inicioSoloReciente() { // v455 la página principal queda solo con «Lo más reciente» y el botón «Ver el muro»
    const now = Date.now(), seed = { 'stores/s1': { id: 's1', name: 'Heladería Gelatier', desc: 'Helados', cat: 'Otros', zone: 'Centro', wa: '3001234567', ownerKey: 'k1', pexp: now + 30 * 864e5, products: [], ts: now - 60e3, _o: 1 } };
    const p = await abrir({ seed });
    await p.evaluate(() => closeModal(1)); await p.waitForTimeout(200);
    const a = await p.evaluate(() => { const s = document.querySelector('#app section.hsw'); return { tabs: [...s.querySelectorAll('.hswt button')].map(b => b.textContent.trim()), panes: s.querySelectorAll('.hswp>.hswc').length, flechas: s.querySelectorAll('.plar').length, aviso: s.querySelectorAll('.hswh').length, categorias: s.querySelectorAll('.hswm').length /* v456 */, tienda: /Heladería Gelatier/.test(s.innerText) } });
    check('El inicio queda solo con «Lo más reciente» y al lado «Ver el muro» (sin «Ver por categorías»)', a.tabs.length === 2 && /Lo más reciente/.test(a.tabs[0]) && /Ver el muro/.test(a.tabs[1]) && a.panes === 1 && !a.flechas && !a.aviso && !a.categorias, JSON.stringify(a));
    check('«Lo más reciente» sigue mostrando las publicaciones', a.tienda, JSON.stringify(a));
    await p.evaluate(() => { view = 'serv'; render() }); await p.waitForTimeout(200); await p.evaluate(() => { view = 'home'; render() }); await p.waitForTimeout(300);
    check('Al volver al inicio sigue igual (sin las pestañas de categorías)', await p.evaluate(() => document.querySelectorAll('#app section.hsw .hswt button').length === 2));
    check('v467: «Ver el muro» tiene el mismo ícono del Muro de la barra de abajo', await p.evaluate(() => { const a = document.querySelector('.v455m svg'), b = document.querySelector('#bnav [data-v="com"] svg'); return !!a && !!b && a.querySelectorAll('rect').length === 2 && a.innerHTML.replace(/\s/g, '') === b.innerHTML.replace(/\s/g, '') }));
    await p.click('.v455m'); await p.waitForTimeout(600);
    check('«Ver el muro» abre el Muro en «Todo»', await p.evaluate(() => view === 'com' && !!document.querySelector('.mu') && /Todo/.test((document.querySelector('.mutabs [aria-selected="true"],.mutabs [aria-pressed="true"],.mutabs .on') || {}).textContent || '')), await p.evaluate(() => view + ' ' + ((document.querySelector('.mutabs [aria-selected="true"],.mutabs [aria-pressed="true"],.mutabs .on') || {}).textContent || '')));
    sinErrores(p, 'Inicio solo con lo más reciente'); await p.cerrar();
  },
  async estiloRedondeado() { // v457 estilo redondeado (referencia co.addi.com): letras Outfit y Onest, botones en píldora, tarjetas e imágenes redondeadas
    const now = Date.now(), seed = { 'stores/s1': { id: 's1', name: 'Heladería Gelatier', desc: 'Helados', cat: 'Otros', zone: 'Centro', wa: '3001234567', ownerKey: 'k1', pexp: now + 30 * 864e5, products: [], ts: now - 60e3, _o: 1, pays: ['cash'] },
      'products/s1__p1': { id: 'p1', sid: 's1', name: 'Malteada', price: 12000, imgs: [], ownerKey: 'k1', _o: 1 } };
    const p = await abrir({ seed });
    await p.evaluate(() => closeModal(1));
    const r = await p.evaluate(() => { const R = e => e ? parseFloat(getComputedStyle(e).borderTopLeftRadius) : -1, h = [...document.querySelectorAll('#app h2')].find(x => /Qué hay/.test(x.textContent));
      return { buscador: R(document.querySelector('.qw')), titulo: h && getComputedStyle(h).fontFamily, peso: h && getComputedStyle(h).fontWeight, cuerpo: getComputedStyle(document.body).fontFamily, chip: R(document.querySelector('.chip,.hhr')) } });
    check('Inicio: buscador y botones redondeados; título en Onest y texto en Outfit', r.buscador >= 20 && /Onest/.test(r.titulo) && +r.peso < 800 && /Outfit/.test(r.cuerpo), JSON.stringify(r));
    await p.evaluate(() => { view = 'store'; cur = 's1'; render(); scrollTo(0, 0) }); await p.waitForTimeout(400);
    const t = await p.evaluate(() => { const R = e => e ? parseFloat(getComputedStyle(e).borderTopLeftRadius) : -1, b = document.querySelector('#app .btn'); return { btn: R(b), mayus: b && getComputedStyle(b).textTransform, prod: R(document.querySelector('.pgrid .prod')), foto: R(document.querySelector('.pgrid .prod .pic')), ficha: R(document.querySelector('.banner.promo')) } });
    check('Tienda: botones en píldora sin mayúsculas forzadas; producto, foto y ficha redondeados', t.btn >= 20 && t.mayus !== 'uppercase' && t.prod >= 12 && t.foto >= 12 && t.ficha >= 12, JSON.stringify(t));
    sinErrores(p, 'Estilo redondeado'); await p.cerrar();
  },
  async movimientoScroll() { // v457 en el inicio: aparecer al llegar (una vez) y parallax de la foto de publicidad; nada con «reducir movimiento»
    const seed = { 'banners/b1': { id: 'b1', img: 'og-image.png' }, 'stores/s1': { id: 's1', name: 'Tienda', cat: 'Otros', wa: '3001234567', ownerKey: 'k', pexp: Date.now() + 9e9, products: [], _o: 1 } };
    const p = await abrir({ seed });
    await p.evaluate(() => { closeModal(1); scrollTo(0, 0) }); await p.waitForTimeout(300);
    const a = await p.evaluate(() => ({ ocultas: [...document.querySelectorAll('.rv:not(.rv-in)')].length, arriba: [...document.querySelectorAll('.hubhero.rv,.hubg.rv')].length }));
    check('Lo que está más abajo espera para aparecer; lo de arriba sale de una vez', a.ocultas >= 1 && a.arriba === 0, JSON.stringify(a));
    // v492: se baja por partes, como con el dedo (el botón «Inscribe tu negocio» alargó la página: un salto directo al final
    // pasaba por encima de los bloques sin que se vieran, y así no aparecen)
    for (let y = 0; y <= await p.evaluate(() => document.documentElement.scrollHeight); y += 300) { await p.evaluate(v => scrollTo(0, v), y); await p.waitForTimeout(120) }
    await p.waitForTimeout(400); await p.evaluate(() => scrollTo(0, 600)); await p.waitForTimeout(900);
    const b = await p.evaluate(() => ({ ocultas: [...document.querySelectorAll('.rv:not(.rv-in)')].length, foto: (document.querySelector('.bns img') || {}).style && document.querySelector('.bns img').style.transform }));
    check('Al bajar, todo aparece y la foto de publicidad se desplaza (parallax)', b.ocultas === 0 && /translate3d/.test(b.foto || ''), JSON.stringify(b));
    await p.evaluate(() => { view = 'serv'; render() }); await p.waitForTimeout(200); await p.evaluate(() => { view = 'home'; render(); scrollTo(0, 0) }); await p.waitForTimeout(400);
    check('Al volver al inicio no se repite la entrada', await p.evaluate(() => document.querySelectorAll('.rv:not(.rv-in)').length === 0));
    sinErrores(p, 'Movimiento al hacer scroll'); await p.cerrar();
    const q = await abrir({ seed });
    await q.emulateMedia({ reducedMotion: 'reduce' }); await q.reload(); await q.waitForTimeout(2500); await q.evaluate(() => { closeModal(1); scrollTo(0, 800) }); await q.waitForTimeout(600);
    check('Con «reducir movimiento» no se oculta ni se mueve nada', await q.evaluate(() => !document.querySelector('.rv') && !(document.querySelector('.bns img') || { style: {} }).style.transform));
    await q.cerrar();
  },
  async telefonoFicha() { // v458 la ficha de la tienda muestra el teléfono principal (el de WhatsApp), que se puede tocar para llamar
    const seed = { 'stores/s1': { id: 's1', name: 'Acabados Pradera', desc: 'Ferretería', cat: 'Otros', zone: 'San José', addr: 'Calle 9 Cra 11', wa: '3001234567', wa2: '6022671234', ownerKey: 'k1', pexp: Date.now() + 30 * 864e5, products: [], _o: 1, pays: ['cash'] } };
    const p = await abrir({ seed });
    await p.evaluate(() => { closeModal(1); view = 'store'; cur = 's1'; render() }); await p.waitForTimeout(400);
    const r = await p.evaluate(() => [...document.querySelectorAll('.sinfo .si-r')].map(x => { const a = x.querySelector('a.si-t'); return { l: x.querySelector('.si-l').textContent.trim(), v: a ? a.textContent : '', h: a ? a.getAttribute('href') : '' } }));
    const tel = r.find(x => x.l === 'Teléfono'), otro = r.findIndex(x => x.l === 'Otro teléfono');
    check('La ficha muestra «Teléfono» con el número del negocio, para llamar', !!tel && tel.v === '300 123 4567' && tel.h === 'tel:+573001234567', JSON.stringify(r));
    check('«Teléfono» va antes de «Otro teléfono»', r.findIndex(x => x.l === 'Teléfono') >= 0 && otro > r.findIndex(x => x.l === 'Teléfono'), JSON.stringify(r.map(x => x.l)));
    sinErrores(p, 'Teléfono en la ficha'); await p.cerrar();
  },
  async serviciosVivienda() { // v459 arriendo: servicios con los que cuenta la vivienda, aparte de los que ya están pagos en el arriendo
    const seed = { 'ads/a1': { id: 'a1', type: 'arr', title: 'Casa de 2 habitaciones', price: 450000, zone: 'Centro', desc: 'Cerca del parque', imgs: [], owner: 'Marta', ownerKey: 'kb', ts: Date.now(), f: { ptype: 'Casa', svc: ['Agua', 'Energía', 'Gas natural', 'Internet'], inc: ['Agua'] } } };
    const p = await abrir({ seed });
    const f = await p.evaluate(() => { const F = ADT.arr.F, i = F.findIndex(x => x.k === 'svc'), j = F.findIndex(x => x.k === 'inc'), d = document.createElement('div'); d.innerHTML = fieldHTML(F[i], []);
      return { i, j, op: [...d.querySelectorAll('input[type=checkbox]')].map(x => x.value), l: F[i].l, li: F[j].l } });
    check('El formulario de arriendo pregunta qué servicios tiene la vivienda (agua, energía, gas natural, internet)', f.i >= 0 && f.op.join() === 'Agua,Energía,Gas natural,Internet' && /cuenta la vivienda/.test(f.l), JSON.stringify(f));
    check('El campo de servicios pagos en el arriendo tiene un nombre que no se confunde y va después', f.j === f.i + 1 && /pagos en el valor del arriendo/.test(f.li) && /no los paga aparte/.test(f.li), JSON.stringify(f));
    await p.evaluate(() => { closeModal(1); view = 'ad'; curAd = 'a1'; render() }); await p.waitForTimeout(400);
    const t = await p.evaluate(() => document.getElementById('app').innerText);
    check('El anuncio muestra los servicios que tiene la vivienda y, aparte, los que ya están pagos', /cuenta la vivienda[\s\S]{0,20}Agua, Energía, Gas natural, Internet/.test(t) && /pagos en el valor del arriendo[\s\S]{0,80}Agua/.test(t), t.slice(0, 900));
    // v460: las opciones de «ya están pagos» usan las mismas palabras; un anuncio viejo con «Luz» y «Gas» se lee como «Energía» y «Gas natural»
    const o = await p.evaluate(() => ADT.arr.F.find(x => x.k === 'inc').o.join());
    check('Las dos preguntas usan las mismas palabras (Energía, Gas natural)', o === 'Agua,Energía,Gas natural,Internet,TV por cable', o);
    sinErrores(p, 'Servicios de la vivienda'); await p.cerrar();
    const viejo = { 'ads/a2': { id: 'a2', type: 'arr', title: 'Apartamento', price: 600000, zone: 'Centro', desc: '', imgs: [], owner: 'Luis', ownerKey: 'kc', ts: Date.now(), f: { inc: ['Agua', 'Luz', 'Gas'] } } };
    const q = await abrir({ seed: viejo });
    const r = await q.evaluate(() => { const a = S.ads.find(x => x.id === 'a2'), d = document.createElement('div'); d.innerHTML = fieldHTML(ADT.arr.F.find(x => x.k === 'inc'), a.f.inc); return { inc: a.f.inc.join(), marcadas: [...d.querySelectorAll('input:checked')].map(x => x.value).join() } });
    check('Un anuncio viejo con «Luz» y «Gas» se lee como «Energía» y «Gas natural» y sus casillas siguen marcadas', r.inc === 'Agua,Energía,Gas natural' && r.marcadas === 'Agua,Energía,Gas natural', JSON.stringify(r));
    sinErrores(q, 'Servicios de la vivienda (anuncio viejo)'); await q.cerrar();
  },
  async direccionSinMapa() { // v462 la dirección del negocio y del inmueble sin mapa ni pregunta, con referencia debajo; el código plus solo lo pone el administrador
    const tienda = { id: 's1', name: 'Panadería', cat: 'Otros', wa: '3112223344', ownerKey: 'kA', addr: 'Calle 5 # 3-20', zone: 'Centro', mapfix: true, products: [], _o: 1 };
    const casa = { id: 'a1', type: 'arr', title: 'Casa de 2 habitaciones', price: 450000, zone: 'Centro', desc: '', imgs: [], owner: 'Marta', wa: '3001234567', ownerKey: 'kA', ts: Date.now(), f: { ptype: 'Casa', price: 450000, addr: 'Carrera 10 # 7-45', mapok: 'No lo ubica bien' } };
    const p = await abrir({ seed: { 'stores/s1': tienda, 'ads/a1': casa } }); await conCuenta(p);
    await p.evaluate(() => { closeModal(1); view = 'store'; cur = 's1'; render(); editShop() }); await p.waitForTimeout(600);
    await p.evaluate(() => qhPasos.ver('#x-addr')); await p.waitForTimeout(300);
    const t = await p.evaluate(() => { const vis = x => !!x && !!x.offsetParent; const r = document.getElementById('x-ref'), lb = document.querySelector('label[for="x-ref"]');
      return { mapa: vis(document.getElementById('x-map')) || !!document.querySelector('#x-map iframe'), preg: vis(document.querySelector('label[for="x-mapok"]')) || vis(document.querySelector('.mq')) || [...document.querySelectorAll('#ov p')].some(x => vis(x) && /Mira el mapa/.test(x.textContent)),
        ref: vis(r) && vis(lb) && lb.textContent === 'Referencia de la dirección (opcional)', orden: !!r && document.getElementById('x-addr').compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING } });
    check('Negocio: sin mapa ni pregunta de Google Maps', !t.mapa && !t.preg, JSON.stringify(t));
    check('Negocio: debajo de la dirección va «Referencia de la dirección (opcional)»', t.ref && !!t.orden, JSON.stringify(t));
    await p.fill('#x-ref', 'Frente al parque'); await p.evaluate(() => document.querySelector('[data-act="saveEditShop"]').click()); await p.waitForTimeout(600);
    const s = await p.evaluate(() => { const x = S.stores.find(y => y.id === 's1'); return { ref: x.ref, mapfix: x.mapfix } });
    check('Negocio: guarda la referencia y conserva la respuesta vieja del mapa', s.ref === 'Frente al parque' && s.mapfix === true, JSON.stringify(s));
    await p.evaluate(() => { closeModal(1); view = 'store'; cur = 's1'; render() }); await p.waitForTimeout(400);
    check('Negocio: la ficha muestra la referencia debajo de la dirección', await p.evaluate(() => /Calle 5 # 3-20[\s\S]*Frente al parque/.test((document.querySelector('.sinfo') || {}).innerText || '')));
    await p.evaluate(() => { closeModal(1); adForm('arr', S.ads.find(a => a.id === 'a1')) }); await p.waitForTimeout(600);
    const i = await p.evaluate(() => { const vis = x => !!x && !!x.offsetParent; const r = document.getElementById('af-ref'), w = [...document.querySelectorAll('#adf .fw')].filter(vis), k = w.findIndex(x => x.contains(document.getElementById('af-addr')));
      return { mapa: !!document.getElementById('af-map'), preg: vis(document.getElementById('af-mapok')) || vis(document.querySelector('.mq')), sig: k >= 0 && !!w[k + 1] && w[k + 1].contains(r), lb: ((r && r.closest('.fw').querySelector('label')) || {}).textContent || '' } });
    check('Inmueble: sin mapa ni pregunta de Google Maps', !i.mapa && !i.preg, JSON.stringify(i));
    check('Inmueble: justo debajo de la dirección va «Referencia de la dirección»', i.sig && /Referencia de la dirección/.test(i.lb), JSON.stringify(i));
    await p.fill('#af-ref', 'Casa de reja verde'); await p.evaluate(() => document.querySelector('#ov [data-act="saveAd"]').click()); await p.waitForTimeout(800);
    const a = await p.evaluate(() => { const x = S.ads.find(y => y.id === 'a1'); return { ref: x.f.ref, mapok: x.f.mapok, err: (document.getElementById('err') || {}).textContent || '' } });
    check('Inmueble: guarda la referencia y conserva la respuesta vieja del mapa', a.ref === 'Casa de reja verde' && a.mapok === 'No lo ubica bien', JSON.stringify(a));
    check('Inmueble: el anuncio muestra la referencia', await p.evaluate(() => /Referencia de la dirección[\s\S]{0,20}Casa de reja verde/.test(document.getElementById('app').innerText)));
    sinErrores(p, 'Dirección sin mapa'); await p.cerrar();
    const q = await abrir({ admin: true, seed: { 'stores/s1': Object.assign({}, tienda, { mapfix: false, ref: 'Frente al parque' }), 'stores/s2': { id: 's2', name: 'Droguería', cat: 'Otros', wa: '3112223345', ownerKey: 'kB', addr: 'Calle 7', plus: 'CQ94+H47', lat: 3.42, lng: -76.24, products: [], _o: 2 }, 'ads/a1': Object.assign({}, casa, { f: { addr: 'Carrera 10 # 7-45', ref: 'Casa de reja verde' } }) } });
    await q.evaluate(() => { closeModal(1); at = 'usr'; view = 'admin'; render() }); await q.waitForTimeout(500);
    const g = await q.evaluate(() => [...document.querySelectorAll('.aadp')].map(x => x.innerText).join('\n'));
    check('Administrador: el negocio con dirección y sin código plus sale por ubicar, con su referencia', /Panadería[\s\S]*Referencia: Frente al parque/.test(g) && !/Droguería/.test(g), g.slice(0, 500));
    check('Administrador: el inmueble sin punto sale por ubicar, con su referencia', /Casa de 2 habitaciones[\s\S]*Referencia: Casa de reja verde/.test(g), g.slice(0, 500));
    sinErrores(q, 'Por ubicar (administrador)'); await q.cerrar();
  },
  async adminCorrigeDireccion() { // v463 el administrador corrige la dirección del negocio y del inmueble (por si la escribieron mal)
    const seed = { 'stores/s1': { id: 's1', name: 'Panadería', cat: 'Otros', wa: '3112223344', ownerKey: 'kA', ownerUid: 'uA', addr: 'Calle 5 # 3-20', zone: 'Centro', plus: 'CQ94+H47', lat: 3.42, lng: -76.24, products: [], _o: 1 },
      'ads/a1': { id: 'a1', type: 'arr', title: 'Casa de 2 habitaciones', price: 450000, zone: 'Centro', desc: '', imgs: [], owner: 'Marta', wa: '3001234567', ownerKey: 'kB', ownerUid: 'uB', plus: 'CQ94+H47', lat: 3.42, lng: -76.24, ts: Date.now(), _o: 2, f: { ptype: 'Casa', addr: 'Carerra 10 # 7-45', mapok: 'Sí, lo ubica bien' } } };
    const p = await abrir({ admin: true, seed });
    await p.evaluate(() => { closeModal(1); at = 'ver'; view = 'admin'; render() }); await p.waitForTimeout(500);
    check('Publicaciones: la tienda y el inmueble tienen «Corregir dirección», aunque ya estén ubicados', await p.evaluate(() => /Corregir dirección/.test((document.querySelector('[data-admshop="s1"]') || {}).textContent || '') && /Corregir dirección/.test((document.querySelector('[data-adplus="a1"]') || {}).textContent || '')));
    await p.evaluate(() => document.querySelector('[data-adplus="a1"]').click()); await p.waitForTimeout(400);
    check('Inmueble: la ventana trae la dirección para corregirla', await p.evaluate(() => (document.getElementById('ip-addr') || {}).value === 'Carerra 10 # 7-45' && !!document.getElementById('ip-ref')));
    await p.fill('#ip-addr', 'Carrera 10 # 7-45'); await p.fill('#ip-ref', 'Casa de reja verde'); await p.fill('#ip-plus', '');
    await p.evaluate(() => document.querySelector('[data-adplusok="a1"]').click()); await p.waitForTimeout(600);
    const a = await p.evaluate(async () => { const d = (await firebase.firestore().collection('ads').doc('a1').get()).data(); return { addr: d.f.addr, ref: d.f.ref, plus: d.plus, lat: d.lat, own: d.ownerKey + '/' + d.ownerUid } });
    check('Inmueble: guarda la dirección y la referencia corregidas, conserva el punto y el dueño', a.addr === 'Carrera 10 # 7-45' && a.ref === 'Casa de reja verde' && a.plus === 'CQ94+H47' && a.lat === 3.42 && a.own === 'kB/uB', JSON.stringify(a));
    await p.evaluate(() => { closeModal(1); at = 'ver'; view = 'admin'; render() }); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('[data-admshop="s1"]').click()); await p.waitForTimeout(400);
    await p.fill('#as-addr', 'Calle 5 # 3-22'); await p.fill('#as-ref', 'Frente al parque');
    await p.evaluate(() => document.querySelector('[data-admshopsave="s1"]').click()); await p.waitForTimeout(600);
    const s = await p.evaluate(async () => { const d = (await firebase.firestore().collection('stores').doc('s1').get()).data(); return { addr: d.addr, ref: d.ref, plus: d.plus, own: d.ownerKey + '/' + d.ownerUid } });
    check('Negocio: guarda la dirección y la referencia corregidas y sigue siendo del dueño', s.addr === 'Calle 5 # 3-22' && s.ref === 'Frente al parque' && s.plus === 'CQ94+H47' && s.own === 'kA/uA', JSON.stringify(s));
    sinErrores(p, 'Administrador corrige dirección'); await p.cerrar();
  },
  async subcategoriasTiendas() { // v464 el administrador crea, renombra y elimina subcategorías de tiendas dentro de cada grupo
    const p = await abrir({ admin: true, seed: { 'stores/s1': { id: 's1', name: 'Helados Pradera', cat: 'Otros', wa: '3112223344', ownerKey: 'kA', products: [], _o: 1 } } });
    await p.evaluate(() => { closeModal(1); at = 'cat'; view = 'admin'; render() }); await p.waitForTimeout(500);
    const g = await p.evaluate(() => { const d = [...document.querySelectorAll('.stca details.stg')].find(x => x.dataset.stg === 'Comidas'); return { n: document.querySelectorAll('.stca details.stg').length, com: d ? [...d.querySelectorAll('input[id^="ct-n-"]')].map(i => i.value).join() : '' } });
    check('«Categorías de tiendas» va por grupos, cada uno con sus subcategorías', g.n >= 10 && g.com === 'Restaurantes,Comidas rápidas,Panaderías y pastelerías', JSON.stringify(g));
    const signo = () => p.evaluate(() => getComputedStyle(document.querySelector('.stca details.stg[data-stg="Comidas"] summary i'), '::before').content);
    const cerrado = await signo();
    await p.evaluate(() => { const d = document.querySelector('.stca details.stg[data-stg="Comidas"]'); d.open = true }); await p.waitForTimeout(200);
    const abierto = await signo();
    check('El grupo muestra «+» cerrado y «−» abierto', cerrado === '"+"' && abierto === '"−"', cerrado + ' / ' + abierto);
    await p.fill('.stca details.stg[data-stg="Comidas"] .stadd input', 'Restaurantes'); await p.click('.stca [data-stadd="Comidas"]'); await p.waitForTimeout(300);
    check('No deja crear una subcategoría repetida', await p.evaluate(() => /Ya existe/.test(document.getElementById('err').textContent)));
    check('v475: el aviso sale justo debajo del campo de ese grupo (no solo al final de la lista)', await p.evaluate(() => { const z = document.querySelector('.stca details.stg[data-stg="Comidas"] .stadd + .sterr'); return !!z && /Ya existe/.test(z.textContent) && z.offsetHeight > 0 }));
    await p.fill('.stca details.stg[data-stg="Comidas"] .stadd input', 'Heladerías'); await p.click('.stca [data-stadd="Comidas"]'); await p.waitForTimeout(50);
    // v471: mientras se guarda sale «Guardando…» y no deja hacer otro cambio; se quita cuando el servidor confirma
    const guardando = await p.evaluate(() => { const m = document.querySelector('.stca .stbm'); return !!m && /Guardando «Heladerías»/.test(m.textContent) && document.querySelector('.stca').classList.contains('stbusy') });
    await p.evaluate(() => { const i = document.querySelector('.stca details.stg[data-stg="Belleza"] .stadd input'); i.value = 'Spa' ; document.querySelector('.stca [data-stadd="Belleza"]').dispatchEvent(new MouseEvent('click', { bubbles: true })) }); await p.waitForTimeout(100);
    const bloqueado = await p.evaluate(() => !CATS.some(c => c[0] === 'Spa'));
    await p.waitForFunction(() => !document.querySelector('.stca .stbm'), null, { timeout: 8000 });
    check('v471: mientras se guarda sale «Guardando…», no deja otro cambio y luego se quita', guardando && bloqueado);
    check('v471: la nueva va antes de «Otros» (no mueve el orden de las demás)', await p.evaluate(() => { const i = CATS.findIndex(c => c[0] === 'Heladerías'); return i === CATS.length - 2 && CATS[CATS.length - 1][0] === 'Otros' }));
    const a = await p.evaluate(async () => { const d = document.querySelector('.stca details.stg[data-stg="Comidas"]'), site = (await firebase.firestore().collection('meta').doc('site').get()).data() || {}, cs = (await firebase.firestore().collection('cats').get()).docs.map(x => x.data().a[0]);
      return { grupo: catGroupOf('Heladerías'), abierto: !!d && d.open, enGrupo: !!d && [...d.querySelectorAll('input[id^="ct-n-"]')].some(i => i.value === 'Heladerías'), mapa: (site.catGrp || {})['Heladerías'], cats: cs.includes('Heladerías') } });
    check('«+ Agregar» crea la subcategoría dentro de su grupo y queda guardada', a.grupo === 'Comidas' && a.enGrupo && a.abierto && a.mapa === 'Comidas' && a.cats, JSON.stringify(a));
    const vis = await p.evaluate(() => { const h = document.createElement('div'); h.innerHTML = catGroupedHTML(CATS, c => '<b>' + c[0] + '</b>'); const t = h.innerText; return t.indexOf('Comidas') >= 0 && t.indexOf('Heladerías') > t.indexOf('Comidas') && t.indexOf('Heladerías') < t.indexOf('Belleza') });
    check('En el formulario de la tienda y en «Categorías», la nueva sale bajo «Comidas»', vis);
    await p.evaluate(() => { const i = CATS.findIndex(c => c[0] === 'Heladerías'), n = document.getElementById('ct-n-' + i); n.value = 'Heladerías y postres'; n.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('ct-s-' + i).click() }); await p.waitForTimeout(300);
    await p.waitForFunction(() => !document.querySelector('.stca .stbm'), null, { timeout: 8000 });
    check('Al cambiarle el nombre sigue en su grupo', await p.evaluate(() => catGroupOf('Heladerías y postres') === 'Comidas' && !CATS.some(c => c[0] === 'Heladerías') && S.site.catGrp['Heladerías y postres'] === 'Comidas' && !('Heladerías' in S.site.catGrp)));
    await p.evaluate(() => { S.stores.find(s => s.id === 's1').cat = 'Heladerías y postres'; const i = CATS.findIndex(c => c[0] === 'Heladerías y postres'); document.querySelector('.stca [data-act="catDel"][data-i="' + i + '"]').click() }); await p.waitForTimeout(300);
    check('«Eliminar» pregunta antes y avisa a dónde pasan sus tiendas', await p.evaluate(() => /¿Eliminar "Heladerías y postres"\?[\s\S]*pasarán a "Otros"/.test((document.getElementById('cfm-t') || {}).textContent || '')));
    await p.click('#cfm-ok'); await p.waitForTimeout(500);
    check('Eliminada: ya no está y su tienda pasa a «Otros»', await p.evaluate(() => !CATS.some(c => c[0] === 'Heladerías y postres') && S.stores.find(s => s.id === 's1').cat === 'Otros'));
    await p.evaluate(() => { const d = document.querySelector('.stca details.stg[data-stg="Belleza"]'); d.open = true }); await p.waitForTimeout(200);
    await p.fill('.stca details.stg[data-stg="Belleza"] .stadd input', 'Spa'); await p.press('.stca details.stg[data-stg="Belleza"] .stadd input', 'Enter');
    await p.waitForFunction(() => !document.querySelector('.stca .stbm'), null, { timeout: 8000 });
    check('v475: «Ir»/Enter del teclado también agrega la subcategoría', await p.evaluate(() => CATS.some(c => c[0] === 'Spa') && catGroupOf('Spa') === 'Belleza'));
    // v476: «Mover a» pasa una subcategoría a otro grupo (también una de fábrica)
    const mover = (n, g) => p.evaluate(([n, g]) => { const i = CATS.findIndex(c => c[0] === n), s = document.querySelector('.stca [data-stmove="' + i + '"]'); s.value = g; s.dispatchEvent(new Event('change', { bubbles: true })) }, [n, g]);
    await mover('Spa', 'Salud'); await p.waitForFunction(() => !document.querySelector('.stca .stbm'), null, { timeout: 8000 });
    const mv = await p.evaluate(async () => { const d = document.querySelector('.stca details.stg[data-stg="Salud"]'), site = (await firebase.firestore().collection('meta').doc('site').get()).data() || {};
      return { grupo: catGroupOf('Spa'), mapa: (site.catGrp || {}).Spa, enSalud: !!d && d.open && [...d.querySelectorAll('input[id^="ct-n-"]')].some(i => i.value === 'Spa'), enBelleza: [...document.querySelectorAll('.stca details.stg[data-stg="Belleza"] input[id^="ct-n-"]')].some(i => i.value === 'Spa') } });
    check('v476: «Mover a» pasa la subcategoría a otro grupo y queda guardado', mv.grupo === 'Salud' && mv.mapa === 'Salud' && mv.enSalud && !mv.enBelleza, JSON.stringify(mv));
    // v481: «Hogar y construcción» ahora se llama «Construcción» y «Hogar y decoración» es un grupo aparte
    const gr = await p.evaluate(() => [...document.querySelectorAll('.stca details.stg')].map(d => d.dataset.stg));
    check('v481: el panel tiene los grupos «Hogar y decoración» y «Construcción», y ya no «Hogar y construcción»', gr.includes('Hogar y decoración') && gr.includes('Construcción') && !gr.includes('Hogar y construcción'), JSON.stringify(gr));
    check('v490: hay un grupo aparte «Alquileres» con «Alquiler de artículos», y ya no está en «Fiestas y regalos»', gr.includes('Alquileres') && await p.evaluate(() => catGroupOf('Alquiler de artículos') === 'Alquileres' && catGroupOf('Alquiler andamios') === 'Alquileres' && catGroupOf('Alquiler lavadoras') === 'Alquileres' && catGroupOf('Equipos para eventos') === 'Alquileres' && catGroupOf('Fiestas y eventos') === 'Fiestas y regalos'));
    check('v490: en el Muro, «Alquileres» tiene «Andamios», «Lavadoras y electrodomésticos» y «Artículos para eventos» (sillas, mesas, carpas, sonido)', await p.evaluate(() => { const c = CM_CATS.find(x => x[0] === 'alq'); return !!c && c[4].includes('Andamios') && c[4].includes('Lavadoras y electrodomésticos') && c[4].includes('Artículos para eventos') && /sillas, mesas, carpas, sonido/.test(c[3]) }));
    check('v481: Ferreterías y Cacharrerías están en Construcción; la subcategoría Hogar y decoración, en su grupo', await p.evaluate(() => catGroupOf('Ferreterías') === 'Construcción' && catGroupOf('Cacharrerías y misceláneas') === 'Construcción' && catGroupOf('Hogar y decoración') === 'Hogar y decoración'));
    await mover('Restaurantes', 'Construcción'); await p.waitForFunction(() => !document.querySelector('.stca .stbm'), null, { timeout: 8000 });
    check('v476: también mueve una de fábrica y sus tiendas la siguen', await p.evaluate(() => { S.stores.find(s => s.id === 's1').cat = 'Restaurantes'; return catGroupOf('Restaurantes') === 'Construcción' && S.site.catGrp.Restaurantes === 'Construcción' }));
    check('v476: «Otros» no tiene «Mover a»', await p.evaluate(() => { const i = CATS.findIndex(c => c[0] === 'Otros'); return i >= 0 && !document.querySelector('.stca [data-stmove="' + i + '"]') }));
    sinErrores(p, 'Subcategorías de tiendas'); await p.cerrar();
  },
  async adminEditaAnuncios() { // v465 el administrador edita los anuncios de los usuarios (arriendo, venta, vehículo) sin quitárselos al dueño
    const ts = Date.now() - 5 * 864e5;
    const seed = { 'ads/a1': { id: 'a1', type: 'arr', title: 'Casa de 2 habitaciones', price: 450000, zone: 'Centro', desc: 'Cerca del parque', imgs: [], owner: 'Marta', wa: '3001234567', ownerKey: 'kB', ownerUid: 'uB', ts, _o: 1, f: { ptype: 'Casa', price: 450000, beds: 2, addr: 'Carrera 10 # 7-45' } },
      'stores/s1': { id: 's1', name: 'Panadería', cat: 'Otros', wa: '3112223344', ownerKey: 'kA', ownerUid: 'uA', products: [], _o: 2 } };
    const p = await abrir({ admin: true, seed });
    await p.evaluate(() => { closeModal(1); at = 'ver'; view = 'admin'; render() }); await p.waitForTimeout(500);
    check('Publicaciones: el anuncio y la tienda tienen «Editar»', await p.evaluate(() => !!document.querySelector('[data-admedad="a1"]') && !!document.querySelector('.ci [data-admedit="s1"]')));
    await p.evaluate(() => document.querySelector('[data-admedad="a1"]').click()); await p.waitForTimeout(500);
    check('«Editar» abre el formulario del dueño con sus datos', await p.evaluate(() => /Editar anuncio/.test((document.querySelector('#ov h2') || {}).textContent || '') && (document.getElementById('af-addr') || {}).value === 'Carrera 10 # 7-45' && (document.getElementById('a-owner') || {}).value === 'Marta'));
    await p.evaluate(() => { const set = (id, v) => { const x = document.getElementById(id); x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })) }; set('af-beds', '3'); set('af-desc', 'Cerca del parque, con patio') }); await p.waitForTimeout(100);
    await p.evaluate(() => document.querySelector('#ov [data-act="saveAd"]').click()); await p.waitForTimeout(800);
    const d = await p.evaluate(async () => { const x = (await firebase.firestore().collection('ads').doc('a1').get()).data(); return { beds: x.f.beds, desc: x.desc, own: x.ownerKey + '/' + x.ownerUid, owner: x.owner, wa: x.wa, ts: x.ts, err: (document.getElementById('err') || {}).textContent || '' } });
    check('Guarda el cambio y el anuncio sigue siendo del dueño, con su nombre, WhatsApp y fecha', Number(d.beds) === 3 && d.desc === 'Cerca del parque, con patio' && d.own === 'kB/uB' && d.owner === 'Marta' && d.wa === '3001234567' && d.ts === ts, JSON.stringify(d));
    await p.evaluate(() => { closeModal(1); curAd = 'a1'; view = 'ad'; render() }); await p.waitForTimeout(500);
    check('Dentro del anuncio sale «Editar anuncio (administrador)»', await p.evaluate(() => /administrador/.test((document.querySelector('#app article.adview [data-admedad="a1"]') || {}).textContent || '')));
    await p.evaluate(() => { closeModal(1); at = 'ver'; view = 'admin'; render() }); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('.ci [data-admedit="s1"]').click()); await p.waitForTimeout(500);
    check('«Editar» de la tienda abre la tienda para editarla como su dueño (v441)', await p.evaluate(() => view === 'store' && cur === 's1' && !!document.querySelector('[data-act="editShop"]')));
    sinErrores(p, 'Administrador edita anuncios'); await p.cerrar();
    const q = await abrir({ seed });
    await q.evaluate(() => { closeModal(1); curAd = 'a1'; view = 'ad'; render() }); await q.waitForTimeout(500);
    check('Un visitante no ve el botón del administrador', await q.evaluate(() => !document.querySelector('[data-admedad]')));
    sinErrores(q, 'Anuncio para visitantes'); await q.cerrar();
  },
  async documentacionArriendo() { // v468 «Documentación requerida» del arriendo en una caja de varias líneas, con más espacio
    const docs = 'Fiador con finca raíz\nCertificado laboral\nDepósito de un mes';
    const seed = { 'ads/a1': { id: 'a1', type: 'arr', title: 'Casa de 2 habitaciones', price: 450000, zone: 'Centro', desc: '', imgs: [], owner: 'Marta', wa: '3001234567', ownerKey: 'kA', ts: Date.now(), f: { ptype: 'Casa', docs } } };
    const p = await abrir({ seed }); await conCuenta(p);
    await p.evaluate(() => { closeModal(1); adForm('arr', S.ads.find(a => a.id === 'a1')) }); await p.waitForTimeout(500);
    const c = await p.evaluate(() => { const x = document.getElementById('af-docs'); return { tag: x.tagName, max: x.maxLength, rows: x.rows, val: x.value } });
    check('«Documentación requerida» es una caja de varias líneas de hasta 400 letras', c.tag === 'TEXTAREA' && c.max === 400 && c.rows >= 3 && c.val === docs, JSON.stringify(c));
    await p.evaluate(() => { closeModal(1); curAd = 'a1'; view = 'ad'; render() }); await p.waitForTimeout(400);
    const v = await p.evaluate(() => { const s = [...document.querySelectorAll('.adview .spec > div')].find(d => /Documentación requerida/.test(d.textContent)); const b = s && s.querySelector('b'); return b ? { t: b.innerText, ws: getComputedStyle(b).whiteSpace } : null });
    check('En el anuncio se ve con sus renglones', !!v && v.ws === 'pre-line' && v.t.split('\n').length === 3, JSON.stringify(v));
    sinErrores(p, 'Documentación del arriendo'); await p.cerrar();
  },
  async verificadoTienda() { // v469 «Verificado» sale en la tienda, no en cada producto
    const seed = { 'stores/s1': { id: 's1', name: 'Heladería Gelatier', desc: 'Helados', cat: 'Otros', wa: '3001234567', ownerKey: 'k1', verified: true, pexp: Date.now() + 30 * 864e5, _o: 1, products: [] },
      'products/s1__p1': { id: 'p1', sid: 's1', name: 'Ensalada de frutas', price: 12000, imgs: [], ownerKey: 'k1', _o: 1 }, 'products/s1__p2': { id: 'p2', sid: 's1', name: 'Malteada', price: 9000, imgs: [], ownerKey: 'k1', _o: 2 } };
    const p = await abrir({ seed });
    await p.evaluate(() => { closeModal(1); view = 'store'; cur = 's1'; render() }); await p.waitForTimeout(500);
    const r = await p.evaluate(() => ({ tienda: !!document.querySelector('#app .vfb') && /Vecino verificado/.test(document.querySelector('#app').innerText), prods: document.querySelectorAll('#app .prod').length, enProd: document.querySelectorAll('#app .prod .cver').length }));
    check('La tienda verificada muestra «Verificado» y sus productos no', r.tienda && r.prods === 2 && r.enProd === 0, JSON.stringify(r));
    sinErrores(p, 'Verificado de la tienda'); await p.cerrar();
  },
  async publicacionesPlegables() { // v470 en Publicaciones, «+» muestra los botones de cada tienda o anuncio y «−» los oculta
    const seed = { 'stores/s1': { id: 's1', name: 'Panadería', cat: 'Otros', wa: '3112223344', ownerKey: 'kA', products: [], _o: 1 }, 'stores/s2': { id: 's2', name: 'Droguería', cat: 'Otros', wa: '3112223345', ownerKey: 'kB', products: [], _o: 2 },
      'ads/a1': { id: 'a1', type: 'arr', title: 'Casa de 2 habitaciones', price: 450000, zone: 'Centro', desc: '', imgs: [], owner: 'Marta', wa: '3001234567', ownerKey: 'kC', ts: Date.now(), _o: 3, f: { ptype: 'Casa' } } };
    const p = await abrir({ admin: true, seed });
    await p.evaluate(() => { closeModal(1); at = 'ver'; view = 'admin'; render() }); await p.waitForTimeout(500);
    const fila = id => `#app .ci.adm:has([data-id="${id}"])`;
    const ver = id => p.evaluate(s => { const r = document.querySelector(s), t = r.querySelector('.v470t'); return { t: getComputedStyle(t, '::before').content, abierto: t.getAttribute('aria-expanded'), botones: !!r.querySelector('.row').offsetParent } }, fila(id));
    const a = await ver('s1');
    check('Cada publicación muestra solo su nombre y «+»; los botones están ocultos', a.t === '"+"' && a.abierto === 'false' && !a.botones && await p.evaluate(() => document.querySelectorAll('#app .ci.adm .v470t').length === 3), JSON.stringify(a));
    await p.click(fila('s1') + ' .v470t'); await p.waitForTimeout(200);
    const b = await ver('s1'), c = await ver('s2');
    check('«+» muestra los botones de esa tienda (no los de las demás) y pasa a «−»', b.t === '"−"' && b.abierto === 'true' && b.botones && !c.botones, JSON.stringify([b, c]));
    await p.click(fila('s1') + ' [data-act="admFeat"]'); await p.waitForTimeout(600);
    check('Sigue abierta después de tocar «Destacar»', (await ver('s1')).botones && await p.evaluate(() => !!S.stores.find(s => s.id === 's1').feat));
    await p.click(fila('s1') + ' .v470t'); await p.waitForTimeout(200);
    check('«−» los vuelve a ocultar', !(await ver('s1')).botones);
    sinErrores(p, 'Publicaciones plegables'); await p.cerrar();
  },
  async muroEnFila() { // v454 en el Muro, negocios, servicios, vehículos, inmuebles y noticias en fila; los clasificados no cambian
    const now = Date.now(), LG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
    const seed = { 'stores/s1': { id: 's1', name: 'Heladería Gelatier', desc: 'Helados', cat: 'Otros', zone: 'Centro', wa: '3001234567', ownerKey: 'k1', pexp: now + 30 * 864e5, products: [], logo: LG, ts: now - 60e3, _o: 1 },
      'services/v1': { id: 'v1', name: 'Carlos Pérez', job: 'Plomero', zone: 'Centro', desc: 'Tuberías', wa: '3001112233', ownerKey: 'kv', ts: now - 120e3 },
      'ads/a1': { id: 'a1', type: 'veh', title: 'Moto Yamaha 2020', price: 6500000, zone: 'Centro', desc: 'Al día', imgs: [], owner: 'Luis', ownerKey: 'ka', ts: now - 180e3, f: {} },
      'community/c1': { id: 'c1', ownerKey: 'kZ', pl: 'free', title: 'Vendo bicicleta', text: 'Casi nueva', img: '', cat: 'var', ts: now - 30e3, exp: now + 864e5 } };
    const p = await abrir({ seed });
    await p.evaluate(() => { closeModal(1); view = 'com'; render() }); await p.waitForTimeout(500);
    await p.evaluate(() => { const t = [...document.querySelectorAll('.mutabs button')].find(x => /^\s*Todo\s*$/.test(x.textContent)); if (t) t.click() }); await p.waitForTimeout(600);
    const r = await p.evaluate(() => [...document.querySelectorAll('.mur')].map(c => { const a = c.querySelector('.murf').getBoundingClientRect(), b = c.querySelector('.murb').getBoundingClientRect();
      return { n: c.querySelector('.murn').textContent, lado: b.left >= a.right - 1 && Math.abs(a.top - b.top) < 30, logo: !!c.querySelector('.murf img.murlg'), wa: !!c.querySelector('.murw'), cta: (c.querySelector('.murv') || {}).textContent } }));
    const tienda = r.find(x => /Gelatier/.test(x.n)), serv = r.find(x => /Carlos/.test(x.n)), moto = r.find(x => /Moto Yamaha/.test(x.n));
    check('Muro: negocio, servicio y vehículo van en fila (cuadro a la izquierda, datos a la derecha)', r.length === 3 && r.every(x => x.lado), JSON.stringify(r));
    check('Muro: el negocio muestra su logo, WhatsApp y «Ver tienda»', !!tienda && tienda.logo && tienda.wa && tienda.cta === 'Ver tienda', JSON.stringify(tienda));
    check('Muro: el servicio y el vehículo tienen su botón («Ver servicio», «Ver anuncio») y sin WhatsApp de negocio', !!serv && serv.cta === 'Ver servicio' && !serv.wa && !!moto && moto.cta === 'Ver anuncio', JSON.stringify({ serv, moto }));
    check('Muro: el clasificado sigue como antes (encabezado con nombre arriba, no en fila)', await p.evaluate(() => { const c = [...document.querySelectorAll('article.cmc')].find(x => /Vendo bicicleta/.test(x.textContent)); return !!c && !c.classList.contains('mur') && !!c.querySelector('.cmh') }));
    check('Muro: nada se sale de la pantalla a los lados', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await p.evaluate(() => { const b = [...document.querySelectorAll('.mur .murv')].find(x => x.textContent === 'Ver tienda'); b.click() }); await p.waitForTimeout(500);
    check('Muro: «Ver tienda» abre la tienda', await p.evaluate(() => view === 'store' && cur === 's1'));
    sinErrores(p, 'Muro en fila'); await p.cerrar();
  },
  async enlaceFerreteria() { // v473: botón «Inventario» en Mis tiendas, solo en las tiendas de ferretería
    const p = await abrir({ user: { uid: 'uA', isAnonymous: false, email: 'ana@x.co', emailVerified: true }, ruta: '?panel' }); await conCuenta(p);
    await p.evaluate(() => { S.plan = { k: 'kA', uid: 'uA', plan: 'free', acc: { merc: Date.now() + 30 * 864e5 } };
      S.stores = S.stores.concat([{ id: 'fz', name: 'Ferretería Z', cat: 'Ferreterías', ownerUid: 'uA', ownerKey: 'kA', products: [] },
        { id: 'fv', name: 'Ferretería Vieja', cat: 'Ferretería', ownerUid: 'uA', ownerKey: 'kA', products: [] },
        { id: 'rz', name: 'Restaurante Z', cat: 'Restaurantes', ownerUid: 'uA', ownerKey: 'kA', products: [] },
        { id: 'hz', name: 'Hogar Z', cat: 'Hogar y decoración', ownerUid: 'uA', ownerKey: 'kA', products: [] },
        { id: 'dz', name: 'Droguería Z', cat: 'Droguerías', ownerUid: 'uA', ownerKey: 'kA', products: [] }]);
      S.site = Object.assign({}, S.site, { catGrp: { 'Droguerías': 'Hogar y construcción' } });
      S.mine = ['fz', 'fv', 'rz', 'hz', 'dz']; closeModal(1); render() }); await p.waitForTimeout(600);
    check('En Mi cuenta ya no hay una fila aparte de inventario', await p.evaluate(() => !/Inventario de ferretería/.test(document.body.textContent)));
    await p.evaluate(() => pnlModal('tiendas')); await p.waitForTimeout(500);
    const r = await p.evaluate(() => [...document.querySelectorAll('#ov table.mst tbody tr')].map(tr => { const a = tr.querySelector('.v473-inv'), b = [...tr.querySelectorAll('.msta > *')].map(x => x.textContent.trim());
      return { n: tr.querySelector('td > b').textContent, inv: !!a, href: a && a.getAttribute('href'), tras: a ? b[b.indexOf('Inventario') - 1] : '' } }));
    const z = r.find(x => /Ferretería Z/.test(x.n)), v = r.find(x => /Ferretería Vieja/.test(x.n)), rz = r.find(x => /Restaurante Z/.test(x.n));
    check('Mis tiendas: la ferretería tiene «Inventario», al lado de «Editar»', !!z && z.inv && z.tras === 'Editar', JSON.stringify(r));
    check('El botón abre el inventario de esa tienda (mipradera.com.co/ferreteria?s=…)', !!z && z.href === '/ferreteria?s=fz#inventario', JSON.stringify(z));
    check('Una tienda con el nombre viejo «Ferretería» también lo tiene', !!v && v.inv);
    check('Una tienda que no es de Construcción ni de Hogar y decoración no tiene «Inventario»', !!rz && !rz.inv);
    const hz = r.find(x => /Hogar Z/.test(x.n)), dz = r.find(x => /Droguería Z/.test(x.n));
    check('v481: el grupo Hogar y decoración también tiene «Inventario»', !!hz && hz.inv, JSON.stringify(hz));
    check('v477/v481: una subcategoría que el administrador movió al grupo viejo «Hogar y construcción» sigue con «Inventario» (pasa a Construcción)', !!dz && dz.inv && await p.evaluate(() => catGroupOf('Droguerías') === 'Construcción'), JSON.stringify(dz));
    check('Los demás botones de Mis tiendas siguen (Ver, Compartir, Editar, Eliminar)', await p.evaluate(() => { const tr = document.querySelector('#ov table.mst tbody tr'); return ['Ver', 'Compartir', 'Editar', 'Eliminar'].every(t => [...tr.querySelectorAll('.msta > *')].some(x => x.textContent.trim() === t)) }));
    if (process.env.FOTO_V473) { await p.evaluate(() => document.querySelector('.v473-inv').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await p.screenshot({ path: process.env.FOTO_V473 }) }
    sinErrores(p, 'Inventario en Mis tiendas'); await p.cerrar();
  },
  async ferreteriaTienda() { // v474: la tienda de una ferretería en Mi Pradera lleva los colores de ferretería; los productos los manda el inventario
    const now = Date.now();
    const seed = { 'stores/fz': { id: 'fz', name: 'Ferretería Z', cat: 'Ferreterías', wa: '3001234567', ownerUid: 'uA', ownerKey: 'kA', pexp: now + 30 * 864e5, ferTema: 'azul', products: [], _o: 1 },
      'products/fz__p1': { id: 'p1', sid: 'fz', name: 'Martillo', price: 18000, imgs: [], ownerKey: 'kA', ownerUid: 'uA', fer: 1, _o: 1 },
      'products/fz__p2': { id: 'p2', sid: 'fz', name: 'Cinta aislante', price: 3000, imgs: [], ownerKey: 'kA', ownerUid: 'uA', fer: 1, out: true, _o: 2 },
      'stores/rz': { id: 'rz', name: 'Restaurante Z', cat: 'Restaurantes', wa: '3001234567', ownerUid: 'uB', ownerKey: 'kB', pexp: now + 30 * 864e5, products: [], _o: 2 },
      'products/rz__q1': { id: 'q1', sid: 'rz', name: 'Almuerzo', price: 15000, imgs: [], ownerKey: 'kB', _o: 1 },
      'stores/cz': { id: 'cz', name: 'Cacharrería Z', cat: 'Cacharrerías y misceláneas', wa: '3001234567', ownerUid: 'uC', ownerKey: 'kC', pexp: now + 30 * 864e5, products: [], _o: 3 },
      'products/cz__c1': { id: 'c1', sid: 'cz', name: 'Ollas', price: 20000, imgs: [], ownerKey: 'kC', _o: 1 } };
    const p = await abrir({ seed, ruta: '?tienda=ferreteria-z-fz' }); await p.waitForTimeout(500);
    const vis = await p.evaluate(() => { const m = document.querySelector('.qhfer-m'), pl = document.querySelector('.pgrid .prod .plus'); return { view, cur, t: m && m.dataset.t, mia: !!(m && m.dataset.mia), fondo: pl && getComputedStyle(pl).backgroundColor, tablero: getComputedStyle(document.querySelector('.sname')).backgroundColor, aviso: !!document.querySelector('.qhfer-av'), agotado: /Agotado/.test(document.querySelector('.pgrid').textContent) } });
    check('Visitante: la ferretería se ve con su color (azul) en el letrero y «Agregar al carrito»', vis.view === 'store' && vis.t === 'azul' && vis.tablero === 'rgb(37, 99, 176)' && vis.fondo === 'rgb(255, 176, 0)', JSON.stringify(vis));
    check('Visitante: no ve el aviso del inventario', !vis.aviso && !vis.mia);
    check('Un producto agotado en el inventario sale «Agotado»', vis.agotado);
    await p.evaluate(() => { cur = 'cz'; render() }); await p.waitForTimeout(300);
    check('v477: una tienda de Cacharrerías (Construcción) también lleva los colores', await p.evaluate(() => view === 'store' && !!document.querySelector('.qhfer-m')));
    await p.evaluate(() => { cur = 'rz'; render() }); await p.waitForTimeout(300);
    check('Una tienda que no es ferretería no cambia de colores', await p.evaluate(() => view === 'store' && !document.querySelector('.qhfer-m') && getComputedStyle(document.querySelector('.sname')).backgroundColor !== 'rgb(37, 99, 176)'));
    sinErrores(p, 'Ferretería: visitante'); await p.cerrar();
    const q = await abrir({ user: { uid: 'uA', isAnonymous: false, email: 'ana@x.co', emailVerified: true }, seed, ruta: '?tienda=ferreteria-z-fz' }); await conCuenta(q);
    await q.evaluate(() => { S.mine = ['fz']; render() }); await q.waitForTimeout(400);
    const due = await q.evaluate(() => { const v = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none' }, a = document.querySelector('.qhfer-av a');
      return { mia: !!document.querySelector('.qhfer-m[data-mia]'), aviso: v('.qhfer-av'), href: a && a.getAttribute('href'), add: v('[data-act="addProd"]'), lista: v('[data-lpv="open"]'), cats: v('[data-act="mcats"]'), editar: v('.prod [data-act="editProd"]'), quitar: v('.prod [data-act="delProd"]'), habia: !!document.querySelector('[data-act="addProd"]') } });
    check('Dueño: sale el aviso con «Abrir inventario» de esa tienda', due.mia && due.aviso && due.href === '/ferreteria?s=fz#inventario', JSON.stringify(due));
    check('Dueño: se esconden «+ Producto», «Lista de productos», «Categorías» y editar o quitar productos', due.habia && !due.add && !due.lista && !due.cats && !due.editar && !due.quitar, JSON.stringify(due));
    if (process.env.FOTO_V474) { await q.evaluate(() => document.querySelector('.qhfer-av').scrollIntoView({ block: 'center' })); await q.waitForTimeout(300); await q.screenshot({ path: process.env.FOTO_V474 }) }
    sinErrores(q, 'Ferretería: dueño'); await q.cerrar();
  },
  async muebleriaTienda() { // v478: la tienda de una mueblería lleva su propio diseño (azul marino, Roboto, etiqueta de descuento) y el inventario
    const now = Date.now();
    const seed = { 'meta/site': { catGrp: { 'Mueblerías': 'Hogar y construcción' } }, 'cats/mueblerias': { id: 'mueblerias', a: ['Mueblerías', '', '#9A3412'], _o: 3.5 },
      'stores/mz': { id: 'mz', name: 'Muebles Z', cat: 'Mueblerías', wa: '3001234567', ownerUid: 'uA', ownerKey: 'kA', pexp: now + 30 * 864e5, ferTema: 'naranja', products: [], _o: 1 },
      'products/mz__p1': { id: 'p1', sid: 'mz', name: 'Sofá 3 puestos', price: 1290000, old: 2190000, imgs: [], ownerKey: 'kA', ownerUid: 'uA', fer: 1, _o: 1, ferCat: 'Sofás' },
      'products/mz__p2': { id: 'p2', sid: 'mz', name: 'Colchón 140 x 190', price: 899000, imgs: [], ownerKey: 'kA', ownerUid: 'uA', fer: 1, _o: 2, ferCat: 'Colchones de una cara' },
      'products/mz__p3': { id: 'p3', sid: 'mz', name: 'Sofá cama', price: 990000, imgs: [], ownerKey: 'kA', ownerUid: 'uA', fer: 1, _o: 3, ferCat: 'Sofá camas' },
      'products/mz__m1': { id: 'm1', sid: 'mz', name: 'Colchón Orthopack (Sencillo 100 x 190)', price: 983000, imgs: [], ownerKey: 'kA', ownerUid: 'uA', fer: 1, _o: 4, ferCat: 'Colchones de una cara', ferM: 'Sencillo 100 x 190', ferG: 'colchon-orthopack|colchones-de-una-cara' },
      'products/mz__m2': { id: 'm2', sid: 'mz', name: 'Colchón Orthopack (Doble 140 x 190)', price: 1311000, imgs: [], ownerKey: 'kA', ownerUid: 'uA', fer: 1, _o: 5, ferCat: 'Colchones de una cara', ferM: 'Doble 140 x 190', ferG: 'colchon-orthopack|colchones-de-una-cara' },
      'products/mz__m3': { id: 'm3', sid: 'mz', name: 'Colchón Orthopack (King 200 x 200)', price: 1990000, imgs: [], ownerKey: 'kA', ownerUid: 'uA', fer: 1, out: true, _o: 6, ferCat: 'Colchones de una cara', ferM: 'King 200 x 200', ferG: 'colchon-orthopack|colchones-de-una-cara' },
      'stores/fz': { id: 'fz', name: 'Ferretería Z', cat: 'Ferreterías', wa: '3001234567', ownerUid: 'uB', ownerKey: 'kB', pexp: now + 30 * 864e5, products: [], _o: 2 },
      'products/fz__q1': { id: 'q1', sid: 'fz', name: 'Martillo', price: 18000, imgs: [], ownerKey: 'kB', _o: 1 } };
    const p = await abrir({ seed, ruta: '?tienda=muebles-z-mz' }); await p.waitForTimeout(700);
    const v = await p.evaluate(() => { const pl = document.querySelector('.pgrid .prod .plus'), off = document.querySelector('.pgrid .prod .qhmue-off');
      return { view, mue: !!document.querySelector('.qhmue-m'), fer: !!document.querySelector('.qhfer-m'), boton: pl && getComputedStyle(pl).backgroundColor, letra: getComputedStyle(document.querySelector('.pgrid .prod h3')).fontFamily, off: off && off.textContent, offs: document.querySelectorAll('.qhmue-off').length } });
    check('Mueblería: lleva su diseño y no el de ferretería', v.view === 'store' && v.mue && !v.fer, JSON.stringify(v));
    check('v481: «Mueblerías» guardada en el grupo viejo «Hogar y construcción» queda en «Hogar y decoración»', await p.evaluate(() => catGroupOf('Mueblerías') === 'Hogar y decoración'));
    check('Mueblería: «Agregar al carrito» azul marino y letra Roboto', v.boton === 'rgb(16, 63, 141)' && /RobotoMP/.test(v.letra), JSON.stringify(v));
    check('Mueblería: el producto con precio anterior lleva la etiqueta «-41%» (solo ese)', v.off === '-41%' && v.offs === 1, JSON.stringify(v));
    // v479: menú de categorías de mueblería
    const m1 = await p.evaluate(() => [...document.querySelectorAll('.qmu-h .qmu-hn')].map(x => x.textContent));
    check('v479: el menú muestra solo las categorías con productos (Colchones y Salas)', m1.join() === 'Colchones,Salas', JSON.stringify(m1));
    await p.click('[data-qmu-cat="Salas"]'); await p.waitForTimeout(200);
    const subs = await p.evaluate(() => [...document.querySelectorAll('.qmu-s span')].map(x => x.textContent));
    check('v479: al abrir Salas salen sus subcategorías con productos y «Ver todo en Salas»', subs.join() === 'Sofás,Sofá camas' && await p.isVisible('[data-qmu-todo="Salas"]'), JSON.stringify(subs));
    await p.click('[data-qmu-sub="Sofás"]'); await p.waitForTimeout(300);
    const f1 = await p.evaluate(() => ({ vis: [...document.querySelectorAll('.pgrid .prod')].filter(x => getComputedStyle(x).display !== 'none').map(x => x.querySelector('h3').textContent.trim()), barra: (document.querySelector('.qmu-fx span') || {}).textContent }));
    check('v479: tocar «Sofás» muestra solo los sofás, con la barra «Sofás: 1 producto»', f1.vis.length === 1 && /Sofá 3 puestos/.test(f1.vis[0]) && f1.barra === 'Sofás: 1 producto', JSON.stringify(f1));
    await p.click('[data-qmu-todo="Salas"]'); await p.waitForTimeout(300);
    check('v479: «Ver todo en Salas» muestra los dos productos de Salas', await p.evaluate(() => [...document.querySelectorAll('.pgrid .prod')].filter(x => getComputedStyle(x).display !== 'none').length === 2));
    await p.click('[data-qmu-todos]'); await p.waitForTimeout(300);
    check('v479: «Ver todos los productos» quita el filtro', await p.evaluate(() => [...document.querySelectorAll('.pgrid .prod')].filter(x => getComputedStyle(x).display !== 'none').length === 4 && !document.querySelector('.qmu-fx')));
    // v480: las medidas del mismo modelo en una tarjeta con el selector
    const vis = () => p.evaluate(() => [...document.querySelectorAll('.pgrid .prod')].filter(x => getComputedStyle(x).display !== 'none'));
    const md = await p.evaluate(() => { const c = [...document.querySelectorAll('.pgrid .prod')].filter(x => getComputedStyle(x).display !== 'none' && x.querySelector('.qmu-med')); return { n: c.length, tit: c[0] && c[0].querySelector('h3').textContent.trim(), precio: c[0] && c[0].querySelector('.price').textContent.replace(/\s/g, ''), opts: c[0] ? [...c[0].querySelectorAll('.qmu-med option')].map(o => o.textContent) : [] } });
    check('v480: las 3 medidas del colchón salen en UNA tarjeta, con el nombre sin medida y la primera medida', md.n === 1 && md.tit === 'Colchón Orthopack' && md.precio === '$983.000', JSON.stringify(md));
    check('v480: el selector lista las medidas en orden y marca la agotada', md.opts.join('/') === '100 x 190 | Sencillo/140 x 190 | Doble/200 x 200 | King (agotado)', JSON.stringify(md.opts));
    await p.evaluate(() => { const s = document.querySelector('.qmu-med select'); s.value = 'Doble 140 x 190'; s.dispatchEvent(new Event('change', { bubbles: true })) }); await p.waitForTimeout(300);
    const md2 = await p.evaluate(() => { const c = [...document.querySelectorAll('.pgrid .prod')].filter(x => getComputedStyle(x).display !== 'none' && x.querySelector('.qmu-med'))[0]; c.querySelector('.plus').click(); return { precio: c.querySelector('.price').textContent.replace(/\s/g, ''), carrito: Object.keys(S.cart) } });
    check('v480: al elegir 140 x 190 cambia el precio y el carrito lleva esa medida', md2.precio === '$1.311.000' && md2.carrito.some(k => k.startsWith('mz|m2')), JSON.stringify(md2));
    check('v480: el filtro cuenta el colchón una sola vez', await p.evaluate(() => { document.querySelector('[data-qmu-cat="Colchones"]').click(); return true }) && await (async () => { await p.waitForTimeout(200); await p.click('[data-qmu-todo="Colchones"]'); await p.waitForTimeout(300); return p.evaluate(() => document.querySelector('.qmu-fx span').textContent === 'Colchones: 2 productos') })());
    await p.click('[data-qmu-todos]'); await p.waitForTimeout(200);
    await p.evaluate(() => { cur = 'fz'; render() }); await p.waitForTimeout(400);
    check('Una ferretería sigue con su diseño de ferretería y sin etiquetas de mueblería', await p.evaluate(() => !!document.querySelector('.qhfer-m') && !document.querySelector('.qhmue-m') && !document.querySelector('.qhmue-off')));
    sinErrores(p, 'Mueblería: visitante'); await p.cerrar();
    const q = await abrir({ user: { uid: 'uA', isAnonymous: false, email: 'ana@x.co', emailVerified: true }, seed, ruta: '?tienda=muebles-z-mz' }); await conCuenta(q);
    await q.evaluate(() => { S.mine = ['mz']; render() }); await q.waitForTimeout(500);
    const d = await q.evaluate(() => { const vis = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none' };
      return { aviso: vis('.qhfer-av'), mia: !!document.querySelector('.qhmue-m[data-mia]'), add: vis('[data-act="addProd"]'), habia: !!document.querySelector('[data-act="addProd"]'), href: (document.querySelector('.qhfer-av a') || {}).getAttribute && document.querySelector('.qhfer-av a').getAttribute('href') } });
    check('Mueblería: el dueño ve «Abrir inventario» y no los botones de productos', d.aviso && d.mia && d.habia && !d.add && d.href === '/muebleria?s=mz#inventario', JSON.stringify(d));
    await q.evaluate(() => pnlModal('tiendas')); await q.waitForTimeout(400);
    check('Mueblería: en Mis tiendas tiene «Inventario» y lleva al inventario de mueblería (v482)', await q.evaluate(() => { const a = document.querySelector('#ov .v473-inv[data-v473="mz"]'); return !!a && a.getAttribute('href') === '/muebleria?s=mz#inventario' }));
    if (process.env.FOTO_V478) { await q.evaluate(() => { closeModal(1); render() }); await q.waitForTimeout(400); await q.screenshot({ path: process.env.FOTO_V478 }) }
    sinErrores(q, 'Mueblería: dueño'); await q.cerrar();
  },
  async muebleriaColores() { // v482: el inventario de mueblería publica cada medida y color; la tarjeta tiene selector de medida y de color, y «Por encargo»
    const now = Date.now(), P = (id, m, c, price, extra) => ({ id, sid: 'mz', name: 'Sofá Milán' + (m ? ' (' + m + ')' : '') + ' · ' + c, price, imgs: [], ownerKey: 'kA', ownerUid: 'uA', fer: 1, _o: 1, ferCat: 'Sofás', ferM: m, ferC: c, ferN: 'Sofá Milán', ferG: 'sm1', ...extra });
    const seed = { 'meta/site': { catGrp: { 'Mueblerías': 'Hogar y decoración' } }, 'cats/mueblerias': { id: 'mueblerias', a: ['Mueblerías', '', '#9A3412'], _o: 3.5 },
      'stores/mz': { id: 'mz', name: 'Muebles Z', cat: 'Mueblerías', wa: '3001234567', ownerUid: 'uA', ownerKey: 'kA', pexp: now + 30 * 864e5, products: [], _o: 1 },
      'products/mz__sm1-2-puestos-gris': P('sm1-2-puestos-gris', '2 puestos', 'Gris', 990000),
      'products/mz__sm1-2-puestos-beige': P('sm1-2-puestos-beige', '2 puestos', 'Beige', 990000, { out: true }),
      'products/mz__sm1-3-puestos-gris': P('sm1-3-puestos-gris', '3 puestos', 'Gris', 1290000),
      'products/mz__sm1-3-puestos-beige': P('sm1-3-puestos-beige', '3 puestos', 'Beige', 1350000),
      'products/mz__t1-m': { id: 't1-m', sid: 'mz', name: 'Tapete Nube (Tapete Mediano 120 x 170)', price: 390000, imgs: [], ownerKey: 'kA', ownerUid: 'uA', fer: 1, _o: 3, ferCat: 'Tapetes', ferM: 'Tapete Mediano 120 x 170', ferN: 'Tapete Nube', ferG: 't1' },
      'products/mz__t1-p': { id: 't1-p', sid: 'mz', name: 'Tapete Nube (Tapete Pequeño 80 x 150)', price: 190000, imgs: [], ownerKey: 'kA', ownerUid: 'uA', fer: 1, _o: 4, ferCat: 'Tapetes', ferM: 'Tapete Pequeño 80 x 150', ferN: 'Tapete Nube', ferG: 't1' },
      'products/mz__a1-4': { id: 'a1-4', sid: 'mz', name: 'Almohada Visco (Pack | 4 Unidades)', price: 150000, imgs: [], ownerKey: 'kA', ownerUid: 'uA', fer: 1, _o: 5, ferCat: 'Almohadas', ferM: 'Pack | 4 Unidades', ferN: 'Almohada Visco', ferG: 'a1' },
      'products/mz__a1-1': { id: 'a1-1', sid: 'mz', name: 'Almohada Visco (Unidad | 1 Unidad)', price: 45000, imgs: [], ownerKey: 'kA', ownerUid: 'uA', fer: 1, _o: 6, ferCat: 'Almohadas', ferM: 'Unidad | 1 Unidad', ferN: 'Almohada Visco', ferG: 'a1' },
      'products/mz__c1': { id: 'c1', sid: 'mz', name: 'Comedor Roble', price: 2100000, imgs: [], ownerKey: 'kA', ownerUid: 'uA', fer: 1, _o: 2, ferCat: 'Comedores de 4 puestos', ferN: 'Comedor Roble', ferE: 20, ferIl: 'mesacomedor' } };
    const p = await abrir({ seed, ruta: '?tienda=muebles-z-mz' }); await p.waitForTimeout(700);
    const tarj = () => p.evaluate(() => { const c = [...document.querySelectorAll('.pgrid .prod')].filter(x => getComputedStyle(x).display !== 'none' && x.querySelector('.qmu-sel'))[0];
      return c ? { n: [...document.querySelectorAll('.pgrid .prod')].filter(x => getComputedStyle(x).display !== 'none').length, tit: c.querySelector('h3').textContent.trim(), precio: c.querySelector('.price').textContent.replace(/\s/g, ''),
        med: [...c.querySelectorAll('select[data-qmu-d="m"] option')].map(o => o.textContent), col: [...c.querySelectorAll('select[data-qmu-d="c"] option')].map(o => o.textContent), cm: (c.querySelector('select[data-qmu-d="m"]') || {}).value, cc: (c.querySelector('select[data-qmu-d="c"]') || {}).value } : null });
    const t1 = await tarj();
    check('v482: las 4 combinaciones del sofá salen en UNA tarjeta, con el nombre sin medida ni color', !!t1 && t1.n === 4 && t1.tit === 'Sofá Milán' && t1.precio === '$990.000', JSON.stringify(t1));
    check('v482: selector de medida («3 puestos» sin voltear) y de color, con la combinación agotada marcada', !!t1 && t1.med.join('/') === '2 puestos/3 puestos' && t1.col.join('/') === 'Gris/Beige (agotado)' && t1.cm === '2 puestos' && t1.cc === 'Gris', JSON.stringify(t1));
    const pon = (d, v) => p.evaluate(([d, v]) => { const s = document.querySelector('select[data-qmu-d="' + d + '"]'); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })) }, [d, v]);
    await pon('m', '3 puestos'); await p.waitForTimeout(300); const t2 = await tarj();
    check('v482: al elegir 3 puestos conserva el color (Gris) y cambia el precio', !!t2 && t2.cm === '3 puestos' && t2.cc === 'Gris' && t2.precio === '$1.290.000' && t2.col.join('/') === 'Gris/Beige', JSON.stringify(t2));
    await pon('c', 'Beige'); await p.waitForTimeout(300); const t3 = await tarj();
    check('v482: al elegir Beige muestra el precio de 3 puestos Beige', !!t3 && t3.cm === '3 puestos' && t3.cc === 'Beige' && t3.precio === '$1.350.000', JSON.stringify(t3));
    const car = await p.evaluate(() => { const c = [...document.querySelectorAll('.pgrid .prod')].filter(x => getComputedStyle(x).display !== 'none' && x.querySelector('.qmu-sel'))[0]; c.querySelector('.plus').click(); return Object.keys(S.cart) });
    check('v482: el carrito lleva la combinación elegida', car.some(k => k.startsWith('mz|sm1-3-puestos-beige')), JSON.stringify(car));
    const tp = await p.evaluate(() => { const c = [...document.querySelectorAll('.pgrid .prod')].filter(x => getComputedStyle(x).display !== 'none' && /Tapete Nube/.test(x.textContent))[0]; return c ? [...c.querySelectorAll('select[data-qmu-d="m"] option')].map(o => o.textContent) : [] });
    check('v486: el tapete muestra sus medidas como en la tienda de referencia, de la pequeña a la grande', tp.join('/') === '80 x 150 | Tapete Pequeño/120 x 170 | Tapete Mediano', JSON.stringify(tp));
    const al = await p.evaluate(() => { const c = [...document.querySelectorAll('.pgrid .prod')].filter(x => getComputedStyle(x).display !== 'none' && /Almohada Visco/.test(x.textContent))[0]; return c ? [...c.querySelectorAll('select[data-qmu-d="m"] option')].map(o => o.textContent) : [] });
    check('v486: la almohada muestra «Unidad | 1 Unidad» antes que los paquetes', al.join('/') === 'Unidad | 1 Unidad/Pack | 4 Unidades', JSON.stringify(al));
    const mu = await p.evaluate(() => [...document.querySelectorAll('.pgrid .prod')].filter(x => getComputedStyle(x).display !== 'none').map(c => { const n = c.querySelector('.pic>.nop'); return { t: c.querySelector('h3').textContent.trim(), k: n && n.getAttribute('data-k'), svg: !!(n && n.querySelector('svg.qmu-ic')), ref: n ? (n.querySelector('small') || {}).textContent : '' } }));
    const mc = mu.find(x => x.t === 'Comedor Roble') || {}, ms = mu.find(x => x.t === 'Sofá Milán') || {}, ma = mu.find(x => x.t === 'Almohada Visco') || {};
    check('v487: los muebles sin foto muestran el dibujo de su subcategoría con la etiqueta «Referencia»', ms.svg && ms.k === 'Sofás' && ms.ref === 'Referencia' && ma.svg && ma.k === 'Almohadas', JSON.stringify(mu));
    check('v487: el dibujo que eligió el dueño (ferIl) manda sobre el de la subcategoría', mc.svg && mc.k === 'mesacomedor', JSON.stringify(mc));
    if (process.env.FOTO_V487) { await p.evaluate(() => document.querySelector('.pic>.nop.qmu-mu').closest('.prod').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await p.screenshot({ path: process.env.FOTO_V487 }) }
    const en = await p.evaluate(() => [...document.querySelectorAll('.qmu-enc')].map(x => x.textContent));
    check('v482: el comedor por encargo dice «Por encargo · entrega en 20 días»', en.length === 1 && en[0] === 'Por encargo · entrega en 20 días', JSON.stringify(en));
    check('v481: «Mueblerías» en el grupo «Hogar y decoración» sigue siendo mueblería', await p.evaluate(() => !!document.querySelector('.qhmue-m') && window.qhMuebleCat('Mueblerías')));
    if (process.env.FOTO_V482) { await p.evaluate(() => document.querySelector('.qmu-sel').closest('.prod').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await p.screenshot({ path: process.env.FOTO_V482 }) }
    sinErrores(p, 'Mueblería: medida y color'); await p.cerrar();
  },
  async anuncioSinFoto() { // v485/v488: los anuncios sin foto muestran la imagen de muestra de la dueña (casa, apartamento, habitación, finca, lote) o un dibujo según el tipo
    const ad = (id, type, title, f, x) => Object.assign({ id, type, title, price: 450000, zone: 'Centro', desc: '', imgs: [], f, ts: Date.now(), ownerKey: 'kZ', owner: 'Ana' }, x);
    const seed = { 'ads/i1': ad('i1', 'arr', 'Casa de 2 habitaciones', { ptype: 'Casa', beds: 2, baths: 1 }), 'ads/i2': ad('i2', 'arr', 'Apartamento central', { ptype: 'Apartamento' }),
      'ads/i3': ad('i3', 'arr', 'Habitación amoblada', { ptype: 'Habitación' }), 'ads/i4': ad('i4', 'arr', 'Local en esquina', { ptype: 'Local' }),
      'ads/i5': ad('i5', 'arr', 'Con foto', { ptype: 'Casa' }, { imgs: ['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='] }),
      'ads/v1': ad('v1', 'veh', 'Moto 2020', { vtype: 'Moto' }), 'ads/c1': ad('c1', 'casa', 'Finca en venta', { ptype: 'Finca' }), 'ads/c2': ad('c2', 'casa', 'Lote esquinero', { ptype: 'Lote' }), 'ads/i6': ad('i6', 'arr', 'Apartaestudio', { ptype: 'Apartaestudio' }), 'ads/i7': ad('i7', 'arr', 'Oficina', { ptype: 'Oficina' }), 'ads/i8': ad('i8', 'arr', 'Bodega', { ptype: 'Bodega' }), 'ads/v2': ad('v2', 'veh', 'Camioneta 4x4', { vtype: 'Camioneta o campero' }), 'ads/v3': ad('v3', 'veh', 'Carro', { vtype: 'Carro' }), 'ads/v4': ad('v4', 'veh', 'Bici', { vtype: 'Bicicleta' }) };
    const p = await abrir({ seed });
    await p.evaluate(() => { closeModal(1); view = 'arr'; render() }); await p.waitForTimeout(600);
    await p.waitForFunction(() => [...document.querySelectorAll('.adpic>.nop img')].every(x => x.complete), null, { timeout: 8000 }).catch(() => {});
    const L = await p.evaluate(() => [...document.querySelectorAll('[data-act="openAd"]')].map(b => { const n = b.querySelector('.adpic>.nop'), sv = n && n.querySelector('svg'), im = n && n.querySelector('img'); return { id: b.dataset.id, dib: !!sv, src: im ? im.getAttribute('src') : '', ok: !!(im && im.naturalWidth > 0), ref: n ? (n.querySelector('small') || {}).textContent : '', img: !!b.querySelector('.adpic>img'), h: (sv || im) ? (sv || im).getBoundingClientRect().height : 0 } }));
    const g = id => L.find(x => x.id === id) || {};
    check('v488: casa, apartamento y habitación sin foto muestran las imágenes de muestra de la dueña, no «Sin foto»', g('i1').src === '/img/muestra/casa.webp' && g('i2').src === '/img/muestra/apartamento.webp' && g('i3').src === '/img/muestra/habitacion.webp' && ['i1', 'i2', 'i3'].every(id => g(id).ok && g(id).h > 60 && !g(id).dib) && !/Sin foto\b/.test(await p.evaluate(() => document.querySelector('.adpic').innerText)), JSON.stringify(L));
    check('v485: el local (sin imagen de la dueña) sigue con su dibujo y «Imagen de referencia»', g('i4').dib && g('i4').ref === 'Imagen de referencia' && !g('i4').src, JSON.stringify(g('i4')));
    check('v485: el anuncio con foto sigue con su foto', g('i5').img && !g('i5').dib && !g('i5').src);
    check('v489: apartaestudio, oficina y bodega tienen su propia imagen de muestra', g('i6').src === '/img/muestra/apartaestudio.webp' && g('i7').src === '/img/muestra/oficina.webp' && g('i8').src === '/img/muestra/bodega.webp', JSON.stringify([g('i6'), g('i7'), g('i8')]));
    if (process.env.FOTO_V485) { await p.evaluate(() => document.querySelector('[data-act="openAd"]').scrollIntoView({ block: 'start' })); await p.waitForTimeout(300); await p.screenshot({ path: process.env.FOTO_V485 }) }
    await p.evaluate(() => { curAd = 'i1'; view = 'ad'; render() }); await p.waitForTimeout(500);
    const v = await p.evaluate(() => { const n = document.querySelector('.adview .adpic>.nop'), im = n ? n.querySelector('img') : document.querySelector('.adview .v520mu img'); return { src: im && im.getAttribute('src'), alt: n ? n.getAttribute('aria-label') : im && im.getAttribute('alt') } }); // v520: ahora la imagen de muestra va dentro del afiche
    check('v488: el anuncio abierto también muestra la imagen de muestra', v.src === '/img/muestra/casa.webp' && /imagen de referencia/i.test(v.alt), JSON.stringify(v));
    if (process.env.FOTO_V485B) { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300); await p.screenshot({ path: process.env.FOTO_V485B }) }
    await p.evaluate(() => { view = 'casa'; render() }); await p.waitForTimeout(600);
    check('v488: la finca y el lote en venta muestran sus imágenes de muestra', await p.evaluate(() => { const s = id => (document.querySelector('[data-act="openAd"][data-id="' + id + '"] .adpic>.nop img') || {}).getAttribute ? document.querySelector('[data-act="openAd"][data-id="' + id + '"] .adpic>.nop img').getAttribute('src') : ''; return s('c1') === '/img/muestra/finca.webp' && s('c2') === '/img/muestra/lote.webp' }));
    await p.evaluate(() => { view = 'veh'; render() }); await p.waitForTimeout(500);
    const src = id => p.evaluate(id => { const i = document.querySelector('[data-act="openAd"][data-id="' + id + '"] .adpic>.nop img'); return i ? i.getAttribute('src') : '' }, id);
    check('v489: moto, camioneta, carro y bicicleta sin foto muestran sus imágenes de muestra', await src('v1') === '/img/muestra/moto.webp' && await src('v2') === '/img/muestra/camioneta.webp' && await src('v3') === '/img/muestra/carro.webp' && await src('v4') === '/img/muestra/bicicleta.webp');
    sinErrores(p, 'Anuncio sin foto'); await p.cerrar();
  },
  async alquileres() { // v490/v491: grupo «Alquileres»: el dueño pone el precio de cada periodo y el cliente elige periodo y cuántos
    const now = Date.now();
    const seed = { 'plans/kA': { k: 'kA', name: 'Ana', email: 'ana@x.co', plan: 'free' },
      'stores/al': { id: 'al', name: 'Alquileres Ana', cat: 'Alquiler de artículos', wa: '3001234567', ownerKey: 'kA', ownerUid: 'uA', pexp: now + 30 * 864e5, products: [], _o: 1 },
      'products/al__a1': { id: 'a1', sid: 'al', name: 'Andamio tubular', price: 15000, imgs: [], ownerKey: 'kA', ownerUid: 'uA', _o: 1, pu: 'dia', pt: { hora: 4000, dia: 15000, finde: 40000 }, promo: '5 días por $60.000' },
      'products/al__a2': { id: 'a2', sid: 'al', name: 'Lavadora 18 kg', price: 8000, imgs: [], ownerKey: 'kA', ownerUid: 'uA', _o: 2 },
      'stores/rz': { id: 'rz', name: 'Restaurante Z', cat: 'Restaurantes', wa: '3001234567', ownerKey: 'kB', ownerUid: 'uB', pexp: now + 30 * 864e5, products: [], _o: 2 },
      'products/rz__q1': { id: 'q1', sid: 'rz', name: 'Almuerzo', price: 15000, imgs: [], ownerKey: 'kB', ownerUid: 'uB', _o: 1 } };
    const p = await abrir({ admin: true, seed });
    await p.evaluate(() => { closeModal(1); view = 'store'; cur = 'al'; render() }); await p.waitForTimeout(600);
    const card = nm => p.evaluate(nm => { const x = [...document.querySelectorAll('#app .prod')].find(c => c.querySelector('h3').textContent.includes(nm)); if (!x) return null; const sel = x.querySelector('select[data-v491u]');
      return { precio: x.querySelector('.price').textContent.replace(/\s/g, ' ').trim(), ops: sel ? [...sel.options].map(o => o.textContent) : [], u: sel && sel.value, cuantos: (x.querySelector('.v491l input') || {}).value, lab: ((x.querySelector('input[data-v491n]') || { closest: () => null }).closest('label') || { querySelector: () => ({}) }).querySelector('span').textContent, total: (x.querySelector('.v491t') || {}).textContent, promo: (x.querySelector('.v490p') || {}).textContent } }, nm);
    const a = await card('Andamio');
    check('v491: el cliente ve los periodos que puso el dueño, con su precio, y el del día elegido', a && a.ops.length === 3 && /^Por hora/.test(a.ops[0]) && /^Por día/.test(a.ops[1]) && /^Fin de semana/.test(a.ops[2]) && a.u === 'dia' && /15\.000 \/ día/.test(a.precio), JSON.stringify(a));
    check('v491: pide cuántos días, muestra el total y la promoción', a && a.lab === '¿Cuántos días?' && a.cuantos === '1' && /Total: \$\s?15\.000 \(1 día\)/.test(a.total) && a.promo === 'Promo: 5 días por $60.000', JSON.stringify(a));
    const l = await card('Lavadora');
    check('v491: un producto con un solo precio (de antes) se alquila por día, sin elegir periodo', l && !l.ops.length && l.lab === '¿Cuántos días?' && /8\.000 \/ día/.test(l.precio), JSON.stringify(l));
    await p.evaluate(() => { const c = [...document.querySelectorAll('#app .prod')].find(c => /Andamio/.test(c.textContent)), s = c.querySelector('select[data-v491u]'); s.value = 'finde'; s.dispatchEvent(new Event('change', { bubbles: true })) }); await p.waitForTimeout(300);
    await p.evaluate(() => { const c = [...document.querySelectorAll('#app .prod')].find(c => /Andamio/.test(c.textContent)), n = c.querySelector('input[data-v491n]'); n.value = '2'; n.dispatchEvent(new Event('input', { bubbles: true })) }); await p.waitForTimeout(300);
    const a2 = await card('Andamio');
    check('v491: al elegir «Fin de semana» y 2, cambian el precio, la pregunta y el total', a2 && a2.u === 'finde' && /40\.000 \/ fin de semana/.test(a2.precio) && a2.lab === '¿Cuántos fines de semana?' && /Total: \$\s?80\.000 \(2 fines de semana\)/.test(a2.total), JSON.stringify(a2));
    if (process.env.FOTO_V491) { await p.evaluate(() => document.querySelector('#app .prod').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await p.screenshot({ path: process.env.FOTO_V491 }) }
    await p.evaluate(() => { S.cart = {}; const c = [...document.querySelectorAll('#app .prod')].find(c => /Andamio/.test(c.textContent)); c.querySelector('[data-act="add"]').click() }); await p.waitForTimeout(300);
    const cart = await p.evaluate(() => ({ c: S.cart, pr: qhPr(S.stores.find(x => x.id === 'al').products.find(x => x.id === 'a1'), 'al|a1|alq:finde|'), tx: vTx('al|a1|alq:finde|') }));
    check('v491: «Agregar al carrito» guarda el periodo y la cantidad, y el precio es el del fin de semana', cart.c['al|a1|alq:finde|'] === 2 && cart.pr === 40000 && cart.tx === 'Fin de semana', JSON.stringify(cart));
    const ct = await p.evaluate(() => { openCart(); return document.getElementById('drawer').innerText });
    check('v491: el carrito muestra «Fin de semana» y el total de 2 fines de semana ($ 80.000)', /Fin de semana/.test(ct) && /80\.000/.test(ct) && !/Talla/.test(ct), ct.slice(0, 300));
    await p.evaluate(() => { try { closeCart && closeCart() } catch (e) {} document.getElementById('drawer').classList.remove('open') });
    const wa = await p.evaluate(() => { const t = 'Hola Alquileres Ana, vi su tienda en Mi Pradera y quiero pedir:\n• 2 x Andamio tubular - Fin de semana ($ 80.000)\n   Código: X\n• 3 x Lavadora 18 kg ($ 24.000)\n   Código: Y\nTotal: $ 104.000', u = 'https://wa.me/573001234567?text=' + encodeURIComponent(t); return decodeURIComponent(qhAlqMsg(u).split('?text=')[1]) });
    check('v491: el mensaje de WhatsApp lleva periodo, cantidad, precio de cada uno, total y promoción', /• Andamio tubular: 2 fines de semana x \$\s?40\.000 = \$ 80\.000\n   Promo: 5 días por \$60\.000/.test(wa) && /• Lavadora 18 kg: 3 días x \$\s?8\.000 = \$ 24\.000/.test(wa) && /Total: \$ 104\.000$/.test(wa), wa);
    const wb = await p.evaluate(() => { const t = 'Hola Restaurante Z, vi su tienda en Mi Pradera y quiero pedir:\n• 1 x Almuerzo ($ 15.000)\nTotal: $ 15.000', u = 'https://wa.me/573001234567?text=' + encodeURIComponent(t); return qhAlqMsg(u) === u });
    check('v490: el mensaje de una tienda que no es de alquiler no cambia', wb);
    // como en adminEditaTienda (v441): el administrador entra a editar la tienda de la dueña
    await p.evaluate(() => { at = 'usr'; view = 'admin'; render() }); await p.waitForTimeout(500);
    if (!(await p.evaluate(() => !!document.querySelector('[data-admedit="al"]')))) await p.evaluate(() => document.querySelector('#app').insertAdjacentHTML('beforeend', admShops('kA')));
    await p.evaluate(() => document.querySelector('[data-admedit="al"]').click()); await p.waitForTimeout(500);
    await p.evaluate(() => prodForm()); await p.waitForTimeout(400);
    check('v491: el formulario pide un precio por periodo (hora, día, fin de semana, semana, mes, evento) y la promoción, sin el «Precio» de siempre', await p.evaluate(() => ['hora', 'dia', 'finde', 'semana', 'mes', 'evento'].every(u => !!document.getElementById('p-pt-' + u)) && !!document.getElementById('p-promo') && document.getElementById('p-price').hidden));
    await p.evaluate(() => { if (window.qhPasos) qhPasos.ver('#p-name'); document.getElementById('p-name').value = 'Pulidora'; document.querySelector('[data-act="saveProd"]').click() }); await p.waitForTimeout(300);
    check('v491: sin ningún precio no guarda y lo dice', await p.evaluate(() => /al menos un precio/.test(document.getElementById('err').textContent) && !S.stores.find(x => x.id === 'al').products.some(x => x.name === 'Pulidora')));
    await p.evaluate(() => { document.getElementById('p-pt-hora').value = '5.000'; document.getElementById('p-pt-dia').value = '25.000'; document.getElementById('p-pt-semana').value = '120.000'; document.getElementById('p-promo').value = '8 horas por $30.000'; document.querySelector('[data-act="saveProd"]').click() });
    await p.waitForFunction(() => { const s = S.stores.find(x => x.id === 'al'); const q = s && s.products.find(x => x.name === 'Pulidora'); return q && q.pt }, null, { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(1200);
    const nv = await p.evaluate(async () => { const s = S.stores.find(x => x.id === 'al'), q = s.products.find(x => x.name === 'Pulidora'), d = q ? (await firebase.firestore().collection('products').doc('al__' + q.id).get()).data() : null; return { q: q && { pt: q.pt, pu: q.pu, price: q.price, promo: q.promo }, d: d && { pt: d.pt, price: d.price } } });
    check('v491: el producto nuevo guarda sus precios por periodo, el del día como «Precio» y la promoción, también en la base de datos', nv.q && nv.q.pt.hora === 5000 && nv.q.pt.dia === 25000 && nv.q.pt.semana === 120000 && !nv.q.pt.mes && nv.q.pu === 'dia' && nv.q.price === 25000 && nv.q.promo === '8 horas por $30.000' && nv.d && nv.d.pt && nv.d.pt.semana === 120000 && nv.d.price === 25000, JSON.stringify(nv));
    await p.evaluate(() => { closeModal(1); editForm('a1') }); await p.waitForTimeout(400);
    check('v491: al editar salen los precios que ya tenía', await p.evaluate(() => /15\.000/.test(document.getElementById('m-pt-dia').value) && /40\.000/.test(document.getElementById('m-pt-finde').value) && !document.getElementById('m-pt-mes').value));
    await p.evaluate(() => { document.getElementById('m-pt-mes').value = '300.000'; document.querySelector('[data-act="saveEdit"]').click() }); await p.waitForTimeout(800);
    check('v491: al editar se agrega el precio por mes', await p.evaluate(() => { const q = S.stores.find(x => x.id === 'al').products.find(x => x.id === 'a1'); return q.pt.mes === 300000 && q.pt.dia === 15000 && q.price === 15000 }));
    await p.evaluate(() => { closeModal(1); cur = 'rz'; view = 'store'; render() }); await p.waitForTimeout(400);
    check('v490: en una tienda que no es de alquiler no cambia nada', await p.evaluate(() => !document.querySelector('.v490u') && !document.querySelector('.v491') && !document.querySelector('.v490p')));
    sinErrores(p, 'Alquileres'); await p.cerrar();
  },
  async inscripcion() { // v492: página de inscripción de tiendas (inscribir.html): obligatorios, fotos, horario, festivos y envío
    const abrirIns = async ({ seed = {}, dark = false, user = { uid: 'anon', isAnonymous: true } } = {}) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: dark ? 'dark' : 'light', serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs\//, r => r.fulfill({ body: /app-compat/.test(r.request().url()) ? FB : '', contentType: 'application/javascript' }));
      await ctx.route(/workers\.dev|googleapis|google\.com|fonts\./, r => r.fulfill({ status: 500, body: '' }));
      await ctx.addInitScript(([s, u]) => { window.__seed = s; window.__authUser = u }, [seed, user]);
      const p = await ctx.newPage(); p.errores = []; p.on('pageerror', e => p.errores.push(e.message)); p.on('console', m => { if (/Content Security Policy|Refused to/.test(m.text())) p.errores.push(m.text().slice(0, 160)) });
      await p.goto(base + '/inscribir.html'); await p.waitForTimeout(1200); p.cerrar = () => ctx.close(); return p };
    const seed = { 'meta/site': { zonas: { urb: ['Centro', 'El Prado'], rur: ['Bolo Azul'] } } };
    let p = await abrirIns({ seed });
    check('Se dibuja con el título y el formulario', await p.evaluate(() => /Inscribe tu negocio/.test(document.querySelector('h1').textContent) && !!document.getElementById('fi')));
    check('No pide categoría ni subcategoría (las elige el administrador)', await p.evaluate(() => !document.getElementById('grupo') && !document.getElementById('sub') && !/Subcategor/.test(document.getElementById('fi').textContent)));
    await p.evaluate(() => document.getElementById('enviar').click()); await p.waitForTimeout(300);
    check('Sin datos no envía y marca los obligatorios', await p.evaluate(() => ['nombre', 'correo', 'correo2', 'negocio', 'desc', 'tel', 'acepta'].every(id => document.getElementById(id).getAttribute('aria-invalid') === 'true') && !window.__fake.docs['inscripciones/anon']));
    await p.evaluate(() => { const v = (id, x) => { const e = document.getElementById(id); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })) };
      v('nombre', 'Marta Gómez'); v('correo', 'Marta@Correo.co'); v('correo2', 'marta@correo.com'); v('negocio', 'Panadería La Espiga'); v('desc', 'Pan caliente y tortas'); v('tel', '300 123 4567');
      document.getElementById('acepta').checked = true; document.getElementById('enviar').click() }); await p.waitForTimeout(300);
    check('Los dos correos distintos: lo dice y no envía', await p.evaluate(() => /no son iguales/.test(document.getElementById('correo2-e').textContent) && !window.__fake.docs['inscripciones/anon']));
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP4z8CAFWEXHbQSACj/P8Fu7N9hAAAAAElFTkSuQmCC', 'base64');
    await p.setInputFiles('#logo-f', { name: 'logo.png', mimeType: 'image/png', buffer: png }); await p.waitForTimeout(500);
    await p.setInputFiles('#foto-f1', { name: 'f.png', mimeType: 'image/png', buffer: png }); await p.waitForTimeout(500);
    check('El logo y una foto se ven elegidos, con su botón para quitarlos', await p.evaluate(() => /^data:image\/(webp|jpeg)/.test((document.querySelector('#logo-p img') || {}).src || '') && !!document.querySelector('#pic-1 img') && !document.querySelector('#pic-0 img') && document.querySelectorAll('.pic .x').length === 2));
    await p.evaluate(() => { const v = (id, x) => { const e = document.getElementById(id); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })) }; v('correo2', 'marta@correo.co');
      const z = document.getElementById('zona'); z.value = 'Centro'; z.dispatchEvent(new Event('change', { bubbles: true })); v('dir', 'Calle 5 # 8-20'); v('ref', 'Frente al parque');
      const sab = document.querySelector('.hr[data-d="5"]'); sab.querySelector('[data-t2]').click();
      document.querySelector('[name=fest][value=hasta]').click(); document.getElementById('festH').value = '13:00';
      document.querySelector('[name=dom][value=si]').click(); document.querySelector('[name=domG][value=paid]').click(); v('domC', '3500');
      document.querySelector('[name=pago][value=cash]').click(); document.querySelector('[name=pago][value=nequi]').click(); v('ig', '@laespiga');
      document.getElementById('enviar').click() }); await p.waitForTimeout(800);
    const d = await p.evaluate(() => window.__fake.docs['inscripciones/anon']);
    check('Envía y guarda en inscripciones/<uid> con los obligatorios', !!d && d.uid === 'anon' && d.estado === 'nueva' && d.nombre === 'Marta Gómez' && d.correo === 'marta@correo.co' && d.negocio === 'Panadería La Espiga' && d.tel === '300 123 4567' && d.acepta > 0, JSON.stringify(d && { ...d, logo: 0, fotos: 0 }));
    check('Guarda dirección, domicilio, pagos y redes, sin categoría', !!d && !('grupo' in d) && !('sub' in d) && d.zona === 'Centro' && d.ref === 'Frente al parque' && d.dom === 'si' && d.domG === 'paid' && d.domC === 3500 && d.pagos.join() === 'cash,nequi' && d.redes.ig === '@laespiga');
    check('Horario en un solo texto (sábado partido, domingo cerrado) y festivos hasta la 1:00 p. m.', !!d && d.hor === '0=08:00-18:00;1=08:00-18:00;2=08:00-18:00;3=08:00-18:00;4=08:00-18:00;5=08:00-13:00,14:00-18:00' && d.fest === 'hasta' && d.festH === '13:00', d && d.hor);
    check('Logo y una foto como imagen reducida, dentro del tamaño de las reglas', !!d && /^data:image\/(webp|jpeg);base64,/.test(d.logo) && d.logo.length <= 88000 && d.fotos.length === 1 && d.fotos[0].length <= 270000);
    check('Después de enviar sale «Recibimos tu inscripción» con «Corregir mi inscripción»', await p.evaluate(() => !document.getElementById('done').hidden && /Recibimos/.test(document.getElementById('doneT').textContent) && !document.getElementById('corregir').hidden));
    await p.evaluate(() => document.getElementById('corregir').click()); await p.waitForTimeout(300);
    check('«Corregir» vuelve al formulario con lo enviado y «Guardar cambios»', await p.evaluate(() => document.getElementById('negocio').value === 'Panadería La Espiga' && document.getElementById('enviar').textContent === 'Guardar cambios' && !!document.querySelector('#logo-p img')));
    sinErrores(p, 'Inscripción'); await p.cerrar();
    p = await abrirIns({ seed: { 'inscripciones/anon': { uid: 'anon', ts: 1, act: 1, estado: 'nueva', acepta: 1, nombre: 'Luis', correo: 'l@x.co', tel: '3001112233', negocio: 'Taller Luis', desc: 'Motos', hor: '6=09:00-13:00', fest: 'no' } } });
    check('Al volver desde el mismo teléfono: aviso «Ya enviaste» y el formulario con sus datos', await p.evaluate(() => !document.getElementById('aviso').hidden && document.getElementById('negocio').value === 'Taller Luis' && document.querySelector('.hr[data-d="6"] input').checked && !document.querySelector('.hr[data-d="0"] input').checked && document.querySelector('[name=fest][value=no]').checked));
    await p.cerrar();
    p = await abrirIns({ dark: true, seed: { 'inscripciones/anon': { uid: 'anon', ts: 1, act: 1, estado: 'creada', acepta: 1, nombre: 'Luis', correo: 'l@x.co', tel: '3001112233', negocio: 'Taller Luis', desc: 'Motos' } } });
    check('Ya creada: «Tu tienda ya está creada» y sin «Corregir»', await p.evaluate(() => !document.getElementById('done').hidden && /ya está creada/.test(document.getElementById('doneT').textContent) && document.getElementById('corregir').hidden));
    check('Modo oscuro: fondo negro', await p.evaluate(() => getComputedStyle(document.body).backgroundColor === 'rgb(0, 0, 0)'));
    sinErrores(p, 'Inscripción ya creada'); await p.cerrar();
  },
  async inscripcionesAdmin() { // v492: el administrador crea la tienda y la cuenta desde la inscripción
    const img = 'data:image/webp;base64,UklGRhYAAABXRUJQVlA4TAoAAAAvAAAAAAfQ//73';
    const ins = { uid: 'anX', ts: 1, act: 2, estado: 'nueva', acepta: 1, nombre: 'Marta Gómez', correo: 'marta@correo.co', tel: '300 123 4567', tel2: '', negocio: 'Panadería La Espiga', desc: 'Pan caliente y tortas', zona: 'Centro', dir: 'Calle 5 # 8-20', ref: 'Frente al parque', fest: 'hasta', festH: '13:00', dom: 'si', domG: 'paid', domC: 3500, pagos: ['cash', 'nequi', 'xx'], redes: { ig: '@laespiga', fb: '', tt: '', web: '' }, hor: '0=08:00-18:00;5=08:00-12:00,14:00-18:00', logo: img, fotos: [img, 'javascript:alert(1)'] };
    const p = await abrir({ admin: true, seed: { 'inscripciones/anX': ins, 'inscripciones/anY': { ...ins, uid: 'anY', negocio: 'Ya hecha', estado: 'creada', sid: 'bOLD' } } });
    await p.evaluate(() => { closeModal(1); view = 'admin'; render() }); await p.waitForTimeout(600);
    check('Pestaña «Inscripciones» con 1 por crear (en rojo)', await p.evaluate(() => { const b = document.querySelector('.tabs.admg [data-v="ins"]'); return !!b && /Inscripciones/.test(b.textContent) && b.querySelector('.admn') && b.querySelector('.admn').textContent === '1' && !b.querySelector('.admn').dataset.z }));
    await p.evaluate(() => { at = 'ins'; render() }); await p.waitForTimeout(400);
    check('Cada inscripción es una tarjeta con bloques y solo las imágenes válidas', await p.evaluate(() => { const d = document.querySelector('.insk[data-insk="anX"]'); const t = d.textContent; const H = [...d.querySelectorAll('.insb2 h4')].map(h => h.textContent).join('|');
      return /Marta Gómez/.test(t) && /marta@correo\.co/.test(t) && /Sábado: 8:00/.test(t) && /Abre hasta las 1:00/.test(t) && /Efectivo, Nequi/.test(t) && d.querySelectorAll('.insimg img').length === 2 && !d.innerHTML.includes('javascript:') && H === 'Contacto|El negocio|Dirección|Horario|Domicilios y pagos|Redes sociales|Logo y fotos' && /Nueva/.test(d.querySelector('.insk-e').textContent) }));
    check('La ya creada va en «Tiendas creadas», con «Tienda creada» y «Eliminar tarjeta»', await p.evaluate(() => { const g = [...document.querySelectorAll('.insg')].find(x => /Tiendas creadas \(1\)/.test(x.querySelector('h3').textContent)), k = g && g.querySelector('.insk[data-insk="anY"]'); return !!k && /Tienda creada/.test(k.querySelector('.insk-e').textContent) && /Eliminar tarjeta/.test(k.querySelector('[data-insc="borrar"]').textContent) && !k.querySelector('[data-insc="crear"]') }));
    await p.evaluate(() => document.querySelector('.insk[data-insk="anY"] [data-insc="borrar"]').click()); await p.waitForTimeout(300);
    check('«Eliminar tarjeta» avisa que la tienda no se borra y quita la tarjeta', await p.evaluate(async () => { const ok = /La tienda no se borra/.test(document.getElementById('cfm-t').textContent); document.getElementById('cfm-ok').click(); await new Promise(r => setTimeout(r, 500)); return ok && !window.__fake.docs['inscripciones/anY'] && !document.querySelector('.insk[data-insk="anY"]') }));
    await p.evaluate(() => { window.__cuentas = []; window.authB = async () => ({ languageCode: '', createUserWithEmailAndPassword: async (e, pw) => { window.__cuentas.push([e, pw]); return { user: { uid: 'NU1', updateProfile: async o => { window.__perfil = o }, sendEmailVerification: async () => { window.__verif = 1 } } } }, signOut: async () => { window.__salio = 1 } });
      window.r2up = async d => 'https://pub-419ea53b95de40199910716cc66fd035.r2.dev/u/adm/1-abcdef12.webp';
      document.querySelector('[data-insc="crear"][data-id="anX"]').click() }); await p.waitForTimeout(400);
    check('«Crear tienda y cuenta» abre la ventana con una clave y la categoría y la subcategoría sin elegir', await p.evaluate(() => /Crear tienda y cuenta/.test(document.querySelector('#ov h2').textContent) && document.getElementById('ic-grp').value === '' && document.getElementById('ic-sub').disabled && /^[A-Z][a-z]{3}-[A-Z][a-z]{3}-\d{4}$/.test(document.getElementById('ic-pw').value)));
    await p.evaluate(() => document.querySelector('[data-insc="hacer"]').click()); await p.waitForTimeout(200);
    check('Sin elegir la categoría no crea nada y lo dice', await p.evaluate(() => /Elige la categoría/.test(document.getElementById('err').textContent) && !window.__cuentas.length));
    check('Al elegir la categoría, la subcategoría trae solo las de esa categoría', await p.evaluate(() => { const g = document.getElementById('ic-grp'); g.value = 'Comidas'; g.dispatchEvent(new Event('change', { bubbles: true }));
      const s = document.getElementById('ic-sub'), o = [...s.options].map(x => x.value).filter(Boolean); return !s.disabled && o.includes('Panaderías y pastelerías') && o.includes('Restaurantes') && !o.includes('Droguerías') }));
    await p.evaluate(() => document.querySelector('[data-insc="hacer"]').click()); await p.waitForTimeout(200);
    check('Sin elegir la subcategoría tampoco crea nada', await p.evaluate(() => /Elige la subcategoría/.test(document.getElementById('err').textContent) && !window.__cuentas.length));
    await p.evaluate(() => { const s = document.getElementById('ic-sub'); s.value = 'Panaderías y pastelerías'; s.dispatchEvent(new Event('change', { bubbles: true })) });
    const pw = await p.evaluate(() => document.getElementById('ic-pw').value);
    await p.evaluate(() => document.querySelector('[data-insc="hacer"]').click()); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => ({ s: window.__fake.docs['stores/bNU1'], i: window.__fake.docs['inscripciones/anX'], c: window.__cuentas, perfil: window.__perfil, verif: window.__verif, salio: window.__salio, k: sha256('mail:marta@correo.co'), h: document.querySelector('#ov h2').textContent, wa: (document.querySelector('#ov a[href^="https://wa.me/"]') || {}).href || '', adm: firebase.auth().currentUser && firebase.auth().currentUser.uid }));
    check('Crea la cuenta con el correo y la clave, su perfil y el correo para confirmar, sin tocar la sesión del administrador', r.c.length === 1 && r.c[0][0] === 'marta@correo.co' && r.c[0][1] === pw && /"n":"Marta Gómez"/.test(r.perfil.displayName) && /"w":"3001234567"/.test(r.perfil.displayName) && r.verif === 1 && r.salio === 1 && r.adm === ADMIN_UID, JSON.stringify({ c: r.c, adm: r.adm }));
    check('Crea la tienda «b»+uid a nombre de la cuenta nueva', !!r.s && r.s.ownerUid === 'NU1' && r.s.ownerKey === r.k && r.s.name === 'Panadería La Espiga' && r.s.cat === 'Panaderías y pastelerías' && r.s.owner === 'Marta Gómez', JSON.stringify(r.s));
    check('La tienda lleva horario, festivos, domicilio, pagos, redes, logo y fotos en R2', !!r.s && r.s.hrs['5'] === '08:00-12:00,14:00-18:00' && r.s.days.join() === '0,5' && r.s.hol === 'hasta' && r.s.holC === '13:00' && r.s.delivery === 'Sí, hago domicilios' && r.s.dfee === 'paid' && r.s.dcost === '3500' && r.s.pays.join() === 'cash,nequi' && /instagram\.com\/laespiga/.test(r.s.social.ig) && /^https:\/\/pub-/.test(r.s.logo) && r.s.gal.length === 1 && r.s.zone === 'Centro' && r.s.ref === 'Frente al parque' && r.s.wa.replace(/\D/g, '').endsWith('3001234567'));
    check('La inscripción queda «creada», con la tienda y sin las imágenes', !!r.i && r.i.estado === 'creada' && r.i.sid === 'bNU1' && r.i.cuenta === 'NU1' && r.i.logo === '' && r.i.fotos.length === 0);
    check('Queda el mensaje de WhatsApp con el correo y la clave', /Tienda creada/.test(r.h) && r.wa.startsWith('https://wa.me/573001234567') && decodeURIComponent(r.wa).includes(pw) && decodeURIComponent(r.wa).includes('marta@correo.co'));
    // correo que ya tiene cuenta: la tienda queda a nombre de esa cuenta (por el correo), sin clave nueva
    await p.evaluate(() => { closeModal(1); window.__fake.docs['inscripciones/anZ'] = { ...window.__fake.docs['inscripciones/anX'], uid: 'anZ', estado: 'nueva', correo: 'ya@x.co', negocio: 'Otra', logo: '', fotos: [] }; window.__fake.notify('inscripciones/anZ');
      window.authB = async () => ({ createUserWithEmailAndPassword: async () => { throw { code: 'auth/email-already-in-use' } }, signOut: async () => {} }) }); await p.waitForTimeout(400);
    await p.evaluate(() => { at = 'ins'; render(); document.querySelector('[data-insc="crear"][data-id="anZ"]').click() }); await p.waitForTimeout(300);
    await p.evaluate(() => { const g = document.getElementById('ic-grp'); g.value = 'Salud'; g.dispatchEvent(new Event('change', { bubbles: true })); const s = document.getElementById('ic-sub'); s.value = 'Droguerías'; s.dispatchEvent(new Event('change', { bubbles: true })) });
    await p.evaluate(() => document.querySelector('[data-insc="hacer"]').click()); await p.waitForTimeout(400);
    check('Correo con cuenta: pregunta antes de crear la tienda', await p.evaluate(() => !!document.getElementById('cfm-ok') && /Ya existe una cuenta/.test(document.getElementById('cfm-t').textContent)));
    await p.evaluate(() => document.getElementById('cfm-ok').click()); await p.waitForTimeout(1200);
    const z = await p.evaluate(() => { const id = Object.keys(window.__fake.docs).find(k => k.startsWith('stores/') && window.__fake.docs[k].insc === 'anZ'); return { s: id && window.__fake.docs[id], id, k: sha256('mail:ya@x.co'), wa: (document.querySelector('#ov a[href^="https://wa.me/"]') || {}).href || '' } });
    check('… y la crea con el ownerKey de ese correo, sin ownerUid ni clave, en la subcategoría elegida', !!z.s && z.s.cat === 'Droguerías' && z.s.ownerKey === z.k && !z.s.ownerUid && /^stores\/s/.test(z.id) && /Olvid/.test(decodeURIComponent(z.wa)) && !/Clave:/.test(decodeURIComponent(z.wa)));
    sinErrores(p, 'Inscripciones en el panel'); await p.cerrar();
  },
  async festivos() { // v492: festivos de Colombia, el campo en el formulario de la tienda, la ficha y el letrero
    const p = await abrir({ seed: { 'stores/f1': { id: 'f1', name: 'Droguería', cat: 'Droguerías', wa: '3112223344', ownerKey: 'kZ', desc: 'Medicamentos', hrs: { 0: '08:00-20:00', 1: '08:00-20:00', 2: '08:00-20:00', 3: '08:00-20:00', 4: '08:00-20:00', 5: '08:00-20:00', 6: '08:00-20:00' }, days: [0, 1, 2, 3, 4, 5, 6], hol: 'hasta', holC: '14:00', _o: 1 } } });
    check('Festivos de Colombia 2026: Reyes el lunes 12 de enero, Viernes Santo, 20 de julio, Inmaculada; no el 6 de enero', await p.evaluate(() => qhFestivo(new Date(2026, 0, 12)) && !qhFestivo(new Date(2026, 0, 6)) && qhFestivo(new Date(2026, 3, 3)) && qhFestivo(new Date(2026, 3, 2)) && qhFestivo(new Date(2026, 6, 20)) && qhFestivo(new Date(2026, 11, 8)) && qhFestivo(new Date(2026, 5, 8)) && !qhFestivo(new Date(2026, 3, 5))));
    check('2027: San José pasa al lunes 22 de marzo y la Ascensión al lunes 10 de mayo', await p.evaluate(() => qhFestivo(new Date(2027, 2, 22)) && !qhFestivo(new Date(2027, 2, 19)) && qhFestivo(new Date(2027, 4, 10))));
    await p.evaluate(() => { closeModal(1); cur = 'f1'; view = 'store'; render() }); await p.waitForTimeout(400);
    check('La ficha de la tienda muestra «Festivos: Abre hasta las 2:00 p. m.»', await p.evaluate(() => /Festivos/.test(document.body.textContent) && /Abre hasta las 2:00/.test(document.body.textContent)));
    check('Un festivo, antes de las 2: «Abierto hasta las 2:00 p. m. (festivo)»; después: cerrado', await p.evaluate(() => { const s = S.stores.find(x => x.id === 'f1'), f = window.qhFestivo, D = window.Date; window.qhFestivo = () => true;
      const at = h => { window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else { super(2026, 0, 12, h, 0) } } }; const t = openBadge(s); window.Date = D; return t };
      const a = at(10), b = at(15), c = (s.hol = 'no', at(10)); s.hol = 'hasta'; window.qhFestivo = f; return /Abierto hasta las 2:00/.test(a) && /Cerrado ahora \(festivo\)/.test(b) && /Cerrado hoy \(festivo\)/.test(c) }));
    check('Un día que no es festivo: el letrero de siempre', await p.evaluate(() => { const f = window.qhFestivo; window.qhFestivo = () => false; const t = openBadge(S.stores.find(x => x.id === 'f1')); window.qhFestivo = f; return !/festivo/.test(t) }));
    await conCuenta(p); await p.evaluate(() => { closeModal(1); window.qhTiendaPropia = true; shopForm() }); await p.waitForTimeout(400);
    check('«Crea tu tienda» pregunta por los festivos en el paso del horario', await p.evaluate(() => { if (window.qhPasos) qhPasos.ver('#x-hol'); const a = document.getElementById('x-hol'), w = document.getElementById('x-holc-w'); if (!a || !w || !w.hidden) return false; a.value = 'hasta'; a.dispatchEvent(new Event('change', { bubbles: true })); return !w.hidden && a.offsetParent !== null && /Horario/.test((document.querySelector('.wzt,.wz h3') || {}).textContent || 'Horario') }));
    check('… y lo guarda con el horario (festRead en readHours)', await p.evaluate(() => { document.getElementById('x-holc').value = '12:30'; const h = readHours(); return h.hol === 'hasta' && h.holC === '12:30' }));
    sinErrores(p, 'Festivos'); await p.cerrar();
  },
  async crearTiendaInscripcion() { // v494: todo lo que abría «Crea tu tienda» lleva a la inscripción; el administrador sigue igual
    let p = await abrir();
    const fue = () => p.evaluate(() => { const v = window.__fue; window.__fue = ''; return v || '' });
    await p.evaluate(() => { closeModal(1); window.__qhIrInscribir = u => { window.__fue = u } });
    await p.evaluate(() => { pubWin && pubWin() }).catch(() => {}); await p.waitForTimeout(300);
    const hay = await p.evaluate(() => !!document.querySelector('#ov [data-act="newShop"]'));
    if (hay) { await p.evaluate(() => document.querySelector('#ov [data-act="newShop"]').click()); await p.waitForTimeout(200) }
    else await p.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'newShop'; document.body.appendChild(b); b.click() });
    check('Sin cuenta, «Mi negocio o tienda» lleva a la inscripción sin pedir registro', (await fue()) === 'inscribir' && !(await p.evaluate(() => /Registrarme/.test((document.querySelector('#ov h2') || {}).textContent || ''))));
    await conCuenta(p);
    await p.evaluate(() => { closeModal(1); shopForm() }); await p.waitForTimeout(200);
    check('Con cuenta, «Crea tu tienda» (Mis tiendas, roles) lleva a la inscripción y no abre el formulario', (await fue()) === 'inscribir' && !(await p.evaluate(() => !!document.getElementById('f-name'))));
    await p.evaluate(() => { pubSpecial('food') }); await p.waitForTimeout(200);
    check('Restaurantes y peluquerías también van a la inscripción', (await fue()) === 'inscribir');
    await p.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'pub'; b.dataset.v = 'shop'; document.body.appendChild(b); b.click() }); await p.waitForTimeout(200);
    check('El botón de publicar negocio (pub/shop) va directo a la inscripción', (await fue()) === 'inscribir');
    sinErrores(p, 'Crear tienda → inscripción'); await p.cerrar();
    p = await abrir({ admin: true });
    await p.evaluate(() => { closeModal(1); window.__qhIrInscribir = u => { window.__fue = u }; shopForm() }); await p.waitForTimeout(500);
    check('El administrador sigue abriendo «Crea tu tienda»', await p.evaluate(() => !!document.getElementById('f-name') && !window.__fue));
    sinErrores(p, 'Crear tienda (administrador)'); await p.cerrar();
  },
  async sedes() { // v495: otras sedes del negocio en «Crea tu tienda» y «Editar tienda», y en la ficha de la tienda
    const S1 = { n: 'Sede Norte', zone: 'La Libertad', addr: 'Carrera 10 # 4-15', ref: 'Al lado de la iglesia', tel: '3157654321' };
    const seed = { 'stores/s1': { id: 's1', name: 'Panadería La Espiga', cat: 'Otros', wa: '3112223344', zone: 'Centro', addr: 'Calle 5 # 8-20', ownerKey: 'kA', ownerUid: 'uA', products: [], sedes: [S1], _o: 1 },
      'stores/s2': { id: 's2', name: 'Droguería Sola', cat: 'Otros', wa: '3112223355', zone: 'Centro', addr: 'Calle 6 # 1-2', ownerKey: 'kB', ownerUid: 'uB', products: [], _o: 2 } };
    let p = await abrir({ admin: true, seed });
    await p.evaluate(() => { closeModal(1); cur = 's1'; view = 'store'; render() }); await p.waitForTimeout(500);
    const f = await p.evaluate(() => { const r = [...document.querySelectorAll('.sinfo .si-r')].map(x => x.textContent.replace(/\s+/g, ' ').trim()), a = document.querySelector('.sinfo a.v495tel'); return { r, tel: a && a.getAttribute('href') } });
    check('La ficha dice «Sede principal» y muestra la otra sede con su dirección, barrio, referencia y teléfono', f.r.some(x => /^Sede principal ?Calle 5 # 8-20/.test(x)) && f.r.some(x => /^Sede Norte ?Carrera 10 # 4-15 ?Barrio La Libertad ?Al lado de la iglesia ?Tel\. 315 765 4321/.test(x)) && f.tel === 'tel:+573157654321', JSON.stringify(f));
    await p.evaluate(() => { cur = 's2'; render() }); await p.waitForTimeout(300);
    check('Una tienda sin sedes sigue diciendo «Ubicación»', await p.evaluate(() => /Ubicación/.test(document.querySelector('.sinfo').textContent) && !/Sede principal/.test(document.querySelector('.sinfo').textContent)));
    await p.evaluate(() => { cur = 's1'; editShop() }); await p.waitForTimeout(500);
    check('«Editar tienda»: «Otras sedes» va en la pestaña Ubicación, debajo de la referencia, con la sede guardada', await p.evaluate(() => { const w = document.getElementById('x-sedes'); if (!w) return false; if (window.qhPasos) qhPasos.ver('#x-sedes');
      const tab = document.querySelector('.wztab [aria-selected="true"]'); return w.previousElementSibling && w.previousElementSibling.id === 'x-ref' && (!tab || /Ubicación/.test(tab.textContent)) && w.offsetParent !== null && w.querySelectorAll('.v495s').length === 1 && document.getElementById('x-sd0-n').value === 'Sede Norte' && document.getElementById('x-sd0-zs').value === 'La Libertad' }));
    await p.evaluate(() => { document.querySelector('[data-v495="agregar"]').click() }); await p.waitForTimeout(100);
    check('«+ Agregar otra sede» agrega «Sede 3» con la lista de barrios', await p.evaluate(() => { const f = document.querySelectorAll('.v495s')[1]; return !!f && f.querySelector('legend').textContent === 'Sede 3' && f.querySelectorAll('select option').length > 5 && [...f.querySelectorAll('select option')].some(o => o.value === '@otro') }));
    await p.evaluate(() => { document.getElementById('x-sd1-n').value = 'Local 3'; document.querySelector('[data-act="saveEditShop"]').click() }); await p.waitForTimeout(300);
    check('Una sede sin dirección ni barrio no deja guardar y lo dice', await p.evaluate(() => /Sede 3: escribe la dirección/.test(document.getElementById('err').textContent) && !!document.getElementById('x-sedes') && S.stores.find(x => x.id === 's1').sedes.length === 1));
    await p.evaluate(() => { const zs = document.getElementById('x-sd1-zs'); zs.value = '@otro'; zs.dispatchEvent(new Event('change', { bubbles: true })); document.getElementById('x-sd1-z').value = 'Vereda La Fría'; document.getElementById('x-sd1-a').value = 'Kilómetro 3'; document.getElementById('x-sd1-t').value = '316 00'; document.querySelector('[data-act="saveEditShop"]').click() }); await p.waitForTimeout(300);
    check('Un número de la sede incompleto no deja guardar', await p.evaluate(() => /Sede 3: el número de contacto está incompleto/.test(document.getElementById('err').textContent)));
    await p.evaluate(() => { document.getElementById('x-sd1-t').value = '+57 316 000 1122'; document.querySelector('[data-act="saveEditShop"]').click() }); await p.waitForTimeout(900);
    const g = await p.evaluate(async () => ({ m: S.stores.find(x => x.id === 's1').sedes, d: (await firebase.firestore().collection('stores').doc('s1').get()).data().sedes }));
    check('Guarda las dos sedes (con «Otro lugar» y el número sin +57), también en la base de datos', g.m.length === 2 && g.m[1].n === 'Local 3' && g.m[1].zone === 'Vereda La Fría' && g.m[1].addr === 'Kilómetro 3' && g.m[1].tel === '3160001122' && g.m[0].n === 'Sede Norte' && JSON.stringify(g.d) === JSON.stringify(g.m), JSON.stringify(g));
    await p.evaluate(() => { closeModal(1); editShop() }); await p.waitForTimeout(400);
    await p.evaluate(() => { document.querySelector('.v495s [data-v495="quitar"]').click() }); await p.waitForTimeout(100);
    check('«Quitar» borra la sede y las demás se vuelven a numerar', await p.evaluate(() => document.querySelectorAll('.v495s').length === 1 && document.querySelector('.v495s legend').textContent === 'Sede 2' && document.querySelector('.v495s [data-v495k="n"]').value === 'Local 3'));
    await p.evaluate(() => { for (let i = 0; i < 6; i++) { const a = document.querySelector('[data-v495="agregar"]'); if (!a.hidden) a.click() } }); await p.waitForTimeout(100);
    check('Hasta 5 sedes además de la principal: después el botón se oculta', await p.evaluate(() => document.querySelectorAll('.v495s').length === 5 && document.querySelector('[data-v495="agregar"]').hidden));
    await p.evaluate(() => { document.querySelector('[data-act="saveEditShop"]').click() }); await p.waitForTimeout(800);
    check('Las sedes vacías no se guardan', await p.evaluate(() => { const l = S.stores.find(x => x.id === 's1').sedes; return l.length === 1 && l[0].n === 'Local 3' }));
    sinErrores(p, 'Sedes (editar)'); await p.cerrar();
    p = await abrir(); await conCuenta(p);
    await p.evaluate(() => { closeModal(1); window.qhTiendaPropia = true; shopForm() }); await p.waitForTimeout(400);
    check('«Crea tu tienda»: «Otras sedes» está en el paso Ubicación', await p.evaluate(() => { if (!window.qhPasos || !qhPasos.ver('#x-sedes')) return false; return /Ubicación/.test(document.querySelector('.wzt').textContent) && document.getElementById('x-sedes').offsetParent !== null }));
    check('… y readHours las entrega para guardarlas con la tienda', await p.evaluate(() => { document.querySelector('[data-v495="agregar"]').click(); document.getElementById('x-sd0-a').value = 'Calle 1 # 2-3'; document.getElementById('x-sd0-t').value = '300 111 2233'; const h = readHours(); return h.sedes.length === 1 && h.sedes[0].addr === 'Calle 1 # 2-3' && h.sedes[0].tel === '3001112233' }));
    sinErrores(p, 'Sedes (crear)'); await p.cerrar();
  },
  async sedesInscripcion() { // v495: las sedes en la inscripción (inscribir.html) y en el panel del administrador, hasta la tienda creada
    const abrirIns = async ({ seed = {} } = {}) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs\//, r => r.fulfill({ body: /app-compat/.test(r.request().url()) ? FB : '', contentType: 'application/javascript' }));
      await ctx.route(/workers\.dev|googleapis|google\.com|fonts\./, r => r.fulfill({ status: 500, body: '' }));
      await ctx.addInitScript(([s]) => { window.__seed = s; window.__authUser = { uid: 'anon', isAnonymous: true } }, [seed]);
      const p = await ctx.newPage(); p.errores = []; p.on('pageerror', e => p.errores.push(e.message));
      await p.goto(base + '/inscribir.html'); await p.waitForTimeout(1200); p.cerrar = () => ctx.close(); return p };
    let p = await abrirIns({ seed: { 'meta/site': { zonas: { urb: ['Centro', 'El Prado'], rur: ['Bolo Azul'] } } } });
    const llena = () => p.evaluate(() => { const v = (id, x) => { const e = document.getElementById(id); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })) };
      v('nombre', 'Marta Gómez'); v('correo', 'marta@correo.co'); v('correo2', 'marta@correo.co'); v('negocio', 'Panadería La Espiga'); v('desc', 'Pan caliente y tortas'); v('tel', '300 123 4567'); document.getElementById('acepta').checked = true });
    await llena();
    check('«Otras sedes» está en la sección Dirección, con «Agregar otra sede»', await p.evaluate(() => { const w = document.getElementById('sedes-w'); return !!w && !!w.closest('section').querySelector('#dir') && /Agregar otra sede/.test(document.getElementById('sede-b').textContent) && !document.querySelector('[data-sede]') }));
    await p.evaluate(() => { document.getElementById('enviar').click() }); await p.waitForTimeout(600);
    check('Sin sedes, la inscripción no lleva el campo «sedes» (sirve con las reglas v54)', await p.evaluate(() => { const d = window.__fake.docs['inscripciones/anon']; return !!d && !('sedes' in d) }));
    await p.evaluate(() => { document.getElementById('corregir').click() }); await p.waitForTimeout(200);
    await p.evaluate(() => { document.getElementById('sede-b').click(); document.getElementById('sede-b').click() }); await p.waitForTimeout(100);
    check('Agrega dos sedes («Sede 2», «Sede 3») con la lista de barrios de la página', await p.evaluate(() => { const f = document.querySelectorAll('[data-sede]'); return f.length === 2 && f[1].querySelector('legend').textContent === 'Sede 3' && [...f[0].querySelectorAll('select option')].map(o => o.textContent).join('|') === 'Elige el barrio o corregimiento|Centro|El Prado|Bolo Azul|Otro lugar' }));
    await p.evaluate(() => { const f = document.querySelectorAll('[data-sede]'); f[0].querySelector('[data-k="n"]').value = 'Sede Norte'; f[0].querySelector('[data-zs]').value = 'El Prado'; f[0].querySelector('[data-k="addr"]').value = 'Carrera 10 # 4-15'; f[0].querySelector('[data-k="tel"]').value = '315 765 4321';
      f[1].querySelector('[data-k="n"]').value = 'Local 3'; document.getElementById('enviar').click() }); await p.waitForTimeout(400);
    check('Una sede sin dirección ni barrio: lo dice y no envía', await p.evaluate(() => /Sede 3: escribe la dirección/.test(document.getElementById('sedes-e').textContent) && document.querySelectorAll('[data-sede]')[1].querySelector('[data-k="addr"]').getAttribute('aria-invalid') === 'true' && !('sedes' in window.__fake.docs['inscripciones/anon'])));
    await p.evaluate(() => { const f = document.querySelectorAll('[data-sede]')[1]; f.querySelector('[data-zs]').value = '__otro'; f.querySelector('[data-zs]').dispatchEvent(new Event('change', { bubbles: true })); f.querySelector('[data-k="zone"]').value = 'Vereda La Fría'; f.querySelector('[data-k="addr"]').value = 'Kilómetro 3'; document.getElementById('enviar').click() }); await p.waitForTimeout(700);
    const d = await p.evaluate(() => window.__fake.docs['inscripciones/anon']);
    check('Envía las dos sedes como texto, con «Otro lugar»', !!d && typeof d.sedes === 'string' && JSON.stringify(JSON.parse(d.sedes)) === JSON.stringify([{ n: 'Sede Norte', zone: 'El Prado', addr: 'Carrera 10 # 4-15', ref: '', tel: '315 765 4321' }, { n: 'Local 3', zone: 'Vereda La Fría', addr: 'Kilómetro 3', ref: '', tel: '' }]), d && d.sedes);
    await p.evaluate(() => { document.getElementById('corregir').click() }); await p.waitForTimeout(200);
    check('Al corregir salen las sedes que envió', await p.evaluate(() => { const f = document.querySelectorAll('[data-sede]'); return f.length === 2 && f[0].querySelector('[data-zs]').value === 'El Prado' && f[1].querySelector('[data-zs]').value === '__otro' && !f[1].querySelector('[data-k="zone"]').hidden && f[1].querySelector('[data-k="zone"]').value === 'Vereda La Fría' }));
    if (p.errores.length) check('Inscripción con sedes: sin errores', false, p.errores.join(' | '));
    await p.cerrar();
    // el administrador las ve en la tarjeta y pasan a la tienda
    const img = 'data:image/webp;base64,UklGRhYAAABXRUJQVlA4TAoAAAAvAAAAAAfQ//73';
    const ins = { uid: 'anX', ts: 1, act: 2, estado: 'nueva', acepta: 1, nombre: 'Marta Gómez', correo: 'marta@correo.co', tel: '300 123 4567', negocio: 'Panadería La Espiga', desc: 'Pan caliente y tortas', zona: 'Centro', dir: 'Calle 5 # 8-20', logo: img, fotos: [],
      sedes: JSON.stringify([{ n: 'Sede Norte', zone: 'El Prado', addr: 'Carrera 10 # 4-15', ref: '', tel: '315 765 4321' }, { n: '<b>x</b>', zone: '', addr: '', ref: '', tel: '' }, 'raro']) };
    p = await abrir({ admin: true, seed: { 'inscripciones/anX': ins } });
    await p.evaluate(() => { closeModal(1); view = 'admin'; at = 'ins'; render() }); await p.waitForTimeout(600);
    check('La tarjeta de la inscripción muestra cada sede en su bloque (y descarta lo que no sirve)', await p.evaluate(() => { const d = document.querySelector('.insk[data-insk="anX"]'), H = [...d.querySelectorAll('.insb2 h4')].map(h => h.textContent).join('|'); return H === 'Contacto|El negocio|Dirección|Sede Norte|Logo y fotos' && /Carrera 10 # 4-15/.test(d.textContent) && /315 ?765 ?4321/.test(d.textContent) && !d.innerHTML.includes('<b>x</b>') }));
    await p.evaluate(() => { window.__cuentas = []; window.authB = async () => ({ languageCode: '', createUserWithEmailAndPassword: async (e, pw) => { window.__cuentas.push([e, pw]); return { user: { uid: 'NU1', updateProfile: async () => {}, sendEmailVerification: async () => {} } } }, signOut: async () => {} });
      window.r2up = async () => 'https://pub-419ea53b95de40199910716cc66fd035.r2.dev/u/adm/1-abcdef12.webp'; document.querySelector('[data-insc="crear"][data-id="anX"]').click() }); await p.waitForTimeout(400);
    await p.evaluate(() => { const g = document.getElementById('ic-grp'); g.value = 'Comidas'; g.dispatchEvent(new Event('change', { bubbles: true })); const s = document.getElementById('ic-sub'); s.value = 'Panaderías y pastelerías'; s.dispatchEvent(new Event('change', { bubbles: true })); document.querySelector('[data-insc="hacer"]').click() }); await p.waitForTimeout(1500);
    const s = await p.evaluate(() => window.__fake.docs['stores/bNU1']);
    check('«Crear tienda y cuenta» pasa las sedes a la tienda', !!s && Array.isArray(s.sedes) && s.sedes.length === 1 && s.sedes[0].n === 'Sede Norte' && s.sedes[0].tel === '3157654321' && s.addr === 'Calle 5 # 8-20', JSON.stringify(s && s.sedes));
    sinErrores(p, 'Sedes en el panel'); await p.cerrar();
  },
  async inmueblePisoParqueadero() { // v496: arriendo y venta: «Sin parqueadero» y el piso donde queda el inmueble
    const ts = Date.now() - 864e5;
    const seed = { 'ads/a1': { id: 'a1', type: 'arr', title: 'Apartamento de 2 habitaciones', price: 600000, zone: 'Centro', desc: '', imgs: [], owner: 'Marta', wa: '3001234567', ownerKey: 'kB', ownerUid: 'uB', ts, _o: 1, f: { ptype: 'Apartamento', park: 1, parkT: 'Moto' } } };
    const p = await abrir({ admin: true, seed });
    const F = await p.evaluate(() => ['arr', 'casa'].map(t => { const F = ADT[t].F, k = F.map(x => x.k); return { t, iT: k.indexOf('parkT'), iP: k.indexOf('park'), iS: k.indexOf('piso'), iF: k.indexOf('floors'), o: F.find(x => x.k === 'parkT').o.join('|'), l: F.find(x => x.k === 'parkT').l, po: (F.find(x => x.k === 'piso') || { o: [] }).o } }));
    check('«Parqueadero» va antes de la cantidad y tiene primero «Sin parqueadero» (arriendo y venta)', F.every(x => x.iT >= 0 && x.iT === x.iP - 1 && x.o === 'Sin parqueadero|Carro|Moto|Carro y moto' && x.l === 'Parqueadero'), JSON.stringify(F));
    check('«Piso donde queda el inmueble»: de sótano a más arriba del piso 10; en arriendo después de los parqueaderos, en venta después del número de pisos', F[0].iS === F[0].iP + 1 && F[1].iS === F[1].iF + 1 && F[0].po[0] === 'Sótano o semisótano' && F[0].po[1] === 'Primer piso' && F[0].po[2] === 'Segundo piso' && F[0].po.length === 12, JSON.stringify(F));
    await p.evaluate(() => { closeModal(1); editAd ? editAd('a1') : null }).catch(() => {});
    if (!(await p.evaluate(() => !!document.getElementById('af-parkT')))) await p.evaluate(() => { closeModal(1); adForm('arr', S.ads.find(x => x.id === 'a1')) });
    await p.waitForTimeout(400);
    check('El anuncio de antes abre con «Moto» y la cantidad a la vista', await p.evaluate(() => document.getElementById('af-parkT').value === 'Moto' && !document.getElementById('af-park').closest('.fw').hidden));
    const sel = (id, v) => p.evaluate(([id, v]) => { const s = document.getElementById(id); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })) }, [id, v]);
    await sel('af-parkT', 'Sin parqueadero'); await p.waitForTimeout(100);
    check('Con «Sin parqueadero» se oculta la cantidad', await p.evaluate(() => document.getElementById('af-park').closest('.fw').hidden));
    await sel('af-ptype', 'Lote'); await p.waitForTimeout(100);
    check('En un lote no se pregunta el piso', await p.evaluate(() => document.getElementById('af-piso').closest('.fw').hidden));
    await sel('af-ptype', 'Apartamento'); await sel('af-piso', 'Segundo piso'); await p.waitForTimeout(100);
    check('En un apartamento sí, con la lista de pisos', await p.evaluate(() => !document.getElementById('af-piso').closest('.fw').hidden && document.getElementById('af-piso').value === 'Segundo piso'));
    await p.evaluate(() => document.querySelector('#ov [data-act="saveAd"]').click()); await p.waitForTimeout(800);
    const d = await p.evaluate(async () => (await firebase.firestore().collection('ads').doc('a1').get()).data().f);
    check('Guarda «Sin parqueadero», borra la cantidad y guarda el piso', d.parkT === 'Sin parqueadero' && d.park === '' && d.piso === 'Segundo piso', JSON.stringify(d));
    await p.evaluate(() => { closeModal(1); curAd = 'a1'; view = 'ad'; render() }); await p.waitForTimeout(400);
    const t = await p.evaluate(() => document.querySelector('.adview .spec').innerText.replace(/\s+/g, ' '));
    check('El anuncio muestra «Parqueadero: Sin parqueadero» y «Piso donde queda el inmueble: Segundo piso»', /Parqueadero Sin parqueadero/.test(t) && /Piso donde queda el inmueble Segundo piso/.test(t) && !/Parqueaderos \(cantidad\)/.test(t), t);
    sinErrores(p, 'Piso y parqueadero'); await p.cerrar();
  },
  async alquilerHorasNoche() { // v497: alquileres: bloques de horas que pone el dueño (desde 4 horas…) y servicio nocturno con su horario
    const now = Date.now();
    const seed = { 'plans/kA': { k: 'kA', name: 'Ana', email: 'ana@x.co', plan: 'free' },
      'stores/al': { id: 'al', name: 'Alquileres Ana', cat: 'Alquiler de artículos', wa: '3001234567', ownerKey: 'kA', ownerUid: 'uA', pexp: now + 30 * 864e5, products: [], _o: 1 },
      'products/al__s1': { id: 's1', sid: 'al', name: 'Sonido para fiestas', price: 120000, imgs: [], ownerKey: 'kA', ownerUid: 'uA', _o: 1, pu: 'h4', pt: { h4: 120000, h8: 200000, noche: 250000 }, pn: { de: '20:00', a: '06:00' } } };
    const p = await abrir({ admin: true, seed });
    await p.evaluate(() => { closeModal(1); view = 'store'; cur = 'al'; render() }); await p.waitForTimeout(600);
    const c = () => p.evaluate(() => { const x = document.querySelector('#app .prod'), s = x.querySelector('select[data-v491u]'); return { precio: x.querySelector('.price').textContent.replace(/\s+/g, ' ').trim(), ops: s ? [...s.options].map(o => o.textContent) : [], lab: x.querySelector('input[data-v491n]').closest('label').querySelector('span').textContent, total: x.querySelector('.v491t').textContent, nl: (x.querySelector('.v497nl') || {}).textContent } });
    const a = await c();
    check('El cliente ve «Por 4 horas», «Por 8 horas» y «Servicio nocturno (de 8:00 p. m. a 6:00 a. m.)», sin «Por hora»', a.ops.length === 3 && /^Por 4 horas · \$\s?120\.000$/.test(a.ops[0]) && /^Por 8 horas/.test(a.ops[1]) && /^Servicio nocturno \(de 8:00 p\. m\. a 6:00 a\. m\.\) · \$\s?250\.000$/.test(a.ops[2]) && /120\.000 \/ 4 horas/.test(a.precio), JSON.stringify(a));
    check('Pregunta cuántos bloques de 4 horas y muestra el horario de la noche', a.lab === '¿Cuántos bloques de 4 horas?' && /Total: \$\s?120\.000 \(1 bloque de 4 horas\)/.test(a.total) && a.nl === 'Servicio nocturno: de 8:00 p. m. a 6:00 a. m.', JSON.stringify(a));
    await p.evaluate(() => { const s = document.querySelector('#app .prod select[data-v491u]'); s.value = 'noche'; s.dispatchEvent(new Event('change', { bubbles: true })) }); await p.waitForTimeout(300);
    await p.evaluate(() => { const n = document.querySelector('#app .prod input[data-v491n]'); n.value = '2'; n.dispatchEvent(new Event('input', { bubbles: true })) }); await p.waitForTimeout(300);
    const b = await c();
    check('Al elegir el servicio nocturno: «¿Cuántas noches?» y el total de 2 noches', b.lab === '¿Cuántas noches?' && /250\.000 \/ noche/.test(b.precio) && /Total: \$\s?500\.000 \(2 noches\)/.test(b.total), JSON.stringify(b));
    await p.evaluate(() => document.querySelector('#app .prod [data-act="add"]').click()); await p.waitForTimeout(300);
    check('El carrito guarda la noche, con su precio y el nombre «Servicio nocturno»', await p.evaluate(() => { const p = S.stores.find(x => x.id === 'al').products[0]; return S.cart['al|s1|alq:noche|'] === 2 && qhPr(p, 'al|s1|alq:noche|') === 250000 && vTx('al|s1|alq:noche|') === 'Servicio nocturno' }));
    const wa = await p.evaluate(() => { const t = 'Hola Alquileres Ana, vi su tienda en Mi Pradera y quiero pedir:\n• 2 x Sonido para fiestas - Servicio nocturno ($ 500.000)\n• 1 x Sonido para fiestas - Por 8 horas ($ 200.000)\nTotal: $ 700.000'; return decodeURIComponent(qhAlqMsg('https://wa.me/573001234567?text=' + encodeURIComponent(t)).split('?text=')[1]) });
    check('El mensaje de WhatsApp dice las noches con su horario y el bloque de 8 horas', /• Sonido para fiestas: 2 noches \(de 8:00 p\. m\. a 6:00 a\. m\.\) x \$\s?250\.000 = \$ 500\.000/.test(wa) && /• Sonido para fiestas: 1 bloque de 8 horas x \$\s?200\.000 = \$ 200\.000/.test(wa), wa);
    // el formulario del dueño
    await p.evaluate(() => { at = 'usr'; view = 'admin'; render() }); await p.waitForTimeout(500);
    if (!(await p.evaluate(() => !!document.querySelector('[data-admedit="al"]')))) await p.evaluate(() => document.querySelector('#app').insertAdjacentHTML('beforeend', admShops('kA')));
    await p.evaluate(() => document.querySelector('[data-admedit="al"]').click()); await p.waitForTimeout(500);
    await p.evaluate(() => editForm('s1')); await p.waitForTimeout(400);
    check('Al editar salen los bloques de 4 y 8 horas, la noche y su horario', await p.evaluate(() => { const r = [...document.querySelectorAll('[data-v497r]')].map(x => x.querySelector('[data-v497h]').value + ':' + x.querySelector('[data-v497v]').value.replace(/\D/g, '')); return r.join() === '4:120000,8:200000' && /250\.000/.test(document.getElementById('m-pt-noche').value) && document.getElementById('m-pn-de').value === '20:00' && document.getElementById('m-pn-a').value === '06:00' && !document.getElementById('m-pt-dia').value }));
    await p.evaluate(() => { const r = document.querySelectorAll('[data-v497r]'); r[1].querySelector('[data-v497h]').value = '4'; document.querySelector('[data-act="saveEdit"]').click() }); await p.waitForTimeout(300);
    check('Dos bloques con las mismas horas: lo dice y no guarda', await p.evaluate(() => /dos bloques de 4 horas/i.test(document.getElementById('err').textContent) && S.stores.find(x => x.id === 'al').products[0].pt.h8 === 200000));
    await p.evaluate(() => { const r = document.querySelectorAll('[data-v497r]'); r[1].querySelector('[data-v497h]').value = '12'; document.getElementById('m-pn-a').value = '20:00'; document.querySelector('[data-act="saveEdit"]').click() }); await p.waitForTimeout(300);
    check('El servicio nocturno que empieza y termina a la misma hora no se guarda', await p.evaluate(() => /misma/.test(document.getElementById('err').textContent)));
    await p.evaluate(() => { document.getElementById('m-pn-a').value = '05:00'; document.querySelector('[data-v497="agregar"]').click(); const r = document.querySelectorAll('[data-v497r]'); r[2].querySelector('[data-v497h]').value = '1'; r[2].querySelector('[data-v497v]').value = '40.000'; document.getElementById('m-pt-dia').value = '300.000'; document.querySelector('[data-act="saveEdit"]').click() }); await p.waitForTimeout(800);
    const q = await p.evaluate(() => { const q = S.stores.find(x => x.id === 'al').products[0]; return { pt: q.pt, pn: q.pn, pu: q.pu, price: q.price } });
    check('Guarda 4 horas, 12 horas, 1 hora («hora»), el día y la noche de 8 p. m. a 5 a. m.; el precio de siempre es el del día', q.pt.h4 === 120000 && q.pt.h12 === 200000 && !q.pt.h8 && q.pt.hora === 40000 && q.pt.dia === 300000 && q.pt.noche === 250000 && q.pn.de === '20:00' && q.pn.a === '05:00' && q.pu === 'dia' && q.price === 300000, JSON.stringify(q));
    await p.evaluate(() => { closeModal(1); editForm('s1') }); await p.waitForTimeout(400);
    await p.evaluate(() => { document.getElementById('m-pt-noche').value = ''; document.querySelector('[data-act="saveEdit"]').click() }); await p.waitForTimeout(800);
    check('Sin precio por noche se quita el servicio nocturno y su horario', await p.evaluate(() => { const q = S.stores.find(x => x.id === 'al').products[0]; return !q.pt.noche && !q.pn }));
    await p.evaluate(() => { closeModal(1); view = 'store'; cur = 'al'; render() }); await p.waitForTimeout(500);
    const o = await p.evaluate(() => [...document.querySelector('#app .prod select[data-v491u]').options].map(x => x.textContent.split(' · ')[0]));
    check('En la tarjeta quedan en orden: Por hora, Por 4 horas, Por 12 horas, Por día', o.join('|') === 'Por hora|Por 4 horas|Por 12 horas|Por día', o.join('|'));
    sinErrores(p, 'Alquiler por horas y noche'); await p.cerrar();
  },
  async inicioAccesosYBarra() { // v498: accesos del inicio con color y a la vista; v499: barra de acción fija en el anuncio y el producto (celular)
    const now = Date.now();
    const seed = { 'stores/s0': { id: 's0', name: 'Panadería La Espiga', cat: 'Panaderías y pastelerías', wa: '3112223344', zone: 'Centro', ownerKey: 'k0', ownerUid: 'u0', products: [], _o: 1 },
      'products/s0__p1': { id: 'p1', sid: 's0', name: 'Torta de chocolate', price: 45000, imgs: [], ownerKey: 'k0', ownerUid: 'u0', _o: 1 },
      'products/s0__p2': { id: 'p2', sid: 's0', name: 'Pan del día', price: 0, imgs: [], ownerKey: 'k0', ownerUid: 'u0', _o: 2 },
      'products/s0__p3': { id: 'p3', sid: 's0', name: 'Mantecada', price: 3000, imgs: [], ownerKey: 'k0', ownerUid: 'u0', _o: 3, out: true },
      'stores/v0': { id: 'v0', name: 'Arriendos Ana', cat: 'Arriendos', wa: '3112223355', zone: 'Centro', ownerKey: 'k9', ownerUid: 'u9', products: [], _o: 2 },
      'products/v0__q1': { id: 'q1', sid: 'v0', name: 'Casa en el centro', price: 900000, imgs: [], ownerKey: 'k9', ownerUid: 'u9', _o: 1 },
      'ads/a1': { id: 'a1', type: 'arr', title: 'Apartamento de 2 habitaciones', price: 600000, zone: 'Centro', desc: '', imgs: [], owner: 'Marta', wa: '3001234567', ownerKey: 'kB', ownerUid: 'uB', ts: now, _o: 1, f: { ptype: 'Apartamento' } } };
    let p = await abrir({ seed });
    const g = await p.evaluate(() => { const b = document.querySelector('.hubg .hubt'), i = b.querySelector('.hubi'), c = getComputedStyle(i).backgroundColor, h = document.querySelector('.hubg').getBoundingClientRect().top; return { c, h, n: document.querySelectorAll('.hubg .hubt').length } });
    check('v498: los accesos del inicio tienen fondo de color (no gris) y la cuadrícula empieza en la primera pantalla', g.n >= 8 && g.c !== 'rgb(242, 242, 244)' && g.h < 420, JSON.stringify(g));
    await p.evaluate(() => { view = 'prod'; cur = 's0'; curP = 'p1'; render(); scrollTo(0, 0) }); await p.waitForTimeout(500);
    const b = await p.evaluate(() => { const b = document.getElementById('v499b'), n = document.getElementById('bnav'); if (!b) return null; const r = b.getBoundingClientRect(), rn = n.getBoundingClientRect(); return { t: b.textContent.replace(/\s+/g, ' ').trim(), fijo: getComputedStyle(b).position, encima: r.bottom <= rn.top + 1 && r.top > 400, add: !!b.querySelector('[data-act="addP"]:not([disabled])') } });
    check('v499: el producto tiene abajo una barra fija con el precio, «Agregar al carrito» y el corazón, encima de la barra de navegación', !!b && b.fijo === 'fixed' && b.encima && b.add && /\$\s?45\.000/.test(b.t) && /Torta de chocolate/.test(b.t), JSON.stringify(b));
    await p.evaluate(() => document.querySelector('#v499b [data-act="addP"]').click()); await p.waitForTimeout(300);
    check('v499: «Agregar al carrito» de la barra agrega el producto', await p.evaluate(() => Object.keys(S.cart).some(k => k.startsWith('s0|p1')) && Object.values(S.cart).reduce((a, b) => a + b, 0) === 1));
    await p.evaluate(() => document.querySelector('#v499b [data-act="fav"]').click()); await p.waitForTimeout(400);
    check('v499: el corazón de la barra guarda el producto en favoritos', await p.evaluate(() => isFav('prod', 's0__p1') && document.querySelector('#v499b [data-act="fav"]').getAttribute('aria-pressed') === 'true'));
    await p.evaluate(() => { curP = 'p2'; render() }); await p.waitForTimeout(400);
    check('v499: sin precio, la barra dice «Consultar precio» y se puede agregar al carrito (como en la página, v439)', await p.evaluate(() => { const b = document.getElementById('v499b'); return !!b && !!b.querySelector('[data-act="addP"]:not([disabled])') && /Consultar precio/.test(b.textContent) }));
    await p.evaluate(() => { cur = 'v0'; curP = 'q1'; render() }); await p.waitForTimeout(400);
    check('v499: en una tienda de arriendos o ventas, la barra dice «Consultar por WhatsApp»', await p.evaluate(() => { const b = document.getElementById('v499b'); return !!b && !!b.querySelector('[data-act="ask"][data-id="q1"]') && !b.querySelector('[data-act="addP"]') }));
    await p.evaluate(() => { view = 'prod'; cur = 's0'; curP = 'p3'; render() }); await p.waitForTimeout(400);
    check('v499: agotado, el botón de la barra dice «Agotado» y no se puede tocar', await p.evaluate(() => { const x = document.querySelector('#v499b [data-act="addP"]'); return !!x && x.disabled && /Agotado/.test(x.textContent) }));
    await p.evaluate(() => { view = 'ad'; curAd = 'a1'; render(); scrollTo(0, 0) }); await p.waitForTimeout(500);
    const a = await p.evaluate(() => { const s = document.querySelector('.adview .stbar'), n = document.getElementById('bnav'); if (!s) return null; const r = s.getBoundingClientRect(); return { fijo: getComputedStyle(s).position, encima: r.bottom <= n.getBoundingClientRect().top + 1 && r.top > 400, t: s.textContent, sinProducto: !document.getElementById('v499b') } });
    check('v499: en el anuncio, «Llamar · WhatsApp» queda fija y a la vista (antes quedaba detrás de la barra de navegación)', !!a && a.fijo === 'fixed' && a.encima && /Llamar/.test(a.t) && /WhatsApp/.test(a.t) && a.sinProducto, JSON.stringify(a));
    await p.evaluate(() => { view = 'home'; render() }); await p.waitForTimeout(400);
    check('v499: en el inicio no hay barra', await p.evaluate(() => !document.getElementById('v499b') && !document.body.classList.contains('v499on')));
    sinErrores(p, 'Accesos y barra (celular)'); await p.cerrar();
    p = await abrir({ seed, ancho: 1280, alto: 900 });
    await p.evaluate(() => { view = 'prod'; cur = 's0'; curP = 'p1'; render() }); await p.waitForTimeout(500);
    check('v499: en computador no sale la barra (la caja de compra ya va a la derecha)', await p.evaluate(() => !document.getElementById('v499b')));
    sinErrores(p, 'Barra (computador)'); await p.cerrar();
  },
  async barriosParecidosVigencia() { // v500: números en el filtro de barrio; v501: anuncios parecidos y del anunciante; v502: «Vigente hasta» y tiendas verificadas
    const now = Date.now(), seed = {};
    const ad = (id, type, title, zone, f, ok, ts, extra) => seed['ads/' + id] = Object.assign({ id, type, title, price: 500000, zone, desc: '', imgs: [], owner: 'X', wa: '3001234567', ownerKey: ok, ownerUid: 'u' + ok, ts: ts || now, _o: 1, f }, extra || {});
    ad('a1', 'arr', 'Apartamento centro', 'Centro', { ptype: 'Apartamento' }, 'kB');
    ad('a2', 'arr', 'Casa con patio', 'La Libertad', { ptype: 'Casa' }, 'kB');
    ad('a3', 'arr', 'Apartaestudio', 'Centro', { ptype: 'Apartamento' }, 'kC', now - 55 * 864e5);
    ad('a4', 'arr', 'Apartamento oculto', 'Centro', { ptype: 'Apartamento' }, 'kD', now, { hidden: true });
    ad('a5', 'arr', 'Apartamento arrendado', 'Centro', { ptype: 'Apartamento' }, 'kE', now, { closed: true });
    ad('a6', 'veh', 'Moto', 'Centro', { vtype: 'Moto' }, 'kB');
    seed['stores/s0'] = { id: 's0', name: 'Panadería La Espiga', cat: 'Otros', wa: '3112223344', zone: 'Centro', ownerKey: 'k0', ownerUid: 'u0', products: [], verified: true, _o: 1 };
    seed['stores/s1'] = { id: 's1', name: 'Droguería', cat: 'Otros', wa: '3112223355', zone: 'Centro', ownerKey: 'k1', ownerUid: 'u1', products: [], _o: 2 };
    let p = await abrir({ seed });
    const v = await p.evaluate(() => [...document.querySelectorAll('.v502t .v502c .v502n')].map(b => b.textContent.trim()));
    check('v502: el inicio muestra «Tiendas verificadas» solo con las verificadas', v.length === 1 && v[0] === 'Panadería La Espiga', JSON.stringify(v));
    await p.evaluate(() => document.querySelector('[data-v502s="s0"]').click()); await p.waitForTimeout(400);
    check('v502: tocar el logo abre la tienda', await p.evaluate(() => view === 'store' && cur === 's0'));
    await p.evaluate(() => { view = 'arr'; render(); const b = document.querySelector('[data-act="adFt"]'); if (b) b.click() }); await p.waitForTimeout(400);
    const z = await p.evaluate(() => [...document.getElementById('t-zone').options].map(o => o.textContent));
    check('v500: el filtro de barrio dice cuántos hay en cada uno (sin contar ocultos)', z.includes('Centro (3)') && z.includes('La Libertad (1)') && z.includes('Toda la zona urbana (4)'), JSON.stringify(z));
    check('v502: en la lista, el anuncio al que le quedan 5 días dice «Vence en 5 días»', await p.evaluate(() => { const c = document.querySelector('.adcard[data-id="a3"]'), d = document.querySelector('.adcard[data-id="a1"]'); return !!c && /Vence en 5 días/.test(c.textContent) && !!d && !d.querySelector('.v502pv') }));
    await p.evaluate(() => { view = 'ad'; curAd = 'a1'; render() }); await p.waitForTimeout(500);
    const a = await p.evaluate(() => { const g = s => [...document.querySelectorAll('.v501[data-v501="' + s + '"] .adcard')].map(c => c.getAttribute('data-id')); return { vig: (document.querySelector('.adview .v502v') || {}).textContent || '', suyos: g('anunciante'), par: g('parecidos'), h: [...document.querySelectorAll('.v501h')].map(h => h.textContent) } });
    const fin = await p.evaluate(() => new Date(S.ads.find(x => x.id === 'a1').ts + AD_MS).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }));
    check('v502: el anuncio dice «Vigente hasta el …» (60 días desde que se publicó)', a.vig === 'Vigente hasta el ' + fin, a.vig + ' / ' + fin);
    check('v501: «Más de este anunciante» trae sus otros anuncios (también de otro tipo)', a.suyos.join() === 'a2,a6' || a.suyos.join() === 'a6,a2', JSON.stringify(a));
    check('v501: «Inmuebles parecidos» trae los del mismo tipo, sin ocultos, cerrados ni los del anunciante', a.par.join() === 'a3' && a.h.includes('Inmuebles parecidos'), JSON.stringify(a));
    await p.evaluate(() => document.querySelector('.v501[data-v501="parecidos"] .adcard').click()); await p.waitForTimeout(500);
    check('v501: tocar un anuncio parecido lo abre', await p.evaluate(() => view === 'ad' && curAd === 'a3' && /Apartaestudio/.test(document.querySelector('.adview h2').textContent)));
    await p.evaluate(() => { view = 'prod'; S.stores.find(x => x.id === 's0').products.push({ id: 'p1', name: 'Pan', price: 1000, imgs: [] }, { id: 'p2', name: 'Torta', price: 5000, imgs: [] }); cur = 's0'; curP = 'p1'; render() }); await p.waitForTimeout(500);
    check('v501: el producto conserva su fila, ahora «Más de esta tienda y parecidos», sin otra repetida', await p.evaluate(() => /Más de esta tienda y parecidos/.test(document.querySelector('#app').textContent) && !/Quienes vieron/.test(document.querySelector('#app').textContent) && !document.querySelector('.v501w')));
    sinErrores(p, 'Barrios, parecidos y vigencia'); await p.cerrar();
    await conCuenta(p = await abrir({ seed }));
    await p.evaluate(() => { S.myAds.push('a1'); view = 'ad'; curAd = 'a1'; render() }); await p.waitForTimeout(500);
    check('v502: el dueño no ve «Vigente hasta» repetido (ya ve sus días)', await p.evaluate(() => !document.querySelector('.adview .v502v')));
    sinErrores(p, 'Vigencia (dueño)'); await p.cerrar();
  },
  async teLoPublicamos() { // v503: «Te lo publicamos»: publicar.html sin cuenta, panel «Por publicar» y las entradas en la página
    const abrirPub = async (ruta = '') => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs\//, r => r.fulfill({ body: /app-compat/.test(r.request().url()) ? FB : '', contentType: 'application/javascript' }));
      await ctx.route(/workers\.dev|googleapis|google\.com|fonts\./, r => r.fulfill({ status: 500, body: '' }));
      await ctx.addInitScript(() => { window.__seed = { 'meta/site': { zonas: { urb: ['Centro', 'El Prado'], rur: ['Bolo Azul'] } } }; window.__authUser = { uid: 'anon', isAnonymous: true, getIdToken: async () => 'TOKEN' } });
      const p = await ctx.newPage(); p.errores = []; p.avisos = []; p.on('pageerror', e => p.errores.push(e.message)); p.on('console', m => { if (/Content Security Policy|Refused to/.test(m.text())) p.errores.push(m.text().slice(0, 160)) });
      p.on('request', r => { if (/workers\.dev\/aviso$/.test(r.url())) p.avisos.push([r.headers().authorization, r.postData()]) }); // v505
      await p.goto(base + '/publicar.html' + ruta); await p.waitForTimeout(1200); p.cerrar = () => ctx.close(); return p };
    let p = await abrirPub('?tipo=arr');
    check('publicar.html: se dibuja con «Te lo publicamos» y ya marcado «Arriendo» (?tipo=arr)', await p.evaluate(() => /Te lo publicamos/.test(document.querySelector('h1').textContent) && document.querySelector('input[name="tipo"][value="arr"]').checked && !document.getElementById('inm').hidden && document.getElementById('veh').hidden && /Canon mensual/.test(document.getElementById('precio-l').textContent)));
    await p.evaluate(() => document.getElementById('enviar').click()); await p.waitForTimeout(300);
    check('Sin datos no envía y marca título, nombre, WhatsApp y aceptar', await p.evaluate(() => ['titulo', 'nombre', 'tel', 'acepta'].every(id => document.getElementById(id).getAttribute('aria-invalid') === 'true') && !Object.keys(window.__fake.docs).some(k => k.startsWith('solicitudes/'))));
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP4z8CAFWEXHbQSACj/P8Fu7N9hAAAAAElFTkSuQmCC', 'base64');
    await p.setInputFiles('#foto-f0', { name: 'casa.png', mimeType: 'image/png', buffer: png }); await p.waitForTimeout(600);
    await p.evaluate(() => { const v = (id, x) => { const e = document.getElementById(id); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })) };
      v('titulo', 'Apartamento de 2 habitaciones'); document.getElementById('ptype').value = 'Apartamento'; v('beds', '2'); v('baths', '1'); v('precio', '600000'); document.getElementById('zona').value = 'El Prado'; v('desc', 'Cerca del parque');
      v('nombre', 'Marta Gómez'); v('tel', '300 123 4567'); document.getElementById('acepta').checked = true; document.getElementById('enviar').click() }); await p.waitForTimeout(800);
    const d = await p.evaluate(() => window.__fake.docs['solicitudes/anon_1']);
    check('Envía el anuncio a solicitudes/<uid>_1 con sus datos y la foto', !!d && d.uid === 'anon' && d.n === 1 && d.tipo === 'arr' && d.titulo === 'Apartamento de 2 habitaciones' && d.precio === 600000 && d.zona === 'El Prado' && d.ptype === 'Apartamento' && d.beds === 2 && d.baths === 1 && d.estado === 'nueva' && d.fotos.length === 1 && /^data:image\//.test(d.fotos[0]) && !('vtype' in d), JSON.stringify(d && Object.assign({}, d, { fotos: d.fotos && d.fotos.length })));
    await p.waitForTimeout(300);
    check('v505: al enviar, la página le avisa al worker (/aviso) solo con el número, para el aviso por Telegram', p.avisos.length === 1 && p.avisos[0][0] === 'Bearer TOKEN' && p.avisos[0][1] === JSON.stringify({ sol: 'anon_1' }), JSON.stringify(p.avisos));
    check('Pantalla de listo con «En revisión»', await p.evaluate(() => !document.getElementById('done').hidden && /En revisión/.test(document.getElementById('mis').textContent) && !document.getElementById('corregir').hidden));
    await p.evaluate(() => document.getElementById('otro').click()); await p.waitForTimeout(200);
    await p.evaluate(() => { document.querySelector('input[name="tipo"][value="veh"]').click(); const v = (id, x) => { const e = document.getElementById(id); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })) };
      v('titulo', 'Yamaha FZ 150'); document.getElementById('vtype').value = 'Moto'; v('marca', 'Yamaha'); v('anio', '2019'); v('nombre', 'Marta Gómez'); v('tel', '3001234567'); document.getElementById('acepta').checked = true; document.getElementById('enviar').click() }); await p.waitForTimeout(800);
    const d2 = await p.evaluate(() => window.__fake.docs['solicitudes/anon_2']);
    check('«Publicar otro anuncio» guarda el segundo en <uid>_2 (un vehículo, sin campos de inmueble)', !!d2 && d2.n === 2 && d2.tipo === 'veh' && d2.vtype === 'Moto' && d2.anio === 2019 && !('ptype' in d2) && await p.evaluate(() => document.querySelectorAll('#mis li').length === 2), JSON.stringify(d2));
    await p.evaluate(() => { document.getElementById('corregir') && document.getElementById('corregir').hidden === false ? document.getElementById('corregir').click() : null }); await p.waitForTimeout(200);
    if (await p.evaluate(() => !document.getElementById('main').hidden)) { await p.evaluate(() => { document.getElementById('desc').value = 'Corregido'; document.getElementById('enviar').click() }); await p.waitForTimeout(700); }
    check('v505: corregir un anuncio ya enviado no repite el aviso', p.avisos.length === 2 && JSON.parse(p.avisos[1][1]).sol === 'anon_2', JSON.stringify(p.avisos));
    if (p.errores.length) check('publicar.html: sin errores', false, p.errores.join(' | '));
    await p.cerrar();
    // panel del administrador
    const img = 'data:image/webp;base64,UklGRhYAAABXRUJQVlA4TAoAAAAvAAAAAAfQ//73';
    const s1 = { uid: 'anX', n: 1, ts: 1, act: 2, estado: 'nueva', acepta: 1, tipo: 'arr', titulo: 'Apartamento de 2 habitaciones', nombre: 'Marta Gómez', tel: '300 123 4567', precio: 600000, zona: 'Centro', desc: 'Cerca del parque', ptype: 'Apartamento', beds: 2, baths: 1, fotos: [img, 'javascript:alert(1)'] };
    const s2 = { uid: 'anY', n: 1, ts: 1, act: 3, estado: 'nueva', acepta: 1, tipo: 'com', titulo: 'Vendo bicicleta', nombre: 'Luis', tel: '3157654321', precio: 250000, zona: 'Centro', desc: 'Rin 26' };
    p = await abrir({ admin: true, seed: { 'solicitudes/anX_1': s1, 'solicitudes/anY_1': s2 } });
    await p.evaluate(() => { closeModal(1); view = 'admin'; render() }); await p.waitForTimeout(600);
    check('Pestaña «Por publicar» con 2 nuevos (en rojo)', await p.evaluate(() => { const b = document.querySelector('.tabs.admg [data-v="sol"]'); return !!b && /Por publicar/.test(b.textContent) && b.querySelector('.admn') && b.querySelector('.admn').textContent === '2' && !b.querySelector('.admn').dataset.z }));
    await p.evaluate(() => { at = 'sol'; render() }); await p.waitForTimeout(400);
    check('Cada anuncio es una tarjeta con contacto, el anuncio y solo las fotos válidas', await p.evaluate(() => { const d = document.querySelector('.insk[data-solk="anX_1"]'), t = d.textContent; return /Marta Gómez/.test(t) && /600\.000/.test(t) && /Apartamento · 2 hab · 1 baño/.test(t) && d.querySelectorAll('.insimg img').length === 1 && !d.innerHTML.includes('javascript:') }));
    await p.evaluate(() => { window.r2up = async () => 'https://pub-419ea53b95de40199910716cc66fd035.r2.dev/u/adm/1-abcdef12.webp'; document.querySelector('[data-sol="publicar"][data-id="anX_1"]').click() }); await p.waitForTimeout(900);
    const f = await p.evaluate(() => { const g = id => (document.getElementById(id) || {}).value; return { h: (document.querySelector('#ov h2') || {}).textContent, t: g('af-title'), pt: g('af-ptype'), pr: g('af-price'), z: g('af-zone'), d: g('af-desc'), o: g('a-owner'), w: g('a-wa'), b: g('af-beds'), im: af.imgs.slice() } });
    check('«Publicar» abre el formulario de arriendo lleno, con la foto subida a R2', /Publicar arriendo/.test(f.h) && f.t === 'Apartamento de 2 habitaciones' && f.pt === 'Apartamento' && /600\.000/.test(f.pr) && f.z === 'Centro' && f.d === 'Cerca del parque' && f.o === 'Marta Gómez' && f.w === '3001234567' && f.b === '2' && f.im.length === 1 && /^https:\/\/pub-/.test(f.im[0]), JSON.stringify(f));
    await p.evaluate(() => document.querySelector('#ov [data-act="saveAd"]').click()); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => { const s = window.__fake.docs['solicitudes/anX_1'], a = s && s.adId && window.__fake.docs['ads/' + s.adId]; return { s: s && { estado: s.estado, adId: s.adId, fotos: s.fotos }, a: a && { title: a.title, owner: a.owner, wa: a.wa, type: a.type, imgs: a.imgs } } });
    check('Al publicar, el anuncio sale con el nombre y el WhatsApp de la persona y la tarjeta queda «publicada» sin fotos', !!r.s && r.s.estado === 'publicada' && !!r.a && r.a.title === 'Apartamento de 2 habitaciones' && r.a.owner === 'Marta Gómez' && r.a.wa === '3001234567' && r.a.type === 'arr' && r.s.fotos.length === 0, JSON.stringify(r));
    await p.evaluate(() => { closeModal(1); view = 'admin'; at = 'sol'; render() }); await p.waitForFunction(() => !!document.querySelector('.insk[data-solk="anX_1"] [data-sol="ver"]'), null, { timeout: 5000 }).catch(() => {});
    check('En «Publicados»: «Ver anuncio» y «Avisar por WhatsApp» con el enlace', await p.evaluate(() => { const k = document.querySelector('.insk[data-solk="anX_1"]'), a = k && k.querySelector('.insk-a a[href^="https://wa.me/573001234567"]'); return !!k && !!k.querySelector('[data-sol="ver"]') && !!a && /ya publicamos tu anuncio/.test(decodeURIComponent(a.href)) && /#\/a\//.test(decodeURIComponent(a.href)) }));
    await p.evaluate(() => document.querySelector('[data-sol="publicar"][data-id="anY_1"]').click()); await p.waitForTimeout(900);
    check('Un «Otro anuncio» abre el formulario del clasificado con título, descripción, precio, nombre y WhatsApp', await p.evaluate(() => { const g = id => (document.getElementById(id) || {}).value; return g('cm-t') === 'Vendo bicicleta' && g('cm-x') === 'Rin 26' && /250\.000/.test(g('cm-pr')) && g('cm-o') === 'Luis' && g('cm-w') === '3157654321' }));
    sinErrores(p, 'Por publicar (administrador)'); await p.cerrar();
    // entradas en la página
    p = await abrir();
    await p.evaluate(() => { closeModal(1); const b = document.createElement('button'); b.dataset.act = 'pubMenu'; document.body.appendChild(b); b.click(); b.remove() }); await p.waitForTimeout(400);
    if (!(await p.evaluate(() => /Qué quieres publicar/.test((document.querySelector('#ov h2') || {}).textContent || '')))) await p.evaluate(() => { try { pubMenu() } catch (e) {} }); await p.waitForTimeout(300);
    check('«¿Qué quieres publicar?» tiene arriba «Te lo publicamos · sin cuenta», que lleva a /publicar', await p.evaluate(() => { const a = document.querySelector('#ov .v503o'); return !!a && /publicar$/.test(a.href) && /sin cuenta/.test(a.textContent) }));
    await p.evaluate(() => { closeModal(1); qhPedirCuenta(() => {}) }); await p.waitForTimeout(400);
    check('El aviso «Para publicar necesitas una cuenta» ofrece «Te lo publicamos»', await p.evaluate(() => { const n = document.querySelector('#ov .rgpn'); return !!n && !!n.querySelector('.v503l a[href="publicar"]') }));
    sinErrores(p, 'Te lo publicamos (página)'); await p.cerrar();
  },
  async adminArrendadoVendido() { // v506: el administrador marca un anuncio como arrendado o vendido (o lo vuelve a publicar)
    const ts = Date.now();
    const seed = { 'ads/a1': { id: 'a1', type: 'arr', title: 'Casa de 2 habitaciones', price: 450000, zone: 'Centro', desc: '', imgs: [], owner: 'Marta', wa: '3001234567', ownerKey: 'kB', ownerUid: 'uB', ts, _o: 1, f: { ptype: 'Casa' } },
      'ads/a2': { id: 'a2', type: 'veh', title: 'Moto Yamaha', price: 7000000, zone: 'Centro', desc: '', imgs: [], owner: 'Luis', wa: '3001234568', ownerKey: 'kC', ownerUid: 'uC', ts, _o: 2, f: { vtype: 'Moto', brand: 'Yamaha', line: 'FZ', year: 2019 } } };
    const p = await abrir({ admin: true, seed });
    await p.evaluate(() => { closeModal(1); at = 'ver'; view = 'admin'; render() }); await p.waitForTimeout(500);
    const bt = id => `.ci.adm [data-act="closeAd"][data-id="${id}"]`;
    check('Publicaciones: el arriendo tiene «Marcar como arrendado» y el vehículo «Marcar como vendido»', await p.evaluate(([a, b]) => { const x = document.querySelector(a), y = document.querySelector(b); return !!x && x.textContent === 'Marcar como arrendado' && !!y && y.textContent === 'Marcar como vendido' }, [bt('a1'), bt('a2')]));
    await p.evaluate(s => document.querySelector(s).click(), bt('a1')); await p.waitForTimeout(800);
    const d = await p.evaluate(async () => (await firebase.firestore().collection('ads').doc('a1').get()).data());
    check('Lo marca como arrendado (también en la base de datos) y el anuncio sigue siendo del dueño', d.closed === true && d.ownerKey === 'kB' && d.ownerUid === 'uB' && d.owner === 'Marta', JSON.stringify({ closed: d.closed, own: d.ownerKey }));
    check('En la lista dice «· arrendado» y el botón pasa a «Volver a publicar»', await p.evaluate(s => { const x = document.querySelector(s); return !!x && x.textContent === 'Volver a publicar' && /· arrendado/.test(x.closest('.ci').textContent) }, bt('a1')));
    await p.evaluate(() => { closeModal(1); curAd = 'a2'; view = 'ad'; render() }); await p.waitForTimeout(500);
    await p.evaluate(() => { const b = [...document.querySelectorAll('.adview .adme [data-act="closeAd"]')].find(x => /vendido/.test(x.textContent)); b.click() }); await p.waitForTimeout(600);
    check('Dentro del anuncio, «Marcar como vendido» (administrador) lo marca y queda «Vendido»', await p.evaluate(() => S.ads.find(x => x.id === 'a2').closed === true && /Vendido/.test(document.querySelector('.adview').textContent) && /Volver a publicar/.test(document.querySelector('.adview .adme').textContent)));
    await p.evaluate(() => document.querySelector('.adview .adme [data-act="closeAd"]').click()); await p.waitForTimeout(600);
    check('«Volver a publicar» lo deja disponible otra vez', await p.evaluate(() => S.ads.find(x => x.id === 'a2').closed === false));
    sinErrores(p, 'Arrendado o vendido (administrador)'); await p.cerrar();
  },
  async inicioSinVacios() { // v507: el inicio no muestra accesos a secciones vacías; el carrusel queda con 3 tarjetas
    const now = Date.now();
    const seed = { 'stores/s1': { id: 's1', name: 'Ferretería El Tornillo', cat: 'Ferreterías', wa: '3112223344', zone: 'Centro', ownerKey: 'k1', ownerUid: 'u1', products: [], _o: 1 },
      'ads/a1': { id: 'a1', type: 'arr', title: 'Casa', price: 450000, zone: 'Centro', desc: '', imgs: [], owner: 'Marta', wa: '3001234567', ownerKey: 'kB', ownerUid: 'uB', ts: now, _o: 1, f: { ptype: 'Casa' } } };
    let p = await abrir({ seed });
    const v = await p.evaluate(() => [...document.querySelectorAll('.hubg .hubt')].filter(b => !b.hidden && b.offsetParent !== null).map(b => b.textContent.trim()));
    check('v507: solo se ven los accesos con algo publicado (Tiendas, Inmuebles) y Guías', v.join('|') === 'Tiendas|Inmuebles|Guías', v.join('|'));
    const c = await p.evaluate(() => ({ h: [...document.querySelectorAll('.bzcs > .bzc h3')].map(h => h.textContent), d: document.querySelectorAll('.bzcd [data-bzdot]').length }));
    check('v507: el carrusel queda con Inscribe tu negocio, Te lo publicamos y Publica tu anuncio gratis (sin inmuebles ni vehículos)', c.h.length === 3 && c.h[0] === 'Inscribe tu negocio' && c.h[1] === 'Te lo publicamos' && /Publica tu anuncio gratis/.test(c.h[2]) && c.d === 3, JSON.stringify(c));
    await p.evaluate(() => { S.ads.push({ id: 'a9', type: 'veh', title: 'Moto', price: 1, zone: 'Centro', desc: '', imgs: [], owner: 'X', wa: '3001234567', ownerKey: 'kX', ts: Date.now(), f: { vtype: 'Moto' } }); render() }); await p.waitForTimeout(400);
    check('v507: cuando llega algo a una sección, su acceso vuelve a salir', await p.evaluate(() => { const b = [...document.querySelectorAll('.hubg .hubt')].find(x => x.textContent.trim() === 'Vehículos'); return !!b && !b.hidden }));
    sinErrores(p, 'Inicio sin vacíos'); await p.cerrar();
    p = await abrir({ admin: true, seed });
    await p.evaluate(() => { closeModal(1); view = 'home'; render() }); await p.waitForTimeout(400);
    check('v507: en el modo administrador se ven todos los accesos', await p.evaluate(() => { const l = [...document.querySelectorAll('.hubg .hubt')]; return l.length >= 10 && l.every(b => !b.hidden) }));
    sinErrores(p, 'Inicio sin vacíos (administrador)'); await p.cerrar();
  },
  async estadisticas() { // v508: estadísticas para el comerciante: personas que vieron la tienda, le escribieron y la llamaron
    const hoy = (() => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) })();
    const seed = { 'stores/s1': { id: 's1', name: 'Ferretería El Tornillo', cat: 'Ferreterías', wa: '3112223344', zone: 'Centro', addr: 'Calle 5', ownerKey: 'k1', ownerUid: 'u1', products: [], _o: 1 },
      'products/s1__p1': { id: 'p1', sid: 's1', name: 'Martillo', price: 20000, imgs: [], ownerKey: 'k1', ownerUid: 'u1', _o: 1 } };
    let p = await abrir({ seed });
    const doc = () => p.evaluate(h => window.__fake.docs['vistas/s1_' + h], hoy);
    await p.evaluate(() => { view = 'store'; cur = 's1'; render() }); await p.waitForTimeout(400);
    check('v508: abrir la tienda cuenta una visita de hoy', (await doc() || {}).v != null, JSON.stringify(await doc()));
    await p.evaluate(() => { localStorage.removeItem('x'); view = 'prod'; curP = 'p1'; render() }); await p.waitForTimeout(300);
    const n1 = await p.evaluate(() => Object.keys(localStorage).filter(k => /^qh_st_v_s1_/.test(k)).length);
    check('v508: ver un producto de la misma tienda el mismo día no cuenta otra persona', n1 === 1, String(n1));
    await p.evaluate(() => { try { waOpen0('3112223344', 'Hola') } catch (e) {} }); await p.waitForTimeout(300);
    check('v508: escribir por WhatsApp a la tienda cuenta un WhatsApp', (await doc() || {}).w != null, JSON.stringify(await doc()));
    await p.evaluate(() => { view = 'store'; render() }); await p.waitForTimeout(300);
    await p.evaluate(() => { const a = document.querySelector('#app a[href^="tel:"]'); if (a) { a.addEventListener('click', e => e.preventDefault(), { once: true }); a.click() } }); await p.waitForTimeout(300);
    check('v508: tocar el teléfono de la tienda cuenta una llamada', (await doc() || {}).l != null, JSON.stringify(await doc()));
    check('v508: un visitante no ve la tarjeta de estadísticas', await p.evaluate(() => !document.querySelector('.v508')));
    sinErrores(p, 'Estadísticas (visitante)'); await p.cerrar();
    // el dueño: no se cuenta a sí mismo y ve su tarjeta
    const seed2 = Object.assign({}, seed, { ['vistas/s1_' + hoy]: { v: 12, w: 3, l: 1 } });
    p = await abrir({ seed: seed2 }); await conCuenta(p);
    await p.evaluate(() => { S.mine.push('s1'); view = 'store'; cur = 's1'; render() }); await p.waitForTimeout(800);
    const t = await p.evaluate(() => { const s = document.querySelector('.v508'); return s ? s.textContent.replace(/\s+/g, ' ') : '' });
    check('v508: el dueño ve «Tu tienda en los últimos 7 días» con las personas que la vieron, le escribieron y la llamaron', /Tu tienda en los últimos 7 días/.test(t) && /12 ?personas vieron tu tienda/.test(t) && /3 ?te escribieron por WhatsApp/.test(t) && /1 ?te llamó/.test(t) && /Hoy: 12 visitas · 3 WhatsApp · 1 llamada/.test(t), t);
    check('v508: la tarjeta va arriba de la ficha de la tienda', await p.evaluate(() => { const s = document.querySelector('.v508'); return !!s && s.nextElementSibling && s.nextElementSibling.classList.contains('sinfo') }));
    check('v508: las visitas del dueño a su tienda no se cuentan', await p.evaluate(h => window.__fake.docs['vistas/s1_' + h].v === 12 && !Object.keys(localStorage).some(k => /^qh_st_v_s1_/.test(k)), hoy));
    sinErrores(p, 'Estadísticas (dueño)'); await p.cerrar();
  },
  async gratis7Dias() { // v509: el clasificado gratis dura 7 días hasta el 31 de marzo de 2027; después vuelve a 24 horas
    const p = await abrir({}); await conCuenta(p); await p.waitForTimeout(300);
    const t = await p.evaluate(() => ({ d: qhGD(), t: qhGT(), f: qhGF() }));
    check('v509: hoy el gratis dura 7 días, hasta el 31 de marzo de 2027', t.d === 7 && t.t === '7 días' && t.f === ' (hasta el 31 de marzo de 2027)', JSON.stringify(t));
    await p.evaluate(() => { const fa = firebase.auth(); fa.currentUser = { uid: 'uA', isAnonymous: false, email: 'ana@x.co' }; try { QH.comListen() } catch (e) {} const n = Date.now(); __fake.docs['community/c1'] = { id: 'c1', ownerKey: QH.key(), owner: 'Ana', pl: 'free', title: 'Vendo nevera', text: '', img: '', wa: '3155555233', link: '', cat: 'hog', ts: n - 2 * 864e5, exp: n - 864e5 }; __fake.notify('community/c1') }); await p.waitForTimeout(1700);
    await p.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'cmxRenew'; b.dataset.id = 'c1'; document.getElementById('app').appendChild(b); b.click() }); await p.waitForTimeout(800);
    const r = await p.evaluate(() => { const a = __fake.docs['community/c1']; return Math.round((a.exp - a.ts) / 36e5) });
    check('v509: renovar el anuncio gratis lo deja 7 días (168 horas)', r === 168, String(r));
    await p.evaluate(() => { qhPublicar() }); await p.waitForTimeout(300);
    check('v509: «¿Qué quieres publicar?» dice que el gratis dura 7 días', await p.evaluate(() => /1 anuncio clasificado al día, que dura 7 días \(hasta el 31 de marzo de 2027\)/.test(document.getElementById('ov').textContent)));
    await p.evaluate(() => { closeModal(1); __fake.docs['community/c1'].ts = Date.now() - 2 * 864e5; __fake.notify('community/c1') }); await p.waitForTimeout(1700);
    await p.evaluate(() => { comForm() }); await p.waitForTimeout(500);
    check('v509: en el formulario del clasificado el plan gratis dice «Dura 7 días»', await p.evaluate(() => /Dura 7 días \(hasta el 31 de marzo de 2027\)/.test(document.getElementById('ov').textContent) || [...document.querySelectorAll('#cm-p option')].some(o => o.textContent === 'Gratis · dura 7 días')));
    await p.evaluate(() => { location.hash = '#/roles' }); await p.waitForTimeout(600);
    check('v509: «Planes y precios» dice que el clasificado gratis dura 7 días', await p.evaluate(() => /1 clasificado al día, que dura 7 días/.test(document.getElementById('app').textContent) && /1 anuncio al día, dura 7 días/.test(document.getElementById('app').textContent)));
    await p.evaluate(() => { const f = Date.parse('2027-04-01T05:00:01Z'); Date.now = () => f });
    const d = await p.evaluate(() => ({ d: qhGD(), t: qhGT(), f: qhGF() }));
    check('v509: desde el 1 de abril de 2027 el gratis vuelve a 24 horas', d.d === 1 && d.t === '24 horas' && d.f === '', JSON.stringify(d));
    sinErrores(p, 'Gratis de 7 días'); await p.cerrar();
  },
  async burbujasBarrio() { // v510: burbujas de barrio arriba de las listas de tiendas, servicios, inmuebles y vehículos
    const now = Date.now(), st = (id, n, zone, _o) => ({ id, name: n, cat: 'Ferreterías', wa: '3112223344', zone, ownerKey: 'k' + id, ownerUid: 'u' + id, products: [], _o }),
      ad = (id, type, zone) => ({ id, type, title: 'Casa ' + id, price: 450000, zone, desc: '', imgs: [], owner: 'Marta', wa: '3001234567', ownerKey: 'kB', ownerUid: 'uB', ts: now, _o: 1, f: { ptype: 'Casa' } });
    const seed = { 'stores/s1': st('s1', 'Ferretería Uno', 'Centro', 1), 'stores/s2': st('s2', 'Ferretería Dos', 'Centro', 2), 'stores/s3': st('s3', 'Ferretería Tres', 'La Esperanza', 3), 'stores/s4': st('s4', 'Ferretería Cuatro', 'Bolo Azul', 4),
      'ads/a1': ad('a1', 'arr', 'Centro'), 'ads/a2': ad('a2', 'arr', 'San José'), 'ads/a3': ad('a3', 'veh', 'Centro') };
    const p = await abrir({ seed });
    await p.evaluate(() => { view = 'home'; cat = 'Ferreterías'; render() }); await p.waitForTimeout(500);
    const b = () => p.evaluate(() => [...document.querySelectorAll('.v510 .chip')].map(x => x.textContent + (x.getAttribute('aria-pressed') === 'true' ? '*' : '')).join('|'));
    check('v510: arriba de la lista de tiendas salen Todos, las zonas y cada barrio con su número (primero el que más tiene)', await b() === 'Todos*|Zona urbana (3)|Zona rural (1)|Centro (2)|Bolo Azul (1)|La Esperanza (1)', await b());
    check('v510: la fila va justo arriba de la lista', await p.evaluate(() => { const w = document.querySelector('.v510'); return !!w && w.nextElementSibling === document.getElementById('grid') }));
    if (process.env.FOTO_V510) { await p.evaluate(() => document.querySelector('.v510').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await p.screenshot({ path: process.env.FOTO_V510 }) }
    await p.evaluate(() => [...document.querySelectorAll('.v510 .chip')].find(x => /La Esperanza/.test(x.textContent)).click()); await p.waitForTimeout(500);
    const n1 = await p.evaluate(() => document.querySelectorAll('#grid .shop').length);
    check('v510: tocar un barrio deja solo sus tiendas, lo marca y pone el mismo barrio en el filtro', n1 === 1 && /La Esperanza \(1\)\*/.test(await b()) && await p.evaluate(() => zoneF === 'La Esperanza' && (document.getElementById('t-zone') || {}).value === 'La Esperanza'), n1 + ' ' + await b());
    await p.evaluate(() => [...document.querySelectorAll('.v510 .chip')].find(x => /Zona rural/.test(x.textContent)).click()); await p.waitForTimeout(500);
    check('v510: «Zona rural» deja solo las de corregimientos', await p.evaluate(() => zoneF === '@rur' && document.querySelectorAll('#grid .shop').length === 1));
    await p.evaluate(() => [...document.querySelectorAll('.v510 .chip')].find(x => x.textContent === 'Todos').click()); await p.waitForTimeout(500);
    check('v510: «Todos» quita el filtro', await p.evaluate(() => zoneF === '' && document.querySelectorAll('#grid .shop').length === 4));
    await p.evaluate(() => { zoneF = ''; view = 'arr'; render() }); await p.waitForTimeout(500);
    check('v510: en Arriendos salen los barrios de los arriendos', await b() === 'Todos*|Centro (1)|San José (1)', await b());
    check('v510: la fila de arriendos va arriba de la lista', await p.evaluate(() => { const w = document.querySelector('.v510'); return !!w && w.nextElementSibling === document.getElementById('adgrid') }));
    await p.evaluate(() => { view = 'veh'; render() }); await p.waitForTimeout(500);
    check('v510: con un solo barrio (vehículos en Centro) no sale la fila', await p.evaluate(() => !document.querySelector('.v510')));
    await p.evaluate(() => { view = 'home'; cat = ''; shopsOpen = false; render() }); await p.waitForTimeout(500);
    check('v510: en el inicio no sale la fila', await p.evaluate(() => !document.querySelector('.v510')));
    sinErrores(p, 'Burbujas de barrio'); await p.cerrar();
  },
  async nuevoDesdeTuVisita() { // v511: «Nuevo desde tu última visita» en «Lo más reciente» y aviso en la campana
    const now = Date.now(), H = 36e5, D = 864e5;
    const ad = (id, ts) => ({ id, type: 'arr', title: 'Casa ' + id, price: 450000, zone: 'Centro', desc: '', imgs: [], owner: 'Marta', wa: '3001234567', ownerKey: 'kB', ownerUid: 'uB', ts, _o: 1, f: { ptype: 'Casa' } });
    const seed = { 'stores/s1': { id: 's1', name: 'Ferretería El Tornillo', cat: 'Ferreterías', wa: '3112223344', zone: 'Centro', ownerKey: 'k1', ownerUid: 'u1', products: [], ts: now - 10 * D, _o: 1 },
      'ads/a1': ad('a1', now - H), 'ads/a2': ad('a2', now - 5 * D),
      'community/c1': { id: 'c1', ownerKey: 'kC', owner: 'Luis', pl: 'free', op: 'vendo', title: 'Vendo bicicleta', text: '', price: 0, img: '', cat: 'var', ts: now - 2 * H, exp: now + 5 * D } };
    const p = await abrir({ seed });
    check('v511: en la primera visita no se marca nada', await p.evaluate(() => !document.querySelector('.v511s,.tdr.v511')));
    await conCuenta(p);
    await p.evaluate(D => { localStorage.setItem('qh_ultvis', JSON.stringify({ prev: 0, ult: Date.now() - 2 * D })); const f = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k !== 'qh_ultvis') return f.call(this, k, v) } }, D); // como si la última visita hubiera terminado hace 2 días
    const url = p.url().split('?')[0].split('#')[0];
    await p.goto(url + '?r=1'); await p.waitForTimeout(3500);
    const r = await p.evaluate(() => ({ s: (document.querySelector('.v511s') || {}).textContent || '', n: [...document.querySelectorAll('.tdr.v511')].map(b => b.dataset.id).sort().join(',') }));
    check('v511: «Lo más reciente» dice cuántas publicaciones nuevas hay desde la última visita', /^2 publicaciones nuevas desde tu última visita \(hace 2 días\)$/.test(r.s), r.s);
    check('v511: solo las publicaciones nuevas llevan la marca «Nuevo»', r.n === 'a1,c1', r.n);
    if (process.env.FOTO_V511) { await p.evaluate(() => document.querySelector('.v511s').scrollIntoView({ block: 'start' })); await p.evaluate(() => scrollBy(0, -80)); await p.waitForTimeout(300); await p.screenshot({ path: process.env.FOTO_V511 }) }
    const nf = await p.evaluate(() => (JSON.parse(localStorage.getItem('qh_notif') || '[]')).filter(n => /publicaciones nuevas desde tu última visita/.test(n.m)).length);
    check('v511: quien tiene cuenta recibe el aviso en la campana', nf === 1, String(nf));
    await p.goto(url + '?r=2'); await p.waitForTimeout(3500);
    const r2 = await p.evaluate(() => ({ s: !!document.querySelector('.v511s'), nf: (JSON.parse(localStorage.getItem('qh_notif') || '[]')).filter(n => /publicaciones nuevas/.test(n.m)).length }));
    check('v511: al recargar en la misma visita se siguen viendo las nuevas, sin repetir el aviso de la campana', r2.s && r2.nf === 1, JSON.stringify(r2));
    sinErrores(p, 'Nuevo desde tu visita'); await p.cerrar();
  },
  async paginaTiendaGoogle() { // v512: página de cada tienda (tools/productos.mjs) y el enlace que comparte la página
    const os = require('os'), { execFileSync } = require('child_process');
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'v512-')); fs.mkdirSync(path.join(d, 'tools'));
    for (const f of ['productos.mjs', 'fs-auth.mjs']) fs.copyFileSync(path.join(__dirname, '../../tools', f), path.join(d, 'tools', f));
    fs.writeFileSync(path.join(d, 'st.json'), JSON.stringify([{ id: 's1', name: 'Ferretería El Tornillo', cat: 'Ferreterías', desc: 'Todo para tu casa', zone: 'Centro', addr: 'Calle 5 #8-20', wa: '3112223344', hrs: { 0: '08:00-18:00' } }, { id: 's2', name: 'Oculta', hidden: true }, { id: 's3', name: 'Zebra', cat: 'Publicidad', logo: 'https://r2.example/u/logo.webp', gal: ['https://r2.example/u/local.webp'] }]));
    fs.writeFileSync(path.join(d, 'pr.json'), JSON.stringify([{ id: 'p1', sid: 's1', name: 'Martillo', price: 20000 }]));
    execFileSync(process.execPath, [path.join(d, 'tools', 'productos.mjs')], { cwd: d, env: { ...process.env, STORES_JSON: path.join(d, 'st.json'), PRODUCTS_JSON: path.join(d, 'pr.json') }, stdio: 'ignore' });
    const h = fs.readFileSync(path.join(d, 'p', 's1.html'), 'utf8'), ld = JSON.parse(h.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    check('v512: cada tienda visible tiene su página con nombre, dirección, teléfono, horario y productos', /<h1>Ferretería El Tornillo<\/h1>/.test(h) && /Calle 5 #8-20/.test(h) && /311 222 3344/.test(h) && /Lunes: 8:00 a\. m\. a 6:00 p\. m\./.test(h) && /Martillo/.test(h));
    check('v512: la página trae los datos de la tienda para Google (Store, dirección, teléfono y horario)', ld['@type'] === 'Store' && ld.address.addressLocality === 'Pradera' && ld.telephone === '+57 311 222 3344' && ld.openingHoursSpecification[0].dayOfWeek === 'Monday');
    check('v512: la página solo pasa sola a la tienda cuando el enlace trae ?a=1', /\[\?&\]a=1/.test(h) && /location\.replace\("https:\/\/mipradera\.com\.co\/\?tienda=s1"\)/.test(h));
    const z = fs.readFileSync(path.join(d, 'p', 's3.html'), 'utf8');
    check('v532: al compartir una tienda sale su logo; la página sigue mostrando la foto del lugar', /og:image" content="https:\/\/r2\.example\/u\/logo\.webp"/.test(z) && /<img src="https:\/\/r2\.example\/u\/local\.webp"/.test(z) && /og:image" content="https:\/\/mipradera\.com\.co\/og-image\.png\?v=2"/.test(h));
    check('v512: las tiendas ocultas no tienen página; tiendas.json y el sitemap listan las que sí', !fs.existsSync(path.join(d, 'p', 's2.html')) && fs.readFileSync(path.join(d, 'p', 'tiendas.json'), 'utf8') === '["s1","s3"]' && /p\/s1\.html/.test(fs.readFileSync(path.join(d, 'p', 'sitemap.xml'), 'utf8')));
    fs.rmSync(d, { recursive: true, force: true });
    const seed = { 'stores/s1': { id: 's1', name: 'Ferretería El Tornillo', cat: 'Ferreterías', wa: '3112223344', zone: 'Centro', ownerKey: 'k1', ownerUid: 'u1', products: [], _o: 1 },
      'stores/s2': { id: 's2', name: 'Panadería Nueva', cat: 'Panaderías', wa: '3112223345', zone: 'Centro', ownerKey: 'k2', ownerUid: 'u2', products: [], _o: 2 } };
    const p = await abrir({ seed });
    const u = await p.evaluate(() => { __sLinkSet(['s1']); return [storeUrl('s1'), storeUrl('s2')] });
    check('v512: el enlace de una tienda con página es p/<tienda>.html?a=1', /\/p\/s1\.html\?a=1$/.test(u[0]), u[0]);
    check('v512: una tienda sin página conserva el enlace de siempre', /\?tienda=/.test(u[1]) && !/\/p\//.test(u[1]), u[1]);
    sinErrores(p, 'Página de tienda'); await p.cerrar();
  },
  async enlaceClasificado() { // v530: el enlace de un clasificado (#/c/… o ?clasificado=) y de un anuncio (?anuncio=) abre el anuncio
    const now = Date.now(), D = 864e5, seed = {};
    for (let i = 0; i < 25; i++) seed['community/x' + i] = { id: 'x' + i, ownerKey: 'k' + i, owner: 'P', pl: 'free', op: 'vendo', cat: 'hog', title: 'Otro ' + i, text: 't', price: 1000, zone: 'Centro', wa: '3001234567', img: '', ts: now - i * 1000, exp: now + 7 * D };
    seed['community/cmx586ht6rcuw'] = { id: 'cmx586ht6rcuw', ownerKey: 'kz', owner: 'Ana', pl: 'free', op: 'vendo', cat: 'tec', title: 'Plan Movil Pospago', text: 'Planes', price: 0, zone: 'Centro', wa: '3001234567', img: '', ts: now - 5 * D, exp: now + 2 * D };
    seed['ads/a1'] = { id: 'a1', type: 'arr', title: 'Casa de 2 habitaciones', price: 450000, zone: 'Centro', wa: '3117045451', imgs: [], f: { ptype: 'Casa', beds: 2 }, ts: now, ownerKey: 'kq' };
    for (const ruta of ['#/c/cmx586ht6rcuw', '?clasificado=cmx586ht6rcuw', '?anuncio=a1', '#/a/a1']) {
      const p = await abrir({ seed, ruta }); await p.waitForFunction(() => view === 'ad' || (() => { const el = document.querySelector('[data-cid="cmx586ht6rcuw"]'), b = el && el.getBoundingClientRect(); return !!b && b.top < innerHeight && b.bottom > 0 })(), null, { timeout: 8000 }).catch(() => {});
      const r = await p.evaluate(() => { const el = document.querySelector('[data-cid="cmx586ht6rcuw"]'), b = el && el.getBoundingClientRect(); return { view, ad: typeof curAd !== 'undefined' ? curAd : '', url: location.search + location.hash, ve: !!b && b.top < innerHeight && b.bottom > 0 } });
      if (/c/.test(ruta.slice(0, 3)) || ruta.startsWith('?clas')) check('v530: ' + ruta + ' abre Clasificados con ese anuncio a la vista (antes abría el inicio)', r.view === 'com' && r.ve && r.url === '#/comunidad', JSON.stringify(r));
      else check('v530: ' + ruta + ' abre el anuncio', r.view === 'ad' && r.ad === 'a1' && r.url === '#/a/a1', JSON.stringify(r));
      sinErrores(p, 'Enlace ' + ruta); await p.cerrar();
    }
  },
  async ocultarNumero() { // v533: «No mostrar mi número» en la tienda: sin número, sin llamar, sin WhatsApp y sin carrito
    const seed = { 'stores/s1': { id: 's1', name: 'Vitrina Sola', cat: 'Otros', wa: '3112223344', wa2: '3209998877', zone: 'Centro', addr: 'Calle 5 # 8-20', ownerKey: 'kA', ownerUid: 'uA', notel: true, sedes: [{ n: 'Sede Norte', addr: 'Carrera 10', tel: '3157654321' }], _o: 1 },
      'stores/s2': { id: 's2', name: 'Panadería Abierta', cat: 'Otros', wa: '3112225566', zone: 'Centro', addr: 'Calle 6 # 1-2', ownerKey: 'kB', ownerUid: 'uB', _o: 2 },
      'products/s1__p1': { id: 'p1', sid: 's1', name: 'Silla', price: 90000, imgs: [], ownerKey: 'kA', _o: 1 }, 'products/s2__p2': { id: 'p2', sid: 's2', name: 'Pan', price: 2000, imgs: [], ownerKey: 'kB', _o: 2 } };
    let p = await abrir({ seed });
    const ver = () => p.evaluate(() => { const v = e => e.offsetParent !== null; return { tel: [...document.querySelectorAll('a[href^="tel:"],a[href*="wa.me"]')].filter(v).map(a => a.getAttribute('href')), fila: [...document.querySelectorAll('.si-r')].filter(v).map(r => r.textContent.trim().slice(0, 14)), add: [...document.querySelectorAll('[data-act="add"],[data-act="ask"]')].filter(v).length } });
    await p.evaluate(() => { cur = 's1'; view = 'store'; render() }); await p.waitForTimeout(500);
    const a = await ver();
    check('v533: la tienda con «No mostrar mi número» no muestra su número, el otro teléfono ni el de su sede', !a.tel.some(h => /3112223344|3209998877|3157654321/.test(h)) && !a.fila.some(t => /^(Teléfono|Otro teléfono)/.test(t)), JSON.stringify(a));
    check('v533: sin WhatsApp no salen «Agregar al carrito» ni «Preguntar» en esa tienda', a.add === 0, JSON.stringify(a));
    const w = await p.evaluate(async () => { const r = window.open('https://wa.me/573112223344?text=Hola'); const b = document.createElement('button'); b.setAttribute('data-act', 'hubWa'); b.setAttribute('data-id', 's1'); document.body.appendChild(b); b.click(); b.remove(); await new Promise(z => setTimeout(z, 150)); return { r, aviso: /no recibe mensajes ni pedidos por WhatsApp/.test(document.body.textContent) } });
    check('v533: si un botón se escapa, no abre WhatsApp con ese número y avisa', w.r === null && w.aviso, JSON.stringify(w));
    await p.evaluate(() => { cur = 's2'; render() }); await p.waitForTimeout(500);
    const b = await ver();
    check('v533: una tienda sin la casilla sigue con su teléfono y «Agregar al carrito»', b.fila.some(t => /^Teléfono/.test(t)) && b.add > 0, JSON.stringify(b));
    sinErrores(p, 'No mostrar mi número (visitante)'); await p.cerrar();
    p = await abrir({ admin: true, seed });
    await p.evaluate(() => { closeModal(1); cur = 's1'; view = 'store'; render() }); await p.waitForTimeout(400);
    check('v533: el administrador sí ve el número de la tienda', (await ver()).tel.some(h => /3112223344/.test(h)));
    await p.evaluate(() => { editShop() }); await p.waitForTimeout(500);
    const f = await p.evaluate(() => { const c = document.getElementById('x-notel'); if (!c) return null; if (window.qhPasos) qhPasos.ver('#x-notel'); const tab = document.querySelector('.wztab [aria-selected="true"]'); return { marcada: c.checked, tab: tab ? tab.textContent.trim() : '', ve: c.offsetParent !== null } });
    check('v533: «Editar tienda» tiene la casilla en Contacto, marcada si la tienda ya oculta su número', !!f && f.marcada && f.ve && (!f.tab || /Contacto/.test(f.tab)), JSON.stringify(f));
    await p.evaluate(() => { document.getElementById('x-notel').checked = false; document.querySelector('[data-act="saveEditShop"]').click() }); await p.waitForTimeout(900);
    const g = await p.evaluate(async () => ({ m: S.stores.find(x => x.id === 's1').notel, d: (await firebase.firestore().collection('stores').doc('s1').get()).data().notel }));
    check('v533: al desmarcarla y guardar, la tienda vuelve a mostrar su número (también en la base de datos)', g.m === false && g.d === false, JSON.stringify(g));
    await p.evaluate(() => { closeModal(1); cur = 's2'; view = 'store'; render(); editShop() }); await p.waitForTimeout(500);
    const f2 = await p.evaluate(() => { const c = document.getElementById('x-notel'); if (!c) return null; if (window.qhPasos) qhPasos.ver('#x-notel'); return { ve: c.offsetParent !== null, dentroOculto: !!c.closest('[hidden]'), marcada: c.checked } });
    check('v533: en una tienda sin otro teléfono la casilla también se ve (no queda dentro del bloque escondido)', !!f2 && f2.ve && !f2.dentroOculto && !f2.marcada, JSON.stringify(f2));
    sinErrores(p, 'No mostrar mi número (administrador)'); await p.cerrar();
    const os = require('os'), { execFileSync } = require('child_process');
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'v533-')); fs.mkdirSync(path.join(d, 'tools'));
    for (const x of ['productos.mjs', 'fs-auth.mjs']) fs.copyFileSync(path.join(__dirname, '../../tools', x), path.join(d, 'tools', x));
    fs.writeFileSync(path.join(d, 'st.json'), JSON.stringify([{ id: 's1', name: 'Vitrina Sola', cat: 'Otros', wa: '3112223344', notel: true }]));
    fs.writeFileSync(path.join(d, 'vacio.json'), '[]');
    execFileSync(process.execPath, [path.join(d, 'tools', 'productos.mjs')], { cwd: d, env: { ...process.env, STORES_JSON: path.join(d, 'st.json'), PRODUCTS_JSON: path.join(d, 'vacio.json'), COMMUNITY_JSON: path.join(d, 'vacio.json'), ADS_JSON: path.join(d, 'vacio.json') }, stdio: 'ignore' });
    const h = fs.readFileSync(path.join(d, 'p', 's1.html'), 'utf8'); fs.rmSync(d, { recursive: true, force: true });
    check('v533: la página de la tienda para Google no lleva su teléfono ni WhatsApp', !/311 222 3344|wa\.me|telephone/.test(h));
  },
  async gifCarrusel() { // v535: un GIF animado en el carrusel del inicio se guarda tal cual (sin recortar ni reducir)
    const CUAD = 'R0lGODlhFAAUAIEAAABb7wAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQAFAAAACwAAAAAFAAUAAAIIgABCBxIsKDBgwgTKlzIsKHDhxAjSpxIsaLFixgzatxoMSAAIfkEARQAAQAsAAAAABQAFACBAAAAAAAAAAAAAAAACCIAAQgcSLCgwYMIEypcyLChw4cQI0qcSLGixYsYM2rcaDEgADs=';
    const RECT = 'R0lGODlhKAAUAIEAAABb7wAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQAFAAAACwAAAAAKAAUAAAIMAABCBxIsKDBgwgTKlzIsKHDhxAjSpxIsaLFixgzatzIsaPHjyBDihxJsqTJkxQDAgAh+QQBFAABACwAAAAAKAAUAIEAAAAAAAAAAAAAAAAIMAABCBxIsKDBgwgTKlzIsKHDhxAjSpxIsaLFixgzatzIsaPHjyBDihxJsqTJkxQDAgA7';
    const p = await abrir({ admin: true });
    await p.evaluate(() => { closeModal(1); view = 'admin'; at = 'pub'; render() }); await p.waitForTimeout(400);
    check('v535: el panel dice que se puede subir un GIF animado al carrusel', await p.evaluate(() => /GIF animado/.test((document.getElementById('v535-n') || {}).textContent || '')));
    const subir = (archivos) => p.evaluate(async (L) => { const i = document.getElementById('bn-f'), dt = new DataTransfer();
      for (const [n, b64, extra] of L) { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); dt.items.add(new File(extra ? [bin, new Uint8Array(extra)] : [bin], n, { type: 'image/gif' })) }
      i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(z => setTimeout(z, 900));
      return { n: S.banners.length, ult: (S.banners[S.banners.length - 1] || {}).img || '', txt: document.body.textContent } }, archivos);
    const a = await subir([['logo.gif', CUAD]]);
    check('v535: el GIF se guarda tal cual, sin recortar ni reducir (conserva su animación)', a.n === 1 && a.ult === 'data:image/gif;base64,' + CUAD, a.ult.slice(0, 60));
    const db = await p.evaluate(() => Object.entries(window.__fake.docs).filter(([k]) => k.startsWith('banners/')).map(([, v]) => v.img.slice(0, 22)));
    check('v535: queda guardado en la base de datos (banners)', db.includes('data:image/gif;base64,'), JSON.stringify(db));
    const b = await subir([['ancho.gif', RECT]]);
    check('v535: un GIF que no es cuadrado se guarda y avisa que se recorta por los lados', b.n === 2 && /no es cuadrado \(40 × 20\)/.test(b.txt));
    const c = await subir([['pesado.gif', CUAD, 760 * 1024]]);
    check('v535: un GIF de más de 700 KB no se guarda y dice cuánto pesa', c.n === 2 && /pesa \d+ KB: el máximo es 700 KB/.test(c.txt));
    const png = await p.evaluate(async () => { const cv = document.createElement('canvas'); cv.width = cv.height = 40; cv.getContext('2d').fillRect(0, 0, 40, 40);
      const bl = await new Promise(z => cv.toBlob(z, 'image/png')), i = document.getElementById('bn-f'), dt = new DataTransfer(); dt.items.add(new File([bl], 'foto.png', { type: 'image/png' }));
      i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(z => setTimeout(z, 800)); const h = document.querySelector('#crp h2'); return h ? h.textContent : '' });
    check('v535: una foto normal sigue el camino de siempre (se abre «Ajusta la imagen del carrusel»)', /Ajusta la imagen del carrusel/.test(png), png);
    await p.evaluate(() => { const c = document.getElementById('crp'); if (c) c.remove() }); await p.waitForTimeout(200);
    await p.evaluate(() => { view = 'home'; render() }); await p.waitForTimeout(500);
    check('v535: el carrusel del inicio muestra el GIF', await p.evaluate(() => [...document.querySelectorAll('#bnt img,.bns img')].some(i => /^data:image\/gif/.test(i.getAttribute('src')))));
    sinErrores(p, 'GIF en el carrusel'); await p.cerrar();
  },
  async precargaGif() { // v536: precarga a pantalla completa con la imagen de la precarga; se quita cuando el GIF termina una vuelta y llegaron los datos
    const GIF = 'data:image/gif;base64,R0lGODlhFAAUAIEAAABb7wAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQAyAAAACwAAAAAFAAUAAAIIgABCBxIsKDBgwgTKlzIsKHDhxAjSpxIsaLFixgzatxoMSAAIfkEAcgAAQAsAAAAABQAFACBAAAAAAAAAAAAAAAACCIAAQgcSLCgwYMIEypcyLChw4cQI0qcSLGixYsYM2rcaDEgADs='; // 2 cuadros de 2 s = 4 s
    const OSC = GIF.replace('AABb7w', 'AACG/Q');
    const seed = { 'stores/s1': { id: 's1', name: 'Dulces de la Abuela', desc: 'Dulces', cat: 'Otros', wa: '3001234567', ownerKey: 'kO', pexp: Date.now() + 30 * 864e5, products: [], _o: 1 } };
    const p = await abrir({ seed });
    await p.context().addInitScript(([a, b]) => { window.__fbDemora = 500; if (!sessionStorage.getItem('sinPrecarga')) localStorage.setItem('qh_splash', JSON.stringify({ s: a, d: b })); else localStorage.removeItem('qh_splash') }, [GIF, OSC]);
    const ver = () => p.evaluate(() => { const o = document.getElementById('v536'), r = o && o.getBoundingClientRect(), i = o && o.querySelector('img');
      return { hay: !!o, tapa: !!r && r.width >= innerWidth && r.height >= innerHeight, fondo: o ? getComputedStyle(o).backgroundColor : '', src: i ? i.getAttribute('src') : '', dur: window.qhPrecarga ? qhPrecarga.dur() : -1, tiendas: /Dulces de la Abuela/.test(document.getElementById('app') ? document.getElementById('app').innerText : '') } });
    await p.goto(base + '/index.html?r=10'); await p.waitForTimeout(150);
    const a = await ver();
    check('v536: al abrir la página, la precarga tapa toda la pantalla con la imagen de la precarga', a.hay && a.tapa && a.src === GIF && a.fondo === 'rgb(255, 255, 255)', JSON.stringify({ ...a, src: a.src.slice(0, 30) }));
    await p.waitForTimeout(1800);
    const b = await ver();
    check('v536: aunque ya llegaron los datos, la precarga sigue hasta que el GIF termina su vuelta (4 s)', b.hay && b.tiendas && b.dur === 4000, JSON.stringify({ hay: b.hay, tiendas: b.tiendas, dur: b.dur }));
    await p.waitForTimeout(2600);
    const c = await ver();
    check('v536: al terminar la vuelta del GIF la precarga se va y se ve la página', !c.hay && c.tiendas, JSON.stringify({ hay: c.hay, tiendas: c.tiendas }));
    await p.emulateMedia({ colorScheme: 'dark' }); await p.goto(base + '/index.html?r=11'); await p.waitForTimeout(150);
    const d = await ver();
    check('v536: en modo oscuro, la imagen de la precarga oscura sobre fondo oscuro', d.hay && d.src === OSC && d.fondo === 'rgb(10, 11, 15)', JSON.stringify({ hay: d.hay, src: d.src.slice(0, 30), fondo: d.fondo }));
    check('v538: la imagen de la precarga no lleva el fondo con brillo de las imágenes que cargan (no se ve un cuadro detrás del GIF)', await p.evaluate(() => { const i = document.querySelector('#v536 img'), c = i && getComputedStyle(i); return !!c && c.backgroundImage === 'none' && c.animationName === 'none' }));
    await p.waitForTimeout(4500);
    check('v536: en modo oscuro, sin logo propio, el encabezado usa el logo oscuro', await p.evaluate(() => /logo-mp-oscuro\.webp$/.test((document.querySelector('#home img') || {}).getAttribute ? document.querySelector('#home img').getAttribute('src') : '')));
    await p.emulateMedia({ colorScheme: 'light' }); await p.goto(base + '/index.html?panel&r=12'); await p.waitForTimeout(150);
    check('v536: en el panel no sale la precarga', !(await ver()).hay);
    await p.evaluate(() => sessionStorage.setItem('sinPrecarga', '1')); await p.goto(base + '/index.html?r=13'); await p.waitForTimeout(150);
    check('v536: sin imagen de la precarga sigue lo de siempre (cajas grises de la v448)', await p.evaluate(() => !document.getElementById('v536') && !!document.querySelector('#app .esq')));
    await p.waitForTimeout(800); sinErrores(p, 'Precarga a pantalla completa'); await p.cerrar();
  },
  async gifBanners() { // v539: GIF en «Banner superior del inicio» (topAds) y ese bloque antes del carrusel en el panel
    const ANCHO = 'R0lGODlhKAAUAIEAAABb7wAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQAFAAAACwAAAAAKAAUAAAIMAABCBxIsKDBgwgTKlzIsKHDhxAjSpxIsaLFixgzatzIsaPHjyBDihxJsqTJkxQDAgAh+QQBFAABACwAAAAAKAAUAIEAAAAAAAAAAAAAAAAIMAABCBxIsKDBgwgTKlzIsKHDhxAjSpxIsaLFixgzatzIsaPHjyBDihxJsqTJkxQDAgA7'; // 40 x 20 (2:1)
    const CUAD = 'R0lGODlhFAAUAIEAAABb7wAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQAFAAAACwAAAAAFAAUAAAIIgABCBxIsKDBgwgTKlzIsKHDhxAjSpxIsaLFixgzatxoMSAAIfkEARQAAQAsAAAAABQAFACBAAAAAAAAAAAAAAAACCIAAQgcSLCgwYMIEypcyLChw4cQI0qcSLGixYsYM2rcaDEgADs=';
    const p = await abrir({ admin: true });
    await p.evaluate(() => { closeModal(1); view = 'admin'; at = 'pub'; render() }); await p.waitForTimeout(400);
    const o = await p.evaluate(() => { const h = [...document.querySelectorAll('.cg h3')].map(x => x.textContent.trim()); return { sup: h.indexOf('Banner superior del inicio'), car: h.indexOf('Publicidad del inicio (carrusel)'), nota: !!document.querySelector('#tb-f- + .v539n') } });
    check('v539: en el panel, «Banner superior del inicio» sale antes de «Publicidad del inicio (carrusel)»', o.sup >= 0 && o.car >= 0 && o.sup < o.car, JSON.stringify(o));
    check('v539: debajo de «Agregar banners» dice que se puede subir un GIF', o.nota);
    const subir = (b64, n) => p.evaluate(async ([b, n]) => { const i = document.getElementById('tb-f-'), dt = new DataTransfer(); dt.items.add(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], n, { type: 'image/gif' }));
      i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(z => setTimeout(z, 900));
      const l = (S.topAds || []).filter(x => (x.k || '') === ''); return { n: l.length, ult: (l[l.length - 1] || {}).img || '', txt: document.body.textContent } }, [b64, n]);
    const a = await subir(ANCHO, 'banner.gif');
    check('v539: un GIF en el banner superior se guarda tal cual (sin recortar ni reducir)', a.n === 1 && a.ult === 'data:image/gif;base64,' + ANCHO, a.ult.slice(0, 50));
    const b = await subir(CUAD, 'cuadrado.gif');
    check('v539: un GIF que no es 2:1 se guarda y avisa que se recorta', b.n === 2 && /mide 20 × 20: este espacio es/.test(b.txt));
    const png = await p.evaluate(async () => { const cv = document.createElement('canvas'); cv.width = 80; cv.height = 40; cv.getContext('2d').fillRect(0, 0, 80, 40);
      const bl = await new Promise(z => cv.toBlob(z, 'image/png')), i = document.getElementById('tb-f-'), dt = new DataTransfer(); dt.items.add(new File([bl], 'foto.png', { type: 'image/png' }));
      i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(z => setTimeout(z, 800)); const h = document.querySelector('#crp h2'), t = h ? h.textContent : ''; const c = document.getElementById('crp'); if (c) c.remove(); return t });
    check('v539: una foto normal sigue el camino de siempre (se abre «Ajusta el banner»)', /Ajusta el banner/.test(png), png);
    await p.evaluate(() => { view = 'home'; render() }); await p.waitForTimeout(600);
    check('v539: el inicio muestra el GIF del banner superior', await p.evaluate(() => [...document.querySelectorAll('img')].some(i => /^data:image\/gif/.test(i.getAttribute('src') || ''))));
    sinErrores(p, 'GIF en los banners'); await p.cerrar();
  },
  async filasEnMovimiento() { // v540: «Avisos destacados» pasa solo cada 4,5 s; «Tiendas verificadas» se desliza sin parar
    const now = Date.now(), D = 864e5;
    const ad = (id, type, ts, f) => ({ id, type, title: 'Anuncio ' + id, price: 1000, zone: 'Centro', desc: '', imgs: [], owner: 'Marta', wa: '3001234567', ownerKey: 'kB', ownerUid: 'uB', ts, _o: 1, f });
    const seed = { 'ads/a1': ad('a1', 'arr', now - 10 * D, { ptype: 'Apartamento' }), 'ads/a2': ad('a2', 'veh', now - D, { vtype: 'Moto' }), 'ads/a3': ad('a3', 'casa', now - 2 * D, { ptype: 'Casa' }),
      'community/c1': { id: 'c1', ownerKey: 'kC', owner: 'Luis', pl: 'c7', op: 'vendo', cat: 'hog', title: 'Vendo nevera', text: '', price: 1, zone: 'San José', wa: '3001234567', img: '', ts: now - 20 * D, exp: now + 7 * D } };
    for (let i = 1; i <= 10; i++) seed['stores/v' + i] = { id: 'v' + i, name: 'Tienda verificada ' + i, cat: 'Otros', wa: '30012345' + String(i).padStart(2, '0'), verified: true, ownerKey: 'k' + i, _o: i };
    const p = await abrir({ seed });
    await p.evaluate(() => { try { QH.comListen() } catch (e) {} }); await p.waitForTimeout(1200);
    await p.evaluate(() => { view = 'home'; render(); const s = document.querySelector('.v518s'); if (s) s.scrollIntoView({ block: 'center' }) }); await p.waitForTimeout(300);
    const a0 = await p.evaluate(() => document.querySelector('.v518s').scrollLeft);
    await p.waitForTimeout(5200);
    const a1 = await p.evaluate(() => document.querySelector('.v518s').scrollLeft);
    check('v540: «Avisos destacados» pasa sola a la siguiente tarjeta', Math.abs(a1 - a0) > 50, a0 + ' → ' + a1);
    await p.evaluate(() => { const s = document.querySelector('.v518s'); s.scrollTo({ left: 0 }); s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })) }); await p.waitForTimeout(5000);
    check('v540: si alguien toca la fila de avisos, se queda quieta un rato', await p.evaluate(() => document.querySelector('.v518s').scrollLeft) < 5);
    await p.evaluate(() => { const s = document.querySelector('.v502s'); s.scrollIntoView({ block: 'center' }) }); await p.waitForTimeout(400);
    const t0 = await p.evaluate(() => document.querySelector('.v502s').scrollLeft); await p.waitForTimeout(1500);
    const t = await p.evaluate(() => { const s = document.querySelector('.v502s'), k = s.querySelectorAll('[data-v540c]'); return { x: s.scrollLeft, copias: k.length, ocultas: [...k].every(c => c.getAttribute('aria-hidden') === 'true' && c.tabIndex === -1) } });
    check('v540: «Tiendas verificadas» se desliza continuamente (unos 35 px por segundo)', t.x - t0 > 25, t0 + ' → ' + t.x);
    check('v540: la cinta lleva una copia de las tiendas, oculta para lectores de pantalla y sin foco', t.copias === 10 && t.ocultas, JSON.stringify(t));
    await p.evaluate(() => document.querySelector('.v502s').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); const u0 = await p.evaluate(() => document.querySelector('.v502s').scrollLeft); await p.waitForTimeout(1000);
    check('v540: al tocar la cinta de tiendas se detiene', Math.abs(await p.evaluate(() => document.querySelector('.v502s').scrollLeft) - u0) < 2);
    await p.evaluate(() => document.querySelector('.v502s [data-v540c]').click()); await p.waitForTimeout(400);
    check('v540: tocar una tienda de la copia abre esa tienda', await p.evaluate(() => view === 'store' && /^v\d+$/.test(cur)));
    sinErrores(p, 'Filas en movimiento'); await p.cerrar();
  },
  async paginaAnuncio() { // v528: página de cada anuncio (tools/productos.mjs) con su foto, y el enlace que comparte la página
    const os = require('os'), { execFileSync } = require('child_process'), now = Date.now(), D = 864e5;
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'v528-')); fs.mkdirSync(path.join(d, 'tools'));
    for (const f of ['productos.mjs', 'fs-auth.mjs']) fs.copyFileSync(path.join(__dirname, '../../tools', f), path.join(d, 'tools', f));
    const jpg = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString('base64'), J = (n, v) => { fs.writeFileSync(path.join(d, n), JSON.stringify(v)); return path.join(d, n) };
    const env = { ...process.env, STORES_JSON: J('st.json', []), PRODUCTS_JSON: J('pr.json', []),
      COMMUNITY_JSON: J('com.json', [{ id: 'c1', title: 'Plan Movil Pospago', text: 'Minutos ilimitados', price: 45000, zone: 'Centro', img: jpg, exp: now + D }, { id: 'c2', title: 'Vencido', exp: now - 1000 }, { id: 'c3', title: 'Dado de baja', exp: now + D, hid: true }]),
      ADS_JSON: J('ads.json', [{ id: 'a1', type: 'arr', title: 'Casa de 3 habitaciones', price: 900000, zone: 'Centro', imgs: ['https://r2.example/u/1.webp'], f: { ptype: 'Casa' }, ts: now }, { id: 'a2', type: 'veh', title: 'Moto', price: 1, f: {}, ts: now, closed: true }, { id: 'a3', type: 'casa', title: 'Lote', price: 1, ts: now - 61 * D }, { id: 'a4', type: 'arr', title: 'Apartamento sin fotos', price: 1, imgs: [], f: { ptype: 'Apartamento' }, ts: now }, { id: 'a5', type: 'casa', title: 'Local sin fotos', price: 1, f: { ptype: 'Local' }, ts: now }]) };
    execFileSync(process.execPath, [path.join(d, 'tools', 'productos.mjs')], { cwd: d, env, stdio: 'ignore' });
    const c = fs.readFileSync(path.join(d, 'p', 'c', 'c1.html'), 'utf8'), a = fs.readFileSync(path.join(d, 'p', 'a', 'a1.html'), 'utf8');
    check('v528: el clasificado tiene su página con su foto, título y precio para WhatsApp', /og:image" content="https:\/\/mipradera\.com\.co\/p\/img\/c-c1\.jpg"/.test(c) && /og:title" content="Plan Movil Pospago – \$\s45\.000"/.test(c) && fs.existsSync(path.join(d, 'p', 'img', 'c-c1.jpg')), c.slice(0, 400));
    check('v528: el arriendo tiene su página con su foto, «Casa en arriendo» y el canon al mes', /og:image" content="https:\/\/r2\.example\/u\/1\.webp"/.test(a) && /Casa en arriendo · \$\s900\.000 al mes · Centro, Pradera/.test(a));
    check('v528: al abrir la página pasa sola al anuncio', /location\.replace\("https:\/\/mipradera\.com\.co\/\?clasificado=c1"\)/.test(c) && /location\.replace\("https:\/\/mipradera\.com\.co\/\?anuncio=a1"\)/.test(a));
    check('v528: los vencidos, dados de baja y arrendados o vendidos no tienen página; anuncios.json lista los que sí', fs.readFileSync(path.join(d, 'p', 'anuncios.json'), 'utf8') === '["a/a1","a/a4","a/a5","c/c1"]' && !fs.existsSync(path.join(d, 'p', 'c', 'c2.html')) && !fs.existsSync(path.join(d, 'p', 'c', 'c3.html')) && !fs.existsSync(path.join(d, 'p', 'a', 'a2.html')) && !fs.existsSync(path.join(d, 'p', 'a', 'a3.html')));
    const a4 = fs.readFileSync(path.join(d, 'p', 'a', 'a4.html'), 'utf8'), a5 = fs.readFileSync(path.join(d, 'p', 'a', 'a5.html'), 'utf8');
    check('v529: un inmueble sin fotos muestra al compartir la imagen de muestra de su tipo (JPG); el local, la de Mi Pradera', /og:image" content="https:\/\/mipradera\.com\.co\/img\/muestra\/og\/apartamento\.jpg"/.test(a4) && /og:image" content="https:\/\/mipradera\.com\.co\/og-image\.png\?v=2"/.test(a5) && fs.existsSync(path.join(__dirname, '../../img/muestra/og/apartamento.jpg')));
    fs.rmSync(d, { recursive: true, force: true });
    const p = await abrir({});
    const u = await p.evaluate(() => { const v = [adUrl('a1'), aLink('c', 'c1')]; __aLinkSet(['a/a1', 'c/c1']); return v.concat([adUrl('a1'), aLink('c', 'c1'), adUrl('a9'), aLink('c', 'c9')]) });
    check('v528: con la página creada, el enlace del anuncio es p/a/<id>.html y el del clasificado p/c/<id>.html', /\/p\/a\/a1\.html$/.test(u[2]) && /\/p\/c\/c1\.html$/.test(u[3]), u.join(' '));
    check('v528: sin página (recién publicado) se conserva el enlace de siempre', /#\/a\/a1$/.test(u[0]) && u[1] === '' && /#\/a\/a9$/.test(u[4]) && u[5] === '', u.join(' '));
    check('v528: «Compartir» del clasificado usa la página del anuncio', /aLink\('c',ad\.id\)/.test(fs.readFileSync(path.join(__dirname, '../../src/codigo/principal/17-cmg.js'), 'utf8')));
    sinErrores(p, 'Página de anuncio'); await p.cerrar();
  },
  async preciosViejos() { // v513: «Guardar precios» deja guardados los precios que se ven y borra los viejos (codePrices)
    const p = await abrir({ admin: true, seed: { 'meta/site': { name: 'Mi Pradera', comPrices: { c3: 2000, c7: 4000, c15: 6000, c30: 10000 }, codePrices: { store_1: 30000, home_1: 30000 } } } });
    await p.evaluate(() => { closeModal(1); at = 'cod'; view = 'admin'; render() }); await p.waitForTimeout(500);
    const v = await p.evaluate(() => (document.getElementById('cp-merc1-1') || {}).value);
    check('v513: el panel muestra los precios que ve la gente (Comerciante un negocio, 1 mes: 25000)', v === '25000', String(v));
    await p.evaluate(() => document.querySelector('[data-act="codePrices"]').click()); await p.waitForTimeout(1500);
    const d = await p.evaluate(() => window.__fake.docs['meta/site']);
    check('v513: al guardar quedan guardados los precios de hoy y se borran los viejos', d && d.accPrices && d.accPrices.merc1_1 === 25000 && d.accPrices.home1_1 === 15000 && !('codePrices' in d) && d.comPrices.c3 === 2000 && d.name === 'Mi Pradera', JSON.stringify(d).slice(0, 300));
    sinErrores(p, 'Precios viejos'); await p.cerrar();
  },
  async aficheEmpleo() { // v515: afiche de los avisos de empleo
    const now = Date.now(), D = 864e5;
    const txt = 'Trabajo informal\nEmpresa: Restaurante El Fogón\nForma de trabajo: Por días · Jornada: Medio tiempo\nHorario: Lunes a sábado de 7 a. m. a 1 p. m.\nPago: $50.000 por día\nFunciones: Lavar loza, apoyar en la cocina y mantener el orden.\nRequisitos: Responsable y puntual';
    const seed = { 'community/e1': { id: 'e1', ownerKey: 'kB', owner: 'Ana Pérez', pl: 'free', op: 'oemp', cat: 'emp', sub: 'Restaurantes y cocina', title: 'Se busca: Auxiliar de cocina', text: txt, price: 50000, zone: 'Centro', wa: '3112223344', img: '', ts: now - 3600e3, exp: now + 7 * D },
      'community/e2': { id: 'e2', ownerKey: 'kC', owner: 'Luis', pl: 'free', op: 'vendo', cat: 'hog', title: 'Vendo nevera', text: 'Poco uso', price: 450000, zone: 'Centro', wa: '3001234567', img: '', ts: now - 7200e3, exp: now + 7 * D } };
    const p = await abrir({ seed });
    await p.evaluate(() => { try { QH.comListen() } catch (e) {} }); await p.waitForTimeout(1500);
    await p.evaluate(() => { view = 'com'; render() }); await p.waitForTimeout(800);
    const r = await p.evaluate(() => { const c = document.querySelector('.cmc[data-cid="e1"]'), o = document.querySelector('.cmc[data-cid="e2"]'); return { a: !!(c && c.querySelector('.v515')), t: c ? c.querySelector('.v515').textContent : '', img: c ? !!c.querySelector('img.cmi') : true, p: c ? getComputedStyle(c.querySelector('.cmb>p:not(.cmpr)') || document.body).display : '', o: !!(o && o.querySelector('.v515')) } });
    check('v515: el aviso de empleo muestra el afiche en vez de la imagen', r.a && !r.img, JSON.stringify(r).slice(0, 200));
    check('v515: el afiche trae empresa, barrio, puesto, funciones, jornada, horario, sueldo, WhatsApp y «Vigente hasta»', /Restaurante El Fogón/.test(r.t) && /Centro/.test(r.t) && /Auxiliar de cocina/.test(r.t) && /Lavar loza/.test(r.t) && /Medio tiempo/.test(r.t) && /Lunes a sábado/.test(r.t) && /\$50\.000 por día/.test(r.t) && /311 222 3344/.test(r.t) && /Vigente hasta/.test(r.t), r.t);
    check('v515: sin foto lleva la imagen de muestra con «Imagen de referencia»', /Imagen de referencia/.test(r.t));
    check('v515: el texto no se repite debajo del afiche', r.p === 'none', r.p);
    check('v515: los demás clasificados no cambian', !r.o);
    if (process.env.FOTO_V515) { await p.evaluate(() => document.querySelector('.cmc[data-cid="e1"]').scrollIntoView({ block: 'start' })); await p.evaluate(() => scrollBy(0, -70)); await p.waitForTimeout(300); await p.screenshot({ path: process.env.FOTO_V515 }) }
    await p.evaluate(() => { const a = QH.COM.find(x => x.id === 'e1'); a.imgs = ['data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="#c97"/></svg>')]; render() }); await p.waitForTimeout(400);
    check('v515: con foto, la foto va a la derecha del afiche', await p.evaluate(() => !!document.querySelector('.cmc[data-cid="e1"] .v515r > img') && !document.querySelector('.cmc[data-cid="e1"] .v515m')));
    sinErrores(p, 'Afiche de empleo'); await p.cerrar();
  },
  async postularEmpleo() { // v516: «Postular a este empleo» y «Elige cómo postular»
    const now = Date.now(), D = 864e5;
    const seed = { 'community/e1': { id: 'e1', ownerKey: 'kB', owner: 'Ana Pérez', pl: 'free', op: 'oemp', cat: 'emp', sub: 'Oficios varios', title: 'Se busca: Ayudante de bodega', text: 'Empresa: Bodega Central\nHojas de vida: por WhatsApp · al correo empleos@bodega.co', price: 0, zone: 'Centro', wa: '3112223344', img: '', ts: now, exp: now + 7 * D },
      'community/e2': { id: 'e2', ownerKey: 'kC', owner: 'Luis', pl: 'free', op: 'bemp', cat: 'emp', sub: 'Oficios varios', title: 'Busco empleo: Jardinero', text: 'Jornada: Por días', price: 0, zone: 'Centro', wa: '3001234567', img: '', ts: now, exp: now + 7 * D } };
    const p = await abrir({ seed }); await conCuenta(p);
    await p.evaluate(() => { try { QH.comListen() } catch (e) {} }); await p.waitForTimeout(1500);
    await p.evaluate(() => { view = 'com'; render() }); await p.waitForTimeout(800);
    const r = await p.evaluate(() => ({ p: !!document.querySelector('.cmc[data-cid="e1"] [data-v516]'), wa1: !!document.querySelector('.cmc[data-cid="e1"] [data-act="cmxWa"]'), g: !!document.querySelector('.cmc[data-cid="e1"] .v516g'), b: !!document.querySelector('.cmc[data-cid="e2"] [data-v516]'), wa2: !!document.querySelector('.cmc[data-cid="e2"] [data-act="cmxWa"]') }));
    check('v516: «Ofrezco empleo» tiene «Postular a este empleo» y guardar, en vez de WhatsApp', r.p && r.g && !r.wa1, JSON.stringify(r));
    check('v516: «Busco empleo» sigue con su WhatsApp', !r.b && r.wa2, JSON.stringify(r));
    await p.evaluate(() => document.querySelector('.cmc[data-cid="e1"] [data-v516]').click()); await p.waitForTimeout(400);
    const h = await p.evaluate(() => { const o = document.getElementById('ov'); return o ? o.textContent.replace(/\s+/g, ' ') : '' });
    check('v516: sale «Elige cómo postular» con WhatsApp, llamar y correo', /Elige cómo postular/.test(h) && /Postular por WhatsApp ?311 222 3344/.test(h) && /Llamar al anunciante/.test(h) && /empleos@bodega\.co/.test(h) && /Vigente hasta/.test(h), h.slice(0, 300));
    if (process.env.FOTO_V516) { await p.waitForTimeout(500); await p.screenshot({ path: process.env.FOTO_V516 }) }
    await p.evaluate(() => { window.__wa = []; window.open = (u) => { __wa.push(String(u)); return null }; document.querySelector('[data-v516o="wa"]').click() }); await p.waitForTimeout(300);
    const u = await p.evaluate(() => (__wa[0] || ''));
    check('v516: «Postular por WhatsApp» abre WhatsApp con el mensaje de postulación', /wa\.me\/57?3112223344/.test(u) && /postularme/.test(decodeURIComponent(u)), u);
    await p.evaluate(() => { closeModal(1); document.querySelector('.cmc[data-cid="e1"] .v516g').click() }); await p.waitForTimeout(400);
    check('v516: guardar el aviso lo deja en Favoritos', await p.evaluate(() => S.favs.includes('com:e1') && favRows().some(x => x.k === 'com' && x.id === 'e1')));
    sinErrores(p, 'Postular a este empleo'); await p.cerrar();
  },
  async empleosRelacionados() { // v517: «Empleos relacionados» debajo del aviso de empleo abierto
    const now = Date.now(), D = 864e5, em = (id, sub, zone, ts) => ({ id, ownerKey: 'k' + id, owner: 'Ana', pl: 'free', op: 'oemp', cat: 'emp', sub, title: 'Se busca: Puesto ' + id, text: 'Empresa: Empresa ' + id, price: 0, zone, wa: '3112223344', img: '', ts, exp: now + 7 * D });
    const seed = { 'community/e1': em('e1', 'Construcción', 'Centro', now - 9 * D), 'community/e2': em('e2', 'Construcción', 'Centro', now - 5 * D), 'community/e3': em('e3', 'Salud', 'Centro', now - D), 'community/e4': em('e4', 'Construcción', 'San José', now - 2 * D),
      'community/x1': { id: 'x1', ownerKey: 'kx', owner: 'Luis', pl: 'free', op: 'vendo', cat: 'hog', title: 'Vendo nevera', text: '', price: 1, zone: 'Centro', wa: '3001234567', img: '', ts: now, exp: now + 7 * D } };
    const p = await abrir({ seed });
    await p.evaluate(() => { try { QH.comListen() } catch (e) {} }); await p.waitForTimeout(1500);
    await p.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'cmxOpen'; b.dataset.id = 'e1'; document.body.appendChild(b); b.click() }); await p.waitForTimeout(900);
    const r = await p.evaluate(() => { const s = document.querySelector('.v517'); return s ? { de: s.dataset.de, prev: s.previousElementSibling && s.previousElementSibling.dataset.cid, ids: [...s.querySelectorAll('.qmc')].map(b => b.dataset.id).join(','), tags: [...s.querySelectorAll('.qmt')].map(x => x.textContent).join(','), mu: s.querySelectorAll('.qmm').length } : null });
    check('v517: al abrir un aviso de empleo sale «Empleos relacionados» justo debajo', !!r && r.de === 'e1' && r.prev === 'e1', JSON.stringify(r));
    check('v517: primero los del mismo tipo y barrio, sin el mismo aviso ni otros clasificados', r && r.ids === 'e2,e4,e3', r && r.ids);
    check('v517: cada tarjeta lleva su etiqueta («Reciente» los de 3 días o menos) y la imagen de muestra si no tiene foto', r && r.tags === 'Empleo,Reciente,Reciente' && r.mu === 3, r && r.tags + ' ' + r.mu);
    if (process.env.FOTO_V517) { await p.evaluate(() => document.querySelector('.v517').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await p.screenshot({ path: process.env.FOTO_V517 }) }
    await p.evaluate(() => document.querySelector('.v517 .qmc[data-id="e3"]').click()); await p.waitForTimeout(900);
    check('v517: tocar una tarjeta lleva a ese aviso y cambia la fila', await p.evaluate(() => { const s = document.querySelectorAll('.v517'); return s.length === 1 && s[0].dataset.de === 'e3' }));
    sinErrores(p, 'Empleos relacionados'); await p.cerrar();
  },
  async avisosDestacados() { // v518: «Avisos destacados» en el inicio
    const now = Date.now(), D = 864e5;
    const ad = (id, type, ts, f, extra) => Object.assign({ id, type, title: 'Anuncio ' + id, price: 1000, zone: 'Centro', desc: '', imgs: [], owner: 'Marta', wa: '3001234567', ownerKey: 'kB', ownerUid: 'uB', ts, _o: 1, f }, extra || {});
    const seed = { 'ads/a1': ad('a1', 'arr', now - 10 * D, { ptype: 'Apartamento' }), 'ads/a2': ad('a2', 'veh', now - D, { vtype: 'Moto' }),
      'community/c1': { id: 'c1', ownerKey: 'kC', owner: 'Luis', pl: 'c7', op: 'vendo', cat: 'hog', title: 'Vendo nevera', text: '', price: 1, zone: 'San José', wa: '3001234567', img: '', ts: now - 20 * D, exp: now + 7 * D },
      'community/e1': { id: 'e1', ownerKey: 'kE', owner: 'Ana', pl: 'free', op: 'oemp', cat: 'emp', sub: 'Salud', title: 'Se busca: Enfermera', text: '', price: 0, zone: 'Centro', wa: '3112223344', img: '', ts: now - 2 * 36e5, exp: now + 7 * D } };
    const p = await abrir({ seed });
    await p.evaluate(() => { try { QH.comListen() } catch (e) {} }); await p.waitForTimeout(1500);
    await p.evaluate(() => { view = 'home'; render(); scrollTo(0, 0) }); await p.waitForTimeout(600);
    const r = await p.evaluate(() => { const s = document.querySelector('.v518'); return s ? { ids: [...s.querySelectorAll('.qmc')].map(b => b.dataset.id).join(','), tags: [...s.querySelectorAll('.qmt')].map(x => x.textContent).join(','), img: [...s.querySelectorAll('.qmi img')].map(i => i.getAttribute('src')).join(','), dots: s.querySelectorAll('.v518d i').length, after: !!(s.previousElementSibling && s.previousElementSibling.matches('.bzcs, .bzcw, section, div')) } : null });
    check('v518: el inicio muestra «Avisos destacados» con el de plan pagado primero y luego los más recientes', !!r && r.ids === 'c1,e1,a2,a1', JSON.stringify(r));
    check('v518: etiquetas «Destacado», «Reciente» o el tipo de anuncio', r && r.tags === 'Destacado,Reciente,Reciente,Arriendo', r && r.tags);
    check('v518: los anuncios sin foto llevan su imagen de muestra', r && /img\/muestra\/moto\.webp/.test(r.img) && /img\/muestra\/apartamento\.webp/.test(r.img), r && r.img);
    check('v518: debajo, una raya por tarjeta', r && r.dots === 4);
    if (process.env.FOTO_V518) { await p.evaluate(() => document.querySelector('.v518').scrollIntoView({ block: 'center' })); await p.waitForTimeout(400); await p.screenshot({ path: process.env.FOTO_V518 }) }
    await p.evaluate(() => document.querySelector('.v518 .qmc[data-id="a2"]').click()); await p.waitForTimeout(600);
    check('v518: tocar un anuncio lo abre', await p.evaluate(() => view === 'ad' && curAd === 'a2'));
    sinErrores(p, 'Avisos destacados'); await p.cerrar();
  },
  async adminAnuncios() { // v519: el administrador crea, edita y da de baja clasificados de otras personas
    const now = Date.now(), D = 864e5;
    const seed = { 'community/c1': { id: 'c1', ownerKey: 'kB', ownerUid: 'uB', owner: 'Luis', pl: 'free', op: 'vendo', cat: 'hog', title: 'Vendo nevera', text: 'Poco uso', price: 450000, zone: 'Centro', wa: '3001234567', img: 'https://pub.example/nevera.webp', ts: now - D, exp: now + 6 * D } };
    const p = await abrir({ admin: true, seed }); await conCuenta(p); // en el panel real el administrador entra con su cuenta
    await p.evaluate(() => { try { QH.comListen() } catch (e) {} }); await p.waitForTimeout(1500);
    await p.evaluate(() => { closeModal(1); at = 'ver'; view = 'admin'; render() }); await p.waitForTimeout(500);
    const r = await p.evaluate(() => ({ crear: [...document.querySelectorAll('.v519 [data-v519n]')].map(b => b.textContent).join(','), ed: !!document.querySelector('[data-v519="ed"][data-id="c1"]'), baja: (document.querySelector('[data-v519="baja"][data-id="c1"]') || {}).textContent, del: !!document.querySelector('[data-act="cmxAdmDel"][data-id="c1"]') }));
    check('v519: Publicaciones tiene «Crear un anuncio a nombre de otra persona» con los cinco tipos', r.crear === 'Arriendo,Venta de inmueble,Vehículo,Clasificado,Empleo', r.crear);
    check('v519: cada clasificado tiene Editar, Dar de baja y Eliminar', r.ed && r.baja === 'Dar de baja' && r.del, JSON.stringify(r));
    await p.evaluate(() => { window.askC = async () => true; document.querySelector('[data-v519="baja"][data-id="c1"]').click() }); await p.waitForTimeout(800);
    const d = await p.evaluate(() => window.__fake.docs['community/c1']);
    check('v519: «Dar de baja» lo oculta sin borrarlo y conserva a su dueño', d && d.hid === true && d.ownerUid === 'uB' && d.ownerKey === 'kB', JSON.stringify(d).slice(0, 200));
    check('v519: el botón pasa a «Volver a publicar»', await p.evaluate(() => (document.querySelector('[data-v519="baja"][data-id="c1"]') || {}).textContent === 'Volver a publicar'));
    await p.evaluate(() => document.querySelector('[data-v519="ed"][data-id="c1"]').click()); await p.waitForTimeout(700);
    check('v519: «Editar» abre el formulario con los datos del aviso', await p.evaluate(() => (document.getElementById('cm-t') || {}).value === 'Vendo nevera' && (document.getElementById('cm-o') || {}).value === 'Luis'));
    await p.evaluate(() => { const t = document.getElementById('cm-t'); t.value = 'Vendo nevera grande'; t.dispatchEvent(new Event('input', { bubbles: true })); const sb = document.getElementById('cm-sub'); if (sb && !sb.value) { sb.value = [...sb.options].find(o => o.value).value; sb.dispatchEvent(new Event('change', { bubbles: true })) } comSave(document.createElement('button')) }); await p.waitForTimeout(900);
    const d2 = await p.evaluate(() => window.__fake.docs['community/c1']);
    check('v519: al guardar lo editado, el aviso cambia y sigue siendo de su dueño', d2 && d2.title === 'Vendo nevera grande' && d2.ownerUid === 'uB' && d2.ownerKey === 'kB', JSON.stringify(d2).slice(0, 120) + await p.evaluate(() => ' ERR:' + ((document.getElementById('err') || {}).textContent || '') + ' OV:' + ((document.querySelector('#ov h2') || {}).textContent || '')));
    await p.evaluate(() => { closeModal(1); at = 'ver'; view = 'admin'; render() }); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('[data-v519n="veh"]').click()); await p.waitForTimeout(600);
    check('v519: «Vehículo» abre el formulario del anuncio sin pedir rol', await p.evaluate(() => /Vender mi vehículo/.test((document.querySelector('#ov h2') || {}).textContent || '') && !!document.querySelector('#ov [id^="af-"]') && !document.querySelector('#ov .rgpn')), await p.evaluate(() => [...document.querySelectorAll('#ov [id^="af-"]')].map(x => x.id).slice(0, 8).join(',')));
    await p.evaluate(() => closeModal(1)); await p.waitForTimeout(300);
    check('v519: en el modo administrador el clasificado gratis no tiene el límite de 1 al día', await p.evaluate(() => comFreeWait() === 0));
    sinErrores(p, 'Administrador y anuncios'); await p.cerrar();
  },
  async aficheTodos() { // v520: el afiche en todos los clasificados y en el anuncio abierto de arriendos, ventas y vehículos
    const now = Date.now(), D = 864e5, foto = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="#c97"/></svg>').toString('base64');
    const seed = { 'community/c1': { id: 'c1', ownerKey: 'kB', owner: 'Luis Gómez', pl: 'free', op: 'vendo', cat: 'hog', sub: '', title: 'Vendo nevera Haceb', text: 'Poco uso, 300 litros', price: 450000, cond: 'Usado', zone: 'Centro', wa: '3001234567', img: foto, ts: now - D, exp: now + 6 * D },
      'ads/v1': { id: 'v1', type: 'veh', title: 'Vendo moto AKT 125', price: 4500000, zone: 'San José', desc: 'Al día', imgs: [foto, foto], owner: 'Marta', wa: '3112223344', ownerKey: 'kM', ownerUid: 'uM', ts: now - D, _o: 1, f: { vtype: 'Moto', brand: 'AKT', line: 'NKD 125', year: 2021 } },
      'ads/a1': { id: 'a1', type: 'arr', title: 'Apartamento de 2 habitaciones', price: 800000, zone: 'Centro', desc: '', imgs: [], owner: 'Rosa', wa: '3159998877', ownerKey: 'kR', ownerUid: 'uR', ts: now - D, _o: 1, f: { ptype: 'Apartamento', beds: 2, baths: 1 } } };
    const p = await abrir({ seed });
    await p.evaluate(() => { try { QH.comListen() } catch (e) {} }); await p.waitForTimeout(1500);
    await p.evaluate(() => { view = 'com'; render() }); await p.waitForTimeout(700);
    const c = await p.evaluate(() => { const k = document.querySelector('.cmc[data-cid="c1"]'); return k ? { af: !!k.querySelector('.v520'), t: (k.querySelector('.v520') || {}).textContent || '', zoom: !!k.querySelector('.v520 [data-act="cmxZoom"] img'), texto: getComputedStyle(k.querySelector('.cmb>p:not(.cmpr)')).display } : null });
    check('v520: el clasificado muestra el afiche con tipo, categoría, precio, estado, WhatsApp y «Vigente hasta»', c && c.af && /Vendo nevera Haceb/.test(c.t) && /Vendo/.test(c.t) && /\$450\.000/.test(c.t) && /Usado/.test(c.t) && /300 123 4567/.test(c.t) && /Vigente hasta/.test(c.t), JSON.stringify(c).slice(0, 300));
    check('v520: la foto del clasificado se sigue ampliando y el texto sigue debajo', c && c.zoom && c.texto !== 'none', JSON.stringify(c && { z: c.zoom, t: c.texto }));
    if (process.env.FOTO_V520) { await p.evaluate(() => document.querySelector('.cmc[data-cid="c1"]').scrollIntoView({ block: 'start' })); await p.evaluate(() => scrollBy(0, -70)); await p.waitForTimeout(300); await p.screenshot({ path: process.env.FOTO_V520 }) }
    await p.evaluate(() => { view = 'ad'; curAd = 'v1'; render(); scrollTo(0, 0) }); await p.waitForTimeout(700);
    const v = await p.evaluate(() => { const g = document.querySelector('.adview > .gal'); return { af: !!g.querySelector('.v520'), t: (g.querySelector('.v520') || {}).textContent || '', zoom: !!g.querySelector('.v520 [data-act="zoomAd"]'), grande: !!g.querySelector(':scope > .zoom'), thumbs: !!g.querySelector('.thumbs2') } });
    check('v520: el vehículo abierto muestra el afiche con sus datos, en vez de la foto grande', v.af && /Vendo moto AKT 125/.test(v.t) && /AKT/.test(v.t) && /2021/.test(v.t) && /311 222 3344/.test(v.t) && !v.grande, JSON.stringify(v).slice(0, 300));
    check('v520: la foto del afiche se amplía y las miniaturas siguen debajo', v.zoom && v.thumbs);
    check('v525: el vehículo dice «Se vende» y «Moto en venta»', await p.evaluate(() => (document.querySelector('.adview .v525op') || {}).textContent === 'Se vende' && (document.querySelector('.adview .tag') || {}).textContent === 'Moto en venta'));
    if (process.env.FOTO_V520B) { await p.waitForTimeout(300); await p.screenshot({ path: process.env.FOTO_V520B }) }
    await p.evaluate(() => { curAd = 'a1'; render(); scrollTo(0, 0) }); await p.waitForTimeout(700);
    const a = await p.evaluate(() => { const g = document.querySelector('.adview > .gal'); return { af: !!g.querySelector('.v520'), t: (g.querySelector('.v520') || {}).textContent || '', mu: (g.querySelector('.v520mu img') || {}).getAttribute && g.querySelector('.v520mu img').getAttribute('src') } });
    const op = await p.evaluate(() => ({ chip: (document.querySelector('.adview .v525op') || {}).textContent || '', tag: (document.querySelector('.adview .tag') || {}).textContent || '' }));
    check('v525: el arriendo dice «Se arrienda» en el afiche y «Apartamento en arriendo» en la etiqueta', op.chip === 'Se arrienda' && op.tag === 'Apartamento en arriendo', JSON.stringify(op));
    if (process.env.FOTO_V525) { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300); await p.screenshot({ path: process.env.FOTO_V525 }) }
    check('v520: el arriendo sin foto lleva el afiche con la imagen de muestra', a.af && /Apartamento/.test(a.t) && /Habitaciones/.test(a.t) && /muestra\/apartamento\.webp/.test(a.mu || ''), JSON.stringify(a).slice(0, 300));
    await p.evaluate(() => { const a = S.ads.find(x => x.id === 'a1'); a.owner = 'Jose Luis Ortega Olave'; a.title = 'Casa de 2 habitaciones cerca al parque'; Object.assign(a.f, { ptype: 'Casa', area: 72, estrato: '3', park: '', parkT: 'Sin parqueadero', furn: 'No', pets: 'Sí' }); curAd = 'a1'; render(); scrollTo(0, 0) }); await p.waitForTimeout(600);
    const b = await p.evaluate(() => { const f = document.querySelector('.adview .v520').getBoundingClientRect(), w = document.querySelector('.adview .v520 .v515w').getBoundingClientRect(), v = document.querySelector('.adview .v520 .v515v').getBoundingClientRect(); return { f: Math.round(f.bottom), w: Math.round(w.bottom), v: Math.round(v.bottom) } });
    check('v526: con mucho contenido el afiche crece y no tapa el WhatsApp ni «Vigente hasta»', b.w <= b.f && b.v <= b.f, JSON.stringify(b));
    if (process.env.FOTO_V526) { await p.screenshot({ path: process.env.FOTO_V526 }) }
    sinErrores(p, 'Afiche para todos'); await p.cerrar();
  },
  async adminCodigoPlusLargos() { // v521: el administrador edita el código plus en «Editar tienda»; nombre 80 y descripción 300 letras
    const fs = require('fs'), path = require('path');
    const tienda = { id: 's1', name: 'Asesoría en trámites de licencia de conducción', desc: 'Licencias de conducción moto y carro', cat: 'Otros', wa: '3112223344', ownerKey: 'kA', ownerUid: 'uA', addr: 'Cl. 5 # 9-56', zone: 'El Bolito', products: [], _o: 1 };
    let p = await abrir({ seed: { 'stores/s1': tienda } }); await conCuenta(p);
    await p.evaluate(() => { S.mine.push('s1'); closeModal(1); view = 'store'; cur = 's1'; render(); editShop() }); await p.waitForTimeout(500);
    const d = await p.evaluate(() => ({ plus: document.getElementById('x-plus').type, n: document.getElementById('e-name').maxLength, nv: document.getElementById('e-name').value, ds: document.getElementById('e-desc').tagName + ':' + document.getElementById('e-desc').maxLength }));
    check('v521: el dueño no ve el código plus', d.plus === 'hidden', d.plus);
    check('v521: «Editar tienda» acepta el nombre completo (80 letras) y la descripción en varios renglones (300)', d.n === 80 && d.nv === 'Asesoría en trámites de licencia de conducción' && d.ds === 'TEXTAREA:300', JSON.stringify(d));
    sinErrores(p, 'Largos (dueño)'); await p.cerrar();
    p = await abrir({ admin: true, seed: { 'stores/s1': tienda } }); await conCuenta(p);
    await p.evaluate(() => { closeModal(1); S.mine.push('s1'); view = 'store'; cur = 's1'; render(); editShop() }); await p.waitForTimeout(500);
    await p.evaluate(() => qhPasos.ver('#x-plus')); await p.waitForTimeout(200);
    const a = await p.evaluate(() => { const i = document.getElementById('x-plus'), l = document.querySelector('label[for="x-plus"]'); return { t: i.type, vis: i.offsetParent !== null, l: l && l.textContent } });
    check('v521: en el modo administrador, Ubicación muestra «Código plus (solo el administrador)»', a.t === 'text' && a.vis && /Código plus \(solo el administrador\)/.test(a.l || ''), JSON.stringify(a));
    await p.evaluate(() => { const i = document.getElementById('x-plus'); i.value = '6R5G+QX Pradera'; i.dispatchEvent(new Event('input', { bubbles: true })) });
    check('v521: lo que escribe el administrador va en la tienda al guardar', await p.evaluate(() => readHours().plus === '6R5G+QX Pradera'));
    sinErrores(p, 'Código plus (administrador)'); await p.cerrar();
    const h = fs.readFileSync(path.join(ROOT, 'inscribir.html'), 'utf8');
    check('v521: la inscripción acepta el nombre de 80 letras y la descripción de 300', /id="negocio" type="text" maxlength="80"/.test(h) && /id="desc" maxlength="300"/.test(h) && /' \/ 300'/.test(h));
  },
  async horarioOrdenado() { // v522: cada tramo del horario en su renglón, sin partirse
    const h = '08:00-11:00,13:30-16:00';
    const tienda = { id: 's1', name: 'Asesoría en trámites', cat: 'Otros', wa: '3112223344', ownerKey: 'kA', addr: 'Cl. 5 # 9-56', zone: 'El Bolito', products: [], _o: 1, hrs: { 0: h, 1: h, 2: h, 3: h, 4: h, 5: '08:00-11:00' }, days: [0, 1, 2, 3, 4, 5] };
    const p = await abrir({ seed: { 'stores/s1': tienda } });
    await p.evaluate(() => { view = 'store'; cur = 's1'; render() }); await p.waitForTimeout(500);
    const r = await p.evaluate(() => [...document.querySelectorAll('.si-h li')].map(li => (li.querySelector('b') || {}).textContent + '=' + [...li.querySelectorAll('span i')].map(i => i.textContent + (i.getClientRects().length === 1 ? '' : '(partido)')).join('|')));
    check('v522: el horario va con cada tramo en su renglón y sin partirse', r.join(' / ') === 'Lun a Vie=8:00 a. m. – 11:00 a. m.|1:30 p. m. – 4:00 p. m. / Sáb=8:00 a. m. – 11:00 a. m.', r.join(' / '));
    if (process.env.FOTO_V522) { await p.evaluate(() => document.querySelector('.si-h').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await p.screenshot({ path: process.env.FOTO_V522 }) }
    sinErrores(p, 'Horario ordenado'); await p.cerrar();
  },
  async irArribaAbajo() { // v523: botones «Ir arriba» e «Ir abajo»
    const p = await abrir({});
    await p.evaluate(() => { const d = document.createElement('div'); d.style.height = '4000px'; d.id = 'largo'; document.getElementById('app').appendChild(d); scrollTo(0, 0) }); await p.waitForTimeout(400);
    const st = () => p.evaluate(() => ({ up: document.querySelector('[data-v523="up"]').classList.contains('on'), dn: document.querySelector('[data-v523="dn"]').classList.contains('on') }));
    let s = await st();
    check('v523: arriba del todo solo sale «Ir abajo»', !s.up && s.dn, JSON.stringify(s));
    await p.evaluate(() => document.querySelector('[data-v523="dn"]').click()); await p.waitForTimeout(1200);
    s = await st(); const y = await p.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 5);
    check('v523: «Ir abajo» lleva al final y ahí solo sale «Ir arriba»', y && s.up && !s.dn, JSON.stringify(s));
    await p.evaluate(() => document.querySelector('[data-v523="up"]').click()); await p.waitForTimeout(1200);
    check('v523: «Ir arriba» vuelve al principio', await p.evaluate(() => scrollY === 0));
    await p.evaluate(() => { scrollTo(0, 1500); modal('<h2>Prueba</h2>') }); await p.waitForTimeout(400);
    s = await st();
    check('v523: con una ventana abierta no salen', !s.up && !s.dn, JSON.stringify(s));
    await p.evaluate(() => closeModal(1)); await p.waitForTimeout(400);
    const r = await p.evaluate(() => { const b = document.querySelector('.v523').getBoundingClientRect(), n = document.getElementById('bnav'), nb = n ? n.getBoundingClientRect() : { top: innerHeight }; return b.bottom <= nb.top && b.right <= innerWidth });
    check('v523: en el celular quedan encima de la barra de abajo', r);
    if (process.env.FOTO_V523) { await p.screenshot({ path: process.env.FOTO_V523 }) }
    sinErrores(p, 'Ir arriba / abajo'); await p.cerrar();
  },
  async computador() { // v524: arreglos para computador (1280 px); v522: horario ordenado en la caja de compra
    const h = '08:00-11:00,13:30-16:00';
    const seed = { 'stores/s1': { id: 's1', name: 'Ferretería', cat: 'Ferreterías', wa: '3112223344', ownerKey: 'kA', addr: 'Calle 5', zone: 'Centro', products: [], _o: 1, hrs: { 0: h, 5: '08:00-11:00' }, days: [0, 5] },
      'products/s1__p1': { id: 'p1', sid: 's1', name: 'Taladro', price: 189000, imgs: [], ownerKey: 'kA', _o: 1 },
      'community/c1': { id: 'c1', ownerKey: 'kC', owner: 'Luis', pl: 'free', op: 'vendo', cat: 'hog', title: 'Vendo nevera', text: '', price: 1, zone: 'Centro', wa: '3001234567', img: 'https://pub.example/n.webp', ts: Date.now(), exp: Date.now() + 864e5 } };
    const p = await abrir({ seed, ancho: 1280, alto: 800 });
    await p.evaluate(() => { try { QH.comListen() } catch (e) {} }); await p.waitForTimeout(1200);
    await p.evaluate(() => { view = 'prod'; cur = 's1'; curP = 'p1'; render() }); await p.waitForTimeout(500);
    const r = await p.evaluate(() => [...document.querySelectorAll('.pvb .si-h li')].map(li => li.querySelector('b').textContent + '=' + li.querySelectorAll('span i').length).join(','));
    check('v522: la caja de compra del producto muestra el horario ordenado', r === 'Lun=2,Sáb=1', r);
    await p.evaluate(() => { view = 'com'; render() }); await p.waitForTimeout(600);
    const m = await p.evaluate(() => { const mu = document.querySelector('.mu'), dl = document.querySelector('.v515 dl'); return { w: mu ? Math.round(mu.getBoundingClientRect().width) : 0, ac: dl ? getComputedStyle(dl).alignContent : '' } });
    check('v524: en el computador el Muro va en una columna de 680 px y los datos del afiche quedan juntos arriba', m.w > 0 && m.w <= 680 && m.ac === 'start', JSON.stringify(m));
    sinErrores(p, 'Computador'); await p.cerrar();
  },
  async publicidadNoFija() { // v527: en el computador la publicidad de arriba baja con la página (no se queda pegada al encabezado)
    const im = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="#1d6ff2"/></svg>').toString('base64');
    const seed = { 'stores/s1': { id: 's1', name: 'Tienda', cat: 'Otros', wa: '3112223344', ownerKey: 'k', products: [], _o: 1 } };
    let p = await abrir({ ancho: 1280, alto: 800, seed });
    await p.evaluate(im => { S.topAds = [{ img: im }]; view = 'home'; cat = ''; shopsOpen = false; render(); scrollTo(0, 0) }, im); await p.waitForTimeout(800);
    const a0 = await p.evaluate(() => ({ dentro: !!document.querySelector('header #hbn'), top: Math.round(document.querySelector('#hbn .tbs').getBoundingClientRect().top) }));
    await p.evaluate(() => scrollTo(0, 900)); await p.waitForTimeout(500);
    const a1 = await p.evaluate(() => Math.round(document.querySelector('#hbn .tbs').getBoundingClientRect().bottom));
    check('v527: en el computador la publicidad va debajo del encabezado y sube al bajar la página', !a0.dentro && a1 < 120, JSON.stringify({ a0, a1 }));
    if (process.env.FOTO_V527) { await p.screenshot({ path: process.env.FOTO_V527 }) }
    sinErrores(p, 'Publicidad no fija (computador)'); await p.cerrar();
    p = await abrir({ seed });
    await p.evaluate(im => { S.topAds = [{ img: im }]; view = 'home'; cat = ''; shopsOpen = false; render() }, im); await p.waitForTimeout(500);
    check('v527: en el celular la publicidad sigue en el encabezado, como antes', await p.evaluate(() => !!document.querySelector('header #hbn .tbs')));
    sinErrores(p, 'Publicidad (celular)'); await p.cerrar();
  },
  async botonesVentanasDinamicos() { // v514: botones en cascada la primera vez que se entra a una pantalla; ventanas con entrada y contenido en cascada
    const seed = { 'stores/s1': { id: 's1', name: 'Ferretería El Tornillo', cat: 'Ferreterías', wa: '3112223344', zone: 'Centro', ownerKey: 'k1', ownerUid: 'u1', products: [], _o: 1 } };
    const p = await abrir({ seed });
    const anim = sel => p.evaluate(s => [...document.querySelectorAll(s)].filter(b => b.getAnimations().some(a => a.constructor.name === 'Animation')).length, sel); // solo las de element.animate (v514), no las transiciones de CSS
    await p.evaluate(() => { view = 'serv'; render() }); await p.waitForTimeout(60);
    const n1 = await anim('#app .btn, #app .chip');
    check('v514: la primera vez que se entra a una pantalla, sus botones aparecen en cascada', n1 >= 2, String(n1));
    const d = await p.evaluate(() => { const l = [...document.querySelectorAll('#app .btn, #app .chip')].map(b => b.getAnimations()[0]).filter(Boolean).map(a => a.effect.getTiming().delay); return [Math.min(...l), Math.max(...l)] });
    check('v514: los botones salen uno tras otro (cada uno con su retraso)', d[1] > d[0], JSON.stringify(d));
    await p.waitForTimeout(600);
    await p.evaluate(() => { view = 'home'; render() }); await p.waitForTimeout(400);
    await p.evaluate(() => { view = 'serv'; render() }); await p.waitForTimeout(60);
    check('v514: al volver a la misma pantalla los botones ya no se mueven', await anim('#app .btn, #app .chip') === 0);
    check('v514: la barra de abajo no se mueve', await anim('#bnav button') === 0);
    await p.evaluate(() => modal('<h2>Prueba</h2><p>Uno</p><p>Dos</p><button class="btn">Listo</button>')); await p.waitForTimeout(40);
    const m = await p.evaluate(() => ({ m: document.querySelector('#ov .modal').getAnimations().length, h: [...document.querySelectorAll('#ov .modal > *')].filter(c => c.getAnimations().length).length }));
    check('v514: la ventana entra con su movimiento y su contenido en cascada', m.m >= 1 && m.h >= 3, JSON.stringify(m));
    await p.evaluate(() => closeModal(1)); await p.waitForTimeout(60);
    const g = await p.evaluate(() => { const x = document.querySelector('.mvg'); return x ? getComputedStyle(x).animationName : '' });
    check('v514: al cerrar, la ventana se va hacia abajo', g === 'v514-out', g);
    sinErrores(p, 'Botones y ventanas'); await p.cerrar();
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs\//, r => r.fulfill({ body: /app-compat/.test(r.request().url()) ? FB : '', contentType: 'application/javascript' }));
    await ctx.route(/google\.com\/recaptcha|workers\.dev|googleapis|firebaseio|accounts\.google|cdnjs|ytimg|fonts\.|maps\./, r => r.fulfill({ status: 500, body: '' }));
    await ctx.addInitScript(() => localStorage.setItem('qh_cookies', '1'));
    const q = await ctx.newPage(); await q.goto(base + '/index.html'); await q.waitForTimeout(2500);
    await q.evaluate(() => { view = 'serv'; render(); modal('<h2>Prueba</h2><p>Uno</p>') }); await q.waitForTimeout(40);
    check('v514: con «reducir movimiento» no se mueve nada', await q.evaluate(() => [...document.querySelectorAll('#app .btn, #app .chip, #ov .modal, #ov .modal > *')].every(b => !b.getAnimations().some(a => a instanceof Animation && !(a instanceof CSSAnimation)))));
    await ctx.close();
  },
};

(async () => {
  const s = await serve(); base = 'http://127.0.0.1:' + s.address().port;
  browser = await chromium.launch();
  const solo = process.argv.slice(2);
  for (const [nombre, fn] of Object.entries(PRUEBAS)) {
    if (solo.length && !solo.includes(nombre)) continue;
    console.log('\n' + nombre.toUpperCase());
    try { await fn() } catch (e) { fallas++; total++; console.log('  ✘ se detuvo: ' + String(e.message).split('\n')[0]) }
  }
  await browser.close(); s.close();
  console.log('\nPruebas: ' + total + ' · fallas: ' + fallas);
  process.exit(fallas ? 1 : 0);
})();
