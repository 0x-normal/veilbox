"use client";
import { useEffect, useRef } from "react";

/** Layered depth: two drifting accent blobs + a soft glow that trails the cursor. */
export function Background() {
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let x = window.innerWidth / 2, y = window.innerHeight / 2, tx = x, ty = y, raf = 0;
    const onMove = (e: MouseEvent) => { tx = e.clientX; ty = e.clientY; };
    const tick = () => {
      x += (tx - x) * 0.08; // lerp trail
      y += (ty - y) * 0.08;
      if (glow.current) glow.current.style.transform = `translate(${x}px, ${y}px)`;
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener("mousemove", onMove);
    raf = requestAnimationFrame(tick);
    return () => { window.removeEventListener("mousemove", onMove); cancelAnimationFrame(raf); };
  }, []);

  return (
    <>
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="drift absolute -top-48 -left-40 h-[42rem] w-[42rem] rounded-full opacity-[0.18] blur-[130px]" style={{ background: "var(--accent)" }} />
        <div className="drift absolute -bottom-56 -right-40 h-[46rem] w-[46rem] rounded-full opacity-[0.10] blur-[150px]" style={{ background: "var(--accent)", animationDelay: "-9s" }} />
        <div ref={glow} className="absolute -ml-48 -mt-48 h-96 w-96 rounded-full opacity-[0.10] blur-[110px]" style={{ background: "var(--accent)" }} />
      </div>
      <div className="smoke" aria-hidden />
      <div className="smoke2" aria-hidden />
    </>
  );
}
