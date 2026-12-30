import { drawBat } from "./bat-flight";

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));
const tau = Math.PI * 2;

// The flock starts as dots at the moon and splits around the camera.
// Move in depth before projecting to the screen. The last few bats get
// close enough that just the edge of a wing crosses the viewport.
export function arrivals(compact: boolean) {
  let seed = 847;
  const roll = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const count = compact ? 31 : 53;
  const swarm = Array.from({length:count}, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const wave = i % 5 === 0;
    return {
      side, lane: side * (.24 + roll() * .56), rise: roll() * .94 - .58,
      phase: roll() * tau, tilt: roll() * .5 - .25,
      start: (wave ? .28 : -.18) + roll() * .54,
      travel: 1.24 + roll() * .54,
      span: (.032 + roll() * .082) * (wave ? 1.65 : 1),
      rate: 2.5 + roll() * 1.45,
    };
  });
  // Three deliberate close passes cut through the smaller silhouettes.
  swarm.push(
    {side:-1,lane:-.36,rise:.07,phase:2.8,tilt:-.14,start:.01,travel:1.52,span:.27,rate:2.9},
    {side:1,lane:.33,rise:-.13,phase:.8,tilt:.15,start:.19,travel:1.56,span:.32,rate:2.7},
    {side:-1,lane:-.21,rise:-.3,phase:0,tilt:-.19,start:.35,travel:1.73,span:.55,rate:2.55},
  );
  return swarm.sort((a,b) => a.span - b.span);
}

export function drawArrival(pen: CanvasRenderingContext2D, bats: ReturnType<typeof arrivals>,
  w: number, h: number, time: number, dark: boolean) {
  pen.clearRect(0,0,w,h);
  const unit = Math.min(w, h * 1.28);
  for (const bat of bats) {
    const p = (time - bat.start) / bat.travel;
    if (p <= 0 || p >= 1) continue;
    // Ease from a distant orbit into a bounded flyby. The near wing
    // crosses the camera over several frames, even on a 60 Hz screen.
    const advance = p * p * (.38 + .62 * p);
    const z = .16 + 3.85 * advance;
    const arc = Math.sin(Math.PI * p);
    const drift = Math.sin(p * 4.4 + bat.phase);
    const spread = p * (.7 + .3 * p);
    const x = w * .5 + bat.lane * w * spread * z
      + unit * arc * (.13 * drift - .13 * bat.side * Math.cos(4.1*p));
    const y = h * .425 + bat.rise * h * (.26 + .74 * p) * z
      + unit * arc * (.14 * Math.sin(4.7*p - 1) + .056 * drift);
    const width = unit * bat.span * z;
    if (x < -width || x > w + width || y < -width || y > h + width) continue;
    const bank = bat.tilt + bat.side * (.55 * Math.cos(p * 4.9) + .13 * drift);
    const beat = bat.phase + time * tau * bat.rate;
    pen.save();
    pen.globalAlpha = ease(p * 6) * ease((1 - p) * 8) * ease((2.43 - time) * 4);
    pen.translate(x,y);
    pen.rotate(bank);
    pen.scale(width / 200, width / 200);
    drawBat(pen, beat, bank, width, dark, ease((p - .47) * 3.45));
    pen.restore();
  }
}

// Run only after the page has mounted. Server and client always produce
// the same navigation, canvas and initial markup, including on deep links.
function shouldIntroduce(reduced: MediaQueryList) {
  if (reduced.matches || scrollY > 0 || (location.hash && location.hash !== "#home")) return false;
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (navigation?.type === "back_forward") return false;
  try { return !sessionStorage.getItem("ty:arrival"); } catch { return true; }
}

export function installArrival(hero: HTMLElement, reduced: MediaQueryList, launch: () => void) {
  const page = hero.parentElement!;
  const canvas = page.querySelector<HTMLCanvasElement>("[data-wing-pass]")!;
  const pen = canvas.getContext("2d");
  if (shouldIntroduce(reduced) && pen) page.dataset.arrival = "boot";
  else delete page.dataset.arrival;
  let frame = 0, fallback = 0;
  let active = false, skipping = 0;
  const finish = () => {
    active = false;
    skipping = 0;
    delete page.dataset.arrival;
    cancelAnimationFrame(frame);
    clearTimeout(fallback);
    canvas.width = canvas.height = 1;
    canvas.style.opacity = "";
  };
  const dismiss = () => {
    if (active || page.dataset.arrival) finish();
  };
  const release = () => {
    if (!active) { dismiss(); return; }
    if (skipping) return;
    skipping = performance.now();
    // Finish the existing entrance from its current pose. Scroll-driven
    // motion and the rooftop cat keep their own timelines.
    for (const animation of page.getAnimations({subtree:true})) {
      if (!(animation instanceof CSSAnimation) || animation.timeline !== document.timeline) continue;
      const timing = animation.effect?.getComputedTiming();
      if (!timing || !Number.isFinite(timing.endTime)) continue;
      const effect = animation.effect as KeyframeEffect;
      const node = effect.target;
      if (node && (hero.contains(node) || node.matches("nav,[data-corner-player]"))) {
        animation.updatePlaybackRate(Math.max(1, (Number(timing.endTime)-Number(animation.currentTime))/205));
      }
    }
  };
  const skip = (event: KeyboardEvent) => {
    if (event.key === "Escape" || event.key === "Tab") dismiss();
  };
  function play(replay: boolean) {
    if (active) return;
    if (reduced.matches || scrollY > 4 || !pen) { dismiss(); return; }
    const w = window.innerWidth, h = window.innerHeight;
    const density = Math.min(1.6, devicePixelRatio, Math.sqrt(2500000 / (w*h)));
    canvas.width = Math.ceil(w * density);
    canvas.height = Math.ceil(h * density);
    pen.setTransform(density, 0, 0, density, 0, 0);
    const swarm = arrivals(w < 720);
    const dark = document.documentElement.classList.contains("dark");
    let elapsed = 0, previous = 0;
    page.dataset.arrival = replay ? "replay" : "flying";
    active = true;
    if (!replay) {
      try { sessionStorage.setItem("ty:arrival","1"); } catch {}
    }
    let launched = false;
    const draw = (now: number) => {
      if (previous) elapsed += Math.min(.042, (now - previous) / 1000);
      previous = now;
      if (!launched && (elapsed >= .82 || skipping)) {
        launched = true;
        launch();
      }
      if (elapsed >= 2.46 || (skipping && now-skipping >= 235)) { finish(); return; }
      if (skipping) canvas.style.opacity = String(1 - ease((now-skipping) / 220));
      drawArrival(pen!,swarm,w,h,elapsed,dark);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    fallback = window.setTimeout(finish, 3000);
  }
  const replay = () => { if (!scrollY) play(true); else launch(); };
  const check = () => { if (scrollY > 3) release(); };
  const button = hero.querySelector("[data-moon]");
  button?.addEventListener("click", replay);
  window.addEventListener("keydown",skip);
  window.addEventListener("wheel",release,{passive:true});
  window.addEventListener("touchmove",release,{passive:true});
  window.addEventListener("scroll",check,{passive:true});
  reduced.addEventListener("change",dismiss);
  document.addEventListener("visibilitychange", dismiss);
  return {
    begin: () => {
      if (page.dataset.arrival === "boot") play(false);
      return active;
    },
    dispose: () => {
      if (active) finish();
      button?.removeEventListener("click", replay);
      window.removeEventListener("keydown",skip);
      window.removeEventListener("wheel",release);
      window.removeEventListener("touchmove",release);
      window.removeEventListener("scroll",check);
      reduced.removeEventListener("change",dismiss);
      document.removeEventListener("visibilitychange",dismiss);
    },
  };
}
