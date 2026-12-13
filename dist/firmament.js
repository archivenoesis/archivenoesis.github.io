import * as T from './vendor/three.module.min.js'

const pi=Math.PI,tau=2*pi

// Keep the sky independent of the seeds used to build the island and hall.
function random(seed){
 return ()=>((seed=seed*16807%2147483647)/2147483647)
}

// Smooth lattice noise, periodic in longitude. All of the fine structure
// is painted once, so looking around costs a single extra texture sample.
function field(rnd){
 const cells=Float32Array.from({length:256*256},()=>rnd()*2-1)
 return (u,v,period)=>{
  const x=u*period,y=v*period,i=Math.floor(x),j=Math.floor(y)
  const a=x-i,b=y-j,s=a*a*(3-2*a),t=b*b*(3-2*b)
  const l=i&(period-1)&255,r=(i+1)&(period-1)&255
  const top=(j&255)*256,bottom=((j+1)&255)*256
  return (cells[top+l]*(1-s)+cells[top+r]*s)*(1-t)+(cells[bottom+l]*(1-s)+cells[bottom+r]*s)*t
 }
}

function halo(c,x,y,r,color){
 const glow=c.createRadialGradient(x,y,0,x,y,r)
 glow.addColorStop(0,color+'f0');glow.addColorStop(.13,color+'74')
 glow.addColorStop(.4,color+'25');glow.addColorStop(1,color+'00')
 c.fillStyle=glow;c.fillRect(x-r,y-r,2*r,2*r)
}

const ridge=u=>.53*Math.cos(u*tau)+.11*Math.sin(u*tau)

export function nightSky(paint){
 const rnd=random(419),noise=field(rnd)
 // The top seven twelfths of the sky sphere include a margin below the
 // horizon. Draw a tilted great circle with an irregular dark rift.
 const unit=innerWidth<700?56:80
 const map=paint(24*unit,7*unit,(c,W,H)=>{
  const image=c.createImageData(W,H)
  const slopes=Float64Array.from({length:W},(_,x)=>ridge((x+.5)/W))
  const cores=Float64Array.from({length:W},(_,x)=>Math.pow(.5+.5*Math.cos(((x+.5)/W-.816)*tau),26))
  for(let y=0;y<H;y++){
   const v=(y+.5)/W,lat=pi/2-tau*v,sin=Math.sin(lat),cos=Math.cos(lat)
   for(let x=0;x<W;x++){
    const i=(y*W+x)*4,distance=sin-slopes[x]*cos
    image.data[i+3]=255
    if(Math.abs(distance)>.54)continue
    const u=(x+.5)/W,core=cores[x]
    const n8=noise(u,v,8),n16=noise(u,v,16),n32=noise(u,v,32),n64=noise(u,v,64)
    const warp=n16*.024+n64*.011
    const d=distance+warp
    const cloud=n32*.52+n64*.34+noise(u,v,128)*.23+
     noise(u,v,256)*.17+noise(u,v,512)*.13+noise(u,v,1024)*.1
    const breadth=.105+.037*core+n8*.027
    const veil=Math.exp(-d*d/.053)
    const mass=Math.exp(-(d*d)/(breadth*breadth))
    const seam=d+warp*1.5+cloud*.016-.008
    const dust=Math.exp(-seam*seam/.00068)*(.74+.2*n32)
    const wisps=Math.max(0,.73+cloud*.95+n8*.22)**2
    const light=(veil*13+mass*(24+core*69)*wisps)*(1-dust)
    const hot=core*mass*wisps*(1-dust)*52
    const blue=.5+.5*n16
    image.data[i]=light*(.38+.47*blue)+hot
    image.data[i+1]=light*(.62+.48*(1-blue))+hot*.64
    image.data[i+2]=light*(1.29+.24*blue)+hot*.24
   }
  }
  c.putImageData(image,0,0)
 })
 map.colorSpace=T.NoColorSpace
 map.wrapS=T.RepeatWrapping
 return map
}

// Individual bright stars stay circular even at the edge of a wide lens.
// Distribute them by solid angle, with many more faint stars than bright.
export function fixedStars(own,sphere,renderer){
 const rnd=random(7210),positions=[],magnitudes=[]
 for(let i=0;i<28000;i++){
  const dense=i>=9000,u=rnd()
  const y=dense?Math.sin(Math.atan(ridge(u))+(rnd()+rnd()+rnd()-1.5)*.19):rnd()*1.12-.12
  if(y<-.12)continue
  const a=u*tau,r=Math.sqrt(1-y*y)
  positions.push(-r*Math.cos(a),y,r*Math.sin(a))
  magnitudes.push(dense?rnd()**3*.44:rnd()**6,rnd())
 }
 const geo=own(new T.BufferGeometry())
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('star',new T.Float32BufferAttribute(magnitudes,2))
 const {source,day,disc}=sphere.material.uniforms
 const scale={value:1}
 const mat=own(new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{source,day,disc,scale},
  vertexShader:`
   attribute vec2 star;
   uniform float scale,day;
   uniform vec3 source;
   varying vec3 light;
   varying float size,power;
   void main(){
    power=star.x;
    float facing=dot(position,source);
    float clearSky=smoothstep(-.12,.12,position.y)*(1.-smoothstep(.01,.46,day));
    float visibility=clearSky*(1.-.80*exp(6.*(facing-1.)));
    vec3 tint=mix(vec3(.54,.73,1.),vec3(1.,.98,.91),smoothstep(.16,.76,star.y));
    tint=mix(tint,vec3(1.,.68,.43),smoothstep(.86,1.,star.y));
    light=tint*(.22+1.05*power)*visibility;
    size=3.+power*power*11.;
    gl_PointSize=size*scale;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position*194.,1.);
   }`,
  fragmentShader:`
   uniform vec3 disc;
   varying vec3 light;
   varying float size,power;
   void main(){
    if(disc.z>0.&&distance(gl_FragCoord.xy,disc.xy)<disc.z)discard;
    float d=length(gl_PointCoord-.5)*size;
    float core=exp(-d*d/(.32+.74*power));
    float bloom=.36*power*power*exp(-d*.63);
    gl_FragColor=vec4(light*(core+bloom),1.);
   }`
 }))
 const points=new T.Points(geo,mat)
 points.renderOrder=-3;points.frustumCulled=false
 sphere.add(points)
 return ()=>{
  points.visible=day.value<.46
  scale.value=renderer.getPixelRatio()*T.MathUtils.clamp(innerHeight/740,.9,1.38)
 }
}

// Irregular basalt plains, scattered impacts and pale ejecta rays. The
// disc is small on screen so keep the largest lunar markings distinct.
export function lunarSurface(paint){
 const rnd=random(605),noise=field(rnd)
 const map=paint(128,128,(c,w,h)=>{
  const image=c.createImageData(w,h)
  const plains=[[-.52,-.26,.41,.44],[-.31,-.45,.33,.27],[-.48,.22,.23,.25],
   [-.02,-.22,.19,.16],[.23,-.33,.19,.19],[.41,-.09,.2,.18],[.72,-.23,.13,.13],[.55,.21,.18,.16]]
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=x/w,v=y/h,i=(y*w+x)*4
   const a=2*u-1+noise(u,v,8)*.087,b=2*v-1+noise(v,u,16)*.05
   let d=2
   for(const [cx,cy,rx,ry] of plains)d=Math.min(d,((a-cx)/rx)**2+((b-cy)/ry)**2)
   const sea=T.MathUtils.smoothstep(d+.38*noise(u,v,32),.48,1.35)
   const tone=153+sea*80+noise(u,v,16)*20+noise(u,v,64)*17+rnd()*22
   image.data[i]=image.data[i+1]=image.data[i+2]=tone
   image.data[i+3]=255
  }
  c.putImageData(image,0,0)
  c.scale(w/192,h/192)
  for(let j=0;j<500;j++){
   const x=rnd()*192,y=rnd()*192,r=.4+3.4*rnd()**6
   c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle='#4b53603d';c.fill()
   c.beginPath();c.arc(x,y,r,0,pi);c.strokeStyle='#ffffff8c';c.stroke()
  }
  for(let i=0;i<32;i++){
   const a=rnd()*tau,r=18+rnd()*64
   c.beginPath();c.moveTo(78,148);c.lineTo(78+r*Math.cos(a),148+r*Math.sin(a))
   c.strokeStyle='#ffffff70';c.stroke()
  }
  halo(c,78,148,10,'#ffffff')
 })
 map.colorSpace=T.NoColorSpace
 return map
}

// The dome and the turning atlas use the same constellations.
const figures=[
 [[-174,-88],[-110,-8],[-45,27],[43,15],[88,88],[176,37],[127,-57],[43,15]],
 [[-176,42],[-104,-74],[-22,19],[94,-48],[164,72]],
 [[-144,-86],[-22,-18],[8,0],[35,14],[111,116],null,[-22,-18],[108,-112],null,[35,14],[-84,111]],
 [[-137,76],[-77,44],[19,7],[154,-96],null,[-64,-114],[19,7],[79,77],[103,122]],
 [[-156,-63],[-68,17],[-20,92],[108,51],[59,-30],[-68,17]],
 [[-167,-41],[-105,55],[-32,90],[37,79],[109,20],[147,-79]]
]

// The equatorial scale is broken into 24 hours. The figures lie on
// either side of the ecliptic, clear of the pinched areas near the poles.
export function globeSurface(paint,stars){
 const rnd=random(1665)
 const map=paint(768,384,(c,w,h)=>{
  const enamel=c.createLinearGradient(0,0,0,h)
  for(const [t,col] of [[0,'#bcffff'],[.2,'#2c86b6'],[.53,'#123b7b'],[.8,'#1f719c'],[1,'#acf7ff']])enamel.addColorStop(t,col)
  c.fillStyle=enamel;c.fillRect(0,0,w,h)
  c.save();c.globalCompositeOperation='screen'
  c.drawImage(stars.image,0,0,w,h*.66)
  c.translate(0,h);c.scale(1,-1);c.drawImage(stars.image,0,0,w,h*.66);c.restore()
  for(let i=0;i<1900;i++){
   c.fillStyle=i%7?'#acdeff7c':'#ffffe4'
   c.fillRect(rnd()*w,rnd()*h,1,1)
  }
  c.fillStyle='#89cdf78a'
  for(let x=0;x<w;x+=32)c.fillRect(x,0,1,h)
  for(let y=32;y<h;y+=32)c.fillRect(0,y,w,1)
  for(let i=0;i<12;i++){
   c.save()
   c.translate(64+(i%6)*128,i<6?113:271)
   const points=figures[(i+(i<6?0:3))%6]
   let start=true
   c.beginPath()
   for(const p of points){
    if(!p){start=true;continue}
    if(start)c.moveTo(p[0]*.29,p[1]*.28)
    else c.lineTo(p[0]*.29,p[1]*.28)
    start=false
   }
   c.strokeStyle='#ffe297';c.lineWidth=1.6;c.stroke()
   for(const p of points)if(p){
    const x=p[0]*.29,y=p[1]*.28,r=1.8+rnd()*2
    halo(c,x,y,r*4,'#7adfff')
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle='#fff5cd';c.fill()
   }
   c.restore()
  }
  for(const offset of [-4,4]){
   c.beginPath()
   for(let x=0;x<=w;x+=2)c.lineTo(x,h/2+offset+45*Math.sin(tau*x/w))
   c.strokeStyle='#f6c375';c.lineWidth=1.4;c.stroke()
  }
  for(const y of [31,187,197,353]){c.fillStyle='#ffdc83';c.fillRect(0,y,w,1.6)}
  for(let j=0;j<192;j++)c.fillRect(j*4,187,1.4,j%8?3:10)
 })
 map.wrapS=T.RepeatWrapping
 return map
}

// A plan projection puts the sun directly beneath the rooftop lantern.
// The eight sectors align with the copper seams on the other side.
export function domeChart(paint,stars){
 const rnd=random(9037)
 const size=innerWidth<700?1280:1664
 return paint(size,size,(c,w,h)=>{
  c.translate(w/2,h/2);c.scale(w/2000,h/2000)
  const gold='#f1c06f',pale='#ffeeaf',brass='#ad763e'
  function disk(x,y,r,color){
   c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill()
  }
  function ring(r,color,width=1.5){
   c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  function jewel(x,y,size){
   halo(c,x,y,size*5,'#77ccff')
   c.fillStyle='#fff6ca'
   c.beginPath();c.moveTo(x,y-size*2);c.lineTo(x+size*.55,y)
   c.lineTo(x,y+size*2);c.lineTo(x-size*.55,y);c.fill()
   disk(x,y,size*.62,'#fffffb')
  }
  const blue=c.createLinearGradient(-1060,0,1060,0)
  for(const [k,v] of [[0,'#04091a'],[.18,'#0a1932'],[.36,'#0b3354'],[.5,'#091a35'],[.64,'#162955'],[.82,'#091a34'],[1,'#04091a']])blue.addColorStop(k,v)
  c.fillStyle=blue;c.fillRect(-1000,-1000,2000,2000)
  // The painted glass carries the same star clouds as the exterior sky.
  c.save();c.globalCompositeOperation='screen'
  c.rotate(-.32);c.globalAlpha=.77
  const {width:sw,height:sh}=stars.image
  c.drawImage(stars.image,sw*.576,sh*.287,sw*.397,sh*.687,-1450,-1340,2900,2680)
  c.restore()
  for(let j=0;j<18500;j++){
   c.fillStyle=j%5?'#85bffb46':'#ffeaa785'
   c.fillRect(rnd()*2230-1115,rnd()*1900-950,.5+rnd()*2,1.4)
  }
  for(let i=0;i<460;i++)jewel(rnd()*1770-885,rnd()*1840-920,1+rnd()**4*2.8)
  // The deep-set springing and concentric rings frame the radial glass.
  const shade=c.createRadialGradient(0,0,800,0,0,1000)
  shade.addColorStop(0,'#01072200');shade.addColorStop(1,'#01091dea')
  disk(0,0,1000,shade)
  for(const r of [337,350,880,915,942,977])ring(r,gold,r===915?5:2)
  c.save()
  for(let i=0;i<240;i++){
   c.rotate(tau/240)
   c.fillStyle=i%5?brass:pale
   c.fillRect(-1.5,883,3,i%5?13:26)
   if(i%10===0)jewel(0,950,9)
  }
  c.restore()
  for(let j=0;j<8;j++){
   c.save();c.rotate((j+.5)*pi/4)
   const band=c.createLinearGradient(-44,0,44,0)
   band.addColorStop(0,'#030b2000');band.addColorStop(.5,'#00091ee8');band.addColorStop(1,'#030b2000')
   c.fillStyle=band;c.fillRect(-44,336,88,660)
   c.fillStyle=gold
   for(const x of [-16,16])c.fillRect(x,349,2,529)
   for(const r of [409,793])jewel(0,r,9)
   c.restore()
  }
  // Each side panel has a different constellation picked out in gold leaf.
  c.save();c.scale(1.57,1.57);roundel(0);c.restore()
  let index=0
  for(let j=0;j<8;j++){
   c.save()
   c.rotate(j*pi/4);c.translate(0,-610)
   if(j===0||j===4){
    if(j===4)c.rotate(pi)
    roundel(j===0?-1:1)
   }else{
    const glass=c.createRadialGradient(0,0,0,0,0,186)
    glass.addColorStop(0,'#1b73b350');glass.addColorStop(.75,'#10549b25');glass.addColorStop(1,'#03081ead')
    disk(0,0,186,glass)
    ring(192,'#eab563a8',1.8)
    ring(185,'#8fcdfc76');ring(163,'#9dc6ff55')
    c.strokeStyle='#c9deff55'
    for(let k=1;k<4;k++){
     c.beginPath();c.ellipse(0,0,k*42,184,0,0,tau);c.stroke()
    }
    const points=figures[index++]
    let start=true
    c.beginPath()
    for(const point of points){
     if(!point){start=true;continue}
     if(start)c.moveTo(...point);else c.lineTo(...point)
     start=false
    }
    c.strokeStyle='#ffdd8c';c.lineWidth=2.1;c.stroke()
    for(const point of points)if(point)jewel(...point,5+rnd()*5)
   }
   c.restore()
  }
  function roundel(bay){
   // Architectural gilding and hand-divided scales surround the glass.
   if(bay!==0)for(let i=0;i<4;i++){
    c.rotate(pi/2)
    c.beginPath();c.moveTo(74,191);c.bezierCurveTo(141,185,185,141,191,74)
    c.lineTo(195,195);c.closePath()
    c.strokeStyle='#dba851be';c.lineWidth=2;c.stroke()
    c.save();c.translate(166,166)
    ring(17,brass,3);ring(12,gold);jewel(0,0,5)
    c.restore()
   }
   halo(c,0,0,358,'#3387dd')
   disk(0,0,203,'#071324')
   disk(0,0,186,'#17294a')
   const pane=c.createRadialGradient(0,0,8,0,0,164)
   pane.addColorStop(0,'#66cfff');pane.addColorStop(.48,'#1766a6');pane.addColorStop(1,'#081e47')
   disk(0,0,161,pane)
   for(const [r,color,width] of [[200,brass,4],[193,pale,2],[185,gold,3],[164,brass,5],[157,pale,2],[124,gold,2],[116,brass,2]]){
    ring(r,color,width)
   }
   for(let i=0;i<120;i++){
    c.rotate(tau/120)
    c.fillStyle=i%5?brass:pale
    c.fillRect(-1,-182,2,i%5?7:14)
    if(i%10)continue
    jewel(0,-140,7)
    c.beginPath();c.moveTo(0,-62)
    c.bezierCurveTo(-57,-95,-37,-138,0,-156)
    c.bezierCurveTo(37,-138,57,-95,0,-62)
    c.lineWidth=1.7;c.strokeStyle=gold;c.stroke()
   }
   if(bay===-1){
    halo(c,0,0,135,'#daf4ff')
    for(let j=0;j<8;j++){
     c.rotate(pi/4)
     c.beginPath();c.moveTo(-19,-19);c.lineTo(0,j%2?-148:-91);c.lineTo(19,-19)
     c.fillStyle=pale;c.fill()
     c.fillStyle='#bd8046'
     c.beginPath();c.moveTo(0,-6);c.lineTo(0,j%2?-148:-91);c.lineTo(19,-19);c.fill()
    }
    disk(0,0,25,gold);disk(0,0,18,'#fffff3')
   }else if(bay===0){
    for(let j=0;j<48;j++){
     c.rotate(tau/48)
     c.beginPath();c.moveTo(-5,-48);c.lineTo(0,j%2?-113:-80);c.lineTo(5,-48)
     c.fillStyle=j%2?pale:gold;c.fill()
    }
    halo(c,0,0,153,'#ffa734')
    disk(0,0,44,brass);disk(0,0,40,'#ffca65');disk(0,0,32,'#fffbd9')
   }else{
    halo(c,0,0,127,'#bde2ff')
    c.beginPath();c.arc(0,0,83,-1.1,1.1,true)
    c.arc(45,0,74.2,1.67,tau-1.67)
    const pearl=c.createLinearGradient(-63,-64,48,42)
    pearl.addColorStop(0,'#fffad3');pearl.addColorStop(.56,'#fff2c3');pearl.addColorStop(1,'#b1884b')
    c.fillStyle=pearl;c.fill()
    jewel(54,-7,16);jewel(24,30,6)
   }
  }
 })
}
