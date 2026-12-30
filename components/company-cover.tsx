import type { ReactNode } from "react";
import css from "./company-cover.module.css";

export function CompanyCover({name, hasLogo, children}: {name:string; hasLogo:boolean; children:ReactNode}) {
  return (
    <div className={css.cover}>
      <span className={css.word} aria-hidden="true"
        style={{fontSize: "min(calc(var(--cover-height) * .34), " + Math.min(19, 161 / Math.max(1, name.length)) + "cqw)"}}>
        {name}
      </span>
      <div className={css.mark}>
        {!hasLogo && <span aria-hidden="true">{name.slice(0,1)}</span>}
        {children}
      </div>
    </div>
  );
}
