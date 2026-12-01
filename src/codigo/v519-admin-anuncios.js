/* v519: EL ADMINISTRADOR CREA, EDITA Y DA DE BAJA ANUNCIOS DE OTRAS PERSONAS. Pedido por la dueña (1 de diciembre de 2026).
   En Administrador → Publicaciones:
   - Antes de la lista de Clasificados, «Crear un anuncio a nombre de otra persona»: Arriendo, Venta de inmueble, Vehículo, Clasificado o Empleo. Abre el
     formulario de siempre; se escriben el nombre y el WhatsApp de la persona (los que ven los vecinos). En el modo administrador
     no se pide rol de inmuebles o vehículos (como «Te lo publicamos», v503) y el clasificado gratis no tiene el límite de 1 al día
     (16-cmfeat.js, comFreeWait). El anuncio queda guardado con la cuenta del administrador, que lo puede editar y dar de baja.
   - Cada clasificado tiene ahora «Editar» (el formulario del dueño, con sus datos), «Dar de baja» (deja de verse sin borrarse; el
     botón pasa a «Volver a publicar») y «Eliminar», como antes. Al guardar lo editado, el clasificado conserva a su dueño
     (01-cats.js, comPut: el administrador no se vuelve el dueño). Los arriendos, ventas y vehículos ya tenían «Editar» (v465),
     «Marcar como arrendado/vendido» (v506), «Bloquear» y «Eliminar».
   Las reglas no cambian: ya dejan al administrador escribir cualquier clasificado y anuncio.
   Para quitarlo: borrar este archivo de src/orden.json (y lo marcado v519 en 01-cats.js, 16-cmfeat.js, 17-cmg.js y v324). */
(function(){
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
window.qhAdmPub=true;/* v324: deja abrir «Publicar empleo» en el modo administrador */
function adm(){try{return typeof MODE!=='undefined'&&MODE==='admin'}catch(e){return false}}
function COM(){return (typeof QH!=='undefined'&&QH.COM)||[]}
/* en el modo administrador no se pide rol para publicar a nombre de otra persona (las reglas dejan al administrador) */
function sinRol(){var m=window.planMsgExt;if(typeof m!=='function'||m._v519)return;var w=function(){if(adm())return '';return m.apply(this,arguments)};w._v519=1;w._v503=m._v503;window.planMsgExt=w}
function crearHTML(){var b=function(v,t){return '<button type="button" class="btn ghost" data-v519n="'+v+'">'+t+'</button>'};
 return '<div class="cg v519"><h3>Crear un anuncio a nombre de otra persona</h3><p class="muted">Abre el formulario de siempre. Escribe el nombre y el WhatsApp de la persona: son los que ven los vecinos. El anuncio queda en tu cuenta: tú lo puedes editar y dar de baja cuando ya no lo necesite.</p><div class="row">'+
  b('arr','Arriendo')+b('casa','Venta de inmueble')+b('veh','Vehículo')+b('com','Clasificado')+b('emp','Empleo')+'</div></div>'}
function envolverAdm(){var f=window.comAdm;if(typeof f!=='function'||f._v519)return;
 var w=function(){var h=f.apply(this,arguments);try{h=h.replace(/<button class="btn ghost" data-act="cmxAdmDel" data-id="([^"]*)">Eliminar<\/button>/g,function(m,id){
   var a=COM().find(function(x){return E(x.id)===id}),of=a&&a.hid;
   return '<button class="btn" data-v519="ed" data-id="'+id+'">Editar</button><button class="btn'+(of?'':' ghost')+'" data-v519="baja" data-id="'+id+'">'+(of?'Volver a publicar':'Dar de baja')+'</button>'+m});
  return crearHTML()+h}catch(e){return h}};
 w._v519=1;window.comAdm=w;try{comAdm=w}catch(e){}}
function arranca(){envolverAdm();sinRol()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arranca);else arranca();
window.addEventListener('load',arranca);
document.addEventListener('click',async function(e){var b=e.target.closest&&e.target.closest('[data-v519],[data-v519n]');if(!b||!adm())return;e.preventDefault();
 var n=b.dataset.v519n;
 if(n){sinRol();try{closeModal(1)}catch(x){}
  if(n==='com'){comForm()}
  else if(n==='emp'){var t=document.createElement('button');t.type='button';t.hidden=true;t.setAttribute('data-empb','1');document.body.appendChild(t);t.click();t.remove()}
  else adForm(n);return}
 var id=b.dataset.id,a=COM().find(function(x){return x.id===id});if(!a)return;
 if(b.dataset.v519==='ed'){try{closeModal(1)}catch(x){}comForm(a);return}
 if(b.dataset.v519==='baja'){var nh=!a.hid;if(nh&&!(await askC('¿Dar de baja «'+a.title+'»? Deja de verse en la página, pero no se borra: puedes volver a publicarlo.')))return;
  b.disabled=true;QH.comPut(Object.assign({},a,{hid:nh,ed:Date.now()})).then(function(){toast(nh?'Anuncio dado de baja: ya no se ve en la página':'Anuncio publicado otra vez');try{render(true)}catch(x){}},function(x){b.disabled=false;try{comErr(x,'cambiar')}catch(y){toast('No se pudo cambiar')}})}});
})();
