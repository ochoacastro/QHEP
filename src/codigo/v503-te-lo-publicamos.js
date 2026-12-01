/* v503: «TE LO PUBLICAMOS». Para quien no quiere crear cuenta: llena su anuncio en mipradera.com.co/publicar (publicar.html) y
   queda en Firestore solicitudes/<uid>_<n> (reglas v56). Pedido por la dueña (idea tomada de una app de avisos de Perú).
   - Panel del administrador, pestaña «Por publicar» (número en rojo con los nuevos): cada anuncio es una tarjeta (Contacto,
     El anuncio, Fotos), en tres grupos: Por publicar, Publicados y Descartados.
   - «Publicar» sube las fotos a R2 y abre el formulario de siempre ya lleno: arriendo, venta de inmueble o vehículo (adForm) o
     clasificado (comForm: título, descripción, precio, nombre, WhatsApp, barrio y las fotos). El administrador revisa, cambia lo
     que haga falta y toca «Publicar». El anuncio sale con el nombre y el WhatsApp de la persona. Cuando aparece publicado, la
     tarjeta pasa a «Publicados» (estado, adId o cid, pub) y se borran de ella las fotos (ya están en el anuncio).
   - «Avisar por WhatsApp» deja el mensaje listo con el enlace del anuncio. También «Descartar» y «Eliminar».
   - En la página: «¿Qué quieres publicar?» tiene arriba «Te lo publicamos · sin cuenta», y el aviso «Para publicar necesitas una
     cuenta» (v425) dice «¿No quieres crear una cuenta? Te lo publicamos».
   Engancha en admView (11-profilemodal.js): ADI.sol, la pestaña y el cuerpo. Si algo falla, borra este archivo de src/orden.json. */
(function(){
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var IMG_RE=/^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/;
var TIPON={arr:'Arriendo',casa:'Venta de inmueble',veh:'Vehículo',com:'Otro anuncio'};
var L=[],ok=false,un=null,PEND=null;
function isAdm(){try{return typeof adm!=='undefined'&&!!adm}catch(e){return false}}
function db(){return firebase.firestore()}
function listen(){if(un||!isAdm())return;try{un=db().collection('solicitudes').orderBy('act','desc').limit(150).onSnapshot(function(s){L=[];s.forEach(function(x){L.push(Object.assign({},x.data(),{id:x.id}))});ok=true;redraw()},function(){un=null;ok=true;L=[];redraw()})}catch(e){ok=true}}
function redraw(){try{if(view==='admin'&&at==='sol'&&!document.getElementById('ov'))render(true);else if(view==='admin'){var b=document.querySelector('.tabs.admg [data-v="sol"]');if(b)render(true)}}catch(e){}}
setInterval(function(){if(!un&&isAdm())listen()},4000);
function nuevas(){return L.filter(function(x){return (x.estado||'nueva')==='nueva'})}
window.admSolN=function(){listen();return nuevas().length};
function fecha(t){try{return new Date(t).toLocaleString('es-CO',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}catch(e){return ''}}
function tel10(t){var d=String(t||'').replace(/\D/g,'');if(d.length===12&&d.slice(0,2)==='57')d=d.slice(2);return d}
function waUrl(t,msg){var d=tel10(t);return 'https://wa.me/'+(d.length===10?'57'+d:d)+(msg?'?text='+encodeURIComponent(msg):'')}
function plata(n){try{return money(n)}catch(e){return '$ '+(+n).toLocaleString('es-CO')}}
function fila(k,v){return v?'<div class="inr"><dt>'+E(k)+'</dt><dd>'+v+'</dd></div>':''}
var IC={tel:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>',
 meg:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>',
 foto:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>'};
function blq(ic,t,filas){return filas?'<section class="insb2"><h4>'+IC[ic]+'<span>'+E(t)+'</span></h4><dl>'+filas+'</dl></section>':''}
function fotosDe(x){return (x.fotos||[]).filter(function(f){return IMG_RE.test(f)})}
function enlace(x){return x.adId?location.origin+'/#/a/'+encodeURIComponent(x.adId):x.cid?location.origin+'/?panel#/comunidad':location.origin}
function avisoMsg(x){return 'Hola '+String(x.nombre||'').split(' ')[0]+', ya publicamos tu anuncio «'+(x.titulo||'')+'» en Mi Pradera: '+enlace(x)+' . Si cambia el precio o ya se '+(x.tipo==='arr'?'arrendó':'vendió')+', escríbenos y lo actualizamos.'}
function tarjeta(x){var est=x.estado||'nueva',fs=fotosDe(x),EST={nueva:['Por publicar','n'],publicada:['Publicado','c'],descartada:['Descartado','d']}[est]||['Por publicar','n'];
 var det=x.tipo==='veh'?[x.vtype,x.marca,x.linea,x.anio||''].filter(Boolean).join(' · '):(x.tipo==='arr'||x.tipo==='casa')?[x.ptype,x.beds?x.beds+' hab':'',x.baths?x.baths+(x.baths===1?' baño':' baños'):''].filter(Boolean).join(' · '):'';
 return '<article class="insk insk-'+EST[1]+'" data-solk="'+E(x.id)+'">'+
  '<header class="insk-h"><span class="insk-l">'+(fs[0]?'<img src="'+fs[0]+'" alt="">':IC.meg)+'</span><span class="insk-t"><b>'+E(x.titulo||'(sin título)')+'</b><small>'+E(TIPON[x.tipo]||'')+' · '+E(x.nombre||'')+' · '+E(fecha(x.act||x.ts))+'</small></span><em class="insk-e">'+EST[0]+'</em></header>'+
  '<div class="insk-g">'+
   blq('tel','Contacto',fila('Nombre',E(x.nombre))+fila('WhatsApp','<a href="'+E(waUrl(x.tel))+'" target="_blank" rel="noopener">'+E(x.tel)+'</a>'))+
   blq('meg','El anuncio',fila('Tipo',E(TIPON[x.tipo]||''))+fila('Título',E(x.titulo))+fila(x.tipo==='arr'?'Canon mensual':'Precio',x.precio?E(plata(x.precio)):'')+fila('Barrio',E(x.zona))+fila('Detalles',E(det))+fila('Descripción','<span style="white-space:pre-line">'+E(x.desc)+'</span>'))+
  '</div>'+
  (fs.length?'<section class="insb2"><h4>'+IC.foto+'<span>Fotos</span></h4><div class="insimg">'+fs.map(function(f,i){return '<figure><img src="'+f+'" alt="Foto '+(i+1)+' de '+E(x.titulo)+'"><figcaption>Foto '+(i+1)+'</figcaption></figure>'}).join('')+'</div></section>':'')+
  '<div class="insk-a">'+
  (est==='nueva'?'<button type="button" class="btn pink" data-sol="publicar" data-id="'+E(x.id)+'">Publicar</button><a class="btn ghost" href="'+E(waUrl(x.tel))+'" target="_blank" rel="noopener">Escribir por WhatsApp</a><button type="button" class="btn ghost" data-sol="descartar" data-id="'+E(x.id)+'">Descartar</button><button type="button" class="btn ghost" data-sol="borrar" data-id="'+E(x.id)+'">Eliminar</button>':
   est==='publicada'?(x.adId?'<button type="button" class="btn" data-sol="ver" data-id="'+E(x.id)+'">Ver anuncio</button>':'')+'<a class="btn pink" href="'+E(waUrl(x.tel,avisoMsg(x)))+'" target="_blank" rel="noopener">Avisar por WhatsApp</a><button type="button" class="btn ghost" data-sol="borrar" data-id="'+E(x.id)+'">Eliminar tarjeta</button>':
   '<button type="button" class="btn ghost" data-sol="borrar" data-id="'+E(x.id)+'">Eliminar</button>')+
  '</div></article>'}
function grupo(t,l,vacio,nota){return '<div class="cg insg"><h3>'+E(t)+' ('+l.length+')</h3>'+(nota&&l.length?'<p class="muted">'+nota+'</p>':'')+(l.length?'<div class="inskl">'+l.map(tarjeta).join('')+'</div>':'<p class="muted">'+vacio+'</p>')+'</div>'}
window.admSolHTML=function(){listen();var de=function(e){return L.filter(function(x){return (x.estado||'nueva')===e})},link=location.origin+'/publicar',p=de('publicada'),d=de('descartada');
 return '<div class="cg"><h3>Te lo publicamos</h3><p class="muted">Anuncios que mandaron personas sin cuenta. Toca «Publicar»: se abre el formulario de siempre ya lleno, con sus fotos; revísalo y publícalo. El anuncio sale con el nombre y el WhatsApp de la persona. Después, «Avisar por WhatsApp» le manda el enlace.</p>'+
  '<p class="muted">Enlace del formulario: <a href="'+E(link)+'" target="_blank" rel="noopener">'+E(link.replace(/^https?:\/\//,''))+'</a> <button type="button" class="btn ghost" data-sol="copiar" data-v="'+E(link)+'">Copiar enlace</button></p></div>'+
  (!ok?'<div class="cg"><p class="muted">Cargando…</p></div>':
   grupo('Por publicar',nuevas(),'No hay anuncios por publicar. Si alguien mandó uno y no aparece, publica las reglas v56 de Firestore.')+
   (p.length?grupo('Publicados',p,'','Ya están en Mi Pradera. Avísale a la persona y elimina la tarjeta cuando quieras.'):'')+
   (d.length?grupo('Descartados',d,''):''))};
/* ---- publicar: abre el formulario de siempre, lleno ---- */
function pon(id,v,ev){var el=document.getElementById(id);if(!el||v==null||v==='')return;el.value=String(v);try{el.dispatchEvent(new Event(ev||'input',{bubbles:true}));if(!ev)el.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){}}
function ponZona(id,z){var el=document.getElementById(id);if(!el||!z)return;el.value=z;try{el.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){}}
async function subir(l){var o=[];for(var i=0;i<l.length;i++){var u='';try{u=typeof r2up==='function'?await r2up(l[i]):''}catch(e){}o.push(/^https:\/\//.test(u)?u:l[i])}return o}
function dataAFile(d,i){var p=d.split(','),m=/data:([^;]+)/.exec(p[0]),b=atob(p[1]),a=new Uint8Array(b.length);for(var k=0;k<b.length;k++)a[k]=b.charCodeAt(k);var t=m?m[1]:'image/jpeg';return new File([a],'foto'+(i+1)+(t==='image/webp'?'.webp':'.jpg'),{type:t})}
/* mientras el administrador publica a nombre de otra persona, no se le pide rol de inmuebles o vehículos (planMsg, v313):
   las reglas ya dejan publicar al administrador (isAdmin) */
function sinRol(){var m=window.planMsgExt;if(typeof m!=='function'||m._v503)return;var w=function(){if(PEND&&PEND.tipo!=='com'&&isAdm())return '';return m.apply(this,arguments)};w._v503=1;window.planMsgExt=w}
async function publicar(x){var fs=fotosDe(x);sinRol();try{toast('Preparando el formulario…')}catch(e){}
 if(x.tipo==='com'){var antes={};try{(QH.COM||[]).forEach(function(c){antes[c.id]=1})}catch(e){}
  try{closeModal(1);comForm()}catch(e){return toast('No se pudo abrir el formulario del clasificado')}
  setTimeout(function(){pon('cm-t',x.titulo);pon('cm-x',x.desc);pon('cm-pr',x.precio?plata(x.precio):'');pon('cm-o',x.nombre);pon('cm-w',tel10(x.tel));ponZona('cm-z',x.zona);
   var f=document.getElementById('cm-img');if(f&&fs.length&&typeof DataTransfer==='function'){try{var dt=new DataTransfer();fs.forEach(function(d,i){dt.items.add(dataAFile(d,i))});f.files=dt.files;f.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){}}},250);
  PEND={id:x.id,tipo:'com',antes:antes,t0:0};return}
 var imgs=await subir(fs),antesA={};try{S.ads.forEach(function(a){antesA[a.id]=1})}catch(e){}
 try{closeModal(1);adForm(x.tipo)}catch(e){return toast('No se pudo abrir el formulario')}
 setTimeout(function(){pon('af-title',x.titulo);
  if(x.tipo==='veh'){pon('af-vtype',x.vtype,'change');try{applyVis()}catch(e){}pon('af-brand',x.marca);pon('af-line',x.linea);pon('af-year',x.anio||'')}
  else{pon('af-ptype',x.ptype,'change');pon('af-beds',x.beds||'');pon('af-baths',x.baths||'')}
  pon('af-price',x.precio?(typeof moneyFmt==='function'?moneyFmt(x.precio):x.precio):'');ponZona('af-zone',x.zona);pon('af-desc',x.desc);
  pon('a-owner',String(x.nombre||'').slice(0,30));pon('a-wa',tel10(x.tel));
  try{af.imgs=imgs.slice(0,5);var w=document.getElementById('a-imgs');if(w)w.innerHTML=aImgs()}catch(e){}},250);
 PEND={id:x.id,tipo:x.tipo,antes:antesA,t0:0}}
/* cuando el anuncio aparece publicado, la tarjeta pasa a «Publicados» */
function vigila(){if(!PEND)return;var p=PEND,nuevo=null;
 try{if(p.tipo==='com')nuevo=(QH.COM||[]).filter(function(c){return !p.antes[c.id]})[0];else nuevo=S.ads.filter(function(a){return !p.antes[a.id]&&a.type===p.tipo})[0]}catch(e){}
 if(nuevo){PEND=null;var o={estado:'publicada',pub:Date.now(),fotos:[]};if(p.tipo==='com')o.cid=nuevo.id;else o.adId=nuevo.id;
  db().collection('solicitudes').doc(p.id).update(o).then(function(){try{toast('Publicado. Ahora avísale por WhatsApp desde «Por publicar».')}catch(e){}}).catch(function(){try{toast('El anuncio se publicó, pero no se pudo marcar la tarjeta. Márcala de nuevo más tarde.')}catch(e){}});return}
 if(Date.now()-p.t0<20000)setTimeout(vigila,400);else if(PEND===p)PEND=null}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-act="saveAd"],#cm-save,[data-act="cmSave"]');if(!b||!PEND)return;PEND.t0=Date.now();setTimeout(vigila,400)},true);
/* si el administrador cierra el formulario sin publicar, se olvida: así otro anuncio suyo no marca esta tarjeta */
setInterval(function(){if(PEND&&!PEND.t0&&PEND.abierto&&!document.getElementById('ov'))PEND=null;else if(PEND&&document.getElementById('ov'))PEND.abierto=1},700);
document.addEventListener('click',async function(e){var b=e.target.closest&&e.target.closest('[data-sol]');if(!b||!isAdm())return;e.preventDefault();
 var k=b.getAttribute('data-sol'),id=b.getAttribute('data-id'),x=L.find(function(y){return y.id===id});
 if(k==='copiar'){try{await navigator.clipboard.writeText(b.getAttribute('data-v'));toast('Enlace copiado')}catch(z){toast(b.getAttribute('data-v'))}return}
 if(!x)return;
 if(k==='publicar')return publicar(x);
 if(k==='ver'){try{curAd=x.adId;view='ad';render();scrollTo(0,0)}catch(z){}return}
 if(k==='descartar'){if(!await askC('¿Descartar el anuncio «'+(x.titulo||'')+'»? No se publica. La persona verá que no se publicó.','Descartar'))return;
  try{await db().collection('solicitudes').doc(id).update({estado:'descartada',fotos:[]});toast('Descartado')}catch(z){toast('No se pudo descartar')}return}
 if(k==='borrar'){if(!await askC(x.estado==='publicada'?'¿Eliminar esta tarjeta? El anuncio publicado no se borra.':'¿Eliminar el anuncio «'+(x.titulo||'')+'»?','Eliminar'))return;
  try{await db().collection('solicitudes').doc(id).delete();L=L.filter(function(y){return y.id!==id});redraw();toast('Eliminado')}catch(z){toast('No se pudo eliminar')}}});
/* ---- en la página: la opción «Te lo publicamos» ---- */
var OPC='<a class="v503o" href="publicar"><b>Te lo publicamos · sin cuenta</b><span>Nos mandas los datos y las fotos, y nosotros publicamos tu anuncio</span></a>';
function entradas(){try{if(typeof MODE!=='undefined'&&MODE==='admin')return}catch(e){}var m=document.querySelector('#ov .modal');if(!m)return;
 var h=m.querySelector('h2');if(h&&/Qué quieres publicar/.test(h.textContent)&&!m.querySelector('.v503o')){var p=h.nextElementSibling&&h.nextElementSibling.tagName==='P'?h.nextElementSibling:h;p.insertAdjacentHTML('afterend',OPC)}
 var n=m.querySelector('.rgpn');if(n&&!n.querySelector('.v503l'))n.insertAdjacentHTML('beforeend',' <span class="v503l">¿No quieres crear una cuenta? <a href="publicar">Te lo publicamos</a>.</span>')}
var pend=0;new MutationObserver(function(){if(pend)return;pend=requestAnimationFrame(function(){pend=0;try{entradas()}catch(e){}})}).observe(document.documentElement,{childList:true,subtree:true});
document.head.insertAdjacentHTML('beforeend','<style id="v503-css">.v503o{display:grid;gap:2px;margin:4px 0 12px;padding:14px 16px;border-radius:18px;border:1.5px solid var(--rio,#0071e3);background:color-mix(in srgb,var(--rio,#0071e3) 8%,var(--card,#fff));color:inherit;text-decoration:none}.v503o b{font-weight:700;color:var(--rio,#0071e3)}.v503o span{font-size:14px;opacity:.8}.v503l{display:block;margin-top:6px}.insk[data-solk] .insk-t b{overflow-wrap:normal;word-break:normal;hyphens:auto}</style>');
})();
