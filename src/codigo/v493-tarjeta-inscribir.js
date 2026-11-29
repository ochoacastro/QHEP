/* v493: TARJETA «INSCRIBE TU NEGOCIO» de primera en el carrusel del inicio (hubCar, v306), antes de «Publica tu anuncio
   gratis». Lleva a la página de inscripción (inscribir.html, v492), donde el administrador crea la tienda por la persona.
   Mismo formato que las demás tarjetas del carrusel (.bzc), en negro con el toldo de la tienda en los cuatro colores de
   Mi Pradera, como el botón grande del pie (v492-boton-inscribir.js). No sale en el modo administrador.
   Envuelve hubCar sin cambiar v306: si algo falla, borra este archivo de src/orden.json. */
(function(){
var IC='<svg class="qi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h18l-1.5-5h-15z"/><path d="M3 9v1.5a2.25 2.25 0 0 0 4.5 0 2.25 2.25 0 0 0 4.5 0 2.25 2.25 0 0 0 4.5 0 2.25 2.25 0 0 0 4.5 0V9"/><path d="M5 13v7h14v-7"/><path d="M10 20v-4h4v4"/></svg>';
var CK='<svg class="qi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
function tarjeta(){var li=function(x){return '<li>'+CK+'<span>'+x+'</span></li>'};
 return '<section class="bzc bzins" aria-roledescription="anuncio" aria-label="Inscribe tu negocio"><div class="bzi" aria-hidden="true">'+IC+'</div><div class="bzt"><em>GRATIS</em><h3>Inscribe tu negocio</h3><p>Llena un formulario con los datos de tu negocio y nosotros creamos tu tienda en Mi Pradera.</p><ul>'+
  li('Con tu logo, fotos, horario y domicilios')+li('Tus clientes te escriben a tu WhatsApp')+li('Te enviamos tu correo y tu clave para entrar')+
  '</ul><div class="bzr"><a class="btn bzb" href="inscribir">Inscribir mi negocio</a></div></div></section>'}
/* la tarjeta verde «¿Tienes un negocio en Pradera?» (bizCta para quien no tiene tienda, clase bzf, en 02-news.js) llevaba a
   crear la tienda uno mismo; la dueña pidió quitarla y dejar solo el formulario. Se quita del carrusel y de Notificaciones
   (v381). Los demás avisos de bizCta (plan por vencer, renovar, pasarse a Comerciante) siguen igual. */
var BZF=/<section class="bzc bzf"[\s\S]*?<\/section>/;
function sinBzf(){var b=window.bizCta;if(typeof b!=='function'||b._v493)return;var w=function(){var r=b.apply(this,arguments);return typeof r==='string'&&BZF.test(r)?'':r};w._v493=1;window.bizCta=w}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sinBzf);else sinBzf();
var h0=window.hubCar;
if(typeof h0==='function')window.hubCar=function(){var h=h0.apply(this,arguments);
 try{if(typeof MODE!=='undefined'&&MODE==='admin')return h;var a='<div class="bzcs" tabindex="0">',i=h.indexOf(a);if(i<0)return h;
  h=h.slice(0,i+a.length)+tarjeta()+h.slice(i+a.length);
  h=h.replace(BZF,'');/* sin «¿Tienes un negocio en Pradera?»: queda solo el formulario de inscripción */
  /* los puntos (rayas) de abajo: uno por tarjeta, contando la nueva */
  var n=(h.match(/<section class="bzc /g)||[]).length,d='';for(var k=0;k<n;k++)d+='<button type="button" data-bzdot="'+k+'" aria-label="Anuncio '+(k+1)+' de '+n+'"'+(k?'':' aria-current="true"')+'></button>';
  h=h.indexOf('<div class="bzcd">')>=0?h.replace(/<div class="bzcd">[\s\S]*?<\/div><\/div>$/,'<div class="bzcd">'+d+'</div></div>'):h.replace(/<\/div>$/,'<div class="bzcd">'+d+'</div></div>')}catch(e){}
 return h};
/* colores en variables --qja…--qjf (sin palabras como ink, bg o line) para que el modo oscuro automático (v219) no los cambie */
var st=document.createElement('style');st.id='v493-tarjeta-inscribir-css';st.textContent=
 '.bzins{--qja:#ffa800;--qjb:#ff4d79;--qjc:#14b88a;--qjd:#5433eb;--qje:#1d1d1f;--qjf:#ffffff;background:var(--qje)!important;padding-top:26px!important}'+
 '.bzins::before{content:"";position:absolute;left:0;right:0;top:0;height:8px;background:repeating-linear-gradient(90deg,var(--qja) 0 25%,var(--qjb) 0 50%,var(--qjc) 0 75%,var(--qjd) 0 100%);background-size:96px 8px;z-index:1}'+
 '.bzins{--qjg:#ffffff2e}.bzins .bzi{color:var(--qjf);background:var(--qjg)!important}.bzins .btn.bzb,html.dark .bzins .btn.bzb{color:var(--qje)!important;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}'+
 'html.dark .bzins{--qje:#1c1c1e;outline:1px solid #2c2c2e;outline-offset:-1px}html.dark .bzins .btn.bzb{--qje:#1d1d1f}';
(document.head||document.documentElement).appendChild(st);
})();
