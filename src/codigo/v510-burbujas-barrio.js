/* v510: BURBUJAS DE BARRIO ARRIBA DE LAS LISTAS. Recomendación aceptada por la dueña (1 de diciembre de 2026).
   En Tiendas (y cada categoría de tiendas), Servicios, Arriendos, Ventas de inmuebles y Vehículos sale, justo arriba de la
   lista, una fila que se desliza de lado con «Todos», «Zona urbana (n)», «Zona rural (n)» y cada barrio o corregimiento que
   tiene publicaciones, con cuántas tiene: «Centro (12)». Primero los que más tienen. Tocar una burbuja filtra la lista igual
   que la lista «Barrio» de los filtros (misma variable zoneF, v317 y v500); tocar «Todos» lo quita.
   Los números cuentan lo que se vería con los demás filtros puestos (categoría, búsqueda, tipo…), sin contar el barrio.
   Solo sale si hay publicaciones en 2 lugares o más. No sale en el inicio ni en el Muro.
   Para quitarlo: borrar este archivo y v510-burbujas-barrio.css de src/orden.json. */
(function(){
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
/* la lista de la vista actual, con los demás filtros pero sin el de barrio */
function lista(){var z=zoneF,l=null;zoneF='';
 try{if(view==='home'&&!(typeof hubOn==='function'&&hubOn()))l=filtered();
  else if(view==='serv')l=(S.services||[]).filter(function(x){return vis(x)});
  else if(typeof ADT==='object'&&ADT[view]&&typeof adLst==='function')l=adLst(view).l}catch(e){l=null}
 zoneF=z;return l}
function destino(){var a=document.getElementById('app');if(!a)return null;
 if(view==='home')return a.querySelector('#grid');if(view==='serv')return a.querySelector('.grid');return a.querySelector('#adgrid')}
function html(l){var c={};l.forEach(function(x){var z=String(x.zone||'').trim();if(z)c[z]=(c[z]||0)+1});
 var zs=Object.keys(c);if(zs.length<2)return '';
 zs.sort(function(a,b){return c[b]-c[a]||a.localeCompare(b,'es')});
 var u=0,r=0;zs.forEach(function(z){var k=typeof znArea==='function'?znArea(z):'';if(k==='urb')u+=c[z];else if(k==='rur')r+=c[z]});
 var b=function(v,t){return '<button type="button" class="chip" data-v510="'+E(v)+'" aria-pressed="'+(zoneF===v)+'">'+E(t)+'</button>'};
 var h=b('','Todos');if(u&&r){h+=b('@urb','Zona urbana ('+u+')')+b('@rur','Zona rural ('+r+')')}
 zs.forEach(function(z){h+=b(z,z+' ('+c[z]+')')});
 if(zoneF&&zoneF[0]!=='@'&&!c[zoneF])h+=b(zoneF,zoneF+' (0)');
 return '<div class="chips left v510" role="group" aria-label="Filtrar por barrio">'+h+'</div>'}
function poner(){var app=document.getElementById('app');if(!app||typeof view==='undefined')return;
 var w=app.querySelector('.v510'),d=destino(),l=d?lista():null,h=l?html(l):'';
 if(!h){if(w)w.remove();return}
 if(w&&w.nextElementSibling===d&&w.outerHTML===h)return;
 var sl=w?w.scrollLeft:0;if(w)w.remove();d.insertAdjacentHTML('beforebegin',h);
 var n=d.previousElementSibling;if(n&&sl)n.scrollLeft=sl}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-v510]');if(!b)return;
 var v=b.getAttribute('data-v510');zoneF=(zoneF===v&&v)?'':v;var y=scrollY;try{render()}catch(x){}try{scrollTo(0,y)}catch(x){}
 var t=document.querySelector('#t-zone');if(t)t.value=zoneF});
var pend=0;function luego(){if(pend)return;pend=requestAnimationFrame(function(){pend=0;try{poner()}catch(e){}})}
function arrancar(){var a=document.getElementById('app');if(!a)return;new MutationObserver(function(l){for(var i=0;i<l.length;i++){var t=l[i].target;if(t.closest&&t.closest('.v510'))continue;luego();return}}).observe(a,{childList:true,subtree:true});luego()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrancar);else arrancar();
})();
