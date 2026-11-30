/* v496: ARRIENDOS Y VENTAS DE INMUEBLES: «Sin parqueadero» y el piso donde queda el inmueble. Pedido por la dueña con una captura.
   - «Parqueadero para» pasa a llamarse «Parqueadero», va antes de la cantidad y tiene la opción nueva «Sin parqueadero».
     Con «Sin parqueadero» la cantidad se oculta y se guarda vacía. Los anuncios de antes (Carro, Moto, Carro y moto) no cambian.
   - Campo nuevo «Piso donde queda el inmueble» (f.piso): Sótano o semisótano, Primer piso … Décimo piso, Más arriba del piso 10.
     No sale en lotes ni fincas. En el anuncio se ve con los demás datos («Piso donde queda el inmueble: Segundo piso»).
   Solo cambia la lista de campos ADT (12-s.js) al cargar; el formulario, el guardado y el anuncio siguen siendo los mismos.
   Para volver a como estaba, quita este archivo de src/orden.json (lo guardado en f.piso queda en el anuncio, sin mostrarse). */
(function(){
var SIN='Sin parqueadero',SIN_PISO=['Lote','Finca'];
var PISO={k:'piso',l:'Piso donde queda el inmueble',t:'sel',o:['Sótano o semisótano','Primer piso','Segundo piso','Tercer piso','Cuarto piso','Quinto piso','Sexto piso','Séptimo piso','Octavo piso','Noveno piso','Décimo piso','Más arriba del piso 10']};
function ajusta(){try{['arr','casa'].forEach(function(t){var F=ADT[t]&&ADT[t].F;if(!F)return;
 var iT=F.findIndex(function(x){return x.k==='parkT'}),iP=F.findIndex(function(x){return x.k==='park'});
 if(iT>=0){var pT=F[iT];if(pT.o.indexOf(SIN)<0)pT.o=[SIN].concat(pT.o);pT.l='Parqueadero';
  if(iP>=0&&iP<iT){F.splice(iT,1);F.splice(iP,0,pT);iT=iP}}/* primero si tiene parqueadero y para qué; después cuántos */
 if(!F.some(function(x){return x.k==='piso'})){var iF=F.findIndex(function(x){return x.k==='floors'}),iA=F.findIndex(function(x){return x.k==='park'});
  F.splice((iF>=0?iF:iA>=0?iA:F.length-1)+1,0,PISO)}})}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ajusta);else ajusta();
/* en el formulario: la cantidad de parqueaderos se oculta con «Sin parqueadero»; el piso se oculta en lotes y fincas */
var fw=function(id){var x=document.getElementById(id);return x?x.closest('.fw'):null};
var v=function(id){return (document.getElementById(id)||{}).value||''};
function sync(){if(!document.getElementById('adf'))return;
 var a=fw('af-park');if(a)a.hidden=v('af-parkT')===SIN;
 var b=fw('af-piso');if(b)b.hidden=SIN_PISO.indexOf(v('af-ptype'))>=0}
document.addEventListener('change',function(e){var t=e.target;if(t&&(t.id==='af-parkT'||t.id==='af-ptype'))sync()});
/* al publicar o guardar: lo que está oculto no se guarda */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-act="saveAd"]');if(!b)return;
 var a=fw('af-park'),p=document.getElementById('af-park');if(a&&a.hidden&&p)p.value='';
 var c=fw('af-piso'),q=document.getElementById('af-piso');if(c&&c.hidden&&q)q.value=''},true);
var t=0;new MutationObserver(function(){if(t)return;t=1;requestAnimationFrame(function(){t=0;sync()})}).observe(document.documentElement,{childList:true,subtree:true});
})();
