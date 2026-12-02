/* v536: LA IMAGEN DE LA PRECARGA MIENTRAS CARGA EL INICIO (pedido por la dueña). Desde la v448 el inicio no muestra la pantalla de la
   precarga: aparece de una vez y, donde esperan los datos, decía «Cargando…» (o cajas grises). Ahora, si hay imagen de la precarga
   (Administrador → la imagen de la precarga: S.site.splash / splashD, que este teléfono guarda en qh_splash, v203), en ese lugar sale
   esa imagen (por ejemplo el GIF animado del logo), la del modo oscuro si la página está en oscuro. Sin imagen, todo sigue como antes
   («Cargando…» o las cajas grises de la v448). La usa 01-cats.js (línea 148) al poner el primer contenido de #app.
   Además (05-mlc.js, líneas 49 y 62; 01-cats.js, línea 148): en oscuro, si no hay logo propio, el encabezado y la precarga usan
   logo-mp-oscuro.webp y no el claro. Para quitarlo: borrar este archivo de src/orden.json (vuelve «Cargando…»). */
(function(){
function img(){try{var c=JSON.parse(localStorage.getItem('qh_splash'))||{},dk=document.documentElement.classList.contains('dark'),v=(dk&&c.d)?c.d:c.s;
 return v&&v!=='none'&&/^(data:image\/(gif|png|jpeg|webp);base64,|https:\/\/)/.test(v)?v:''}catch(e){return ''}}
window.qhCargando=function(){var v=img();if(!v)return '<div class="empty">Cargando…</div>';
 return '<div class="v536" role="status" aria-label="Cargando"><img src="'+v.replace(/"/g,'&quot;')+'" alt="" decoding="async"></div>'};
document.head.insertAdjacentHTML('beforeend','<style id="v536-css">.v536{display:grid;place-items:center;min-height:52vh;padding:24px 16px}.v536 img{width:min(260px,62vw);height:auto;display:block}</style>');
})();
