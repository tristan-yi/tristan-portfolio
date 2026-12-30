"use client";

import { Button } from "@/components/ui/button";
import { Menu, X, Sun, Moon, BarChart3 } from "lucide-react";
import { useEffect, useState } from "react";
import { useAdmin } from "./admin-provider";
import css from "./portfolio.module.css";
import { EditableText } from "./editable-text";

export function Nav() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAdmin, getContent } = useAdmin();
  const greeting = getContent("nav.monogram","ty.").length > 8;
  const [locationLabel, setLocationLabel] = useState("");
  const current = ["leadership", "tools"].includes(locationLabel) ? "experience" : locationLabel;
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("main > section[id], #leadership, #tools"));
    if (!sections.length) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      // The last heading may never reach the reading line on tall screens.
      // Allow some room for artwork and fonts settling after an anchor jump.
      const remaining = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
      const end = remaining <= Math.min(96, window.innerHeight * .12);
      // A short section such as Tools can fit entirely above the midpoint.
      const readingLine = Math.min(245, window.innerHeight * .4);
      const active = sections.filter(section => section.getBoundingClientRect().top <= readingLine);
      setLocationLabel(end ? sections.at(-1)!.id : active.at(-1)?.id || "");
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(read); };
    // The initial HTML has the default roles. The saved roles and projects
    // can arrive later and shift a direct link several screens up the page.
    const target = document.getElementById(location.hash.slice(1));
    const anchor = target?.closest("main") ? target : null;
    let keepAnchor = !!anchor;
    const cancel = () => { keepAnchor=false; };
    const resize = new ResizeObserver(() => {
      if (keepAnchor && anchor && location.hash === "#"+anchor.id) {
        anchor.scrollIntoView({block:"start",behavior:"instant"});
      }
      schedule();
    });
    for (const section of sections) resize.observe(section);
    const timer = window.setTimeout(cancel,5000);
    const actions = ["wheel","touchstart","pointerdown","keydown","hashchange"];
    for (const action of actions) window.addEventListener(action,cancel,{passive:true});
    read();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      clearTimeout(timer);
      for (const action of actions) window.removeEventListener(action,cancel);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-xl bg-background/90">
      <div className={`mx-auto flex h-16 items-center justify-between ${css.navBar}`}>
        <a 
          href="#home" aria-label="Tristan Yi, home"
          className="text-2xl font-bold hover:opacity-70 transition-opacity flex items-center h-full text-foreground md:mr-6"
          onClick={() => setMobileMenuOpen(false)}
        >
          <EditableText
            contentKey="nav.monogram"
            defaultValue="ty."
            as="span"
            className={greeting ? "text-[clamp(1rem,2vw,1.32rem)] font-semibold tracking-[-0.04em] leading-tight" : "text-3xl font-bold tracking-[-0.08em]"}
          />
        </a>
        
        <span className={css.moonLabel} data-moon-label aria-hidden="true">
          <span key={locationLabel}>{locationLabel === "experience" ? "work" : locationLabel || "home"}</span>
        </span>
        <svg className={css.phase} data-moon-progress viewBox="0 0 32 32" role="progressbar"
          aria-label="Page progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} aria-hidden="true">
          <defs>
            <linearGradient id="phase-light" x1="0" y1="0" x2="0.25" y2="1">
              <stop stopColor="#ffc59e"/><stop offset=".55" stopColor="#ff795a"/><stop offset="1" stopColor="#d7352d"/>
            </linearGradient>
          </defs>
          <g data-orbit-ring>
            <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeOpacity=".24" strokeWidth="1.4"/>
            <circle data-rim cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeWidth="1.6"
              pathLength="1" strokeDasharray="1" strokeDashoffset="1" strokeLinecap="round" transform="rotate(-90 16 16)"/>
            <circle data-tip cx="16" cy="2" r="1.9" fill="currentColor"/>
          </g>
          <circle cx="16" cy="16" r="10" fill="currentColor" opacity=".18"/>
          <path data-lit fill="url(#phase-light)" transform="rotate(22 16 16)"/>
        </svg>

        {/* Desktop Navigation */}
        <div className="hidden md:flex gap-2 items-center">
          {["hobbies", "experience", "projects", "music", "goals"].map(id => (
            <a data-phase key={id} href={`#${id}`} aria-current={current === id ? "location" : undefined} className="aria-[current=location]:text-[var(--ember)] transition-colors px-3 py-2 text-sm font-medium text-foreground/80 hover:text-foreground">
              {id === "experience" ? "work" : id}
            </a>
          ))}
          {isAdmin && (
            <Button variant="ghost" size="sm" className="hover:bg-primary/20 hover:text-primary transition-all hover:scale-105" asChild>
              <a href="/analytics" className="flex items-center gap-1">
                <BarChart3 className="h-4 w-4" />
                Analytics
              </a>
            </Button>
          )}
          {/* Theme toggle */}
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle theme"
            className="rounded-full"
            onClick={() => {
              const root = document.documentElement;
              const nextIsDark = !root.classList.contains("dark");
              root.classList.toggle("dark", nextIsDark);
              localStorage.setItem("theme", nextIsDark ? "dark" : "light");
            }}
          >
            <Sun className="h-4 w-4 hidden dark:inline" />
            <Moon className="h-4 w-4 dark:hidden" />
          </Button>
        </div>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden p-2 hover:bg-primary/10 rounded-lg transition-colors"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu" aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <Menu className="h-6 w-6" />
          )}
        </button>
      </div>

      {/* Mobile Navigation Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden absolute w-full max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t bg-background animate-in slide-in-from-top-2 duration-200">
          <div className="container mx-auto px-4 py-3 space-y-1">
            {[
              { href: "#home", label: "Home" },
              { href: "#hobbies", label: "Hobbies" },
              { href: "#experience", label: "Work" },
              { href: "#projects", label: "Projects" },
              { href: "#music", label: "Music" },
              { href: "#goals", label: "Goals" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                aria-current={current === item.href.slice(1) ? "location" : undefined}
                className="lowercase aria-[current=location]:text-[var(--ember)] block px-4 py-3 rounded-lg hover:bg-primary/10 active:bg-primary/20 transition-colors text-center text-base font-medium"
                onClick={() => setMobileMenuOpen(false)}
              >
                {item.label}
              </a>
            ))}
            {isAdmin && (
              <a
                href="/analytics"
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg hover:bg-primary/10 active:bg-primary/20 transition-colors text-center text-base font-medium"
                onClick={() => setMobileMenuOpen(false)}
              >
                <BarChart3 className="h-4 w-4" />
                Analytics
              </a>
            )}
          </div>
          <div className="container mx-auto px-4 pb-3 flex justify-center">
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => {
                const root = document.documentElement;
                const nextIsDark = !root.classList.contains("dark");
                root.classList.toggle("dark", nextIsDark);
                localStorage.setItem("theme", nextIsDark ? "dark" : "light");
              }}
            >
              <Sun className="h-4 w-4 mr-2 hidden dark:inline" />
              <Moon className="h-4 w-4 mr-2 dark:hidden" />
              Theme
            </Button>
          </div>
        </div>
      )}
    </nav>
  );
}
