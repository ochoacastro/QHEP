import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,updateDoc,deleteDoc,getDocs,collection} from 'firebase/firestore';import fs from 'fs';
// v59: la inscripción acepta el nombre del negocio de hasta 80 letras (antes 40) y la descripción de hasta 300 (antes 80).
const now=Date.now();
const env=await initializeTestEnvironment({projectId:'demo-qhep59',firestore:{rules:fs.readFileSync(process.env.RULES,'utf8'),host:'127.0.0.1',port:8089}});
await env.clearFirestore();
const ctx=(uid,tok)=>env.authenticatedContext(uid,tok).firestore();
const pw=(email,ver=true)=>({email,email_verified:ver,firebase:{sign_in_provider:'password'}});
const anon={firebase:{sign_in_provider:'anonymous'}};
const X=ctx('anX',anon), Y=ctx('anY',anon);
const ADM=ctx('KUowZZ25CePVc9IXGmhCLVbbSIB3',pw('admin@x.co'));
const NADIE=env.unauthenticatedContext().firestore();
const img=n=>'data:image/webp;base64,'+'A'.repeat(n);
const ins=(uid,o={})=>({uid,ts:now,act:now,estado:'nueva',acepta:now,nombre:'Marta Gómez',correo:'marta@correo.co',tel:'3001234567',negocio:'Panadería La Espiga',desc:'Pan caliente y tortas por encargo',
  tel2:'',grupo:'Comidas',sub:'Panaderías y pastelerías',subOtra:'',tipo:'',zona:'Centro',dir:'Calle 5 # 8-20',ref:'Frente al parque',fest:'hasta',festH:'14:00',dom:'si',domG:'paid',domC:3000,
  pagos:['cash','nequi'],redes:{ig:'https://instagram.com/laespiga',fb:'',tt:'',web:''},hor:'0=06:00-20:00;5=06:00-12:00,14:00-20:00;',logo:img(20000),fotos:[img(200000),img(200000),img(200000)],...o});
const out=[];const t=async(n,want,fn)=>{let ok;try{await fn();ok=true}catch(e){ok=false}out.push([n,ok,want])};
await t('Nombre del negocio de 80 letras: aceptado',true,()=>setDoc(doc(ctx('a1',anon),'inscripciones/a1'),ins('a1',{negocio:'N'.repeat(80)})));
await t('Nombre del negocio de 81 letras: rechazado',false,()=>setDoc(doc(ctx('a2',anon),'inscripciones/a2'),ins('a2',{negocio:'N'.repeat(81)})));
await t('Descripción de 300 letras: aceptada',true,()=>setDoc(doc(ctx('a3',anon),'inscripciones/a3'),ins('a3',{desc:'d'.repeat(300)})));
await t('Descripción de 301 letras: rechazada',false,()=>setDoc(doc(ctx('a4',anon),'inscripciones/a4'),ins('a4',{desc:'d'.repeat(301)})));
await t('Nombre de 45 letras (antes no cabía): aceptado',true,()=>setDoc(doc(ctx('a5',anon),'inscripciones/a5'),ins('a5',{negocio:'Asesoría en trámites de licencia de conducción'})));
fs.writeFileSync(process.env.OUT,JSON.stringify(out));await env.cleanup();
