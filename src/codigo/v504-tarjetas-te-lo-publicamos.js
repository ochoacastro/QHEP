/* v504: TARJETAS DE «TE LO PUBLICAMOS» (v503) en la página principal. Pedido por la dueña con capturas: el mismo diseño de
   «Inscribe tu negocio» (v492 y v493), con otro color (morado «río» de Mi Pradera, #5433eb, con el toldo de cuatro colores).
   - En el carrusel del inicio, la tarjeta «Te lo publicamos», justo después de «Inscribe tu negocio».
   - Abajo de la página, el botón grande «Te lo publicamos», debajo de «Inscribe tu negocio» y encima de «Escríbenos».
   Las dos llevan a mipradera.com.co/publicar. No salen en el modo administrador.
   Envuelve hubCar (v306, ya envuelto por v493 y v502) sin cambiarlo. Para quitarlo: borrar este archivo de src/orden.json. */
(function(){
var IC='<svg class="qi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>';
var CK='<svg class="qi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
function admin(){try{return typeof MODE!=='undefined'&&MODE==='admin'}catch(e){return false}}
/* tarjeta del carrusel (mismo formato .bzc de las demás) */
function tarjeta(){var li=function(x){return '<li>'+CK+'<span>'+x+'</span></li>'};
 return '<section class="bzc bzpub" aria-roledescription="anuncio" aria-label="Te lo publicamos"><div class="bzi" aria-hidden="true">'+IC+'</div><div class="bzt"><em>SIN CUENTA</em><h3>Te lo publicamos</h3><p>Mándanos los datos y las fotos de tu anuncio y nosotros lo publicamos en Mi Pradera.</p><ul>'+
  li('Arriendos, ventas, vehículos y más')+li('No necesitas crear una cuenta')+li('Los interesados te escriben a tu WhatsApp')+
  '</ul><div class="bzr"><a class="btn bzb" href="publicar">Enviar mi anuncio</a></div></div></section>'}
var h0=window.hubCar;
if(typeof h0==='function')window.hubCar=function(){var h=h0.apply(this,arguments);
 try{if(admin()||h.indexOf('bzpub')>=0)return h;
  var ins=h.indexOf('<section class="bzc bzins"'),fin=ins>=0?h.indexOf('</section>',ins):-1,a='<div class="bzcs" tabindex="0">',i=h.indexOf(a);
  if(fin>=0){fin+=10;h=h.slice(0,fin)+tarjeta()+h.slice(fin)}else if(i>=0){h=h.slice(0,i+a.length)+tarjeta()+h.slice(i+a.length)}else return h;
  /* las rayas de abajo: una por tarjeta, contando la nueva (como v493) */
  var n=(h.match(/<section class="bzc /g)||[]).length,d='';for(var k=0;k<n;k++)d+='<button type="button" data-bzdot="'+k+'" aria-label="Anuncio '+(k+1)+' de '+n+'"'+(k?'':' aria-current="true"')+'></button>';
  h=h.replace(/<div class="bzcd">[\s\S]*?<\/div>/,'<div class="bzcd">'+d+'</div>')}catch(e){}
 return h};
/* botón grande abajo (mismo formato .qhins de «Inscribe tu negocio», v492) */
function boton(){if(admin()||document.querySelector('.qhpub'))return true;var r=document.querySelector('.qhins');if(!r||!r.parentNode)return false;
 var b=document.createElement('a');b.className='qhins qhpub';b.href='publicar';
 b.innerHTML='<span class="qhins-i" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg></span>'+
  '<span class="qhins-t"><b>Te lo publicamos</b><small>¿No quieres crear una cuenta? Mándanos tu anuncio y lo publicamos por ti.</small></span>'+
  '<svg class="qhins-a" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
 r.insertAdjacentElement('afterend',b);return true}
var t=0;new MutationObserver(function(){if(t)return;t=1;requestAnimationFrame(function(){t=0;boton()})}).observe(document.documentElement,{childList:true,subtree:true});
/* colores en variables (sin palabras como ink, bg o line) para que el modo oscuro automático (v219) no los cambie */
var st=document.createElement('style');st.id='v504-tarjetas-te-lo-publicamos-css';st.textContent=
 '.bzpub{--qja:#ffa800;--qjb:#ff4d79;--qjc:#14b88a;--qjd:#38bdf8;--qje:#5433eb;--qjf:#ffffff;--qjg:#ffffff2e;background:var(--qje)!important;padding-top:26px!important}'+
 '.bzpub::before{content:"";position:absolute;left:0;right:0;top:0;height:8px;background:repeating-linear-gradient(90deg,var(--qja) 0 25%,var(--qjb) 0 50%,var(--qjc) 0 75%,var(--qjd) 0 100%);background-size:96px 8px;z-index:1}'+
 '.bzpub .bzi{color:var(--qjf);background:var(--qjg)!important}.bzpub .btn.bzb,html.dark .bzpub .btn.bzb{color:var(--qje)!important;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}'+
 'html.dark .bzpub{--qje:#4a2fd6}html.dark .bzpub .btn.bzb{--qje:#4a2fd6}'+
 '.qhins.qhpub{--qie:#5433eb;--qid:#38bdf8;margin-top:0}html.dark .qhins.qhpub{--qie:#4a2fd6;outline:0}';
(document.head||document.documentElement).appendChild(st);
})();
