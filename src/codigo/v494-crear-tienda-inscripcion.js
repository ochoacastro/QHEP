/* v494: «CREA TU TIENDA» LLEVA AL FORMULARIO DE INSCRIPCIÓN. Pedido por la dueña: la persona ya no crea su tienda sola; llena
   mipradera.com.co/inscribir (v492) y el administrador la crea. Todo lo que abría el formulario «Crea tu tienda» (shopForm)
   lleva ahora a la inscripción:
   - «Publicar» → «¿Qué quieres publicar?» → «Mi negocio o tienda» (newShop, v442);
   - Mi cuenta → Mis tiendas, y activar un rol de negocio sin tener tienda (17-cmg.js);
   - restaurantes y peluquerías (pubSpecial), el enlace #/negocio (qhBiz), «publicar un negocio sin cuenta» (gdOpen('shop'),
     v308), los borradores y la guía «Crear tu tienda».
   En el modo administrador no cambia nada: el administrador sigue creando tiendas desde el panel.
   Se encadena con shopFormExt (patrón v389; v313 ya lo usa) y no cambia shopForm. Editar una tienda que ya existe no cambia.
   Si algo falla, borra este archivo de src/orden.json. */
(function(){
var URL='inscribir';
/* window.qhTiendaPropia=true deja el formulario de siempre: lo usan las pruebas que revisan ese formulario (por pasos, festivos…) */
function admin(){try{return window.qhTiendaPropia===true||(typeof MODE!=='undefined'&&MODE==='admin')}catch(e){return false}}
function ir(){try{if(typeof closeModal==='function')closeModal(1)}catch(e){}window.__qhIrInscribir?window.__qhIrInscribir(URL):location.assign(URL)}/* __qhIrInscribir: solo lo usan las pruebas */
/* v313 asigna su shopFormExt más tarde (al cargar la página): se guarda como «prev» y se sigue usando en el modo administrador */
var prev=window.shopFormExt,mio=function(){if(admin())return typeof prev==='function'?prev.apply(this,arguments):shopForm0.apply(this,arguments);ir()};
try{Object.defineProperty(window,'shopFormExt',{configurable:true,get:function(){return mio},set:function(f){if(f!==mio)prev=f}})}catch(e){window.shopFormExt=mio}
/* los botones que abren la creación de tienda van directo, sin pasar por el panel (newShop en la página principal llevaba a
   ?panel#/negocio); va antes que los demás (fase de captura en window), también antes del aviso de registro (v425) */
window.addEventListener('click',function(e){if(admin())return;var b=e.target.closest&&e.target.closest('[data-act="newShop"],[data-act="pub"][data-v="shop"]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();ir()},true);
/* un enlace viejo …#/negocio (abría «Crea tu tienda», y sin cuenta pedía registrarse primero, v425) va directo a la
   inscripción, que no pide cuenta */
/* se revisa al cargar este archivo: el enrutador de la página cambia el #/negocio a #/ antes de terminar de cargar */
if(!/[?&]admin=/.test(location.search)&&location.hash==='#/negocio'&&window.qhTiendaPropia!==true)ir();
/* «publicar un negocio sin cuenta» (gdOpen('shop'), v308, que v425 hace pedir registro) también va a la inscripción */
var g0=window.gdOpen;
if(typeof g0==='function')window.gdOpen=function(k){if(k==='shop'&&!admin())return ir();return g0.apply(this,arguments)};
})();
