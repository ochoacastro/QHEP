/* v514: BOTONES Y VENTANAS CON MOVIMIENTO. Pedido por la dueña (1 de diciembre de 2026): «botones con movimiento cuando aparecen
   por primera vez y ventanas con efecto dinámico, agradable de ver». Hecho con la skill `animate`.
   - Botones: la PRIMERA vez que se entra a una pantalla en cada visita (inicio, una tienda, un producto, el Muro…), los botones
     que se ven en ese momento aparecen en cascada: suben 10 px, crecen de 0,97 a 1 y se encienden, 340 ms, uno cada 35 ms
     (máximo 12 en cascada). Al volver a esa pantalla ya no se mueven: lo que se usa todos los días no debe sentirse lento.
     En el arranque espera a que lleguen los datos (los esqueletos de la v448). No toca la barra de abajo ni el encabezado.
   - Ventanas: al abrirse (no al cambiar de una ventana a otra, que ya hace la v427) la ventana sube 24 px y crece de 0,95 a 1
     en 320 ms, y lo que tiene adentro entra en cascada (uno cada 30 ms). Al cerrarse se va hacia abajo (v514 CSS).
   Curva: cubic-bezier(.23,1,.32,1) (--ease de v106). Solo opacidad y transform, con element.animate (no cambia las clases ni
   las animaciones propias de cada pieza). Con «reducir movimiento» no hace nada.
   Para quitarlo: borrar este archivo y v514-botones-ventanas-dinamicos.css de src/orden.json. */
(function(){
var EASE='cubic-bezier(.23,1,.32,1)';
var quieto=function(){try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
var BTN='.btn,.chip,.hubt,.pubopt,.muop,.bzb';
/* ---------- botones ---------- */
var vistas={},llaveAct='',hasta=0,hechos=new WeakSet();
function llave(){try{return [view,cur,curP,curAd,curN].join('|')}catch(e){return ''}}
function esperando(){return document.documentElement.classList.contains('qh-esq-wait')||!!document.querySelector('#splash:not(.off)')}
function enVista(r){return r.bottom>0&&r.top<innerHeight&&r.width>0&&r.height>0}
function botones(app){var L=[];
 [].forEach.call(app.querySelectorAll(BTN),function(b){if(hechos.has(b)||b.closest('#bnav,header,.overlay,.v510,[aria-hidden="true"]'))return;hechos.add(b);
  var r=b.getBoundingClientRect();if(enVista(r))L.push([r.top,r.left,b])});
 L.sort(function(a,b){return (a[0]-b[0])||(a[1]-b[1])});
 L.forEach(function(x,i){try{x[2].animate([{opacity:0,transform:'translateY(10px) scale(.97)'},{opacity:1,transform:'none'}],{duration:340,delay:Math.min(i,11)*35,easing:EASE,fill:'backwards'})}catch(e){}})}
function app(){var a=document.getElementById('app');if(!a)return;
 new MutationObserver(function(){if(quieto())return;var k=llave(),t=Date.now();
  if(k!==llaveAct){llaveAct=k;if(!vistas[k]){vistas[k]=1;hasta=t+1200}else hasta=0}
  if(esperando()){if(hasta)hasta=t+1200;return}
  if(t<hasta)botones(a)}).observe(a,{childList:true,subtree:true})}
/* ---------- ventanas ---------- */
function ventana(o){if(quieto()||o.id!=='ov'||o.classList.contains('mv-swap'))return;var m=o.querySelector(':scope>.modal');if(!m)return;
 try{m.animate([{opacity:0,transform:'translateY(24px) scale(.95)'},{opacity:1,transform:'none'}],{duration:320,easing:EASE,fill:'backwards'})}catch(e){}
 var hijos=[].filter.call(m.children,function(c){return c.offsetParent!==null||c.getClientRects().length});
 hijos.slice(0,10).forEach(function(c,i){try{c.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:300,delay:60+i*30,easing:EASE,fill:'backwards'})}catch(e){}})}
function cuerpo(){new MutationObserver(function(L){L.forEach(function(m){[].forEach.call(m.addedNodes,function(n){if(n.nodeType===1&&n.classList&&n.classList.contains('overlay'))
  /* la v427 marca «mv-swap» en el mismo momento: se mira en la siguiente vuelta */
  Promise.resolve().then(function(){if(n.isConnected)ventana(n)})})})}).observe(document.body,{childList:true})}
function inicia(){if(inicia.ya)return;inicia.ya=1;try{app();cuerpo()}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',inicia);else inicia();
})();
