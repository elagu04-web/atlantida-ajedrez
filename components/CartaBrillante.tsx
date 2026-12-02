"use client";

import { useEffect, useRef, type HTMLAttributes } from "react";
import s from "./CartaBrillante.module.css";

export function repetirBrilloCarta(desde: HTMLElement) {
  desde.closest("[data-foil-card]")?.dispatchEvent(new Event("repetir-brillo"));
}

function IconoMate() {
  return <svg viewBox="0 0 32 36" fill="none" aria-hidden="true"><path d="m23 3-7 19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/><path d="M7 14h18l-2 13c-1 8-13 8-14 0L7 14Z" fill="currentColor" fillOpacity=".2" stroke="currentColor" strokeWidth="2"/><ellipse cx="16" cy="14" rx="9" ry="3" stroke="currentColor" strokeWidth="2"/><path d="M11 29h10M12 33h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>;
}

/** Luz sobre la superficie impresa; nunca intercepta enlaces ni gestos de scroll. */
export function CartaBrillante({ children, className = "", inclinacion = 7, distinciones = [], acabado, tactil=false, ...props }: HTMLAttributes<HTMLDivElement> & { inclinacion?: number; distinciones?: string[]; acabado?:'normal'|'foil'|'full-art';tactil?:boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const mate = distinciones.includes("Cinturón del Mate");

  useEffect(() => {
    const card = ref.current;
    if (!card) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let pending: { x: number; y: number } | null = null;
    let shimmer: Animation | undefined;
    let introPlayed = false;
    let limites:DOMRect|null=null;
    let inicioTouch:{x:number;y:number}|null=null;
    let touchMovido=false;
    let punteroTactil:number|null=null;

    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      pending = null;
      limites=null;inicioTouch=null;
      punteroTactil=null;
      card!.removeAttribute("data-foil-active");
      for (const name of ["--foil-x", "--foil-y", "--foil-rx", "--foil-ry"]) card!.style.removeProperty(name);
    }
    function move(e: PointerEvent) {
      // El tipo del evento es más fiable que el puntero principal en equipos híbridos.
      if (motion.matches || (e.pointerType!=='mouse'&&e.pointerType!==''&&(!tactil||!inicioTouch||e.pointerId!==punteroTactil))) return;
      if(inicioTouch&&Math.hypot(e.clientX-inicioTouch.x,e.clientY-inicioTouch.y)>10)touchMovido=true;
      const rect = limites??(limites=card!.getBoundingClientRect());
      pending = {
        x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
        y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
      };
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!pending) return;
        card!.dataset.foilActive = "true";
        card!.style.setProperty("--foil-x", `${pending.x * 100}%`);
        card!.style.setProperty("--foil-y", `${pending.y * 100}%`);
        card!.style.setProperty("--foil-rx", `${(.5 - pending.y) * 2 * inclinacion}deg`);
        card!.style.setProperty("--foil-ry", `${(pending.x - .5) * 2 * inclinacion}deg`);
      });
    }
    function shine() {
      if (motion.matches || document.hidden) return;
      shimmer?.cancel();
      const light = card!.querySelector(`.${s.sweep}`);
      shimmer = light?.animate?.([
        { transform: "translateX(-130%) skewX(-18deg)", opacity: 0 },
        { opacity: .65, offset: .3 },
        { transform: "translateX(130%) skewX(-18deg)", opacity: 0 },
      ], { duration: 1600, easing: "ease-in-out" });
    }
    function press(e: PointerEvent) {
      touchMovido=false;
      if(e.pointerType==='mouse'||e.pointerType==='')return;
      if(e.isPrimary===false)return;
      shine();
      if(tactil&&!motion.matches){
        limites=card!.getBoundingClientRect();inicioTouch={x:e.clientX,y:e.clientY};punteroTactil=e.pointerId;
        // La captura mantiene el gesto al salir del borde; pan-y conserva el scroll del álbum.
        try{card!.setPointerCapture(e.pointerId);}catch{/* Algunos navegadores no admiten captura. */}
        move(e);
      }
    }
    function soltar(e:PointerEvent){if(e.pointerType!=='mouse'&&e.pointerId===punteroTactil)reset();}
    function cancelar(){touchMovido=false;reset();}
    function salir(){if(punteroTactil===null)reset();}
    function clic(e:MouseEvent){if(tactil&&touchMovido&&e.detail>0){e.preventDefault();e.stopPropagation();touchMovido=false;}}
    function visibility() { if (document.hidden) { reset(); shimmer?.cancel(); } }
    function preference() { reset(); shimmer?.cancel(); }
    const observer = window.IntersectionObserver ? new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting && !introPlayed) {
        introPlayed = true;
        shine();
        observer?.disconnect();
      }
    }, { threshold: .25 }) : undefined;
    observer?.observe(card);
    card.addEventListener("pointermove", move, { passive: true });
    card.addEventListener("pointerleave", salir);
    card.addEventListener("pointercancel", cancelar);
    card.addEventListener("lostpointercapture",soltar);
    card.addEventListener("pointerdown", press, { passive: true });
    card.addEventListener('pointerup',soltar);card.addEventListener('click',clic,true);
    card.addEventListener("focusin", shine);
    card.addEventListener("repetir-brillo", shine);
    document.addEventListener("visibilitychange", visibility);
    if(motion.addEventListener)motion.addEventListener("change",preference);
    else motion.addListener(preference);
    return () => {
      reset(); shimmer?.cancel(); observer?.disconnect();
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerleave", salir);
      card.removeEventListener("pointercancel", cancelar);
      card.removeEventListener("lostpointercapture",soltar);
      card.removeEventListener("pointerdown", press);
      card.removeEventListener('pointerup',soltar);card.removeEventListener('click',clic,true);
      card.removeEventListener("focusin", shine);
      card.removeEventListener("repetir-brillo", shine);
      document.removeEventListener("visibilitychange", visibility);
      if(motion.removeEventListener)motion.removeEventListener("change",preference);
      else motion.removeListener(preference);
    };
  }, [inclinacion,tactil,acabado]);

  return <div {...props} ref={ref} className={`${s.card} ${className}`} data-foil-card="true" data-foil-finish={acabado} data-foil-touch={tactil?'true':undefined} data-foil-tone={mate ? "mate" : distinciones.length ? "gold" : "blue"}>
    {children}
    {mate && <span className={s.selloMate} aria-hidden="true"><IconoMate/><small>DUELO DEL MATE</small></span>}
    {distinciones.length > 0 && <div className={s.distinciones} aria-label="Distinciones del jugador">{distinciones.map(d => <span key={d}>{d === "Cinturón del Mate" ? <IconoMate/> : <b aria-hidden="true">♛</b>}{d}</span>)}</div>}
    <div className={s.finish} aria-hidden="true">
      <i className={s.foil} /><i className={s.glare} /><i className={s.sweep} />
    </div>
    <div className={s.rim} aria-hidden="true" />
  </div>;
}
