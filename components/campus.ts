type Pane = { x: number; y: number; radius: number; start: number; duration: number; level: number };

// A backlit roofline, drawn once per lighting state. A fixed seed keeps the
// silhouettes and lights in the same place between theme changes.
export function drawCampus(c: CanvasRenderingContext2D, w: number, h: number, dark: boolean, dusk?: Pane[]) {
  let seed = 314159;
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  function path(data: string, color: string) {
    c.fillStyle = color;
    c.fill(new Path2D(data));
  }
  function box(x:number,y:number,width:number,height:number,color:string) {
    c.fillStyle=color;
    c.fillRect(x,y,width,height);
  }
  const compact = w < 760;
  const scale = Math.min(h / 740, w / 1100);
  const slate = dark ? "#100e13" : "#584746";
  const stone = dark ? "#1b1418" : "#785954";
  const shadow = dark ? "#0d0c10" : "#493f40";

  function oak(x:number, y:number, size:number, color:string) {
    c.fillStyle=color;
    c.beginPath();
    for(let i=0;i<32;i++){
      const a = rnd()*Math.PI*2;
      const d = size*Math.sqrt(rnd())*.8;
      const u = x+d*Math.cos(a), v = y+d*Math.sin(a)*.83;
      const r = size*(.13+rnd()*.24);
      c.moveTo(u+r,v);
      c.arc(u,v,r,0,Math.PI*2);
      for(let j=0;j<13;j++){
        const angle=rnd()*6.283;
        const dx=u+Math.cos(angle)*r, dy=v+Math.sin(angle)*r;
        c.moveTo(dx,dy);
        c.arc(dx,dy,r*rnd()*.38,0,Math.PI*2);
      }
    }
    c.fill();
    box(x-size*.5,y,size,Math.max(0,h-y),color);
  }

  function hall(left:number,top:number,scale:number,color:string,side:string) {
    c.save();
    c.translate(left,top);
    c.scale(scale,scale);
    const bays = 3 + Math.floor(7*rnd());
    const width = bays*14+8;
    box(0,0,width,160,color);
    path(`M-2 1L10 -17H${width-9}L${width+2} 1Z`,side);
    box(9,-23,5,16,side);
    box(8,-24,7,2,side);
    box(0,0,width,.9,"#ac64534f");
    if(rnd()>.35) {
      const edge=width-25;
      path(`M${edge} 0l13 -22 13 22v90h-26z`,color);
      box(width-13,-24,2,7,color);
      box(width-14,-10,4,6,shadow);
    }
    for(let i=0;i<bays;i++){
      const x=6+i*14;
      for(let j=0;j<3;j++){
        const value = rnd();
        const y=6+j*15;
        // Neighbouring rooms wake up in small groups. Derive the timing
        // from the architecture without advancing the scene's random seed.
        const pending = dark && dusk && value > .7 && value < .975;
        if (pending) {
          const group = Math.abs(Math.sin(left * .143 + Math.floor(i/3) * 4.9 + top * .17));
          dusk.push({
            x:left+(x+2)*scale, y:top+(y+3)*scale, radius:7*scale,
            start:380 + 5100*group*group + j*310 + (i%3)*150,
            duration:620 + (value-.7)*2050, level:0,
          });
        }
        const light = pending ? 0 : value;
        const bright = light > (dark ? .90 : .93);
        const tint = bright ? "#f2ad69" : light>(dark ? .7 : .77) ? "#ad6541" : "#09091070";
        box(x,y,2,6,tint);
        box(x+3,y,1.7,6,tint);
        if(bright){
          const glow=c.createRadialGradient(x+2,y+3,0,x+2,y+3,dark ? 7 : 10);
          glow.addColorStop(0,"#ffa65240");
          glow.addColorStop(1,"#ffa65200");
          c.fillStyle=glow;
          c.fillRect(x-8,y-7,20,20);
        }
      }
    }
    c.restore();
  }

  // Chapel seen in three-quarter view. Four corner pinnacles, paired
  // lancets, narrow buttresses and the nave stepping down to the east.
  function chapel(){
    c.save();
    c.translate(w*(compact ? .15 : .157),h*(compact ? .868 : .85));
    const s = compact ? Math.min(w/680,h/1190) : scale;
    c.scale(s,s);
    const edge=dark?"#a75039":"#b6856f";
    const face=dark?"#2d1b1c":"#866257";
    path("M-34 90V-68L-10 -96H113L139 -67V90Z",slate);
    path("M27 -64L112 -94L136 -66V70H27Z",stone);
    path("M23 -65L52 -94H117L94 -65Z",shadow);
    box(27,-63,101,2,face);
    function lancet(x:number,y:number,size:number,lit:boolean){
      c.save();
      c.translate(x,y);
      c.scale(size,size);
      path("M0 0V-32Q0 -43 6 -48Q12 -43 12 -32V0Z",shadow);
      if (lit) {
        path("M1 0V-30Q1 -40 6 -44Q11 -40 11 -30V0Z",dark?"#b36a43":"#ae7e62");
        for(let i=1;i<4;i++) box(i*3,-38,1.1,39,stone);
        for(let i=1;i<5;i++) box(0,-i*7,12,1,stone);
      }
      box(5.5,-41,1,41,face);
      c.restore();
    }
    for(let x=36;x<114;x+=13){
      lancet(x,-28,.57,rnd()>.25);
      path(`M${x-4} 12v-76l2 -7 2 7v28l4 8v40z`,slate);
      box(x,-60,.8,30,edge);
    }
    path("M87 20V-62L105 -84L121 -62V20Z",slate);
    path("M104 -80L120 -60V20H104Z",face);
    lancet(97,-19,1.26,true);
    box(104,-90,1.5,10,stone);
    path("M-23 40V-183L10 -186L32 -181V40Z",slate);
    path("M10 -186L32 -181V40H10Z",face);
    for(const x of [-20,-14,-8,-2,4,11,17,23,28]){
      box(x,-186,3,7,stone);
    }
    for(const y of [-180,-174,-112,-106,-74,-22]){
      box(-25,y,58,2,shadow);
      box(9,y,23,.85,edge);
    }
    for(const x of [-17,-5,15,23]) {
      const r=x<0?.84:.59;
      lancet(x,-166+48*r,r,false);
      box(x,-166+48*r,12*r,1,face);
      box(x+2,-155,.9,31,edge);
      box(x+5,-157,.7,34,face);
    }
    for(const x of [-16,-6,16,23]) lancet(x,-81,.47,false);
    lancet(-14,-15,1.32,true);
    for(const x of [-22,7,31,-4]){
      const top=x===-4?-193:x===7?-192:-187;
      c.save();
      c.translate(x,top);
      path("M-4 15V-4H-3L0 -35L3 -4H4V15Z",slate);
      path("M0 -33L3 -4V14H0Z",face);
      box(0,-28,.75,33,edge);
      for(const y of [-18,-10,-4,3,11]) box(y< -5?-3:-5,y,y< -5?6:10,1.4,shadow);
      if(x!==-4){
        path("M-4 12H4V83L6 88V119L9 128V219H-7V122L-5 117Z",stone);
        box(2,13,1,71,edge);
        box(4,88,1,31,edge);
        box(-3,15,2,99,shadow);
      }
      c.restore();
    }
    c.restore();
  }

  // Distant pinpoints fade toward the illuminated sky and the horizon.
  if (dark) {
    const saved = seed;
    for(let i=0;i<w*h/7600;i++){
      const x=rnd()*w, y=rnd()*h*.71;
      const distance=Math.hypot(x-w*.5,y-h*.31);
      const strength=Math.min(1,Math.max(0,(distance-Math.min(h*.24,w*.31))/115));
      c.globalAlpha = strength * (.1+.48*rnd()**3) * (1-y/h);
      c.fillStyle="#ffe9d8";
      c.beginPath();
      c.arc(x,y,.25+.75*rnd()**2,0,Math.PI*2);
      c.fill();
    }
    c.globalAlpha=1;
    seed=saved;
  }
  const horizon = h*.85;
  box(0,horizon,w,h-horizon,dark ? "#2a181e" : "#9d7465");
  for(let x=0;x<w+60;x+=12+16*rnd()){
    const y=horizon - (23+17*Math.sin(9*x/w)+rnd()*18)*scale;
    oak(x,y,(16+rnd()*33)*scale,dark?"#371e21":"#bb8776");
  }
  for(let x=-30;x<w;x+=(48+rnd()*30)*scale){
    hall(x,horizon-(10+rnd()*41)*scale,scale*.8,dark?"#2a191c":"#a7796a",dark?"#311c20":"#b07c69");
  }
  chapel();
  for(let x=-40;x<w+40;x+=32*scale){
    const y=horizon+(rnd()*29+13*Math.sin(12*x/w))*scale;
    oak(x,y,(17+rnd()*27)*scale,stone);
  }
  box(0,h*.943,w,h*.057,slate);
  for(let x=-50;x<w;x+=(77+rnd()*37)*scale){
    const y=horizon+scale*(28+rnd()*49 - 50*Math.exp(-((x/w-.78)**2)/.009));
    hall(x,y,scale*1.15,slate,shadow);
  }
  for(let x=0;x<w+30;x+=38*scale) {
    oak(x,h*.99-(14+41*rnd())*scale,(23+38*rnd())*scale,shadow);
  }
  const fade=c.createLinearGradient(0,h*.85,0,h);
  fade.addColorStop(0,"#09090b00");
  fade.addColorStop(1,"#09090b");
  c.fillStyle=fade;
  c.fillRect(0,h*.85,w,h*.15);
}

// Keep the two lighting states in register, including trees in front of
// windows. Only small patches of the finished image change during a fade.
export function paintEvening(c: CanvasRenderingContext2D, w: number, h: number, density: number) {
  const panes: Pane[] = [];
  drawCampus(c,w,h,true,panes);
  const strip = document.createElement("canvas");
  const top = Math.floor(h * .74 * density);
  strip.width = c.canvas.width;
  strip.height = c.canvas.height - top;
  // Defer the second render until the hero is actually visible.
  let prepared = false;
  function prepare() {
    if (prepared) return;
    const lit = strip.getContext("2d")!;
    lit.setTransform(density,0,0,density,0,-top);
    drawCampus(lit,w,h,true);
    prepared = true;
  }
  const rooms = panes.filter(p => p.x > -p.radius && p.x < w+p.radius && p.y < h);
  let time = 0;
  let previous = 0;
  let frame = 0;
  let complete = false;
  function finish() {
    prepare();
    c.save();
    c.resetTransform();
    c.clearRect(0,top,strip.width,strip.height);
    c.drawImage(strip,0,top);
    c.restore();
    complete = true;
    strip.width = 0;
  }
  function tick(now:number) {
    if (!previous) {
      prepare();
      previous = now;
    }
    if (now-previous >= 1000/30) {
      time += Math.min(80,now-previous);
      previous = now;
      c.save();
      c.resetTransform();
      for (const pane of rooms) {
        if (pane.level === 1 || time <= pane.start) continue;
        const t = Math.min(1,(time-pane.start)/pane.duration);
        const level = t*t*(3-2*t);
        // Account for the light already painted on the preceding frame.
        c.globalAlpha = (level-pane.level)/(1-pane.level);
        pane.level = level;
        const x = Math.floor((pane.x-pane.radius)*density);
        const y = Math.floor((pane.y-pane.radius)*density);
        const size = Math.ceil(2*pane.radius*density)+1;
        c.drawImage(strip,x,y-top,size,size,x,y,size,size);
      }
      c.restore();
      if (rooms.every(room => room.level === 1)) {
        finish();
        return;
      }
    }
    frame = requestAnimationFrame(tick);
  }
  return (active:boolean, reduced=false) => {
    cancelAnimationFrame(frame);
    previous = 0;
    if (complete) return;
    if (reduced) finish();
    else if (active) frame = requestAnimationFrame(tick);
  };
}
