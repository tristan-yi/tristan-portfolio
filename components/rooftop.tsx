"use client";

import { useEffect, useRef } from "react";
import css from "./rooftop.module.css";

// The front paws slide out, the chest lowers and the haunches lift.
// Keep the rear paws planted on the roof throughout the stretch.
function posture(t: number) {
  return {
    body: `M${297-23*t} 102 Q${295-24*t} 98 ${303-21*t} 97
      L${303-15*t} ${85+7*t} Q${298-17*t} ${77+10*t} ${303-18*t} ${66+16*t}
      L${312-17*t} ${63+15*t} Q${326-13*t} ${69-t} 325 ${79-10*t}
      C337 ${85-10*t} 338 101 326 102 L${313+4*t} 102 L${311-t} ${96-10*t}
      L${306-13*t} ${102-5*t} L${302-21*t} 102Z`,
    legs: `M${299-23*t} 102 L${304-21*t} 98 L${304-10*t} ${83+10*t} M318 101 Q314 93 320 ${86-6*t}`,
  };
}
const resting = posture(0);

export function Rooftop() {
  const perch = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = perch.current!;
    const hero = svg.parentElement!;
    const cat = svg.querySelector<SVGGElement>("[data-cat]")!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const body = cat.querySelector<SVGPathElement>("[data-body]")!;
    const legs = cat.querySelector<SVGPathElement>("[data-legs]")!;
    const moon = hero.querySelector("[data-moon]");
    let frame = 0, px = 0, py = 0;
    let inView = false, idle = 0, stretchFrame = 0, lookTimer = 0;
    const available = () => inView && !document.hidden && !motion.matches && !svg.hasAttribute("data-running");
    let reach = 0;
    const pose = (t: number) => {
      if (reach === t) return;
      reach = t;
      const shape = posture(t);
      body.setAttribute("d",shape.body);
      legs.setAttribute("d",shape.legs);
      cat.style.setProperty("--reach", String(t));
    };
    const relax = () => {
      clearTimeout(lookTimer);
      svg.removeAttribute("data-watching");
    };
    const rest = () => {
      clearTimeout(idle);
      relax();
      if (stretchFrame) {
        cancelAnimationFrame(stretchFrame);
        stretchFrame = 0;
        pose(0);
      }
    };
    function scheduleStretch(first = false) {
      clearTimeout(idle);
      if (!available()) return;
      idle = window.setTimeout(() => {
        if (!available()) return;
        if (svg.hasAttribute("data-watching")) { scheduleStretch(true); return; }
        const start = performance.now();
        function stretch(now: number) {
          const ms = now - start;
          const t = Math.max(0,Math.min(1, ms / 1050, (2720-ms) / 960));
          pose(t*t*(3-2*t));
          if (ms < 2720) stretchFrame = requestAnimationFrame(stretch);
          else { stretchFrame = 0; scheduleStretch(); }
        }
        stretchFrame = requestAnimationFrame(stretch);
      }, first ? 7100 : 16500 + Math.random()*11000);
    }
    const follow = (event: Event) => {
      if (!available() || stretchFrame) return;
      const {fromX,fromY,toX,toY,duration} = (event as CustomEvent).detail;
      const rect = svg.getBoundingClientRect();
      const x = rect.left + rect.width*.64, y = rect.top + rect.height*.27;
      const angle = (u:number, v:number) =>
        Math.max(8,Math.min(48,Math.atan2(y-v,Math.abs(u-x)) * 31));
      svg.style.setProperty("--toward", (fromX+toX)/2 > x ? "-1" : "1");
      svg.style.setProperty("--lift",angle(fromX,fromY)+"deg");
      svg.setAttribute("data-watching","");
      clearTimeout(lookTimer);
      lookTimer = window.setTimeout(() => {
        svg.style.setProperty("--lift",angle(toX,toY)+"deg");
        lookTimer = window.setTimeout(relax,duration*.68 + 240);
      },duration*.39);
    };
    const sync = () => {
      rest();
      if (motion.matches || !inView) svg.removeAttribute("data-running");
      if (!motion.matches) svg.removeAttribute("data-looking");
      scheduleStretch(true);
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    observer.observe(svg);
    const watch = (e: PointerEvent) => {
      if (motion.matches || e.pointerType === "touch") return;
      px = e.clientX;
      py = e.clientY;
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        const rect = svg.getBoundingClientRect();
        const x = rect.left + rect.width * .64;
        const y = rect.top + rect.height * .27;
        const angle = Math.atan2(y - py, Math.max(40, Math.abs(px - x)));
        svg.style.setProperty("--gaze", Math.max(-18, Math.min(22,angle*18))+"deg");
        svg.style.setProperty("--face",px > x+10 ? "-1" : "1");
      });
    };
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      svg.style.removeProperty("--gaze");
      svg.style.removeProperty("--face");
    };
    const run = () => {
      if (motion.matches) {
        svg.toggleAttribute("data-looking");
        return;
      }
      if (svg.hasAttribute("data-running")) return;
      rest();
      svg.setAttribute("data-running","");
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {e.preventDefault(); run();}
    };
    const settle = (event: Event) => {
      if (event.target !== cat) return;
      svg.removeAttribute("data-running");
      scheduleStretch();
    };
    moon?.addEventListener("meteor",follow);
    document.addEventListener("visibilitychange",sync);
    hero.addEventListener("pointermove", watch);
    hero.addEventListener("pointerleave", reset);
    cat.addEventListener("click", run);
    cat.addEventListener("keydown", key);
    cat.addEventListener("animationend", settle);
    motion.addEventListener("change",sync);
    return () => {
      rest();
      reset();
      observer.disconnect();
      moon?.removeEventListener("meteor",follow);
      document.removeEventListener("visibilitychange",sync);
      hero.removeEventListener("pointermove", watch);
      hero.removeEventListener("pointerleave", reset);
      cat.removeEventListener("click", run);
      cat.removeEventListener("keydown", key);
      cat.removeEventListener("animationend",settle);
      motion.removeEventListener("change",sync);
    };
  }, []);
  return (
    <svg ref={perch} className={css.perch} viewBox="0 0 480 225" fill="currentColor">
      <path d="M0 225L272 101H367L480 58V225Z" />
      <path d="M0 225L272 101H367L480 58" stroke="#65332d" strokeWidth="1.25" fill="none"/>
      <g data-cat className={css.cat} tabIndex={0} role="button" aria-label="Play with the rooftop cat">
        <rect x="273" y="29" width="82" height="79" rx="12" fill="transparent"/>
        <g className={css.sitting}>
          <g className={css.base}><path className={css.tail} d="M322 92Q340 103 357 93C376 82 372 111 389 108C369 120 371 91 356 100Q342 109 321 100Z"/></g>
          <path data-body d={resting.body}/>
          <path data-legs d={resting.legs} stroke="#331e1e" fill="none"/>
          <g className={css.neck}><g className={css.head}>
            <path d="M314 70Q317 63 314 49L307 56L301 55L295 48L296 60L292 63L296 68L304 71Z"/>
            <path d="M301 77L303 71L296 68L292 63L296 60L295 48L301 55L307 56L314 49" stroke="#a65542" fill="none"/>
            <path d="M297 61l3 -1 -1 2z" fill="#ffc483"/>
          </g></g>
        </g>
        <g className={css.running}>
          <path d="M285 90Q299 68 322 78L333 75L334 63L340 69L348 65L349 73L354 78L348 84L336 85Q318 94 309 89Q296 87 285 90Z"/>
          <path d="M291 85Q278 91 266 79T244 76" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/>
          <path d="M345 75h3l-3 2Z" fill="#ffc483"/>
          <path className={css.fore} d="M321 83L340 93L352 97L351 101L335 98L316 89Z"/>
          <path className={css.hind} d="M307 83L294 96L276 101L275 97L288 91L294 81Z"/>
        </g>
      </g>
      <path d="M418 90V27H415V21H444V27H441V90Z"/>
      <path d="M418 79V27H415V21H444M418 35H439" stroke="#492626" fill="none"/>
    </svg>
  );
}
