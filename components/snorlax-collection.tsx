"use client";

export function SnorlaxCollection() {
  return (
    <div className="flex justify-center items-center animate-float group max-w-full">
      <div className="relative max-w-full">
        <div aria-hidden="true" className="absolute inset-4 rounded-full bg-[#d41124] blur-3xl opacity-15 group-hover:opacity-30 transition-opacity duration-700" />
        <div className="animate-sleeping group-hover:scale-105 transition-transform duration-300 w-40 h-40 sm:w-48 sm:h-48 md:w-56 md:h-56 lg:w-64 lg:h-64 p-3 md:p-4 relative">
          <img
            src="/snorlax-pixel.gif"
            alt="Snorlax"
            className="w-full h-full object-contain drop-shadow-[3px_-2px_2px_rgba(255,70,55,0.28)]"
          />
        </div>
        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-sm glass px-6 py-2 rounded-full border border-primary/20 shadow-lg opacity-0 group-hover:opacity-100 transition-all whitespace-nowrap font-semibold hover:scale-105">
          Snorlax is vibing 💤✨
        </div>
      </div>
    </div>
  );
}

