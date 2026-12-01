/* v509: CLASIFICADO GRATIS DE 7 DÍAS POR UN TIEMPO. Decisión de la dueña (1 de diciembre de 2026): para llenar la página,
   el clasificado gratis dura 7 días en vez de 24 horas hasta la fecha FIN. Sigue siendo 1 gratis al día (comFreeWait no
   cambia), así que una persona puede tener hasta 7 gratis a la vez. Los planes pagados, el obituario y el rol Comunidad
   no cambian. Después de FIN todo vuelve solo a 24 horas (lo publicado antes conserva sus 7 días).
   - qhGD(): días que dura el gratis hoy (7 o 1). Lo usan 17-cmg.js (publicar, publicar al entrar, renovar) y v262.
   - qhGT(): el texto «7 días» o «24 horas» para los avisos, el carrusel, «Planes y precios», las guías y «¿Qué quieres publicar?».
   - qhGF(): « (hasta el 31 de marzo de 2027)» mientras dure; vacío después.
   Reglas v58: el gratis puede durar hasta 7 días y 1 hora (antes 25 horas).
   Para terminarla antes o alargarla: cambiar FIN (y el texto de FINTXT). No quitar este archivo: los demás lo llaman. */
(function(){
var FIN=Date.parse('2027-04-01T00:00:00-05:00'),FINTXT='31 de marzo de 2027';
function on(){return Date.now()<FIN}
window.qhGD=function(){return on()?7:1};
window.qhGT=function(){return on()?'7 días':'24 horas'};
window.qhGF=function(){return on()?' (hasta el '+FINTXT+')':''};
})();
