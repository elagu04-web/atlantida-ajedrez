"use client";
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {supabase} from '@/lib/supabase';
import {Icono} from './Icono';
import s from './AccesoTorneoOnline.module.css';
type TorneoPortada={id:string;nombre:string;estado:'en_curso'|'abierto';ritmo:string;ronda_actual:number;max_rondas:number;dias_ronda:number;inscriptos:number};
export function AccesoTorneoOnline(){
 const [datos,setDatos]=useState<TorneoPortada[]|null>(null),[error,setError]=useState(false);
 useEffect(()=>{
  let viva=true,peticion:AbortController|null=null;
  const cargar=async()=>{
   peticion?.abort();const control=new AbortController();peticion=control;
   const limite=setTimeout(()=>control.abort(),10000);
   try{const r=await supabase.rpc('torneos_online_portada').abortSignal(control.signal);if(!viva||peticion!==control)return;if(r.error)throw r.error;setDatos(r.data??[]);setError(false);}
   catch{if(viva&&peticion===control){setDatos(null);setError(true);}}
   finally{clearTimeout(limite);}
  };
  void cargar();const visible=()=>{if(document.visibilityState==='visible')void cargar();};
  const timer=setInterval(visible,60000);document.addEventListener('visibilitychange',visible);
  return()=>{viva=false;peticion?.abort();clearInterval(timer);document.removeEventListener('visibilitychange',visible);};
 },[]);
 return <section id="online-en-curso" className={s.seccion} aria-label="Acceso a los torneos online">
  {datos?.length?datos.map(t=><div key={t.id} className={s.fila}><div className={s.icono}><Icono nombre="trofeo" className="h-6 w-6"/></div><div className={s.info}><p className={s.estado}><span data-activo={t.estado==='en_curso'}/>{t.estado==='en_curso'?'Torneo online en curso':'Online · Inscripciones abiertas'}</p><h2>{t.nombre}</h2><p className={s.datos}>{t.ritmo}{t.estado==='en_curso'?` · Ronda ${t.ronda_actual} de ${t.max_rondas}`:` · ${t.inscriptos} inscriptos`} · {t.dias_ronda} días para coordinar cada ronda</p></div><Link href={`/torneos/online/${t.id}`} className="button-primary">{t.estado==='en_curso'?'Entrar al torneo':'Ver e inscribirme'}<Icono nombre="flecha" className="h-4 w-4"/></Link></div>):<div className={s.fila}><div className={s.icono}><Icono nombre="trofeo" className="h-6 w-6"/></div><div className={s.info}><p className={s.estado}>El club también juega online</p><h2>Torneos desde donde estés.</h2><p className={s.datos} role="status">{error?'Abrí la sala para consultar los torneos disponibles.':datos?'Encontrá las próximas convocatorias y los resultados del club.':'Buscando el torneo en curso…'}</p></div><Link href="/torneos/online" className="button-secondary">Ver torneos online →</Link></div>}
 </section>;
}
