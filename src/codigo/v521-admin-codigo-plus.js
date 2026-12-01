/* v521: EL ADMINISTRADOR EDITA EL CÓDIGO PLUS EN «EDITAR TIENDA», Y NOMBRES Y DESCRIPCIONES MÁS LARGOS. Pedido por la dueña
   (1 de diciembre de 2026) con capturas de «Editar tienda» en el modo administrador.
   - En el modo administrador, «Editar tienda» (y «Crea tu tienda») → Ubicación muestra «Código plus (solo el administrador)»,
     debajo de la referencia: el mismo campo #x-plus que desde la v462 iba oculto (readHours lo convierte en el punto del mapa).
     Los dueños no lo ven: para ellos sigue oculto, como antes.
   - Nombre del negocio: 80 letras (antes 40) y descripción: 300 letras en varios renglones (antes 80), en «Crea tu tienda»
     (13-af.js), «Editar tienda» (11-profilemodal.js), la inscripción (inscribir.html) y la tienda que crea el panel (v492).
     Reglas v59: la inscripción acepta esos largos (las tiendas ya aceptaban nombres de hasta 150 letras y descripciones sin límite).
   Para quitar el campo del código plus: borrar este archivo de src/orden.json. */
(function(){
function adm(){try{return typeof MODE!=='undefined'&&MODE==='admin'}catch(e){return false}}
function poner(){if(!adm())return;var i=document.getElementById('x-plus');if(!i||i.type!=='hidden'||i.dataset.v521)return;i.dataset.v521='1';
 i.type='text';i.maxLength=80;i.autocomplete='off';i.placeholder='Ej: 6R5G+QX Pradera';
 var l=document.createElement('label');l.htmlFor='x-plus';l.textContent='Código plus (solo el administrador)';
 var p=document.createElement('p');p.className='muted';p.textContent='Cópialo de Google Maps. Con el código plus la tienda sale en el mapa en el lugar exacto. Los dueños no ven este campo.';
 i.parentNode.insertBefore(l,i);i.insertAdjacentElement('afterend',p)}
new MutationObserver(function(){try{poner()}catch(e){}}).observe(document.documentElement,{childList:true,subtree:true});
})();
