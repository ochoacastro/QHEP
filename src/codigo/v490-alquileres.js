/* v497: «Por horas» ya no es fijo en 1 hora: el dueño pone cuántas horas cobra (por ejemplo desde 4 horas) y puede tener varios
   bloques (4 horas, 8 horas); y hay «Servicio nocturno» con su precio por noche y desde y hasta qué hora. Ver info() más abajo.
   v490/v491: ALQUILERES. Las tiendas del grupo «Alquileres» (v215: Alquiler de artículos, andamios, lavadoras, equipos para eventos y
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
/* v497: el dueño elige cuántas horas cobra por bloque (hay quien alquila desde 4 horas y no por 1): «hora» es 1 hora y «h4» es un
   bloque de 4 horas (de 2 a 24). Y «noche» es el servicio nocturno, con su horario en p.pn = {de:'20:00', a:'06:00'}.
   info(k) da los nombres de cualquier periodo; rango(k) el orden: horas (de menos a más), día … evento y al final la noche. */
var FEM={hora:1,semana:1,noche:1};
function info(k){if(U[k])return U[k];var m=/^h([2-9]|1\d|2[0-4])$/.exec(k||'');if(m)return {t:'Por '+m[1]+' horas',s:'bloque de '+m[1]+' horas',pl:'bloques de '+m[1]+' horas',u:m[1]+' horas'};
 if(k==='noche')return {t:'Servicio nocturno',s:'noche',pl:'noches'};return null}
function rango(k){return k==='hora'?1:/^h\d+$/.test(k)?+k.slice(1):k==='noche'?1000:100+UN.findIndex(function(u){return u[0]===k})}
var pad=function(n){return String(n).padStart(2,'0')},HRS=[];for(var mi=0;mi<1440;mi+=30)HRS.push(pad(mi/60|0)+':'+pad(mi%60));
function hTx(t){var a=String(t||'').split(':'),h=+a[0];return a.length<2?'':(h%12||12)+':'+a[1]+(h<12?' a. m.':' p. m.')}
function noche(p){var n=p&&p.pn;return n&&/^\d\d:\d\d$/.test(n.de||'')&&/^\d\d:\d\d$/.test(n.a||'')?'de '+hTx(n.de)+' a '+hTx(n.a):''}
function titulo(p,k){var i=info(k);if(!i)return k;var n=k==='noche'?noche(p):'';return i.t+(n?' ('+n+')':'')}
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var M=function(v){try{return money(v)}catch(e){return '$ '+Math.round(v).toLocaleString('es-CO')}};
var dig=function(v){return Number(String(v||'').replace(/\D/g,'').slice(0,12))||0};
function tienda(){try{return S.stores.find(function(x){return x.id===cur})||null}catch(e){return null}}
function esAlq(s){try{var c=String(s&&s.cat||'');if(typeof CAT_MAP!=='undefined'&&CAT_MAP[c])c=CAT_MAP[c];return catGroupOf(c)==='Alquileres'}catch(e){return false}}
window.qhAlqCat=function(c){return esAlq({cat:c})};
/* precios del producto por periodo, en el orden de UN; los productos de antes (un solo precio y su unidad pu) dan uno solo */
function tabla(p){var o={};if(p&&p.pt&&typeof p.pt==='object')Object.keys(p.pt).filter(function(k){return info(k)&&+p.pt[k]>0}).sort(function(a,b){return rango(a)-rango(b)}).forEach(function(k){o[k]=+p.pt[k]});/* v497: también bloques de horas y noche */
 if(!Object.keys(o).length&&p&&p.price>0)o[U[p.pu]?p.pu:'dia']=p.price;return o}
function porDef(t){return t.dia?'dia':Object.keys(t)[0]||''}
window.qhPr=function(p,k){var z=String(k||'').split('|')[2]||'';if(p&&z.indexOf('alq:')===0){var t=tabla(p);if(t[z.slice(4)])return t[z.slice(4)]}return p?p.price:0};
window.qhAlqTx=function(z){var u=info(String(z).slice(4));return u?u.t:z};/* v497: info en vez de U */
/* campos en la ventana del producto: un precio por periodo (se llenan los que se ofrecen) y la promoción; el «Precio» de siempre se oculta */
/* v497: «Por horas» es una lista de bloques (cuántas horas y su precio; hasta 4). El primero conserva el id x-pt-hora.
   Debajo, los demás periodos y el servicio nocturno (precio por noche, desde y hasta qué hora). */
var BLQ=4;
function hOpts(sel){return HRS.map(function(t){return '<option value="'+t+'"'+(t===sel?' selected':'')+'>'+hTx(t)+'</option>'}).join('')}
function filaH(x,i,h,v){return '<div class="v497r" data-v497r><input type="number" min="1" max="24" step="1" inputmode="numeric" data-v497h value="'+h+'" aria-label="Cuántas horas (bloque '+(i+1)+')"><span class="v497x">'+(h===1?'hora':'horas')+'</span>'+
 '<input '+(i===0?'id="'+x+'-pt-hora" ':'')+'type="text" data-money data-v497v inputmode="numeric" maxlength="13" placeholder="$ 0" value="'+(v?E(M(v)):'')+'" aria-label="Precio de ese bloque de horas">'+
 (i?'<button type="button" class="v497q" data-v497="quitar" aria-label="Quitar este bloque de horas">✕</button>':'')+'</div>'}
function campos(x,p){var t=tabla(p),hs=Object.keys(t).filter(function(k){return k==='hora'||/^h\d+$/.test(k)}),pn=p&&p.pn||{};if(!hs.length)hs=[''];
 return '<div class="v490f" data-v490="'+x+'"><p class="v490t">Precios del alquiler <small>(llena solo los que ofreces)</small></p>'+
 '<div class="v497h"><p class="v497st">Por horas</p><p class="v497d">¿No alquilas por 1 hora? Cambia el 1 por las horas mínimas (por ejemplo 4) y pon el precio de esas horas. Puedes agregar otro bloque, como 8 horas.</p>'+
 '<div class="v497l">'+hs.map(function(k,i){return filaH(x,i,k==='hora'||!k?1:+k.slice(1),t[k])}).join('')+'</div>'+
 '<button type="button" class="btn ghost v497a" data-v497="agregar"'+(hs.length>=BLQ?' hidden':'')+'>+ Otro bloque de horas</button></div>'+
 '<div class="v490g">'+
 UN.filter(function(u){return u[0]!=='hora'}).map(function(u){return '<label class="v490c"><span>'+u[1]+'</span><input id="'+x+'-pt-'+u[0]+'" type="text" data-money inputmode="numeric" maxlength="13" placeholder="$ 0" value="'+(t[u[0]]?E(M(t[u[0]])):'')+'"></label>'}).join('')+'</div>'+
 '<div class="v497n"><p class="v497st">Servicio nocturno <small>(opcional)</small></p><div class="v497ng">'+
  '<label class="v490c v497np"><span>Precio por noche</span><input id="'+x+'-pt-noche" type="text" data-money inputmode="numeric" maxlength="13" placeholder="$ 0" value="'+(t.noche?E(M(t.noche)):'')+'"></label>'+
  '<label class="v490c"><span>Desde</span><select id="'+x+'-pn-de">'+hOpts(pn.de||'20:00')+'</select></label>'+
  '<label class="v490c"><span>Hasta</span><select id="'+x+'-pn-a">'+hOpts(pn.a||'06:00')+'</select></label></div></div>'+
 '<label for="'+x+'-promo">Promoción (opcional)</label><input id="'+x+'-promo" type="text" maxlength="60" value="'+E(p&&p.promo||'')+'" placeholder="Ej: 3 días por $100.000 · Fin de semana 20 % menos"></div>'}
function poner(){var s=tienda();if(!s||!esAlq(s))return;
 [['p','saveProd'],['m','saveEdit']].forEach(function(z){var pr=document.getElementById(z[0]+'-price');if(!pr||document.querySelector('[data-v490="'+z[0]+'"]')||!document.querySelector('[data-act="'+z[1]+'"]'))return;
  var p=null;if(z[0]==='m'){try{p=s.products.find(function(q){return q.id===ed.id})||null}catch(e){}}
  pr.insertAdjacentHTML('afterend',campos(z[0],p));pr.hidden=true;var l=document.querySelector('label[for="'+z[0]+'-price"]');if(l)l.hidden=true})}
/* al guardar: se exige al menos un precio; el «Precio» de siempre toma el del día (o el primero) y el producto recibe pt, pu y promo
   (el que se edita, enseguida; el nuevo, cuando aparece en la tienda) */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-act="saveProd"],[data-act="saveEdit"]');if(!b)return;
 var x=b.getAttribute('data-act')==='saveProd'?'p':'m',w=document.querySelector('[data-v490="'+x+'"]'),s=tienda();if(!w||!s)return;
 var pt={},mal='',foco=null,gv=function(id){return (document.getElementById(x+'-'+id)||{}).value||''};
 /* v497: bloques de horas (1 hora = «hora»; 4 horas = «h4»), los demás periodos y el servicio nocturno */
 [].forEach.call(w.querySelectorAll('[data-v497r]'),function(r){if(mal)return;var hi=r.querySelector('[data-v497h]'),h=+(hi||{}).value,val=dig((r.querySelector('[data-v497v]')||{}).value);if(!(val>0))return;
  if(!(h>=1&&h<=24&&h===Math.round(h))){mal='Las horas de cada bloque van de 1 a 24.';foco=hi;return}var k=h===1?'hora':'h'+h;if(pt[k]){mal='Hay dos bloques de '+h+(h===1?' hora':' horas')+'. Deja uno solo.';foco=hi;return}pt[k]=val});
 UN.forEach(function(u){if(u[0]==='hora')return;var val=dig(gv('pt-'+u[0]));if(val>0)pt[u[0]]=val});
 var pn=null,nv=dig(gv('pt-noche'));if(nv>0){pt.noche=nv;pn={de:gv('pn-de'),a:gv('pn-a')};if(!mal&&pn.de===pn.a){mal='Servicio nocturno: la hora de inicio y la de fin no pueden ser la misma.';foco=document.getElementById(x+'-pn-a')}}
 if(!mal&&!Object.keys(pt).length){mal='Escribe al menos un precio: por horas, por día, fin de semana, semana, mes, evento o servicio nocturno.';foco=document.getElementById(x+'-pt-dia')}
 if(mal){e.stopPropagation();e.preventDefault();var er=document.getElementById('err');if(er)er.textContent=mal;if(foco)try{foco.focus()}catch(z){}return}
 var pu=porDef(pt),v={pt:pt,pu:pu,pn:pn,promo:((document.getElementById(x+'-promo')||{}).value||'').trim().slice(0,60)},pr=document.getElementById(x+'-price');if(pr)pr.value=String(pt[pu]);
 var pon=function(q){q.pt=v.pt;q.pu=v.pu;q.promo=v.promo;if(v.pn)q.pn=v.pn;else delete q.pn};
 if(x==='m'){var p=null;try{p=s.products.find(function(q){return q.id===ed.id})}catch(e){}if(p)pon(p);return}
 var ids={},t0=Date.now();s.products.forEach(function(q){ids[q.id]=1});
 (function mira(){var st=tienda(),q=st&&st.products.filter(function(q){return !ids[q.id]})[0];/* la tienda puede rehacerse con la copia del servidor: se busca de nuevo */
  if(q){if(JSON.stringify(q.pt)!==JSON.stringify(v.pt)||q.pu!==v.pu||q.promo!==v.promo||JSON.stringify(q.pn||null)!==JSON.stringify(v.pn)){pon(q);try{save();render(true)}catch(e){}}if(Date.now()-t0<3000)setTimeout(mira,250);return}
  if(Date.now()-t0<8000)setTimeout(mira,120)})()},true);
/* v497: «+ Otro bloque de horas» y «Quitar»; al cambiar las horas, «hora» u «horas» */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-v497]');if(!b)return;var w=b.closest('.v497h');if(!w)return;e.preventDefault();
 var l=w.querySelector('.v497l'),a=w.querySelector('[data-v497="agregar"]'),x=(b.closest('[data-v490]')||{getAttribute:function(){return 'p'}}).getAttribute('data-v490');
 if(b.getAttribute('data-v497')==='agregar'){var n=l.querySelectorAll('[data-v497r]').length;if(n>=BLQ)return;var hs=[].map.call(l.querySelectorAll('[data-v497h]'),function(i){return +i.value||0}),h=Math.min(24,Math.max.apply(null,hs.concat([0]))*2||8);
  l.insertAdjacentHTML('beforeend',filaH(x,n,h,0));var f=l.lastElementChild.querySelector('[data-v497v]');if(f)f.focus()}
 else{var r=b.closest('[data-v497r]');if(r)r.remove();if(a)a.focus()}
 if(a)a.hidden=l.querySelectorAll('[data-v497r]').length>=BLQ});
document.addEventListener('input',function(e){var t=e.target;if(!t||!t.hasAttribute||!t.hasAttribute('data-v497h'))return;var s=t.parentNode.querySelector('.v497x');if(s)s.textContent=+t.value===1?'hora':'horas'});
/* tarjeta y página del producto: periodo, cuántos y total; la promoción debajo */
var SEL={};
function elegido(p){var t=tabla(p),ks=Object.keys(t),o=SEL[p.id]||{};var u=t[o.u]?o.u:porDef(t);return {t:t,ks:ks,u:u,n:Math.max(1,Math.min(999,+o.n||1))}}
function mostrar(){var s=tienda();if(!s||!esAlq(s)||(view!=='store'&&view!=='prod'))return;var by={};s.products.forEach(function(p){by[p.id]=p});
 var put=function(box,p){if(!box||!p)return;var pr=box.querySelector('.price');if(!pr)return;var c=elegido(p);
  var pm=box.querySelector('.v490p');if(p.promo){if(!pm){pr.insertAdjacentHTML('afterend','<p class="v490p"></p>');pm=box.querySelector('.v490p')}if(pm.textContent!=='Promo: '+p.promo)pm.textContent='Promo: '+p.promo}else if(pm)pm.remove();
  if(!c.ks.length)return;
  var iu=info(c.u),hp=E(M(c.t[c.u]))+' <small class="v490u">/ '+(iu.u||iu.s)+'</small>';/* v497 */if(pr.getAttribute('data-v491')!==hp){pr.innerHTML=hp;pr.setAttribute('data-v491',hp)}
  var w=box.querySelector('.v491'),h=(c.ks.length>1?'<label class="v491l"><span>Periodo</span><select data-v491u="'+E(p.id)+'" aria-label="Periodo de alquiler de '+E(p.name)+'">'+c.ks.map(function(k){return '<option value="'+k+'"'+(k===c.u?' selected':'')+'>'+E(titulo(p,k))+' · '+E(M(c.t[k]))+'</option>'}).join('')+'</select></label>':'')+
   '<label class="v491l"><span>¿'+(FEM[c.u]?'Cuántas ':'Cuántos ')+E(iu.pl)+'?</span><input type="number" min="1" max="999" inputmode="numeric" data-v491n="'+E(p.id)+'" value="'+c.n+'" aria-label="'+(FEM[c.u]?'Cuántas ':'Cuántos ')+E(iu.pl)+'"></label>'+
   (noche(p)?'<p class="v497nl">Servicio nocturno: '+E(noche(p))+'</p>':'')/* v497: «¿Cuántas horas?», y el horario de la noche */;
  if(!w){w=document.createElement('div');w.className='v491';(box.querySelector('.v490p')||pr).insertAdjacentElement('afterend',w)}
  if(w.getAttribute('data-h')!==h){w.innerHTML=h+'<p class="v491t"></p>';w.setAttribute('data-h',h)}
  var tt=w.querySelector('.v491t'),tx='Total: '+M(c.t[c.u]*c.n)+' ('+c.n+' '+(c.n===1?iu.s:iu.pl)+')';if(tt&&tt.textContent!==tx)tt.textContent=tx};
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
 try{var iu=info(c.u);toast('Agregado: '+c.n+' '+(c.n===1?iu.s:iu.pl)+' de '+p.name)}catch(x){}if(a==='buyP'&&typeof openCart==='function')try{openCart()}catch(x){}},true);
/* mensaje de WhatsApp del pedido o la cotización: «• Andamio: 3 días x $ 15.000 = $ 45.000» y la promoción debajo.
   No cambia el pedido (15-norm.js): toma el mensaje justo antes de abrir WhatsApp y reescribe las líneas de esa tienda. */
var LBL=UN.map(function(u){return u[1].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}).join('|')+'|Por \\d+ horas|Servicio nocturno';/* v497 */
function deEtiqueta(l){var u=null;UN.forEach(function(x){if(x[1]===l)u=x[0]});if(u)return u;var m=/^Por (\d+) horas$/.exec(l||'');return m?'h'+m[1]:l==='Servicio nocturno'?'noche':null}
function conUnidad(url){var i=url.indexOf('?text=');if(i<0)return url;var tx;try{tx=decodeURIComponent(url.slice(i+6))}catch(e){return url}
 var s=null;try{s=S.stores.find(function(x){return esAlq(x)&&tx.indexOf('Hola '+x.name+',')===0})}catch(e){}if(!s)return url;
 var cambio=false,re=new RegExp('^• (\\d+) x (.+?)(?: - ('+LBL+'))? \\(([^()]*)\\)$');
 tx=tx.split('\n').map(function(l){var m=re.exec(l);if(!m)return l;
  var p=s.products.filter(function(q){return m[2]===q.name||m[2].indexOf(q.name+' - ')===0}).sort(function(a,b){return b.name.length-a.name.length})[0];if(!p)return l;
  var t=tabla(p),u=deEtiqueta(m[3]);if(!u)u=Object.keys(t).length===1?Object.keys(t)[0]:null;if(!u||!t[u])return l;
  var q=+m[1];cambio=true;var iu=info(u),nt=u==='noche'&&noche(p)?' ('+noche(p)+')':'';return '• '+m[2]+': '+q+' '+(q===1?iu.s:iu.pl)+nt+' x '+M(t[u])+' = '+m[4]+(p.promo?'\n   Promo: '+p.promo:'')}).join('\n');
 return cambio?url.slice(0,i+6)+encodeURIComponent(tx):url}
var abrir=window.open;window.open=function(u){if(typeof u==='string'&&/^https:\/\/wa\.me\//.test(u))try{arguments[0]=conUnidad(u)}catch(e){}return abrir.apply(this,arguments)};
window.qhAlqMsg=conUnidad;/* para las pruebas */
var pend=0;function luego(){if(pend)return;pend=requestAnimationFrame(function(){pend=0;try{poner();mostrar()}catch(e){}})}
new MutationObserver(luego).observe(document.documentElement,{childList:true,subtree:true});
})();
