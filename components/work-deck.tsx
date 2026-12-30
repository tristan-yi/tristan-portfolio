"use client";

import { useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { ArrowDownRight, ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";
import { useAdmin } from "./admin-provider";
import cover from "./company-cover.module.css";
import css from "./work-deck.module.css";

type Panel = {
  id: string;
  name: string;
  logo: string;
  content: ReactNode;
  drag: HTMLAttributes<HTMLDivElement>;
};
const number = (value: number) => String(value).padStart(2, "0");
const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max));

export function WorkDeck({ panels, title }: { panels: Panel[]; title: ReactNode }) {
  const zone = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const select = useRef<(index: number, swipe?: boolean) => void>(() => {});
  const touch = useRef<{x: number; y: number; dragging: boolean} | null>(null);
  const swiped = useRef(false);
  const displayed = useRef(0);
  const [active, setActive] = useState(0);
  const [editing, setEditing] = useState(false);
  const { isAdmin } = useAdmin();
  const expanded = editing && isAdmin;
  const last = panels.length - 1;
  const current = clamp(active, last);

  function releaseDrag(track: HTMLDivElement) {
    if (touch.current?.dragging) {
      track.removeAttribute("data-dragging");
      track.style.removeProperty("--pull");
    }
    touch.current = null;
  }

  useEffect(() => {
    const section = zone.current!, scene = stage.current!;
    let frame = 0, lastShift = NaN, drift = 0;
    let near = true;
    let touchOrigin: number | null = null;
    let wheeling = false;
    const clearGesture = () => {
      touchOrigin = null;
      wheeling = false;
    };
    const phone = matchMedia("(max-width: 660px)");
    function show(index: number) {
      if (index === displayed.current) return;
      displayed.current = index;
      setActive(index);
    }

    function measure() {
      const top = parseFloat(getComputedStyle(scene).top) || 0;
      return { offset: top - section.getBoundingClientRect().top, range: section.offsetHeight - scene.offsetHeight };
    }

    function goToStop(index: number, offset: number, range: number) {
      window.scrollTo({top: scrollY - offset + range * index / last, behavior: "instant"});
    }

    function update() {
      frame = 0;
      const {offset,range} = measure();
      if (range <= 0 || last <= 0) {
        scene.style.removeProperty("--shift");
        lastShift = NaN;
        return;
      }

      // Snap-stop handles normal inertia. A long finger drag or a large
      // wheel delta can cross multiple stops before the next paint. Keep
      // the page and visible role together, with no queued animation.
      let position = clamp(offset, range);
      const origin = touchOrigin ?? displayed.current;
      if (touchOrigin !== null || wheeling) {
        const step = range / last;
        const distance = offset / step - origin;
        const next = origin + Math.sign(distance);
        if (next >= 0 && next <= last && Math.abs(distance) > 1.35) {
          goToStop(next, offset, range);
          position = next * step;
        }
      }

      // Ease the sticky edges while keeping each reading position level.
      const edge = Math.min(32, range / 3);
      const ease = (d: number) => Math.max(0, 1 - d / edge) ** 2;
      const shift = drift + edge * .5 * (ease(position) - ease(range - position));
      if (shift !== lastShift) {
        scene.style.setProperty("--shift", shift + "px");
        lastShift = shift;
      }

      // Each stop has one role. Never discard a boundary based on elapsed
      // time. A little hysteresis keeps small reversals from flickering.
      const role = position * last / range;
      if (Math.abs(role - displayed.current) >= .55) show(Math.round(role));
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const proximity = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      schedule();
    }, {rootMargin:"240px 0px"});
    proximity.observe(section);
    const onScroll = () => { if (near) schedule(); };
    const onScrollEnd = () => {
      // scrollend can arrive in the same frame as the last scroll event.
      if (frame && (touchOrigin !== null || wheeling)) {
        cancelAnimationFrame(frame);
        update();
      }
      clearGesture();
    };
    const onTouch = (event: TouchEvent) => {
      clearGesture();
      if (near && event.touches.length === 1) touchOrigin = displayed.current;
    };
    const onWheel = (event: WheelEvent) => {
      touchOrigin = null;
      wheeling = near && !event.ctrlKey && Math.abs(event.deltaY) > Math.abs(event.deltaX);
    };
    const onKey = (event: KeyboardEvent) => {
      clearGesture();
      if (!near || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey ||
          (event.target instanceof Element && event.target.closest("input,textarea,select,[contenteditable=true],[role=dialog]"))) return;
      const space = event.key === " " && !(event.target instanceof Element && event.target.closest("button"));
      const direction = space ? (event.shiftKey ? -1 : 1)
        : event.key === "PageDown" ? 1 : event.key === "PageUp" ? -1 : 0;
      if (!direction || last <= 0) return;
      const {offset, range} = measure();
      if (range <= 0) return;

      // A keyboard page can span several roles. Enter at the nearest
      // end, then return control to the browser after the final stop.
      const before = offset < -1, after = offset > range + 1;
      const next = before ? 0 : after ? last : displayed.current + direction;
      if ((before && (direction < 0 || offset < -window.innerHeight * .9)) ||
          (after && (direction > 0 || offset > range + window.innerHeight * .9)) ||
          next < 0 || next > last) return;
      event.preventDefault();
      select.current(next);
    };

    select.current = (index, swipe = false) => {
      clearGesture();
      const next = clamp(index, last);
      const { offset, range } = measure();
      show(next);
      if (range <= 0 || last <= 0) return;
      // At a pinned stop only the active face changes. Jump directly so
      // selecting a distant logo never flips through intermediate cards.
      if (swipe && (offset < -1 || offset > range + 1)) return;
      goToStop(next, offset, range);
    };
    function fit() {
      // Use the stable viewport on phones so the address bar collapsing
      // doesn't insert/remove the entire scroll range mid-gesture.
      const available = viewport.current?.offsetHeight || window.innerHeight;
      const room = available - 64 - scene.offsetHeight;
      drift = clamp((room - (phone.matches ? 72 : 24)) / 2, 24);
      // Leave room for the corner music control on shorter phones.
      section.toggleAttribute("data-fits", room >= (phone.matches ? 62 : 0));
      schedule();
    }
    const resize = new ResizeObserver(fit);
    resize.observe(scene);
    resize.observe(section);
    if (viewport.current) resize.observe(viewport.current);
    window.addEventListener("touchstart", onTouch, {passive:true});
    window.addEventListener("wheel", onWheel, {passive:true});
    window.addEventListener("scrollend", onScrollEnd);
    window.addEventListener("click", clearGesture, true);
    window.addEventListener("pointerdown", clearGesture, true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", fit);
    window.addEventListener("scroll", onScroll, {passive:true});
    return () => {
      resize.disconnect();
      proximity.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scrollend", onScrollEnd);
      window.removeEventListener("click", clearGesture, true);
      window.removeEventListener("pointerdown", clearGesture, true);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", fit);
      window.removeEventListener("scroll", onScroll);
    };
  }, [last, expanded]);

  return (
    <div ref={zone} className={css.zone} style={{"--steps":last} as CSSProperties} data-editing={expanded}>
      <div className={css.viewport} aria-hidden="true" ref={viewport}/>
      <div className={css.stage} ref={stage} onKeyDown={event => {
        if (expanded || (event.target as HTMLElement).closest("input,textarea,[contenteditable]")) return;
        const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
        if (!delta) return;
        event.preventDefault();
        const next = clamp(displayed.current + delta, last);
        select.current(next);
        event.currentTarget.querySelectorAll<HTMLButtonElement>("[data-tab]")[next]?.focus({preventScroll:true});
      }}>
        <div className={css.top}>
          <div className={css.title}>
            {title}
          </div>
          {!expanded && <div className={css.controls}>
            <button type="button" aria-label="Previous role" disabled={!current}
              onClick={() => select.current(displayed.current-1)}><ArrowLeft size={21}/></button>
            <span aria-live="polite" aria-atomic="true">
              <span className={css.announce}>{panels[current]?.name} </span>{number(current+1)} <i>/ {number(panels.length)}</i>
            </span>
            <button type="button" aria-label="Next role" disabled={current === last}
              onClick={() => select.current(displayed.current+1)}><ArrowRight size={21}/></button>
          </div>}
        </div>
        <div className={css.deck}>
          <div className={css.track} role="group" aria-label="Work history"
            style={{"--current":current} as CSSProperties}
            onPointerDown={() => { swiped.current = false; }}
            onClickCapture={event => {
              if (!swiped.current || !event.detail) return;
              swiped.current = false;
              event.preventDefault();
              event.stopPropagation();
            }}
            onPointerMove={event => {
              if (event.pointerType !== "mouse" || expanded || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
              const box = event.currentTarget.getBoundingClientRect();
              event.currentTarget.style.setProperty("--pan-x",String(2*(event.clientX-box.left)/box.width-1));
              event.currentTarget.style.setProperty("--pan-y",String(2*(event.clientY-box.top)/box.height-1));
            }}
            onPointerLeave={event => {
              event.currentTarget.style.removeProperty("--pan-x");
              event.currentTarget.style.removeProperty("--pan-y");
            }}
            onTouchStart={event => {
              releaseDrag(event.currentTarget);
              const t = event.touches[0];
              if (!expanded && event.touches.length === 1) {
                touch.current = {x:t.clientX, y:t.clientY, dragging:false};
              }
            }}
            onTouchMove={event => {
              const start = touch.current;
              if (!start) return;
              const track = event.currentTarget;
              const t = event.touches[0];
              const dx = t.clientX - start.x;
              if (!start.dragging) {
                const dy = Math.abs(t.clientY - start.y);
                if (Math.max(Math.abs(dx),dy) < 8) return;
                if (Math.abs(dx) <= dy * 1.5) return releaseDrag(track);
                start.dragging = true;
                track.setAttribute("data-dragging", "");
              }
              const edge = dx > 0 ? !current : current === last;
              const pull = (edge ? 7 : 26) * Math.tanh(dx / 96);
              track.style.setProperty("--pull", pull.toFixed(2) + "px");
            }}
            onTouchCancel={event => releaseDrag(event.currentTarget)}
            onTouchEnd={event => {
              if (!touch.current) return;
              const t = event.changedTouches[0];
              const dx = t.clientX - touch.current.x, dy = t.clientY - touch.current.y;
              swiped.current = touch.current.dragging || Math.abs(dx) > 12;
              releaseDrag(event.currentTarget);
              if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)*1.5) {
                const next = displayed.current + (dx < 0 ? 1 : -1);
                if (next >= 0 && next <= last) select.current(next, true);
              }
            }}>
            {!expanded && <div className={cover.sky} aria-hidden="true"/>}
            {panels.map((panel,i) => {
              const open = expanded || current === i;
              return (
                <div key={panel.id} className={css.panel} style={{"--i":i} as CSSProperties}
                  data-side={open ? "open" : i < current ? "left" : "right"} {...panel.drag}>
                  {!expanded && <button type="button" className={css.tab} data-tab
                    aria-label={panel.name} aria-expanded={open} tabIndex={open ? -1 : 0} aria-controls={"role-"+panel.id}
                    onClick={() => { if (!open) select.current(i); }}>
                    <small>{number(i+1)}</small>
                    <span className={css.icon}>
                      {panel.logo ? <Image unoptimized fill alt="" src={panel.logo}/> : panel.name[0]}
                    </span>
                    <span className={css.label}>{panel.name}</span>
                  </button>}
                  <div className={css.detail} id={"role-"+panel.id} aria-hidden={!open}
                    ref={node => { if (node) node.inert = !open; }}>
                    {panel.content}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className={css.links}>
          <a href="#leadership">leadership <ArrowDownRight size={15}/></a>
          <a href="#tools">tools <ArrowDownRight size={15}/></a>
          {isAdmin && <button type="button" onClick={() => setEditing(!editing)}>{expanded ? "show cards" : "reorder"}</button>}
        </div>
      </div>
      {!expanded && last > 0 && (
        <div className={css.stops} aria-hidden="true">
          {panels.map(panel => <span key={panel.id} />)}
        </div>
      )}
    </div>
  );
}
