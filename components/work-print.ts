// Eight screen-printed landscapes. Two planes let the camera move without
// redrawing the grain, lit windows and silhouettes on every scroll frame.
const inks = [
  ["#211334", "#f04b43", "#ffbf75", "#ffeda6"],
  ["#0b1443", "#2559dd", "#f58bbb", "#f4bccc"],
  ["#06253c", "#149a98", "#ffcc79", "#fbffbf"],
  ["#251451", "#b54586", "#ff9156", "#ffe29f"],
  ["#0d1835", "#4265bc", "#e7ab8b", "#fff0de"],
  ["#2a0b22", "#da222a", "#ff8c4b", "#ffd99b"],
  ["#161336", "#7140c3", "#f38973", "#fff8db"],
  ["#092335", "#14818c", "#e0c989", "#ffedc5"],
];

export function printIndex(name: string, index: number) {
  const id = [/microsoft/i,/ibm/i,/kalshi/i,/verlo/i,/code\s*\+/i,/buddies/i,/aspin/i,/fuqua/i].findIndex(re => re.test(name));
  return id === -1 ? index % inks.length : id;
}

export function drawPrint(back: HTMLCanvasElement, front: HTMLCanvasElement, id: number) {
  const sky = back.getContext("2d"), land = front.getContext("2d");
  if (!sky || !land) return;
  const [zenith, dusk, glow, sun] = inks[id];
  let seed = 31541 + id * 112;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  let c = sky;
  const width = 900, height = 500;
  for (const canvas of [back, front]) {
    canvas.width = width;
    canvas.height = height;
  }
  function rect(x:number,y:number,w:number,h:number,fill:string) {
    c.fillStyle = fill;
    c.fillRect(x,y,w,h);
  }
  function disk(x:number,y:number,r:number,fill:string) {
    c.fillStyle=fill;
    c.beginPath();
    c.arc(x,y,r,0,Math.PI*2);
    c.fill();
  }
  function path(d:string,fill:string) {
    c.fillStyle=fill;
    c.fill(new Path2D(d));
  }
  function line(d:string,stroke:string,weight=1) {
    c.strokeStyle=stroke;
    c.lineWidth=weight;
    c.stroke(new Path2D(d));
  }
  const gradient=c.createLinearGradient(0,0,0,415);
  gradient.addColorStop(0,zenith);
  gradient.addColorStop(.53,dusk);
  gradient.addColorStop(.9,glow);
  gradient.addColorStop(1,dusk);
  c.fillStyle=gradient;
  c.fillRect(0,0,width,height);
  const x = [556,540,384,534,547,420,486,345][id];
  const y = [226,216,196,167,207,215,221,174][id];
  const radius = [102,119,105,69,93,107,132,88][id];
  const haze=c.createRadialGradient(x,y,radius*.5,x,y,260);
  haze.addColorStop(0,glow+"bb");
  haze.addColorStop(1,glow+"00");
  c.fillStyle=haze;
  c.fillRect(0,0,width,height);
  for(let i=0;i<235;i++) {
    disk(rand()*900,rand()*255,.5+rand()**5*1.6,"#fff2de9a");
  }
  disk(x,y,radius,sun);
  if(id===1 || id===6) {
    for(let i=0;i<11;i++) {
      const py=i*12-16;
      const half = Math.sqrt(radius*radius-py*py);
      rect(x-half,y+py,half*2,1+i*.72,dusk);
    }
  }
  if(id===3 || id===7) disk(x-20,y-14,radius*.97,zenith+"ee");
  for(let i=0;i<29;i++) {
    const cx=rand()*1100-140, cy=rand()*170+120;
    c.save(); c.translate(cx,cy);c.scale(.45+rand(),.15+rand()*.75);
    path("M-175 0L-44 -6L-22 -4L0 -12L32 -11L78 -5L95 -6L211 1L78 3Z",i%3===0 ? glow+"55":zenith+"35");
    c.restore();
  }
  // A distant jagged ridgeline and its ridges catching the sunset.
  for(let j=0;j<3;j++) {
    let d="M0 500";
    for(let i=0;i<=902;i+=3) {
      const base=313+40*j+Math.sin(i/70+id+j)*16;
      const peak=Math.max(0,115-Math.abs(i-(id%2?255:645))*.68);
      const ridge=base-peak*(j===0?1:.24)+Math.sin(i/19)*6+Math.sin(i/7)*3+rand()*6;
      d+="L"+i+" "+ridge;
    }
    path(d+"V500Z",zenith+["70","98","c7"][j]);
  }
  if(id===1 || id===6) {
    for(let n=-20;n<=20;n++)line(`M${450+n*11} 342L${450+n*117} 500`,glow+"88",1.2);
    for(let n=0;n<16;n++)rect(0,342+n*n*.75,900,1,glow+"88");
  }
  // Print grain is baked into the sky once, with no filters on the scrolling track.
  const buffer = c.getImageData(0,0,width,height);
  for(let i=0;i<buffer.data.length;i+=4) {
    const grain=(rand()-.5)*25;
    for(let channel=0;channel<3;channel++)buffer.data[i+channel]+=grain;
  }
  c.putImageData(buffer,0,0);

  c=land;
  const ink="#100f1b";
  function tower(left:number,top:number,w:number,fill:string,windows:boolean) {
    rect(left,top,w,490-top,fill);
    rect(left+w*.22,top-6,w*.48,7,fill);
    if(rand()<.4) {
      rect(left+w*.4,top-27,1.7,28,fill);
      disk(left+w*.4,top-27,1.75,"#ff785e");
    }
    if(windows)for(let j=top+9;j<409;j+=10)for(let k=left+4;k<left+w-3;k+=6){
      if(rand()<.36)rect(k,j,2.5,4,rand()>.75?sun+"cc":glow+"6a");
    }
  }
  for(let i=-10;i<900;){
    const w=10+rand()*25;
    tower(i,370-rand()*70,w,zenith+"ba",false);
    i+=w-1;
  }
  if(id===0 || id===2 || id===6){
    for(let i=0;i<900;){
      const w=12+rand()*38;
      const group=Math.exp(-(((i-(id===0?634:530))/128)**2));
      tower(i,384-rand()*49-group*(rand()*112+24),w,ink,true);
      i+=w+rand()*8;
    }
    if(id===0) {
      // Space Needle
      path("M283 430Q356 233 312 151H353Q314 242 381 430L353 430Q320 241 336 184H329Q339 251 304 430Z",ink);
      rect(329,149,6,261,ink);
      path("M274 139L299 132L307 119H356L365 132L390 139L367 146L350 161H313L296 146Z",ink);
      path("M302 119L324 109L331 47L338 108L361 119Z",ink);
      rect(295,140,74,2,glow);
      rect(302,145,60,2,dusk);
      disk(331,47,2.6,"#ffc8b1");
    } else if(id===2) {
      for(let i=0;i<16;i++) {
        const p=270+i*24, v=311-i*8+27*Math.sin(i*.9);
        rect(p,v-24,1.5,67,ink);
        rect(p-4,v-5,10,35,ink);
      }
    }
  } else if(id===4 || id===5 || id===7) {
    // Collegiate Gothic silhouettes
    const a=id===7?554:315;
    c.save();c.translate(a,400);
    path("M-100 14V-65L-50 -112H194L234 -61V13Z",ink);
    for(let i=-85;i<210;i+=21) {
      rect(i,-76,4,52,glow+"8a");
      rect(i+6,-76,4,52,glow+"8a");
    }
    rect(-19,-226,85,239,ink);
    for(let i=-22;i<72;i+=10)rect(i,-231,5,11,ink);
    for(const p of [-21,-4,42,66]) {
      rect(p,-236,8,204,ink);
      path(`M${p} -233l4 -57 5 57Z`,ink);
      rect(p-1,-236,11,3,ink);
    }
    for(let i=6;i<60;i+=12)rect(i,-204,4,77,glow+"aa");
    c.restore();
  } else if(id===1) {
    // Radio telescope array
    for(let i=0;i<3;i++) {
      c.save();c.translate([305,185,735][i], [253,331,315][i]);c.scale(i===0?1.2:.64,i===0?1.2:.64);
      path("M-40 151L-12 14H11L42 151H24L0 42L-22 151Z",ink);
      rect(-8,-16,16,36,ink);
      c.rotate(-.45);
      path("M-91 -51Q0 67 91 -51Q0 -25 -91 -51Z",ink);
      line("M-78 -46L0 -119L77 -46M0 -119V-33",ink,2.5);
      rect(-6,-123,12,11,ink);
      c.restore();
    }
  } else {
    for(let i=0;i<2;i++){
      c.save();c.translate(265+i*353,418);c.scale(i===0?1:.7,i===0?1:.7);
      line("M-38 0L0 -312L38 0M-25 -106L20 -160H-20L26 -106ZM-18 -165L10 -220L-11 -220L18 -165ZM-65 -172H58M-45 -210H42M-25 -252H22",ink,5);
      line("M-65 -172Q100 -92 293 -123M-42 -210Q112 -119 330 -152M-25 -252Q115 -153 350 -178",ink,2);
      disk(0,-314,3,sun);c.restore();
    }
  }
  for(let i=0;i<120;i++) {
    const u=rand()*900;
    const v=414-34*Math.cos(u/172)+rand()*16;
    disk(u,v,rand()*20+6,ink);
  }
  path("M0 355Q440 479 900 362V500H0Z",ink);
  rect(0,415,900,86,"#10101a");
  for(let i=0;i<310;i++){
    const left=rand()*900, y=415+rand()*85;
    rect(left,y,rand()*38+2,rand()*2,Math.abs(left-x)<62?glow+"68":dusk+"32");
  }
}
