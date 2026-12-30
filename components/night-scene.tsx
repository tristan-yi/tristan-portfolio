import Image from "next/image";
import styles from "./night-scene.module.css";

type View = "library" | "radio" | "lake";

// The library, observatory and lake share a horizon, gradually approaching dawn.
export function NightScene({ view, station = 0 }: { view: View; station?: number }) {
  const library = view === "library";
  const radio = view === "radio";
  const lake = view === "lake";
  const moonX = library ? 164 : radio ? 223 : 195;
  return (
    <div className={styles.scene} data-view={view} aria-hidden="true">
      <svg viewBox="0 0 360 260" fill="none">
        <defs>
          <linearGradient id={view+"-sky"} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#100f14"/>
            <stop offset=".42" stopColor={radio ? "#37171d" : "#531e20"}/>
            <stop offset=".77" stopColor={lake ? "#e38055" : "#be4331"}/>
            <stop offset="1" stopColor="#261519"/>
          </linearGradient>
          <linearGradient id={view+"-disc"} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={lake ? "#ffd39d" : "#ff7050"}/><stop offset="1" stopColor="#db352b" stopOpacity=".15"/>
          </linearGradient>
          <clipPath id={view+"-frame"}>
            {library ? <path d="M50 229V144Q50 54 180 9Q310 54 310 144V229Z"/> : <rect width="360" height="260"/>}
          </clipPath>
        </defs>
        <g clipPath={`url(#${view}-frame)`}>
          <path fill={`url(#${view}-sky)`} d="M0 0H360V260H0Z"/>
          {Array.from({length:55},(_,i)=><circle key={i} cx={(i*i*131+13*i)%357} cy={(i*89+73)%144} r={i % 4 === 0 ? .92 : .48} fill="#ffd7ad" opacity={.2+(i%5)*.13}/>)}
          <circle cx={moonX} cy={lake?171:103} r={library?39:radio?53:48} fill={`url(#${view}-disc)`}/>
          <g className={styles.clouds} fill="#2c1018" opacity=".33">
            <path d="M-40 126L22 118L61 121L77 118L164 128ZM170 109L243 100L257 102L284 96L424 106Z"/>
            <path d="M27 139L86 133L228 142ZM160 80L223 75L253 80Z"/>
          </g>
          <path fill="#59232a" d="M0 155L38 147L69 163L101 159L133 171L176 164L196 169L240 157L259 160L314 135L360 161V260H0Z"/>
          <path fill="#321a22" d="M0 142L32 157L64 153L123 181L142 179L187 188L232 170L270 169L339 142L360 146V260H0Z"/>
          {library && <>
            {Array.from({length:19},(_,i)=>{
              const y=151+(i*31)%29;
              return <g key={i} transform={`translate(${i*21} ${y})`}>
                <path d="M0 80V0L12 -9L24 0V80Z" fill={i%3===0?"#140f15":"#24151b"}/>
                <path d="M6 4V9M10 4V9M17 18V24" stroke="#ffad65" strokeWidth="2" opacity={i%4*.28}/>
              </g>;
            })}
            <path d="M107 214V103L111 83L114 100H135L138 83L141 103V211Z" fill="#170f14"/>
            <path d="M117 126V108M123 126V108M129 126V108" stroke="#bb5341" strokeWidth="2"/>
            <path d="M48 227V140Q48 54 180 9Q312 54 312 140V226M180 9V229M50 146H310" stroke="#0b090d" strokeWidth="8"/>
            <path d="M53 143Q55 85 116 65Q177 87 177 143M183 143Q185 85 244 65Q305 87 307 143" stroke="#110c11" strokeWidth="6"/>
            <path d="M54 149H307M184 148V223" stroke="#f69864" opacity=".38"/>
            <path d="M0 206L126 196L219 210L313 202V247H0Z" fill="#09090b"/>
          </>}
          {radio && <>
            <path d="M0 206Q76 175 132 202L236 220L360 177V260H0Z" fill="#100d12"/>
            <g stroke="#0d0a0f" strokeWidth="3">
              <path d="M76 193L104 72H114L142 203M95 115H122L86 153H131L80 188H137L95 152L120 115L100 90H118M109 73V34"/>
              <path d="M33 197L109 65L212 222" strokeWidth=".8" opacity=".6"/>
              <path d="M90 80H128M87 84H131M82 108H135M101 61H117"/>
            </g>
            <g key={station} stroke="#ff8d62">
              <circle className={styles.wave} cx="109" cy="33" r="10"/>
              <circle className={styles.wave} cx="109" cy="33" r="10" style={{animationDelay:".24s"}}/>
            </g>
            <circle className={styles.signal} cx="109" cy="33" r="2.6" fill="#ff5937"/>
            <g className={styles.kite}>
              <path d="M166 119Q191 134 204 116Q223 92 246 111L263 104L248 117Q226 110 213 123Q194 145 166 119Z" fill="#100c11"/>
              <path className={styles.wing} d="M222 116Q199 110 195 75L203 80L212 70L217 49Q234 82 232 112M229 112Q233 78 264 72L250 89L251 96L241 98L236 113Z" fill="#100c11"/>
              <path d="M244 112L254 97L261 99L268 94L265 104L278 110L264 113L257 111L248 118Z" fill="#100c11"/>
              <path d="M184 130Q166 124 157 108Q146 87 128 104M211 122L193 137L185 135M231 114L238 128L247 126" stroke="#100c11" strokeWidth="2"/>
              <path d="M259 104h2" stroke="#ffb579" />
            </g>
          </>}
          {lake && <>
            <path d="M0 187H360V260H0Z" fill="#311b20"/>
            {Array.from({length:20},(_,i)=><path key={i} d={`M${195-(i*17)%54} ${188+i*2.8}h${9+(i*19)%62}`} stroke="#ff9860" opacity={.66-i*.03}/>)}
            <path d="M0 168L54 179L101 211L166 228L210 260H0ZM360 182L313 199L255 210L208 248L162 260H360Z" fill="#0c0a0e"/>
            <path d="M78 212L77 178L68 172L64 162L58 159L65 158L69 145L74 155L82 145L82 160Q93 166 89 179L108 202Q139 176 158 196Q140 188 136 207Q131 225 102 212ZM87 180L86 210H80Z" fill="#0c0a0e"/>
            <path d="M82 145L82 160Q93 166 89 179L108 202Q139 176 158 196" stroke="#c76640" strokeWidth=".8"/>
            <path d="M67 160h2" stroke="#ffd6a6"/>
          </>}
        </g>
        {library && <g>
          <path d="M41 227V145Q41 49 180 1Q319 49 319 145V227" stroke="#9c5244" opacity=".52"/>
          <path d="M24 228H336M33 232H326" stroke="#7b4338" />
          <path d="M60 227V212H119V227ZM68 210V199H128V211ZM59 198V189H115V198Z" fill="#25171b" stroke="#8c4838"/>
          <path d="M84 187L79 161H99L95 187ZM99 165C114 162 111 179 98 178" fill="#1a1116" stroke="#a75d48"/>
          <path className={styles.steam} d="M87 157Q94 152 88 146T91 133" stroke="#f6dfbf" opacity=".5"/>
        </g>}
      </svg>
      {library && <Image src="/snorlax-pixel.gif" width={96} height={96} unoptimized alt="" className={styles.sleep} />}
    </div>
  );
}
