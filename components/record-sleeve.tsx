"use client";

import Image from "next/image";
import { useState } from "react";
import css from "./spotify-section.module.css";

// Keep the outgoing sleeve on the turntable while the record slips out.
// Repeated background refreshes with the same art leave the animation alone.
export function RecordSleeve({src, period}: {src?:string; period:string}) {
  const [sleeve,setSleeve] = useState({src,period,previous:undefined as string|undefined});
  if (period !== sleeve.period || src !== sleeve.src) {
    setSleeve({src,period,previous:sleeve.src});
  }
  return <div className={css.art} aria-hidden="true">
    <div key={period+src} className={css.exchange}>
      <div className={css.record}><span/></div>
      {src && <div className={css.sleeve}>
        {sleeve.previous && <Image unoptimized width={340} height={340} src={sleeve.previous} alt="" className={css.oldCover}/>}
        <Image unoptimized width={340} height={340} src={src} alt="" className={css.portrait}/>
      </div>}
    </div>
  </div>;
}
