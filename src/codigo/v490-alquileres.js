/* v490: ALQUILERES. Las tiendas del grupo «Alquileres» (v215: Alquiler de artículos, andamios, lavadoras y las que el administrador
   cree o mueva a ese grupo) cobran por tiempo y tienen promociones. En el formulario del producto (nuevo y editar) salen:
   - «Precio por»: hora, día, semana, mes o evento (campo pu del producto);
   - «Promoción (opcional)»: texto corto, por ejemplo «3 días por $100.000» o «Fin de semana 20 % menos» (campo promo).
   En la tarjeta y en la página del producto el precio se lee «$ 50.000 / día» y la promoción sale debajo, resaltada.
   No cambia prodForm, editForm ni el guardado: pone los campos en la ventana y, al tocar «Guardar», copia los valores al producto
   (el nuevo se reconoce porque es el último que se agrega a la tienda) y vuelve a guardar. Si algo falla, quita este archivo y su CSS. */
(function(){
var UN=[['hora','Por hora'],['dia','Por día'],['semana','Por semana'],['mes','Por mes'],['evento','Por evento']];
var CORTO={hora:'hora',dia:'día',semana:'semana',mes:'mes',evento:'evento'};
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
function tienda(){try{return S.stores.find(function(x){return x.id===cur})||null}catch(e){return null}}
function esAlq(s){try{var c=String(s&&s.cat||'');if(typeof CAT_MAP!=='undefined'&&CAT_MAP[c])c=CAT_MAP[c];return catGroupOf(c)==='Alquileres'}catch(e){return false}}
window.qhAlqCat=function(c){return esAlq({cat:c})};
/* campos en la ventana del producto */
function campos(x,p){p=p||{};return '<div class="v490f" data-v490="'+x+'"><label for="'+x+'-pu">Precio por</label><select id="'+x+'-pu">'+UN.map(function(u){return '<option value="'+u[0]+'"'+((p.pu||'dia')===u[0]?' selected':'')+'>'+u[1]+'</option>'}).join('')+'</select>'+
 '<label for="'+x+'-promo">Promoción (opcional)</label><input id="'+x+'-promo" type="text" maxlength="60" value="'+E(p.promo||'')+'" placeholder="Ej: 3 días por $100.000 · Fin de semana 20 % menos"></div>'}
function poner(){var s=tienda();if(!s||!esAlq(s))return;
 [['p','saveProd'],['m','saveEdit']].forEach(function(z){var pr=document.getElementById(z[0]+'-price');if(!pr||document.querySelector('[data-v490="'+z[0]+'"]')||!document.querySelector('[data-act="'+z[1]+'"]'))return;
  var p=null;if(z[0]==='m'){try{p=s.products.find(function(q){return q.id===ed.id})||null}catch(e){}}
  pr.insertAdjacentHTML('afterend',campos(z[0],p))})}
/* al guardar: el producto que se edita recibe los valores enseguida; el nuevo, cuando aparece al final de la tienda */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-act="saveProd"],[data-act="saveEdit"]');if(!b)return;
 var x=b.getAttribute('data-act')==='saveProd'?'p':'m',w=document.querySelector('[data-v490="'+x+'"]'),s=tienda();if(!w||!s)return;
 var v={pu:(document.getElementById(x+'-pu')||{}).value||'dia',promo:((document.getElementById(x+'-promo')||{}).value||'').trim().slice(0,60)};
 if(x==='m'){var p=null;try{p=s.products.find(function(q){return q.id===ed.id})}catch(e){}if(p){p.pu=v.pu;p.promo=v.promo}return}
 var n0=s.products.length,ids={},t0=Date.now();s.products.forEach(function(q){ids[q.id]=1});
 (function mira(){var st=tienda(),q=st&&st.products.filter(function(q){return !ids[q.id]})[0];/* la tienda puede rehacerse con la copia del servidor: se busca de nuevo */
  if(q){if(q.pu!==v.pu||q.promo!==v.promo){q.pu=v.pu;q.promo=v.promo;try{save();render(true)}catch(e){}}if(Date.now()-t0<3000)setTimeout(mira,250);return}
  if(Date.now()-t0<8000)setTimeout(mira,120)})()},true);
/* precio «/ día» y la promoción en las tarjetas y en la página del producto */
function mostrar(){var s=tienda();if(!s||!esAlq(s)||(view!=='store'&&view!=='prod'))return;var by={};s.products.forEach(function(p){by[p.id]=p});
 var put=function(box,p){if(!box||!p)return;var pr=box.querySelector('.price');if(!pr)return;
  var u=p.price>0&&CORTO[p.pu||'dia'],h=u?' <small class="v490u">/ '+CORTO[p.pu||'dia']+'</small>':'';var su=pr.querySelector('.v490u');
  if(h&&!su)pr.insertAdjacentHTML('beforeend',h);else if(su&&su.textContent!=='/ '+CORTO[p.pu||'dia'])su.textContent='/ '+CORTO[p.pu||'dia'];
  var pm=box.querySelector('.v490p');if(p.promo){if(!pm){pr.insertAdjacentHTML('afterend','<p class="v490p"></p>');pm=box.querySelector('.v490p')}if(pm.textContent!=='Promo: '+p.promo)pm.textContent='Promo: '+p.promo}else if(pm)pm.remove()};
 if(view==='store')document.querySelectorAll('#app .prod').forEach(function(c){var b=c.querySelector('[data-act="prod"][data-id],[data-act="add"][data-id]');put(c,b&&by[b.getAttribute('data-id')])});
 else{var p=null;try{p=by[curP]}catch(e){}put(document.getElementById('app'),p)}}
/* mensaje de WhatsApp del pedido: «• 1 x Andamio ($ 15.000 por día)», la promoción debajo y «Total: … por día» si todo va por lo mismo.
   No cambia el pedido (15-norm.js): toma el mensaje justo antes de abrir WhatsApp y le pone la unidad a las líneas de esa tienda. */
var M=function(v){try{return money(v)}catch(e){return '$ '+Math.round(v).toLocaleString('es-CO')}};
var RX=function(t){return String(t).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')};
function conUnidad(url){var i=url.indexOf('?text=');if(i<0)return url;var tx;try{tx=decodeURIComponent(url.slice(i+6))}catch(e){return url}
 var s=null;try{s=S.stores.find(function(x){return esAlq(x)&&tx.indexOf('Hola '+x.name+',')===0})}catch(e){}if(!s)return url;
 var us={},cambio=false;tx=tx.split('\n').map(function(l){var m=/^• (\d+) x (.+) \(([^()]*)\)$/.exec(l);if(!m)return l;
  var p=s.products.filter(function(q){return m[2]===q.name||m[2].indexOf(q.name+' - ')===0}).sort(function(a,b){return b.name.length-a.name.length})[0];
  if(!p||!(p.price>0))return l;var u=CORTO[p.pu||'dia'],q=+m[1];us[u]=1;cambio=true;
  var pr=q>1?m[3]+' · '+M(p.price)+' cada uno por '+u:m[3]+' por '+u;return '• '+m[1]+' x '+m[2]+' ('+pr+')'+(p.promo?'\n   Promo: '+p.promo:'')}).join('\n');
 if(!cambio)return url;var ks=Object.keys(us);if(ks.length===1)tx=tx.replace(/^(Total: [^\n]*?)$/m,function(a){return /por /.test(a)?a:a+' por '+ks[0]});
 return url.slice(0,i+6)+encodeURIComponent(tx)}
var abrir=window.open;window.open=function(u){if(typeof u==='string'&&/^https:\/\/wa\.me\//.test(u))try{arguments[0]=conUnidad(u)}catch(e){}return abrir.apply(this,arguments)};
window.qhAlqMsg=conUnidad;/* para las pruebas */
var pend=0;function luego(){if(pend)return;pend=requestAnimationFrame(function(){pend=0;try{poner();mostrar()}catch(e){}})}
new MutationObserver(luego).observe(document.documentElement,{childList:true,subtree:true});
})();
