/* v490/v491: ALQUILERES. Las tiendas del grupo «Alquileres» (v215: Alquiler de artículos, andamios, lavadoras, equipos para eventos y
   las que el administrador cree o mueva a ese grupo) cobran por tiempo y tienen promociones. En el formulario del producto (nuevo y
   editar) salen un precio por cada periodo que ofrece el dueño (hora, día, fin de semana, semana, mes, evento) y «Promoción (opcional)».
   En la tarjeta y en la página del producto el cliente elige el periodo y cuántos (horas, días…), ve el total y lo agrega al carrito;
   el pedido y el mensaje de WhatsApp llevan el periodo, la cantidad, el precio de cada uno y la promoción.
   No cambia prodForm, editForm ni el guardado: pone los campos en la ventana y, al tocar «Guardar», copia los valores al producto
   (el nuevo se reconoce porque es el último que se agrega a la tienda) y vuelve a guardar. Si algo falla, quita este archivo y su CSS. */
(function(){
/* v491: el dueño pone el precio de cada periodo (hora, día, fin de semana, semana, mes, evento: campo pt del producto) y el cliente elige
   el periodo y cuántas horas, días… quiere. En el carrito la clave lleva el periodo (tienda|producto|alq:dia|) y la cantidad es el
   número de periodos; window.qhPr da el precio de ese periodo (lo usan el carrito, el pedido y el mensaje de WhatsApp). */
var UN=[['hora','Por hora','hora','horas'],['dia','Por día','día','días'],['finde','Fin de semana','fin de semana','fines de semana'],['semana','Por semana','semana','semanas'],['mes','Por mes','mes','meses'],['evento','Por evento','evento','eventos']];
var U={};UN.forEach(function(u){U[u[0]]={t:u[1],s:u[2],pl:u[3]}});
var CORTO={};UN.forEach(function(u){CORTO[u[0]]=u[2]});
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var M=function(v){try{return money(v)}catch(e){return '$ '+Math.round(v).toLocaleString('es-CO')}};
var dig=function(v){return Number(String(v||'').replace(/\D/g,'').slice(0,12))||0};
function tienda(){try{return S.stores.find(function(x){return x.id===cur})||null}catch(e){return null}}
function esAlq(s){try{var c=String(s&&s.cat||'');if(typeof CAT_MAP!=='undefined'&&CAT_MAP[c])c=CAT_MAP[c];return catGroupOf(c)==='Alquileres'}catch(e){return false}}
window.qhAlqCat=function(c){return esAlq({cat:c})};
/* precios del producto por periodo, en el orden de UN; los productos de antes (un solo precio y su unidad pu) dan uno solo */
function tabla(p){var o={};if(p&&p.pt&&typeof p.pt==='object')UN.forEach(function(u){var v=+p.pt[u[0]];if(v>0)o[u[0]]=v});
 if(!Object.keys(o).length&&p&&p.price>0)o[U[p.pu]?p.pu:'dia']=p.price;return o}
function porDef(t){return t.dia?'dia':Object.keys(t)[0]||''}
window.qhPr=function(p,k){var z=String(k||'').split('|')[2]||'';if(p&&z.indexOf('alq:')===0){var t=tabla(p);if(t[z.slice(4)])return t[z.slice(4)]}return p?p.price:0};
window.qhAlqTx=function(z){var u=U[String(z).slice(4)];return u?u.t:z};
/* campos en la ventana del producto: un precio por periodo (se llenan los que se ofrecen) y la promoción; el «Precio» de siempre se oculta */
function campos(x,p){var t=tabla(p);return '<div class="v490f" data-v490="'+x+'"><p class="v490t">Precios del alquiler <small>(llena solo los que ofreces)</small></p><div class="v490g">'+
 UN.map(function(u){return '<label class="v490c"><span>'+u[1]+'</span><input id="'+x+'-pt-'+u[0]+'" type="text" data-money inputmode="numeric" maxlength="13" placeholder="$ 0" value="'+(t[u[0]]?E(M(t[u[0]])):'')+'"></label>'}).join('')+'</div>'+
 '<label for="'+x+'-promo">Promoción (opcional)</label><input id="'+x+'-promo" type="text" maxlength="60" value="'+E(p&&p.promo||'')+'" placeholder="Ej: 3 días por $100.000 · Fin de semana 20 % menos"></div>'}
function poner(){var s=tienda();if(!s||!esAlq(s))return;
 [['p','saveProd'],['m','saveEdit']].forEach(function(z){var pr=document.getElementById(z[0]+'-price');if(!pr||document.querySelector('[data-v490="'+z[0]+'"]')||!document.querySelector('[data-act="'+z[1]+'"]'))return;
  var p=null;if(z[0]==='m'){try{p=s.products.find(function(q){return q.id===ed.id})||null}catch(e){}}
  pr.insertAdjacentHTML('afterend',campos(z[0],p));pr.hidden=true;var l=document.querySelector('label[for="'+z[0]+'-price"]');if(l)l.hidden=true})}
/* al guardar: se exige al menos un precio; el «Precio» de siempre toma el del día (o el primero) y el producto recibe pt, pu y promo
   (el que se edita, enseguida; el nuevo, cuando aparece en la tienda) */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-act="saveProd"],[data-act="saveEdit"]');if(!b)return;
 var x=b.getAttribute('data-act')==='saveProd'?'p':'m',w=document.querySelector('[data-v490="'+x+'"]'),s=tienda();if(!w||!s)return;
 var pt={};UN.forEach(function(u){var v=dig((document.getElementById(x+'-pt-'+u[0])||{}).value);if(v>0)pt[u[0]]=v});
 if(!Object.keys(pt).length){e.stopPropagation();e.preventDefault();var er=document.getElementById('err');if(er)er.textContent='Escribe al menos un precio: por hora, por día, fin de semana, semana, mes o evento.';var f=document.getElementById(x+'-pt-dia');if(f)f.focus();return}
 var pu=porDef(pt),v={pt:pt,pu:pu,promo:((document.getElementById(x+'-promo')||{}).value||'').trim().slice(0,60)},pr=document.getElementById(x+'-price');if(pr)pr.value=String(pt[pu]);
 var pon=function(q){q.pt=v.pt;q.pu=v.pu;q.promo=v.promo};
 if(x==='m'){var p=null;try{p=s.products.find(function(q){return q.id===ed.id})}catch(e){}if(p)pon(p);return}
 var ids={},t0=Date.now();s.products.forEach(function(q){ids[q.id]=1});
 (function mira(){var st=tienda(),q=st&&st.products.filter(function(q){return !ids[q.id]})[0];/* la tienda puede rehacerse con la copia del servidor: se busca de nuevo */
  if(q){if(JSON.stringify(q.pt)!==JSON.stringify(v.pt)||q.pu!==v.pu||q.promo!==v.promo){pon(q);try{save();render(true)}catch(e){}}if(Date.now()-t0<3000)setTimeout(mira,250);return}
  if(Date.now()-t0<8000)setTimeout(mira,120)})()},true);
/* tarjeta y página del producto: periodo, cuántos y total; la promoción debajo */
var SEL={};
function elegido(p){var t=tabla(p),ks=Object.keys(t),o=SEL[p.id]||{};var u=t[o.u]?o.u:porDef(t);return {t:t,ks:ks,u:u,n:Math.max(1,Math.min(999,+o.n||1))}}
function mostrar(){var s=tienda();if(!s||!esAlq(s)||(view!=='store'&&view!=='prod'))return;var by={};s.products.forEach(function(p){by[p.id]=p});
 var put=function(box,p){if(!box||!p)return;var pr=box.querySelector('.price');if(!pr)return;var c=elegido(p);
  var pm=box.querySelector('.v490p');if(p.promo){if(!pm){pr.insertAdjacentHTML('afterend','<p class="v490p"></p>');pm=box.querySelector('.v490p')}if(pm.textContent!=='Promo: '+p.promo)pm.textContent='Promo: '+p.promo}else if(pm)pm.remove();
  if(!c.ks.length)return;
  var hp=E(M(c.t[c.u]))+' <small class="v490u">/ '+U[c.u].s+'</small>';if(pr.getAttribute('data-v491')!==hp){pr.innerHTML=hp;pr.setAttribute('data-v491',hp)}
  var w=box.querySelector('.v491'),h=(c.ks.length>1?'<label class="v491l"><span>Periodo</span><select data-v491u="'+E(p.id)+'" aria-label="Periodo de alquiler de '+E(p.name)+'">'+c.ks.map(function(k){return '<option value="'+k+'"'+(k===c.u?' selected':'')+'>'+E(U[k].t)+' · '+E(M(c.t[k]))+'</option>'}).join('')+'</select></label>':'')+
   '<label class="v491l"><span>¿Cuántos '+E(U[c.u].pl)+'?</span><input type="number" min="1" max="999" inputmode="numeric" data-v491n="'+E(p.id)+'" value="'+c.n+'" aria-label="Cuántos '+E(U[c.u].pl)+'"></label>';
  if(!w){w=document.createElement('div');w.className='v491';(box.querySelector('.v490p')||pr).insertAdjacentElement('afterend',w)}
  if(w.getAttribute('data-h')!==h){w.innerHTML=h+'<p class="v491t"></p>';w.setAttribute('data-h',h)}
  var tt=w.querySelector('.v491t'),tx='Total: '+M(c.t[c.u]*c.n)+' ('+c.n+' '+(c.n===1?U[c.u].s:U[c.u].pl)+')';if(tt&&tt.textContent!==tx)tt.textContent=tx};
 if(view==='store')document.querySelectorAll('#app .prod').forEach(function(c){var b=c.querySelector('[data-act="prod"][data-id],[data-act="add"][data-id]');put(c,b&&by[b.getAttribute('data-id')])});
 else{var p=null;try{p=by[curP]}catch(e){}put(document.getElementById('app'),p)}}
document.addEventListener('change',function(e){var t=e.target;if(!t||!t.getAttribute)return;var id=t.getAttribute('data-v491u');if(id){(SEL[id]=SEL[id]||{}).u=t.value;luego()}});
document.addEventListener('input',function(e){var t=e.target;if(!t||!t.getAttribute)return;var id=t.getAttribute('data-v491n');if(id){(SEL[id]=SEL[id]||{}).n=Math.max(1,Math.min(999,parseInt(t.value,10)||1));luego()}});
/* «Agregar al carrito» de un producto de alquiler: el periodo va en la clave y la cantidad es cuántos periodos */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-act="add"][data-id],[data-act="addP"],[data-act="buyP"]');if(!b)return;
 var s=null,a=b.getAttribute('data-act');try{s=S.stores.find(function(x){return x.id===((a==='add'&&b.dataset.sid)||cur)})}catch(x){}if(!s||!esAlq(s))return;
 var pid=a==='add'?b.getAttribute('data-id'):(typeof curP!=='undefined'?curP:''),p=s.products.find(function(q){return q.id===pid});if(!p||p.out||p.stock===0)return;
 var c=elegido(p);if(!c.ks.length)return;e.stopPropagation();e.preventDefault();
 var k=s.id+'|'+p.id+'|alq:'+c.u+'|';S.cart[k]=Math.min((S.cart[k]||0)+c.n,999);try{save();document.getElementById('cc').textContent=Object.values(S.cart).reduce(function(x,y){return x+y},0)}catch(x){}
 try{toast('Agregado: '+c.n+' '+(c.n===1?U[c.u].s:U[c.u].pl)+' de '+p.name)}catch(x){}if(a==='buyP'&&typeof openCart==='function')try{openCart()}catch(x){}},true);
/* mensaje de WhatsApp del pedido o la cotización: «• Andamio: 3 días x $ 15.000 = $ 45.000» y la promoción debajo.
   No cambia el pedido (15-norm.js): toma el mensaje justo antes de abrir WhatsApp y reescribe las líneas de esa tienda. */
var LBL=UN.map(function(u){return u[1].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}).join('|');
function conUnidad(url){var i=url.indexOf('?text=');if(i<0)return url;var tx;try{tx=decodeURIComponent(url.slice(i+6))}catch(e){return url}
 var s=null;try{s=S.stores.find(function(x){return esAlq(x)&&tx.indexOf('Hola '+x.name+',')===0})}catch(e){}if(!s)return url;
 var cambio=false,re=new RegExp('^• (\\d+) x (.+?)(?: - ('+LBL+'))? \\(([^()]*)\\)$');
 tx=tx.split('\n').map(function(l){var m=re.exec(l);if(!m)return l;
  var p=s.products.filter(function(q){return m[2]===q.name||m[2].indexOf(q.name+' - ')===0}).sort(function(a,b){return b.name.length-a.name.length})[0];if(!p)return l;
  var t=tabla(p),u=null;UN.forEach(function(x){if(x[1]===m[3])u=x[0]});if(!u)u=Object.keys(t).length===1?Object.keys(t)[0]:null;if(!u||!t[u])return l;
  var q=+m[1];cambio=true;return '• '+m[2]+': '+q+' '+(q===1?U[u].s:U[u].pl)+' x '+M(t[u])+' = '+m[4]+(p.promo?'\n   Promo: '+p.promo:'')}).join('\n');
 return cambio?url.slice(0,i+6)+encodeURIComponent(tx):url}
var abrir=window.open;window.open=function(u){if(typeof u==='string'&&/^https:\/\/wa\.me\//.test(u))try{arguments[0]=conUnidad(u)}catch(e){}return abrir.apply(this,arguments)};
window.qhAlqMsg=conUnidad;/* para las pruebas */
var pend=0;function luego(){if(pend)return;pend=requestAnimationFrame(function(){pend=0;try{poner();mostrar()}catch(e){}})}
new MutationObserver(luego).observe(document.documentElement,{childList:true,subtree:true});
})();
