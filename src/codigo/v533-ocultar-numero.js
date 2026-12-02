/* v533: «NO MOSTRAR MI NÚMERO» EN LAS TIENDAS (pedido por la dueña: hay negocios que no quieren mostrar su número).
   En «Editar tienda» y «Crea tu tienda» (paso Contacto) sale la casilla «No mostrar mi número en Mi Pradera»; se guarda en la tienda
   como notel:true (readHours, 09-rateform.js, suma notelRead()). Con la casilla marcada la tienda queda como vitrina:
   - no se ve su número (ficha: Teléfono, Otro teléfono, el teléfono de cada sede; cualquier enlace tel: o wa.me con sus números);
   - no salen sus botones de WhatsApp («Escribir», «Preguntar») ni «Agregar al carrito» / «Comprar ahora» (el pedido sale por WhatsApp);
   - si algún botón se escapa, no se abre WhatsApp con su número: sale un aviso.
   El administrador (modo administrador) lo ve todo. La página para Google (tools/productos.mjs) tampoco muestra el teléfono.
   Para quitarlo: borrar este archivo de src/orden.json; los números vuelven a verse (el campo notel queda guardado sin efecto). */
(function(){
var AVISO='Este negocio no recibe mensajes ni pedidos por WhatsApp en Mi Pradera.';
function adm(){try{return MODE==='admin'}catch(e){return false}}
function tiendas(){try{return S.stores||[]}catch(e){return []}}
window.qhNoTel=function(s){return !!(s&&s.notel===true)};
function d10(v){var d=String(v||'').replace(/\D/g,'');return d.length>=10?d.slice(-10):''}
/* números y tiendas ocultos, recalculados en cada pasada (pocas tiendas) */
function ocultos(){var ids={},nums={};tiendas().forEach(function(s){if(!qhNoTel(s))return;ids[s.id]=1;
 [s.wa,s.wa2].concat((Array.isArray(s.sedes)?s.sedes:[]).map(function(x){return x&&x.tel})).forEach(function(n){var d=d10(n);if(d)nums[d]=1})});return {ids:ids,nums:nums}}
function cur0(){try{return (view==='store'||view==='prod')?cur:''}catch(e){return ''}}
/* ¿a qué tienda pertenece este botón? */
function tiendaDe(b){var a=b.getAttribute('data-act');
 if(a==='hubWa'||a==='order')return b.getAttribute('data-id');
 if(a==='add')return b.getAttribute('data-sid')||cur0();
 if(a==='addP'||a==='buyP'||a==='ask')return cur0();return ''}
var ACTS='[data-act="hubWa"],[data-act="order"],[data-act="add"],[data-act="addP"],[data-act="buyP"],[data-act="ask"]';
function enlaceOculto(a,o){var h=a.getAttribute('href')||'';if(!/^(tel:|https?:\/\/(wa\.me|api\.whatsapp\.com))/i.test(h))return false;
 var d=d10(h.replace(/\?.*$/,''));return !!(d&&o.nums[d])}
function quitar(el){el.style.setProperty('display','none','important');el.setAttribute('data-v533','1')}/* hidden no basta: una clase con display le gana */
function limpiar(){if(adm())return;var o=ocultos();if(!Object.keys(o.ids).length)return;
 [].forEach.call(document.querySelectorAll(ACTS),function(b){var s=tiendaDe(b);if(s&&o.ids[s]&&!b.hasAttribute('data-v533'))quitar(b)});
 [].forEach.call(document.querySelectorAll('a[href^="tel:"],a[href*="wa.me/"],a[href*="api.whatsapp.com"]'),function(a){if(a.id==='waAdm'||a.hasAttribute('data-v533')||!enlaceOculto(a,o))return;
  var fila=a.closest('.si-r'),lb=fila&&fila.querySelector('.si-l');
  if(fila&&lb&&/^(Teléfono|Otro teléfono)/.test(lb.textContent.trim()))quitar(fila);quitar(a)})}
var pend=0;new MutationObserver(function(){if(pend)return;pend=requestAnimationFrame(function(){pend=0;try{limpiar()}catch(e){}})}).observe(document.documentElement,{childList:true,subtree:true});
function avisar(){try{toast(AVISO)}catch(e){}}
/* respaldo: un botón que se escape no abre WhatsApp ni el carrito de esa tienda */
document.addEventListener('click',function(e){if(adm())return;var b=e.target.closest&&e.target.closest(ACTS);if(!b)return;var s=tiendaDe(b),t=tiendas().find(function(x){return x.id===s});
 if(t&&qhNoTel(t)){e.preventDefault();e.stopImmediatePropagation();avisar()}},true);
var open0=window.open;window.open=function(u){try{if(!adm()&&typeof u==='string'&&/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(u)){var d=d10(u.replace(/\?.*$/,''));if(d&&ocultos().nums[d]){avisar();return null}}}catch(e){}return open0.apply(window,arguments)};
/* la casilla en el formulario de la tienda (paso Contacto, debajo de los teléfonos) */
function poner(){var m=document.querySelector('#ov > .modal');if(!m||m.querySelector('#x-notel'))return;
 var ed=m.querySelector('[data-act="saveEditShop"]');if(!ed&&!m.querySelector('[data-act="saveShop"]'))return;
 var w2=m.querySelector('[data-w2]')/* después de «+ Agregar otro teléfono», nunca dentro del bloque escondido del otro teléfono */||m.querySelector('#f-w2w')||m.querySelector('#e-w2w')||m.querySelector('#f-wa')||m.querySelector('#e-wa');if(!w2)return;
 var s=null;if(ed)try{s=S.stores.find(function(x){return x.id===cur})||null}catch(e){}
 w2.insertAdjacentHTML('afterend','<label class="chk v533" for="x-notel"><input type="checkbox" id="x-notel"'+(qhNoTel(s)?' checked':'')+'> <span><b>No mostrar mi número en Mi Pradera</b>'+
  '<small class="muted">Los clientes no verán tu teléfono ni los botones de llamar o WhatsApp. Tu tienda queda como vitrina: se ven tus productos, pero no se pueden pedir desde Mi Pradera.</small></span></label>')}
var pf=0;new MutationObserver(function(){if(pf)return;pf=requestAnimationFrame(function(){pf=0;try{poner()}catch(e){}})}).observe(document.documentElement,{childList:true,subtree:true});
window.notelRead=function(){var c=document.getElementById('x-notel');return c?{notel:!!c.checked}:{}};
document.head.insertAdjacentHTML('beforeend','<style id="v533-css">.v533{display:flex;gap:10px;align-items:flex-start;margin:12px 0 4px;cursor:pointer}.v533 input{margin-top:3px;flex:none;width:18px;height:18px}.v533 span{display:grid;gap:2px}.v533 small{font-size:13px;line-height:1.35}</style>');
})();
