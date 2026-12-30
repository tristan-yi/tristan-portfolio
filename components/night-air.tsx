"use client";

import { useEffect, useRef } from "react";
import { drawCampus } from "./campus";
import css from "./night-air.module.css";

export function ShootingStar() {
  const sky = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const stars = sky.current!.querySelectorAll("span");
    const moon = document.querySelector("[data-moon]");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const between = (min: number, max: number) => min + Math.random() * (max - min);
    const flights: Animation[] = [];
    let timer = 0;
    let replaying = false;

    function stop() {
      clearTimeout(timer);
      for (const flight of flights) flight.cancel();
      flights.length = 0;
    }
    function shower(replay: boolean) {
      stop();
      replaying = false;
      if (motion.matches || document.hidden) return;
      const w = innerWidth, h = innerHeight;
      const compact = w < 660 || h < 540;
      const hero = scrollY < h * .45;
      const roll = Math.random();
      const count = replay ? (compact ? 4 : 5)
        : roll < .33 ? 1 : roll < .76 ? 2 : compact ? 3 : 4;
      const sign = Math.random() < .5 ? 1 : -1;
      const angle = between(.28,.58);
      const x = between(.06,.26);
      const y = between(.05,.19);
      const distance = Math.min(w * between(.5,.67), h * .61, 760);
      const speed = between(950,1270);
      let end = 0;

      // A shared direction and staggered entry keep each pass together.
      // Leave the lower sky around the name, links and controls clear.
      for (let i = 0; i < count; i++) {
        const el = stars[i];
        const angleAtStart = angle + i * .027;
        const radians = sign > 0 ? angleAtStart : Math.PI - angleAtStart;
        const inset = i === 0 ? x : between(.035,.42);
        const lane = (y + i * .085) % .30;
        const length = distance * (i === 0 ? 1 : between(.48,.83));
        const duration = speed * (i === 0 ? 1 : between(.68,1));
        const delay = i * (replay ? 270 : 215) + (i ? between(0,105) : 0);
        const timing = {duration, delay};
        end = Math.max(end, delay + duration);
        const fromX = w * (sign > 0 ? inset : 1-inset);
        const fromY = 76 + Math.max(0,h-150)*lane*(hero ? .68 : 1);
        el.style.left = fromX + "px";
        el.style.top = fromY + "px";
        el.style.width = Math.min(250, length * between(.39,.53)) + "px";
        const path = (t: number) => "rotate("+radians+"rad) translateX("+length*t+"px)";
        if (i === 0 && hero && (replay || roll > .48)) {
          moon?.dispatchEvent(new CustomEvent("meteor", {detail:{
            fromX, fromY, toX:fromX + length*Math.cos(radians),
            toY:fromY + length*Math.sin(radians), duration,
          }}));
        }
        const peak = (i ? between(.52,.84) : 1) * (hero ? 1 : .62);
        flights.push(el.animate([
          {transform:path(0),opacity:0},
          {transform:path(.2),opacity:peak*.68,offset:.2},
          {transform:path(.58),opacity:peak,offset:.58},
          {transform:path(.81),opacity:peak*.69,offset:.81},
          {transform:path(1),opacity:0},
        ], timing));
        flights.push(el.firstElementChild!.animate([
          {transform:"scaleX(.03)"},
          {transform:"scaleX(1)",offset:.54},
          {transform:"scaleX(.14)"},
        ], {...timing,easing:"ease-in-out"}));

        // A few flecks peel away from the brightest head as it burns out.
        if (!i) el.querySelectorAll("b").forEach((spark, n) => {
          const dx = -length * between(.08,.21);
          const dy = (n % 2 ? 1 : -1) * between(3,11);
          flights.push(spark.animate([
            {transform:"translate(0,0) scale(.55)",opacity:0},
            {opacity:1,offset:.2},
            {transform:"translate("+dx+"px,"+dy+"px) scale(.25)",opacity:0}
          ], {duration:duration*.37,delay:duration*(.39+.075*n),easing:"ease-out"}));
        });
      }
      timer = window.setTimeout(() => shower(false), end + between(950,2350));
    }
    function resume() {
      stop();
      replaying = false;
      if (!motion.matches && !document.hidden) {
        timer = window.setTimeout(() => shower(false), between(2350,3100));
      }
    }
    function onMoon() {
      if (motion.matches || document.hidden || replaying) return;
      // Let the bats pass the camera first. Finish the current streak
      // while waiting, and leave just one future shower scheduled.
      clearTimeout(timer);
      replaying = true;
      timer = window.setTimeout(() => shower(scrollY < innerHeight * .45), 1250);
    }
    resume();
    moon?.addEventListener("click", onMoon);
    document.addEventListener("visibilitychange", resume);
    motion.addEventListener("change", resume);
    return () => {
      stop();
      moon?.removeEventListener("click", onMoon);
      document.removeEventListener("visibilitychange", resume);
      motion.removeEventListener("change", resume);
    };
  }, []);
  return <div className={css.sky} data-meteors ref={sky} aria-hidden="true">
    <span><i/><b/><b/><b/></span>
    <span><i/></span><span><i/></span><span><i/></span><span><i/></span>
  </div>;
}

// Paint the skyline only when its size changes. The sky and disc move
// independently of the canvas, including in browsers without view timelines.
export function Dawn() {
  const horizon = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = horizon.current!;
    const scene = canvas.parentElement!;
    const meteors = document.querySelector<HTMLElement>("[data-meteors]");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, previous = 0, amount = 0, goal = 0;
    let near = false, dirty = true;
    function render(now: number) {
      frame = 0;
      if (dirty) {
        const box = scene.getBoundingClientRect();
        // On short screens the footer can be taller than the viewport.
        const remaining = Math.max(0,box.bottom - innerHeight);
        goal = remaining <= 1 ? 1 : Math.max(0,1 - remaining / Math.min(box.height * .77,innerHeight * .72));
        dirty = false;
      }
      const elapsed = previous ? Math.min(64,now-previous) : 16;
      previous = now;
      amount = motion.matches ? goal : amount + (goal-amount) * (1-Math.exp(-elapsed/160));
      if (Math.abs(goal-amount) < .001) amount = goal;
      scene.style.setProperty("--morning",String(motion.matches ? 1 : amount));
      if (meteors) meteors.style.opacity = String(Math.min(1,(1-amount)*2));
      if (amount !== goal) frame = requestAnimationFrame(render);
      else previous = 0;
    }
    function schedule() {
      dirty = true;
      if (near && !frame && !document.hidden) frame = requestAnimationFrame(render);
    }
    const paint = () => {
      const {clientWidth:w,clientHeight:h} = canvas;
      if (!w || !h) return;
      const scale = Math.min(2,devicePixelRatio);
      const width = Math.round(w*scale), height = Math.round(h*scale);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        const sceneHeight = Math.max(h,Math.min(660,w*.8));
        ctx.setTransform(scale,0,0,scale,0,(h-sceneHeight)*scale);
        drawCampus(ctx,w,sceneHeight,true);
      }
      schedule();
    };
    const resize = new ResizeObserver(paint);
    const observer = new IntersectionObserver(([entry])=>{
      near = entry.isIntersecting;
      if (near) {
        resize.observe(canvas);
        resize.observe(document.body);
        schedule();
      } else {
        resize.disconnect();
        cancelAnimationFrame(frame);
        amount = frame = previous = 0;
        scene.style.removeProperty("--morning");
        meteors?.style.removeProperty("opacity");
      }
    },{rootMargin:"420px 0px"});
    observer.observe(scene);
    window.addEventListener("scroll",schedule,{passive:true});
    window.addEventListener("resize",schedule);
    document.addEventListener("visibilitychange",schedule);
    motion.addEventListener("change",schedule);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      meteors?.style.removeProperty("opacity");
      window.removeEventListener("scroll",schedule);
      window.removeEventListener("resize",schedule);
      document.removeEventListener("visibilitychange",schedule);
      motion.removeEventListener("change",schedule);
    };
  },[]);
  return <div className={css.dawn} aria-hidden="true">
    <div className={css.sun}/><div className={css.mist}/><canvas ref={horizon}/>
  </div>;
}
