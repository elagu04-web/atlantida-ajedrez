"use client";
import {useId,useState} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {ACTIVIDADES_CLUB,UBICACION_CLUB} from '@/lib/actividadesClub';
import {Icono} from './Icono';
import s from './ActividadesClub.module.css';

export function ActividadesClub(){
 const [elegida,setElegida]=useState(0),id=useId(),a=ACTIVIDADES_CLUB[elegida];
 const elegir=(n:number)=>setElegida((n+ACTIVIDADES_CLUB.length)%ACTIVIDADES_CLUB.length);
 return <section id="actividades" className={s.actividades} aria-labelledby={`${id}-titulo`}>
  <header className={s.encabezado}><div><p className={s.ceja}>Encontrá tu lugar en el club</p><h2 id={`${id}-titulo`}>Una semana. <em>Muchas partidas.</em></h2></div><p>Para competir, aprender o venir a jugar.<br/>Nos vemos en Ludoarte, Épico Atlántida.</p></header>
  <div className={s.selector} role="group" aria-label="Elegir una actividad">{ACTIVIDADES_CLUB.map((v,i)=><button key={v.id} type="button" aria-pressed={elegida===i} aria-controls={`${id}-actividad`} onClick={()=>elegir(i)}><span>{v.dia}</span><strong>{v.nombre}</strong><small>{v.hora}</small></button>)}</div>
  <article id={`${id}-actividad`} className={s.tarjeta} aria-live="polite" aria-atomic="true">
   <div className={s.foto} key={a.id}><Image src={a.foto} alt={a.alt} fill sizes="(max-width: 700px) 100vw, 55vw" style={{objectFit:'cover',objectPosition:a.posicion}}/><span className={s.lugar}>{a.id==='online'?'Atlántida, desde casa':'Ludoarte · Épico Atlántida'}</span></div>
   <div className={s.contenido}><p className={s.ceja}>{a.dia}</p><p className={s.hora} data-larga={a.hora.length>8}>{a.hora}</p><h3>{a.titulo}</h3><p className={s.descripcion}>{a.texto}</p><Link href={a.ruta} className="button-primary">{a.accion}<Icono nombre="flecha" className="h-4 w-4"/></Link><div className={s.controles}><span>{String(elegida+1).padStart(2,'0')} <small>/ 05</small></span><button className="icon-button" type="button" aria-label="Actividad anterior" onClick={()=>elegir(elegida-1)}>←</button><button className="icon-button" type="button" aria-label="Actividad siguiente" onClick={()=>elegir(elegida+1)}>→</button></div></div>
  </article>
  <details className={s.horarios}><summary>Ver todas las actividades y horarios <span aria-hidden="true">+</span></summary><ul>{ACTIVIDADES_CLUB.map(v=><li key={v.id}><span><strong>{v.nombre}</strong><small>{v.dia}</small></span><b>{v.hora}</b><Link href={v.ruta} aria-label={`${v.accion}: ${v.nombre}`}>Ver →</Link></li>)}</ul><p>Horarios de Uruguay. Las actividades presenciales son en Ludoarte, Épico Atlántida.</p></details>
 </section>;
}

export function UbicacionClub(){return <section id="ubicacion" className={s.ubicacion} aria-labelledby="titulo-ubicacion"><div className={s.direccion}><p className={s.ceja}>Acá nos encontramos</p><h2 id="titulo-ubicacion">Un lugar.<br/><em>Todo el club.</em></h2><strong>{UBICACION_CLUB.nombre}</strong><p>{UBICACION_CLUB.direccion}</p><p>Buscanos en Ludoarte, dentro de Épico.</p><a href={UBICACION_CLUB.ruta} className="button-primary" target="_blank" rel="noopener noreferrer">Abrir en Google Maps ↗</a></div><iframe title="Ubicación de Épico Atlántida en Google Maps" src={UBICACION_CLUB.mapa} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen/></section>;}
