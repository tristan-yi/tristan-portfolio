"use client";

import { useEffect, useRef } from "react";
import air from "./night-air.module.css";
import { useMoonPath } from "./use-moon-path";
import { installArrival } from "./arrival";
import { drawCampus, paintEvening } from "./campus";
import { flock, paint, sky } from "./bat-flight";

export function NightBats() {
  useMoonPath();
  const orbit = useRef<HTMLDivElement>(null);
  const landscape = useRef<HTMLCanvasElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const town = landscape.current;
    const city = town?.getContext("2d");
    const pen = canvas?.getContext("2d");
    const hero = canvas?.parentElement;
    if (!town || !city || !canvas || !pen || !hero) return;

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = { x: -1000, y: -1000 };
    let w = 0, h = 0, frame = 0, timer = 0, previous = 0;
    let visible = false, small = false, started = false, returning = false;
    let dark = document.documentElement.classList.contains("dark");
    let disc: HTMLCanvasElement;
    let lights: ReturnType<typeof paintEvening> | undefined;
    let birds: ReturnType<typeof flock> = [];
    let time = 0, seed = 135, end = 0, lastLaunch = 0;
    const active = () => visible && !document.hidden && !motion.matches && w > 0;

    function stop() {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      previous = 0;
    }

    function tick(now: number) {
      if (!active()) return;
      const dt = previous ? Math.min((now - previous) / 1000, .04) : 0;
      previous = now;
      time += dt;
      paint(pen!, birds, w, h, time, dt, pointer, dark);
      if (time < end) frame = requestAnimationFrame(tick);
      else {
        disc.style.opacity = ".88";
        timer = window.setTimeout(() => fly(true), 1900 + Math.random() * 2200);
      }
    }

    function fly(ambient: boolean) {
      if (!active()) return;
      stop();
      started = true;
      small = ambient;
      // Keep the outgoing group in flight when the name or moon is tapped.
      lastLaunch = time;
      birds = birds.filter(b => b.start + b.duration > time);
      for (const bat of flock(seed++, w < 1024, small)) {
        bat.start += time;
        birds.push(bat);
      }
      birds.sort((a,b) => a.depth - b.depth);
      disc.style.opacity = small ? ".94" : "1";
      end = Math.max(...birds.map(bat => bat.start + bat.duration));
      frame = requestAnimationFrame(tick);
    }

    const arrival = installArrival(hero, motion, () => {
      if (!started || time >= end || small || time - lastLaunch > 1.8) fly(false);
    });

    function sync() {
      stop();
      lights?.(active(), motion.matches);
      if (motion.matches && disc) {
        disc.style.opacity = ".85";
        pen!.clearRect(0,0,w,h);
      }
      if (!active()) return;
      if (returning) {
        // Keep the sky moving while it fades back into view. Don't show
        // a frozen frame from the previous visit behind the new flight.
        if (time < end) frame = requestAnimationFrame(tick);
        checkReturn();
        return;
      }
      if (!started) { if (!arrival.begin()) fly(false); }
      else if (time >= end) fly(true);
      else frame = requestAnimationFrame(tick);
    }

    const resize = () => {
      const nextDark = document.documentElement.classList.contains("dark");
      if (w === canvas.clientWidth && h === canvas.clientHeight && nextDark === dark) return;
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;
      const ratio = Math.min(devicePixelRatio,1.75,Math.sqrt(2600000 / (w*h)));
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      dark = nextDark;
      disc = sky(w, h, dark, ratio);
      disc.style.opacity = started && !small && time < end ? "1" : ".88";
      orbit.current?.replaceChildren(disc);
      lights?.(false);
      town.width = canvas.width;
      town.height = canvas.height;
      city.setTransform(ratio, 0, 0, ratio, 0, 0);
      lights = dark && !motion.matches ? paintEvening(city,w,h,ratio) : undefined;
      if (!lights) drawCampus(city,w,h,dark);
      sync();
    };
    const size = new ResizeObserver(resize);
    size.observe(canvas);
    const theme = new MutationObserver(resize);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        pen.clearRect(0,0,w,h);
        birds = [];
        end = time;
        pointer.x = pointer.y = -1000;
      }
      sync();
    });
    view.observe(canvas);
    const move = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
      if (!returning && active() && started && time >= end && pointer.y < h*.58) fly(true);
    };
    const leave = () => { pointer.x = pointer.y = -1000; };
    const replay = () => { if (!returning && scrollY < 8 && !hero.parentElement?.dataset.arrival && (small || time >= end || time - lastLaunch > 3.5)) fly(false); };
    const triggers = hero.querySelectorAll("h1");
    // Let native anchor scrolling bring the moon home. Launch once when
    // the sky is back in view, without replaying the full-screen intro.
    let returnTimer = 0;
    const cancelReturn = () => {
      if (!returning) return;
      returning = false;
      clearTimeout(returnTimer);
      sync();
    };
    const onReturn = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest('a[href="#home"]')) return;
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || motion.matches || scrollY < 64) return;
      cancelReturn();
      returning = true;
      returnTimer = window.setTimeout(cancelReturn, 3500);
    };
    const checkReturn = () => {
      if (returning && scrollY <= h * .34 && active()) {
        returning = false;
        clearTimeout(returnTimer);
        fly(false);
      }
    };
    document.addEventListener("click",onReturn);
    window.addEventListener("scroll",checkReturn,{passive:true});
    window.addEventListener("wheel",cancelReturn,{passive:true});
    window.addEventListener("touchstart",cancelReturn,{passive:true});

    triggers.forEach(el => {
      el.addEventListener("pointerenter", replay);
      el.addEventListener("pointerdown", replay);
    });
    hero.addEventListener("pointerdown", move);
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerleave", leave);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      stop();
      lights?.(false);
      size.disconnect();
      theme.disconnect();
      view.disconnect();
      triggers.forEach(el => {
        el.removeEventListener("pointerenter", replay);
        el.removeEventListener("pointerdown", replay);
      });
      arrival.dispose();
      clearTimeout(returnTimer);
      document.removeEventListener("click",onReturn);
      window.removeEventListener("scroll",checkReturn);
      window.removeEventListener("wheel",cancelReturn);
      window.removeEventListener("touchstart",cancelReturn);
      hero.removeEventListener("pointerdown", move);
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", leave);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return (
    <>
      <div className={air.stars} aria-hidden="true"/>
      <div data-orbit ref={orbit} aria-hidden="true" />
      <canvas ref={ref} aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none" />
      <canvas ref={landscape} aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none" />
      <button type="button" data-moon aria-label="Replay bat flight and meteor shower"
        className="absolute top-[31%] left-1/2 rounded-full cursor-pointer motion-reduce:hidden" />
    </>
  );
}
