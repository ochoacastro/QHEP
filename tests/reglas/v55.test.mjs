import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,setDoc,updateDoc} from 'firebase/firestore';import fs from 'fs';
// v55: la inscripción de tiendas acepta «sedes» (otras sedes del mismo negocio) en un texto JSON de hasta 2.500 letras.
// Lo demás de la inscripción no cambia (v54.test.mjs sigue igual).
const now=Date.now();
const env=await initializeTestEnvironment({projectId:'demo-qhep55',firestore:{rules:fs.readFileSync(process.env.RULES,'utf8'),host:'127.0.0.1',port:8089}});
await env.clearFirestore();
const ctx=(uid,tok)=>env.authenticatedContext(uid,tok).firestore();
const anon={firebase:{sign_in_provider:'anonymous'}};
const ins=(uid,o={})=>({uid,ts:now,act:now,estado:'nueva',acepta:now,nombre:'Marta Gómez',correo:'marta@correo.co',tel:'3001234567',negocio:'Panadería La Espiga',desc:'Pan caliente y tortas por encargo',zona:'Centro',dir:'Calle 5 # 8-20',...o});
const sede=i=>({n:'Sede '+i,zone:'La Libertad',addr:'Carrera 10 # 4-1'+i,ref:'Al lado de la iglesia',tel:'31576543'+String(i).padStart(2,'0')});
const S2=JSON.stringify([sede(2),sede(3)]);
const out=[];const t=async(n,want,fn)=>{let ok;try{await fn();ok=true}catch(e){ok=false}out.push([n,ok,want])};
await t('Inscripción sin sedes (como en v54)',true,()=>setDoc(doc(ctx('a1',anon),'inscripciones/a1'),ins('a1')));
await t('Inscripción con dos sedes',true,()=>setDoc(doc(ctx('a2',anon),'inscripciones/a2'),ins('a2',{sedes:S2})));
const img=n=>'data:image/webp;base64,'+'A'.repeat(n);
await t('Inscripción completa (fotos, horario, redes, pagos) y cinco sedes: no pasa el límite de expresiones',true,()=>setDoc(doc(ctx('a8',anon),'inscripciones/a8'),ins('a8',{tel2:'3157654321',grupo:'Comidas',sub:'Panaderías y pastelerías',subOtra:'',tipo:'',ref:'Frente al parque',fest:'hasta',festH:'14:00',dom:'si',domG:'paid',domC:3000,
  pagos:['cash','nequi','bre','card','debit','siste'],redes:{ig:'https://instagram.com/laespiga',fb:'https://facebook.com/x',tt:'https://www.tiktok.com/@x',web:'https://x.co'},hor:'0=06:00-12:00,14:00-20:00;1=06:00-20:00;2=06:00-20:00;3=06:00-20:00;4=06:00-20:00;5=06:00-12:00,14:00-20:00;6=08:00-12:00',
  logo:img(80000),fotos:[img(250000),img(250000),img(250000)],sedes:JSON.stringify([2,3,4,5,6].map(sede))})));
await t('Cinco sedes con todos los datos largos caben',true,()=>setDoc(doc(ctx('a3',anon),'inscripciones/a3'),ins('a3',{sedes:JSON.stringify([1,2,3,4,5].map(i=>({n:'x'.repeat(40),zone:'y'.repeat(40),addr:'z'.repeat(100),ref:'r'.repeat(120),tel:'3'.repeat(15)})))})));
await t('Sedes de más de 2.500 letras: rechazada',false,()=>setDoc(doc(ctx('a4',anon),'inscripciones/a4'),ins('a4',{sedes:'x'.repeat(2501)})));
await t('Sedes como lista (no texto): rechazada',false,()=>setDoc(doc(ctx('a5',anon),'inscripciones/a5'),ins('a5',{sedes:[sede(2)]})));
await t('Sedes como número: rechazada',false,()=>setDoc(doc(ctx('a6',anon),'inscripciones/a6'),ins('a6',{sedes:5})));
await t('Agrega una sede al corregir mientras está nueva',true,()=>updateDoc(doc(ctx('a1',anon),'inscripciones/a1'),{sedes:S2,act:now+1}));
await t('Otra persona no le agrega sedes',false,()=>updateDoc(doc(ctx('a9',anon),'inscripciones/a2'),{sedes:'[]'}));
await t('Sigue rechazando un campo de más',false,()=>setDoc(doc(ctx('a7',anon),'inscripciones/a7'),ins('a7',{sedes:S2,sucursales:S2})));
fs.writeFileSync(process.env.OUT,JSON.stringify(out));await env.cleanup();
