import { useEffect } from "react";

function smoothstep(start: number, end: number, value: number) {
  const p = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return p * p * (3 - 2 * p);
}

// The nav SVG's disc spans 20 units of its 32-unit viewBox.
const discRatio = 20 / 32;
const travel = .66;

export function useMoonPath() {
  useEffect(() => {
    const hero = document.querySelector<HTMLElement>("#home");
    const moon = hero?.querySelector<HTMLDivElement>("[data-orbit]");
    const replay = hero?.querySelector<HTMLButtonElement>("[data-moon]");
    const home = document.querySelector<HTMLElement>("nav a[href='#home']");
    const links = Array.from(document.querySelectorAll<HTMLElement>("[data-phase]"));
    const marker = document.querySelector<SVGSVGElement>("nav [data-moon-progress]");
    const label = document.querySelector<HTMLElement>("nav [data-moon-label]");
    const lit = marker?.querySelector("[data-lit]");
    const ring = marker?.querySelector("[data-orbit-ring]");
    const rim = marker?.querySelector("[data-rim]");
    const tip = marker?.querySelector("[data-tip]");
    if (!hero || !moon || !replay || !home || !links.length || !marker || !label || !lit || !ring || !rim || !tip) return;

    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0, prior = 0;
    let size = 0, height = 0, width = 0, targetX = 0, targetY = 0;
    let dockX = 0, dockY = 0, progress = 0;
    let diameter = 0, pageGoal = 0, pageProgress = 0, lastPaint = -1, lastEdge = NaN, lastIntro = -1;
    let lastOrbit = -1, lastBlend = -1, lastLabel = -1;
    let aimX = 0, aimY = 0, dx = 0, dy = 0;
    const fraction = () => reduce.matches ? 0 : Math.min(1, Math.max(0, scrollY / (height * travel)));
    const pageFraction = () => {
      const length = document.documentElement.scrollHeight - innerHeight;
      if (length <= 0 || scrollY <= 0) return 0;
      return scrollY >= length - 1 ? 1 : scrollY / length;
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const draw = (now: number) => {
      raf = 0;
      const dt = prior ? Math.min(64, now - prior) : 16;
      prior = now;
      let moving = false;
      const follow = (from: number, to: number, ms: number, epsilon = .06) => {
        if (reduce.matches || Math.abs(from - to) < epsilon) return to;
        moving = true;
        return to + (from - to) * Math.exp(-dt / ms);
      };
      const goal = fraction();
      pageProgress = follow(pageProgress, pageGoal, 55, .00015);
      progress = follow(progress, goal, 32, .0005);
      const t = smoothstep(0, 1, progress);
      dockX = t ? follow(dockX, targetX, 86) : targetX;
      dockY = t ? follow(dockY, targetY, 86) : targetY;
      dx = follow(dx, t || reduce.matches ? 0 : aimX, 175);
      dy = follow(dy, t || reduce.matches ? 0 : aimY, 175);
      // Approach the link from below. Shrink early enough to clear the
      // header before crossing its lower edge, even on a short phone.
      const arc = Math.sin(Math.PI * t);
      const x = (width / 2 + dx) * (1 - t) + dockX * t - arc * Math.min(28, width * .03);
      const y = (64 + height * .31 + dy) * (1 - t) + dockY * t + arc * 24;
      const dockSize = diameter * discRatio;
      const disc = dockSize + (size - dockSize) * Math.pow(1 - t, 1.7);
      const scale = disc / size;
      const center = "translate3d("+x+"px,"+y+"px,0)";
      const arrival = reduce.matches ? Number(scrollY >= height * travel) : t;
      const blend = smoothstep(.65, .89, arrival);
      const phase = smoothstep(.77, .99, arrival);
      const orbit = smoothstep(.87, 1, arrival);

      // Clear the lettering before the moon crosses into the foreground.
      const intro = 1 - smoothstep(.15, .64, progress);
      if (intro !== lastIntro) {
        lastIntro = intro;
        hero.style.setProperty("--intro-visibility", String(intro));
        hero.toggleAttribute("data-intro-hidden", intro === 0);
      }

      // Both drawings share one center and diameter throughout the fade.
      // Once docked, only the small SVG needs to move between sections.
      if (blend < 1 || reduce.matches) {
        moon.style.transform = center + " scale("+scale+")";
        moon.style.opacity = reduce.matches ? "1" : String(1 - blend * blend);
      } else if (moon.style.opacity !== "0") {
        moon.style.opacity = "0";
      }
      marker.style.transform = reduce.matches || blend === 0
        ? "translate3d("+dockX+"px,"+dockY+"px,0)"
        : center + " scale(" + disc / dockSize + ")";
      // Once docked, scrolling should only redraw the phase and progress arc.
      if (lastBlend !== blend) {
        marker.style.opacity = String(blend);
        marker.setAttribute("aria-hidden", String(blend < .5));
        lastBlend = blend;
      }
      if (lastOrbit !== orbit) {
        ring.setAttribute("opacity", String(orbit));
        lastOrbit = orbit;
      }
      const labelOpacity = smoothstep(.95, 1, arrival);
      if (lastLabel !== labelOpacity) {
        label.style.opacity = String(labelOpacity);
        lastLabel = labelOpacity;
      }

      // A semi-ellipse changes sides at half phase. Keep a slim crescent
      // at the start of the page while the outer ring tracks exact progress.
      const edge = 10 * (2 * phase * .88 * (1 - pageProgress) - 1);
      if (edge !== lastEdge) {
        lastEdge = edge;
        lit.setAttribute("d", "M16 6 A10 10 0 0 1 16 26 A" + Math.abs(edge) + " 10 0 0 " + (edge < 0 ? 1 : 0) + " 16 6Z");
      }
      if (lastPaint !== pageProgress) {
        lastPaint = pageProgress;
        rim.setAttribute("stroke-dashoffset", String(1 - pageProgress));
        tip.setAttribute("transform", "rotate(" + 360 * pageProgress + " 16 16)");
        marker.setAttribute("aria-valuenow", String(Math.round(100 * pageProgress)));
      }
      replay.style.visibility = progress > .43 || reduce.matches ? "hidden" : "";
      if (!reduce.matches && progress <= .43) replay.style.transform = "translate3d(" + (x - width/2) + "px," + (y + scrollY - 64 - height*.31) + "px,0) scale(" + scale + ")";
      if (dx || hero.style.getPropertyValue("--city-shift") !== "0px") {
        hero.style.setProperty("--roof-shift", (-1.3 * dx) + "px");
        hero.style.setProperty("--city-shift", (-.5 * dx) + "px");
      }
      if (moving) schedule();
      else prior = 0;
    };
    const measure = () => {
      const initial = !width;
      height = hero.offsetHeight;
      width = hero.offsetWidth;
      size = Math.min(height * .48, width * .62);
      const link = links.find(el => el.getAttribute("aria-current") === "location") ?? links[0];
      const box = link.getBoundingClientRect();
      const mobile = label.getBoundingClientRect();
      // A font or image can resize the page mid-flight. Always read the
      // unscaled SVG size so the current transform never feeds back into it.
      diameter = marker.clientWidth;
      targetX = box.width ? box.left + box.width/2 : mobile.left + diameter/2;
      targetY = box.width ? 53 : mobile.top + mobile.height/2;
      pageGoal = pageFraction();
      moon.style.width = moon.style.height = replay.style.width = replay.style.height = size + "px";
      if (initial) {
        dockX = targetX;
        dockY = targetY;
        progress = fraction();
        pageProgress = pageGoal;
      }
      schedule();
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reduce.matches || scrollY > 0) return;
      aimX = (e.clientX / width - .5) * 18;
      aimY = ((e.clientY - 64) / height - .5) * 10;
      schedule();
    };
    const reset = () => { aimX = aimY = 0; schedule(); };
    const onScroll = () => { pageGoal = pageFraction(); reset(); };
    const targets = new MutationObserver(measure);
    for (const link of links) targets.observe(link,{attributes:true,attributeFilter:["aria-current"]});
    const resize = new ResizeObserver(measure);
    for (const el of [hero, home, label, marker, document.body, ...links]) resize.observe(el);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", measure);
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerleave", reset);
    reduce.addEventListener("change", measure);
    measure();
    return () => {
      hero.style.removeProperty("--intro-visibility");
      hero.removeAttribute("data-intro-hidden");
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", measure);
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", reset);
      reduce.removeEventListener("change", measure);
      targets.disconnect();
      resize.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);
}
