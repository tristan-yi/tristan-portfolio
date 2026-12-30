"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import { X } from "lucide-react";
import css from "./photo-fan.module.css";

const photos = [
  {src:"/Carowinds.jpg", alt:"At Carowinds"},
  {src:"/Headshot.jpg", alt:"Tristan at Duke"},
  {src:"/MirrorPic.jpg", alt:"Mirror selfie"},
  {src:"/Selfie.jpg", alt:"Tristan Yi"},
];
const wrap = (n:number) => (n + photos.length) % photos.length;
type Drag = {id:number; x:number; y:number; last:number; time:number; speed:number; dx:number};

export function PhotoFan() {
  const fan = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const swipe = useRef<{x:number; y:number} | null>(null);
  const [current, setCurrent] = useState(0);
  const [enlarged, setEnlarged] = useState<number | null>(null);
  const active = useRef<HTMLButtonElement>(null);
  const drag = useRef<Drag | null>(null);
  const flick = useRef<Animation | null>(null);
  const restoreFocus = useRef(false);
  const takeOver = useRef(() => {});
  const skipClick = useRef(false);
  const photo = enlarged === null ? null : photos[enlarged];
  const move = (step: number) => setEnlarged(i => i === null ? null : wrap(i + step));

  useEffect(() => () => { flick.current?.cancel(); }, []);

  useEffect(() => {
    const group = fan.current!;
    const prints = stack.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, slot = 0, near = false, scrolled = false;
    let nextTurn = 0, direction = 0, printSlot = 0;
    let finishTurn: (() => void) | undefined;
    let height = innerHeight, width = innerWidth;

    takeOver.current = () => {
      printSlot = slot;
      scrolled = false;
      finishTurn?.();
    };

    function read() {
      frame = 0;
      const moved = scrolled;
      scrolled = false;
      // Measure the still parent, never a tilted or moving print. Keep the
      // reference height stable when a mobile browser tucks its toolbar away.
      if (width !== innerWidth || Math.abs(height - innerHeight) > 140) {
        height = innerHeight;
        width = innerWidth;
      }
      const box = group.getBoundingClientRect();
      const center = box.top + box.height / 2;
      const room = Math.max(1, height - 64);
      // Let the prints drift through their own padding as the section
      // goes by. The stack keeps moving and never covers the links below.
      const travel = Math.max(0, box.height - prints.offsetHeight);
      const position = .5 + ((height + 64) / 2 - center) / (room + travel);
      const t = Math.min(1, Math.max(0, (position - .08) / .84));
      const shift = travel * (t * t * (3 - 2 * t) - .5);
      prints.style.transform = reduced.matches ? "" : "translateY("+shift.toFixed(2)+"px)";

      // Give each print a quarter of the pass, with a small buffer at
      // the boundaries so slight reversals don't trigger another turn.
      const last = photos.length - 1;
      const progress = Math.max(0, Math.min(last, position * photos.length - .5));
      const target = Math.abs(progress - slot) < .57 ? slot : Math.round(progress);
      const gap = target - slot;
      slot = target;
      if (!gap && printSlot === slot) return;
      const front = active.current;
      const keyboard = group.matches(":focus-within") && document.activeElement?.matches(":focus-visible");
      if (!front || reduced.matches || viewer.current?.open || drag.current || flick.current || keyboard) {
        printSlot = slot;
        return;
      }

      // Keep each visible turn adjacent, including when a flick crosses
      // multiple thresholds. Once the stack is gone, sync without a replay.
      const middle = center + shift;
      const visible = middle + prints.offsetHeight / 2 > 64 && middle - prints.offsetHeight / 2 < height;
      const now = performance.now();
      const next = visible ? Math.min(last, Math.max(0, printSlot + Math.sign(gap))) : slot;
      const step = next - printSlot;
      if (!step || (visible && (!moved || (step === direction && now < nextTurn)))) return;
      printSlot = next;
      const phone = width <= 660;
      direction = step;
      nextTurn = visible ? now + (phone ? 1150 : 925) : 0;
      finishTurn?.();
      if (visible) {
        const side = step > 0 ? -1 : 1;
        // A fading print must never steal a tap from the incoming photo.
        front.style.pointerEvents = "none";
        const leaving = front.animate([
          {zIndex:5,translate:"0 0",rotate:"0deg",opacity:1},
          {zIndex:5,translate:side*6+"% -5%",rotate:side*3+"deg",opacity:0,offset:.45},
          {zIndex:1,translate:side*6+"% -5%",rotate:side*3+"deg",opacity:0,offset:.46},
          {zIndex:1,translate:"0 0",rotate:"0deg",opacity:1},
        ], {duration:phone ? 580 : 510,easing:"cubic-bezier(.32,0,.24,1)"});
        finishTurn = () => {
          leaving.onfinish = null;
          leaving.cancel();
          front.style.removeProperty("pointer-events");
          finishTurn = undefined;
        };
        leaving.onfinish = finishTurn;
      }
      setCurrent(index => wrap(index + step));
    }
    function schedule() {
      if (near && !frame) frame = requestAnimationFrame(read);
    }
    const onScroll = () => {
      scrolled = true;
      schedule();
    };
    const observer = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      if (!near) nextTurn = 0;
      schedule();
    }, {rootMargin:"240px 0px"});
    observer.observe(group);
    reduced.addEventListener("change", schedule);
    window.addEventListener("scroll",onScroll,{passive:true});
    window.addEventListener("resize",schedule);
    return () => {
      observer.disconnect();
      reduced.removeEventListener("change", schedule);
      cancelAnimationFrame(frame);
      prints.style.removeProperty("transform");
      finishTurn?.();
      window.removeEventListener("scroll",onScroll);
      window.removeEventListener("resize",schedule);
    };
  }, []);

  // Wait for React to move the ref before handing off keyboard focus.
  useLayoutEffect(() => {
    if (restoreFocus.current) active.current?.focus({preventScroll:true});
    restoreFocus.current = false;
    const animation = flick.current;
    if (!animation) return;
    const card = (animation.effect as KeyframeEffect).target;
    animation.cancel();
    flick.current = null;
    // Blend the outgoing print back in only after it is behind the new one.
    card?.animate([{opacity:0},{opacity:1}],{duration:210,easing:"ease-out"});
  }, [current]);

  function deal(step:number, offset = 0) {
    const card = active.current;
    if (!card || flick.current || drag.current) return;
    takeOver.current();
    const finish = () => {
      restoreFocus.current = !!card.parentElement?.contains(document.activeElement);
      card.style.removeProperty("transform");
      setCurrent(i => wrap(i+step));
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { finish(); return; }
    const width = card.offsetWidth;
    const end = -step * Math.max(width*.94, Math.abs(offset) + width*.22);
    const animation = card.animate([
      {transform:getComputedStyle(card).transform,opacity:1},
      {transform:"translate("+end+"px,-9%) rotate("+(-step*21)+"deg)",opacity:0}
    ],{duration:Math.max(135,260-Math.abs(offset)*.5),easing:"cubic-bezier(.25,.58,.52,.98)",fill:"forwards"});
    flick.current = animation;
    animation.onfinish = finish;
  }
  function grab(e:PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary || e.button !== 0 || flick.current) return;
    skipClick.current = false;
    drag.current = {id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,speed:0,dx:0};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function pull(e:PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || e.pointerId!==d.id) return;
    d.dx = e.clientX-d.x;
    d.speed = (e.clientX-d.last)/Math.max(8,e.timeStamp-d.time);
    d.time = e.timeStamp;
    d.last = e.clientX;
    // Let a vertical pan scroll the page without first tugging the print.
    if (Math.abs(d.dx)>6 && Math.abs(d.dx)>Math.abs(e.clientY-d.y)) skipClick.current = true;
    if (!skipClick.current) return;
    const el=e.currentTarget;
    el.dataset.held="true";
    el.style.transform = "translate("+d.dx+"px,"+(e.clientY-d.y)*.3+"px) rotate("+Math.max(-19,Math.min(19,d.dx*.08))+"deg)";
  }
  function release(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || e.pointerId!==d.id) return;
    drag.current = null;
    const el = e.currentTarget;
    delete el.dataset.held;
    const quick = e.timeStamp-d.time < 90 && Math.abs(d.speed)>.48 && Math.abs(d.dx)>15;
    if (e.type==="pointerup" && skipClick.current && (quick || Math.abs(d.dx) > el.offsetWidth*.23)) deal(d.dx<0?1:-1,d.dx);
    else el.style.removeProperty("transform");
  }
  return <>
    <div ref={fan} className={css.fan} role="group" aria-label="Personal photos" onKeyDown={e=>{
      if (e.key==="ArrowLeft" || e.key==="ArrowRight") {
        e.preventDefault();deal(e.key==="ArrowLeft"?-1:1);
      }
    }}>
      <div ref={stack} className={css.stack}>
        {photos.map(({src,alt},i) => {
          const depth = wrap(i-current);
          const step = depth === 1 ? 1 : depth === photos.length-1 ? -1 : 0;
          return <button key={src} type="button" className={css.print} data-depth={depth}
            ref={depth===0?active:undefined} disabled={depth!==0 && !step} aria-hidden={depth!==0 && !step}
            aria-label={step ? (step===1 ? "Next print" : "Previous print") : "Enlarge photo, " + alt}
            aria-keyshortcuts={depth===0 ? "ArrowLeft ArrowRight" : undefined}
            onPointerDown={depth===0 ? grab : undefined} onPointerMove={pull} onPointerUp={release} onPointerCancel={release}
            onLostPointerCapture={release}
            onClick={e=>{
              if (step) {
                deal(step);
                return;
              }
              if ((skipClick.current && e.detail) || flick.current) return;
              takeOver.current();
              setEnlarged(i);
              viewer.current?.showModal();
            }}>
            <Image src={src} alt={alt} width={480} height={540} draggable={false}
              sizes="(max-width:660px) 56vw, (max-width:1550px) 28vw, 390px"/>
          </button>;
        })}
      </div>
      <span className="sr-only">{photos[current].alt}, {current+1} of {photos.length}</span>
    </div>
    <dialog ref={viewer} className={css.viewer} aria-label="Personal photos"
      onClose={()=>{
        if (enlarged !== null && enlarged !== current) {
          restoreFocus.current = true;
          setCurrent(enlarged);
        }
        setEnlarged(null);
      }}
      onClick={e=>{if(e.target===e.currentTarget) viewer.current?.close()}}
      onKeyDown={e=>{
        if (e.key==="ArrowLeft" || e.key==="ArrowRight") {
          e.preventDefault();
          move(e.key==="ArrowLeft" ? -1 : 1);
        }
      }}>
      <button type="button" aria-label="Close photo" onClick={()=>viewer.current?.close()}><X /></button>
      {photo && <Image key={photo.src} width={1200} height={1400} loading="eager" sizes="(max-width:840px) 95vw, 800px"
        src={photo.src} alt={photo.alt}
        onTouchStart={e=>{
          const t = e.touches[0];
          swipe.current = e.touches.length===1 ? {x:t.clientX,y:t.clientY} : null;
        }}
        onTouchCancel={()=>{swipe.current=null;}}
        onTouchEnd={e=>{
          const start = swipe.current;
          swipe.current = null;
          if (!start || e.touches.length) return;
          const t = e.changedTouches[0];
          const dx = t.clientX-start.x;
          if (Math.abs(dx)>36 && Math.abs(dx)>1.4*Math.abs(t.clientY-start.y)) {
            e.preventDefault();
            move(dx<0 ? 1 : -1);
          }
        }}
        onClick={()=>move(1)}/>}
      <div>
        {photos.map(({alt},i)=><button key={alt} type="button" aria-label={"Show photo, "+alt}
          aria-pressed={enlarged===i} onClick={()=>setEnlarged(i)}/>)}
      </div>
    </dialog>
  </>;
}
