// Decorative work at the scale of a pen stroke. Each design is printed once
// and reused across the hall, including in the low-resolution reflection.
const pi=Math.PI,tau=2*pi
function circle(c,x,y,r){
 c.beginPath();c.arc(x,y,r,0,tau);c.stroke()
}
function bevel(c,x,y,w,h,depth){
 c.fillStyle='#f8cb8055'
 c.fillRect(x,y,w,depth);c.fillRect(x,y+depth,depth,h-depth)
 c.fillStyle='#09030ac9'
 c.fillRect(x,y+h-depth,w,depth);c.fillRect(x+w-depth,y,depth,h)
}
function border(c,w,h,offsets){
 for(const d of offsets)c.strokeRect(d,d,w-2*d,h-2*d)
}
export function compass(c,x,y,r,gilt,shade){
 c.save();c.translate(x,y);c.scale(r/100,r/100)
 c.strokeStyle=gilt;c.lineWidth=1.5
 for(const radius of [100,95,81,78])circle(c,0,0,radius)
 for(let j=0;j<64;j++){
  c.rotate(pi/32);c.fillStyle=gilt
  c.fillRect(-.85,84,1.7,j%4?5:9)
 }
 for(let j=0;j<16;j++){
  const h=j%4?j%2?45:62:79
  c.rotate(pi/8)
  for(const side of [1,-1]){
   c.beginPath();c.moveTo(0,h);c.lineTo(side*10,17);c.lineTo(0,0)
   c.fillStyle=side===1?gilt:shade;c.fill()
  }
 }
 c.fillStyle=shade;c.beginPath();c.arc(0,0,14,0,tau);c.fill()
 circle(c,0,0,14);circle(c,0,0,9)
 c.restore()
}

// Transparent impression for the book atlas. Bake the leather, gilding and
// page edges once, leaving the cover art and individual type to the catalog.
export function bindingStamp(){
 const stamp=document.createElement('canvas')
 stamp.width=512;stamp.height=480
 const c=stamp.getContext('2d')
 const shade=c.createLinearGradient(0,0,320,0)
 for(const [t,col] of [[0,'#06020bd4'],[.04,'#ffdda452'],[.064,'#1609159e'],[.084,'#ffcf7938'],[.26,'#fff0'],[.96,'#0c041522'],[1,'#0008']])shade.addColorStop(t,col)
 c.fillStyle=shade;c.fillRect(0,0,320,480)
 let seed=932
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<14000;i++){
  c.fillStyle=i%2?'#ffdfb819':'#04000c28'
  c.fillRect(random()*447,random()*480,1+random()*2,2)
 }
 c.strokeStyle='#e7bb71';c.lineWidth=3
 c.strokeRect(14,16,293,448);c.strokeRect(23,24,275,432)
 for(const sx of [-1,1])for(const sy of [-1,1]){
  c.save();c.translate(160+sx*137,240+sy*216);c.scale(-sx,-sy)
  for(const r of [18,29,36]){c.beginPath();c.arc(0,0,r,0,pi/2);c.stroke()}
  c.restore()
 }
 c.lineWidth=2;c.strokeRect(41,97,238,238)
 for(const x of [33,287])for(const y of [110,216,322]){
  c.save();c.translate(x,y);c.rotate(pi/4)
  c.fillStyle='#fac573';c.fillRect(-4,-4,8,8);c.restore()
 }
 c.save();c.translate(320,0)
 const sheen=c.createLinearGradient(0,0,128,0)
 for(const [t,col] of [[0,'#000e'],[.16,'#fff3'],[.32,'#fff1'],[.7,'#0001'],[1,'#000c']])sheen.addColorStop(t,col)
 c.fillStyle=sheen;c.fillRect(0,0,128,480)
 const gold=c.createLinearGradient(0,0,128,0)
 for(const [t,col] of [[0,'#653824'],[.21,'#ffeda5'],[.68,'#daa556'],[1,'#764321']])gold.addColorStop(t,col)
 c.strokeStyle=gold;c.lineWidth=2;c.strokeRect(11,94,106,301)
 for(const y of [14,82,407,466]){
  c.fillStyle='#03000a85';c.fillRect(1,y-7,126,17)
  c.fillStyle=gold
  for(const dy of [-6,1])c.fillRect(2,y+dy,124,4)
 }
 c.restore()
 const paper=c.createLinearGradient(452,0,492,0)
 paper.addColorStop(0,'#835239');paper.addColorStop(.25,'#f7e7be');paper.addColorStop(1,'#bc9159')
 c.fillStyle=paper;c.fillRect(452,14,40,452)
 for(let y=18;y<465;y+=3+random()*4){
  c.fillStyle=random()>.4?'#8c583786':'#fff2c494';c.fillRect(452,y,40,1.8)
 }
 return stamp
}

export function hallFinishes(paint){
 let seed=1471
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 function walnut(c,w,h){
  c.fillStyle='#593128';c.fillRect(0,0,w,h)
  for(let i=0;i<w*5;i++){
   const x=rnd()*w,y=rnd()*h
   c.beginPath();c.moveTo(x,y)
   c.bezierCurveTo(x-2,y+80,x+3,y+120,x,y+370)
   c.strokeStyle=i%2?'#260d0f45':'#d28f531e';c.stroke()
  }
  bevel(c,0,0,w,h,5)
 }
 const coffer=paint(256,256,(c,w,h)=>{
  walnut(c,w,h)
  for(const d of [10,23,32])bevel(c,d,d,w-2*d,h-2*d,4)
  const inset=c.createRadialGradient(128,128,25,128,128,112)
  inset.addColorStop(0,'#342630');inset.addColorStop(1,'#110e17')
  c.fillStyle=inset;c.fillRect(36,36,184,184)
  c.lineWidth=2;c.strokeStyle='#96673b';border(c,w,h,[18,42])
  for(const x of [48,208])for(const y of [48,208])circle(c,x,y,14)
  compass(c,128,128,54,'#94643a','#452d23')
 })
 const caseEnd=paint(192,704,(c,w,h)=>{
  walnut(c,w,h)
  c.fillStyle='#161926';c.fillRect(16,16,w-32,h-32)
  c.lineWidth=2;c.strokeStyle='#bc8a4c';border(c,w,h,[10,20,26])
  c.translate(w/2,h/2)
  for(let j=0;j<2;j++){
   c.rotate(pi)
   c.beginPath();c.moveTo(0,72);c.bezierCurveTo(63,112,5,210,0,290)
   c.bezierCurveTo(-5,210,-63,112,0,72);c.stroke()
   for(const s of [-1,1]){
    c.save();c.scale(s,1)
    c.beginPath();c.moveTo(0,72);c.quadraticCurveTo(62,89,54,18);c.stroke()
    for(let i=0;i<7;i++){
     c.beginPath();c.ellipse(19+14*Math.sin(.55*i),136+21*i,4,16,.52,0,tau)
     c.fillStyle=i%2?'#b68245':'#775131';c.fill()
    }
    c.restore()
   }
   circle(c,0,298,7)
  }
  compass(c,0,0,54,'#dfb568','#543723')
 })
 const upholstery=paint(160,160,(c,w,h)=>{
  const g=c.createRadialGradient(81,55,16,80,80,98)
  g.addColorStop(0,'#914049');g.addColorStop(1,'#360f20')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.strokeStyle='#daac68';c.lineWidth=2;border(c,w,h,[4,10])
  for(let j=0;j<12;j++){
   const p=14+j*12
   for(const [x,y] of [[p,8],[p,152],[8,p],[152,p]]){
    c.fillStyle='#f2c678';c.fillRect(x-1.5,y-1.5,3,3)
   }
  }
  compass(c,80,80,43,'#e2ad66','#712c32')
 })
 const tread=paint(384,72,(c,w,h)=>{
  const pile=c.createLinearGradient(0,0,0,h)
  for(const [t,col] of [[0,'#411329'],[.22,'#782039'],[.86,'#992a3e'],[1,'#5f1729']])pile.addColorStop(t,col)
  c.fillStyle=pile;c.fillRect(0,0,w,h)
  for(const x of [7,14,41,47,w-7,w-14,w-41,w-47]){
   c.fillStyle='#ddaa59';c.fillRect(x,0,2,h)
  }
  for(const x of [28,w-28])for(const y of [18,54]){
   c.save();c.translate(x,y);c.rotate(pi/4);c.fillRect(-7,-7,14,14)
   c.fillStyle='#7c2739';c.fillRect(-4,-4,8,8);c.restore()
  }
  for(let i=0;i<900;i++){
   c.fillStyle=i%2?'#f8d99720':'#22061629'
   c.fillRect(rnd()*w,rnd()*h,3,1)
  }
 })
 const runner=paint(320,832,(c,w,h)=>{
  c.fillStyle='#24182a';c.fillRect(0,0,w,h)
  c.fillStyle='#512336';c.fillRect(8,0,304,h)
  c.fillStyle='#17243c';c.fillRect(40,0,240,h)
  for(const x of [5,12,35,40,48,272,280,285,308,315]){
   c.fillStyle='#c79355';c.fillRect(x,0,2,h)
  }
  for(let i=0;i<26;i++)for(const x of [24,296]){
   c.save();c.translate(x,i*32+16);c.rotate(pi/4)
   c.fillRect(-6,-6,12,12);c.fillStyle='#482133';c.fillRect(-3,-3,6,6);c.restore()
  }
  c.lineWidth=2;c.strokeStyle='#936636'
  for(const y of [208,624]){
   c.save();c.translate(160,y)
   for(let i=0;i<2;i++){
    c.rotate(pi)
    for(const side of [1,-1]){
     c.save();c.scale(side,1)
     c.beginPath();c.moveTo(0,208);c.bezierCurveTo(81,121,100,101,100,0)
     c.bezierCurveTo(100,83,33,60,0,112);c.stroke()
     for(let j=0;j<6;j++){
      c.beginPath();c.ellipse(16+j*11,139-j*11,4,14,.09,0,tau)
      c.fillStyle='#954d3a';c.fill()
     }
     c.restore()
    }
   }
   compass(c,0,0,80,'#c89557','#7a3c33')
   c.restore()
  }
  for(let i=0;i<h;i+=2){
   c.fillStyle=i%8?'#08081227':'#f0d8ad0a';c.fillRect(0,i,w,1)
  }
 })
 return {coffer,caseEnd,upholstery,tread,runner}
}

// Engrave the marble in the original floor texture. The same marks remain
// visible with reflections off and never fight the floor for depth.
export function meridian(c){
 c.save();c.strokeStyle='#dfa85f';c.lineWidth=2
 for(let i=0;i<144;i++){
  c.rotate(tau/144)
  c.fillStyle=i%6?'#ba844b':'#efc780'
  c.fillRect(-1.6,378,3.2,i%6?10:27)
  if(i%6===0)circle(c,0,369,4)
 }
 for(let i=0;i<8;i++){
  c.rotate(pi/4)
  c.beginPath();c.arc(0,0,400,.04,.352);c.stroke()
  c.beginPath();c.arc(0,0,272,.061,.33);c.stroke()
  c.beginPath();c.arc(0,0,283,.069,.321);c.stroke()
  for(const side of [-1,1]){
   c.save();c.rotate(side*pi/8)
   compass(c,0,308,29,'#ddb36c','#7e5438');c.restore()
  }
 }
 c.restore()
}

// A rising sun over two sprays of bay leaves, fitted to the rake of
// the porch. The two edges of each leaf catch different amounts of light.
export function pediment(c,w,h){
 c.translate(w/2,h)
 c.beginPath();c.moveTo(-w/2,0);c.lineTo(0,-h);c.lineTo(w/2,0);c.closePath()
 c.clip();c.fillStyle='#101e36';c.fillRect(-w/2,-h,w,h)
 for(const s of [-1,1]){
  c.save();c.scale(s,1)
  for(const d of [12,19]){
   c.strokeStyle='#b9884a';c.lineWidth=d===12?4:2
   c.beginPath();c.moveTo(0,d-h);c.lineTo(w/2-d*6,-d);c.lineTo(0,-d);c.stroke()
  }
  c.strokeStyle='#dab26f';c.lineWidth=4
  c.beginPath();c.moveTo(89,-43);c.quadraticCurveTo(208,-99,433,-42);c.stroke()
  for(let i=0;i<13;i++){
   const t=i/13,x=102+t*287,y=-48-89*t*(1-t)
   for(const sign of [-1,1]){
    c.save();c.translate(x,y);c.rotate(sign*.65-.22+.45*t)
    c.scale(1-t*.35,(1-t*.54)*sign)
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(18,-18,56,-4)
    c.quadraticCurveTo(23,14,0,0)
    c.fillStyle=i%2?'#bc8e49':'#916131';c.fill()
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(18,-18,56,-4)
    c.fillStyle='#ffdb8f';c.fill();c.restore()
   }
  }
  c.restore()
 }
 compass(c,0,-96,78,'#ffda8b','#925c2c')
}

// A single static enamel dial, seen from both the garden and the gallery.
export function clockDial(c,w,h){
 c.translate(w/2,h/2)
 const blue=c.createRadialGradient(0,-45,0,0,0,256)
 blue.addColorStop(0,'#163760');blue.addColorStop(.65,'#09152b');blue.addColorStop(1,'#142945')
 c.fillStyle=blue;c.fillRect(-w/2,-h/2,w,h)
 c.strokeStyle='#c08b48';c.lineWidth=3
 for(const r of [148,156,216,247,253])circle(c,0,0,r)
 c.save();c.strokeStyle='#325477';c.lineWidth=2
 for(let i=0;i<12;i++){
  c.rotate(pi/6)
  c.beginPath();c.ellipse(0,83,18,60,0,0,tau);c.stroke()
 }
 c.restore()
 c.font='bold 41px Georgia, serif';c.textAlign='center';c.textBaseline='middle'
 const numerals=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
 for(let i=0;i<60;i++){
  const a=i*tau/60
  c.save();c.rotate(a)
  c.fillStyle=i%5?'#d6aa65':'#fff1b1'
  if(i%5)c.fillRect(-1.8,-242,3.6,11)
  else c.fillRect(-5,-243,10,23)
  c.restore()
  if(i%5===0){
   c.fillStyle='#ffe5a1'
   c.fillText(numerals[i/5],186*Math.sin(a),-186*Math.cos(a)+2,76)
  }
 }
}

// Brass wheels flank the clock. The star trails fit between the timber
// braces on the two outer panels, leaving the dial clear at the centre.
function clockGable(c,gold,star){
 function wheel(x,y,r,teeth){
  c.save();c.translate(x,y);c.scale(r/60,r/60)
  c.lineWidth=3;c.strokeStyle='#e6ba70'
  const metal=c.createLinearGradient(0,-60,0,60)
  metal.addColorStop(0,'#fff0ae');metal.addColorStop(.45,'#cb9347');metal.addColorStop(1,'#996033')
  c.fillStyle=metal
  for(let i=0;i<teeth;i++){
   c.rotate(tau/teeth)
   c.fillRect(-4,-60,8,12)
  }
  for(let i=0;i<8;i++){
   c.rotate(pi/4)
   c.fillRect(-3.5,9,7,36)
  }
  c.strokeStyle=metal;c.lineWidth=10;circle(c,0,0,46)
  c.lineWidth=2;c.strokeStyle='#ffe1a0'
  for(const d of [51,40,14,9])circle(c,0,0,d)
  c.fillRect(-4,-4,8,8);c.restore()
 }
 c.fillStyle='#09172e';c.beginPath();c.arc(0,152,114,0,tau);c.fill()
 c.strokeStyle=gold;c.lineWidth=3
 for(const r of [103,114,120])circle(c,0,152,r)
 c.beginPath();c.moveTo(0,272);c.lineTo(0,307);c.stroke()
 star(0,292,17)
 for(const s of [-1,1]){
  c.save();c.scale(s,1)
  for(const i of [0,9]){
   c.beginPath();c.moveTo(50,297+i);c.quadraticCurveTo(215,318+i,259,213+i);c.stroke()
   c.beginPath();c.moveTo(307,289+i);c.bezierCurveTo(386,303+i,458,232+i,593,294+i);c.stroke()
  }
  wheel(179,204,59,24);wheel(119,262,31,12)
  star(250,175,17);star(231,279,14)
  for(const x of [268,292]){
   c.beginPath();c.moveTo(x,158+x*.06);c.lineTo(x,307);c.stroke()
  }
  compass(c,348,218,34,'#ebc984','#956139')
  star(406,224,12);star(486,272,18);star(542,287,9)
  c.restore()
 }
}

// Both ends of the lunar ceiling share a star field and fitted borders.
export function libraryGable(c,w,h,slope,clock=false){
 c.translate(w/2,0)
 const blue=c.createRadialGradient(0,175,10,0,235,w*.48)
 blue.addColorStop(0,'#264d78');blue.addColorStop(.38,'#122f56');blue.addColorStop(1,'#071328')
 c.fillStyle=blue;c.fillRect(-w/2,0,w,h)
 const gold=c.createLinearGradient(0,50,0,h)
 for(const [t,col] of [[0,'#ad773a'],[.46,'#ffe4a1'],[.81,'#dda95d'],[1,'#97612e']])gold.addColorStop(t,col)
 let seed=148
 const rnd=()=> (seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<1300;i++){
  const x=(rnd()-.5)*w,y=rnd()*h
  if(y<50+Math.abs(x)*slope||y>h-32)continue
  c.fillStyle=i%6?'#b6dcff75':'#ffdc91'
  const r=1+2*rnd()**5;c.fillRect(x,y,r,r)
 }
 function star(x,y,r){
  c.save();c.translate(x,y)
  for(let i=0;i<8;i++){
   const len=i%2?r*.53:r
   c.rotate(pi/4)
   for(const s of [-1,1]){
    c.beginPath();c.moveTo(0,-len);c.lineTo(s*r*.13,-r*.13);c.lineTo(0,0)
    c.fillStyle=s===1?'#ffecae':'#c58a40';c.fill()
   }
  }
  c.restore()
 }
 c.strokeStyle=gold
 for(const d of [12,23]){
  const apex=22+d,span=(h-d-apex)/slope
  c.lineWidth=d===12?5:2
  c.beginPath();c.moveTo(-span,h-d);c.lineTo(0,apex);c.lineTo(span,h-d);c.closePath();c.stroke()
 }
 if(clock)return clockGable(c,gold,star)
 // A compass star rising out of the book.
 c.save();c.translate(0,148);c.lineWidth=2
 for(const r of [37,67,77])circle(c,0,0,r)
 c.fillStyle=gold
 for(let j=0;j<48;j++){
  c.rotate(tau/48)
  c.fillRect(-1.5,70,3,5)
  if(j%6)c.fillRect(-1,44,2,j%3?9:18)
 }
 c.restore();star(0,148,62)
 for(const s of [-1,1]){
  c.save();c.scale(s,1)
  // Trails, a ringed planet and smaller stars on each side.
  c.strokeStyle=gold;c.lineWidth=2.5
  for(const y of [281,295]){
   c.beginPath();c.moveTo(162,y);c.bezierCurveTo(248,139,385,240,564,290);c.stroke()
  }
  c.beginPath();c.moveTo(159,253);c.quadraticCurveTo(345,338,464,270);c.stroke()
  for(const [x,y,r] of [[145,159,26],[205,186,10],[353,265,18],[407,227,11],[518,284,8]])star(x,y,r)
  c.save();c.translate(283,211);c.rotate(-.32)
  c.beginPath();c.ellipse(0,0,60,12,0,0,tau);c.stroke()
  const planet=c.createLinearGradient(-8,-28,12,28)
  planet.addColorStop(0,'#ffe5ac');planet.addColorStop(.33,'#c69450');planet.addColorStop(1,'#382b32')
  c.fillStyle=planet;c.beginPath();c.arc(0,0,28,0,tau);c.fill();c.stroke()
  c.beginPath();c.ellipse(0,0,60,12,0,0,pi);c.lineWidth=4;c.stroke();c.restore()
  // Curved leaves, gilt edges and ruled lines, mirrored at the spine.
  c.lineJoin='round';c.lineWidth=4
  c.beginPath();c.moveTo(0,215);c.lineTo(148,185);c.lineTo(148,281)
  c.quadraticCurveTo(63,264,0,303);c.fillStyle='#381f27';c.fill();c.stroke()
  for(const d of [16,8,0]){
   c.beginPath();c.moveTo(0,215+d);c.quadraticCurveTo(51,162+d,125+d,174+d)
   c.lineTo(125+d,252+d);c.quadraticCurveTo(51,240+d,0,286+d);c.closePath()
   c.fillStyle=d?'#624026':'#ebbd74';c.fill();c.stroke()
  }
  c.strokeStyle='#734724';c.lineWidth=3
  for(const y of [219,231,243,255]){
   c.beginPath();c.moveTo(14,y);c.quadraticCurveTo(55,y-36,112,y-32);c.stroke()
  }
  c.restore()
 }
}

export function porchFloor(c,w,h){
 c.fillStyle='#c5b698';c.fillRect(0,0,w,h)
 for(let x=0;x<w;x+=64)for(let y=0;y<h;y+=64){
  bevel(c,x,y,64,64,1.2)
  c.fillStyle='#4b4d56';c.fillRect(x-3,y-3,6,6)
 }
 c.fillStyle='#233047';c.fillRect(w/2-100,0,200,h)
 for(const s of [-1,1])for(const offset of [79,89,94]){
  c.fillStyle='#c49452';c.fillRect(w/2+offset*s,0,2,h)
 }
 compass(c,w/2,h/2,71,'#d0aa69','#745135')
}
