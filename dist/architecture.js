import * as T from './vendor/three.module.min.js'

const pi=Math.PI, navy=0x101928, gold=0xc69554, wood=0x573831, dark=0x281e22, ivory=0x888083
const tau=2*pi
export const bays=[[-6.45,0,pi/2],[6.45,0,-pi/2],[4,-8.9,0],[-4,-8.9,0],
 [-6.45,-5,pi/2],[6.45,-5,-pi/2],[-6.45,5,pi/2],[6.45,5,-pi/2]]

export const savedBay=[-4.04,8.58,pi]
const perTier=9
export const caseSize=perTier*3
export function bookPosition(i,count){
 const tier=Math.floor(i/perTier),size=Math.min(perTier,count-tier*perTier)
 return {x:(i%perTier-(size-1)/2)*.227,y:[1.475,2.34,.61][tier]-(i%3)*.012}
}

export function architecture(scene){
 const resources=new Set(), own=x=>(resources.add(x),x)
 const cube=own(new T.BoxGeometry()), column=own(new T.CylinderGeometry(.48,.5,1,24))
 const ball=own(new T.SphereGeometry(.5,20,14)), rock=own(new T.IcosahedronGeometry(.55))
 const band=own(new T.TorusGeometry(1,.012,8,72))
 const matte=own(new T.MeshLambertMaterial()), brass=own(new T.MeshPhongMaterial({specular:0xb49162,shininess:52}))
 const luminous=own(new T.MeshBasicMaterial())
 const batches=new Map(), tmp=new T.Object3D()
 function shape(geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const mat=color===0xffe6ab?luminous:color===gold?brass:matte
  const key=geo.id+'-'+mat.id
  if(!batches.has(key))batches.set(key,{geo,mat,items:[]})
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix()
  batches.get(key).items.push([tmp.matrix.clone(),new T.Color(color)])
 }
 function flush(parent){
  for(const {geo,mat,items} of batches.values()){
   const m=own(new T.InstancedMesh(geo,mat,items.length))
   items.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color)})
   parent.add(m)
  }
  batches.clear()
 }
 const box=(...a)=>shape(cube,...a), cyl=(...a)=>shape(column,...a)
 let seed=241
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 function paint(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const map=own(new T.CanvasTexture(c))
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
 }
 const plane=own(new T.PlaneGeometry())
 function print(parent,map,w,h,x,y,z,ry=0,rx=0,lit=false){
  const mat=own(lit?new T.MeshLambertMaterial({map}):new T.MeshBasicMaterial({map}))
  const m=new T.Mesh(plane,mat)
  m.position.set(x,y,z);m.scale.set(w,h,1);m.rotation.set(rx,ry,0,'YXZ');parent.add(m)
  return m
 }
 function letter(c,text,x,y,size,width,color='#ffe3a0'){
  c.fillStyle=color;c.font='bold '+size+'px Georgia';c.textAlign='center';c.textBaseline='middle'
  c.fillText(text,x,y,width)
 }
 const sun=new T.DirectionalLight(0xffdbac,1.36)
 sun.position.set(-7,10,5)
 const ambient=new T.HemisphereLight(0xb2cfff,0xad8375,.92)
 scene.add(sun,ambient)
 const outside=new T.Group(), room=new T.Group()
 scene.add(outside,room)
 const sky=paint(2048,1024,c=>{
  const g=c.createLinearGradient(0,0,0,1024)
  ;['#111729','#495678','#e6b287','#364472','#080d22'].forEach((s,i)=>g.addColorStop([0,.39,.48,.57,1][i],s))
  c.fillStyle=g;c.fillRect(0,0,2048,1024)
  for(let i=0;i<5000;i++){
   c.fillStyle=i%6?"#bedafa77":"#fff5cd";const size=.35+rand()**6*1.28
   c.fillRect(rand()*2048,rand()*492,size,size)
  }
 })
 scene.add(new T.Mesh(own(new T.SphereGeometry(150,48,32)),own(new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false}))))
 scene.fog=new T.FogExp2(0x63657d,.011)
 const clouds=new T.Group()
 const vapor=paint(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#fffdf6');g.addColorStop(.58,'#fffcf3ba');g.addColorStop(1,'#f7fbff00')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const vaporMat=own(new T.SpriteMaterial({map:vapor,depthWrite:false,opacity:.32}))
 // Shape cloud banks at several scales, then light the upper edges at sunset.
 const bank=paint(512,192,(c,w,h)=>{
  const field=new Float32Array(w*h)
  for(let i=0;i<field.length;i++)field[i]=rand()
  function sample(x,y){
   const ix=Math.floor(x),iy=Math.floor(y)
   const a=T.MathUtils.smoothstep(x-ix,0,1),b=T.MathUtils.smoothstep(y-iy,0,1)
   const row=j=>T.MathUtils.lerp(field[(j%h)*w+ix%w],field[(j%h)*w+(ix+1)%w],a)
   return T.MathUtils.lerp(row(iy),row(iy+1),b)
  }
  const image=c.createImageData(w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=x/w,v=y/h,k=4*(y*w+x)
   let cloud=0
   for(let j=1;j<=32;j*=2)cloud+=sample(x*j/66,y*j/57)/j
   const density=1-Math.hypot(2*u-1,2*v-1)+(cloud-1)*.66
   const rim=T.MathUtils.clamp(.96-v*1.26+cloud*.27-density*.24,0,1)
   image.data.set([90+164*rim,110+115*rim,154+52*rim,255*T.MathUtils.smoothstep(density,.04,.56)*T.MathUtils.smoothstep(Math.min(u,v,1-u,1-v),0,.16)],k)
  }
  c.putImageData(image,0,0)
 })
 const bankMat=own(new T.SpriteMaterial({map:bank,depthWrite:false,opacity:.76}))
 for(let i=0;i<72;i++){
  const a=tau*i/72,r=30+rand()*50
  const puff=new T.Sprite(bankMat)
  puff.position.set(r*Math.cos(a),-13+rand()*8,r*Math.sin(a))
  puff.scale.set(19+rand()*30,5+rand()*10,1);clouds.add(puff)
 }
 const crescent=paint(512,512,c=>{
  const halo=c.createRadialGradient(256,256,40,256,256,256)
  halo.addColorStop(0,'#fff3d65c');halo.addColorStop(.42,'#fbeeb920');halo.addColorStop(1,'#ebdfbc00')
  c.fillStyle=halo;c.fillRect(0,0,512,512)
  c.fillStyle='#fff5d4';c.beginPath()
  c.arc(256,256,82,.25*pi,1.5*pi)
  c.arc(299,238,77.3,4.12,1.376,true);c.fill()
 })
 const moonrise=new T.Sprite(own(new T.SpriteMaterial({map:crescent,fog:false,depthWrite:false})))
 moonrise.position.set(-42,26,-35);moonrise.scale.setScalar(27);outside.add(moonrise)
 // Give the landscape a stable seed independent of cloud and star detail.
 seed=144334454
 outside.add(clouds)
 // A small celestial mobile above the island echoes the engraved frontispiece.
 const orbit=new T.Group()
 orbit.position.set(0,7,0);orbit.scale.setScalar(1.35);orbit.rotation.z=.17
 outside.add(orbit)
 const path=own(new T.TorusGeometry(1,.0022,5,144))
 for(const r of [17,20]){
  shape(path,0x5874a6,0,0,0,r,r*.31,r,.87,0,0)
 }
 for(const [r,a,size] of [[17,2.7,1.15],[20,.45,2.25],[20,3.45,.67],[17,-.66,.48]]){
  const x=r*Math.cos(a),y=r*.31*Math.sin(a)
  shape(ball,0x788ec2,x,y*Math.cos(.87),y*Math.sin(.87),size,size,size)
  if(size>1)shape(band,gold,x,y*Math.cos(.87),y*Math.sin(.87),size*.8,size*.8,size*.8,1.25,.1,.3)
 }
 flush(orbit)
 const stone=0xc2bdad,blue=0x283549
 function pillar(x,z,height,tint){
  cyl(tint,x,height/2,z,.73,height,.73)
  for(const y of [.13,.36,height-.36,height-.13]){
   cyl(y===.36||y===height-.36?gold:tint,x,y,z,1,.16,1)
  }
  for(const y of [.09,height-.09])box(tint,x,y,z,1.1,.18,1.1)
  for(let i=0;i<12;i++)cyl(tint,x+.35*Math.sin(i*pi/6),height/2,z+.35*Math.cos(i*pi/6),.075,height-.9,.075)
 }
 box(blue,0,-.68,1,21,1.15,25)
 box(stone,0,-.1,1,21.5,.22,25.5)
 for(let i=0;i<24;i++){
  const y=-.175*i-.12,z=13.8+i*.36
  box(stone,0,y,z,5+i*.055,.24,.4)
  box(blue,0,y-.59,z,5+i*.055,1,.38)
 }
 const doors=[]
 for(const s of [-1,1]){
  const hinge=new T.Group()
  hinge.position.set(s*1.82,0,9.86);scene.add(hinge);doors.push(hinge)
  const slab=new T.Mesh(cube,own(new T.MeshPhongMaterial({color:0x422922})))
  slab.position.set(-s*.91,2.8,0);slab.scale.set(1.82,5.6,.16);hinge.add(slab)
  const gilding=own(new T.MeshPhongMaterial({color:gold}))
  for(const y of [.32,2.8,5.25]){
   const rail=new T.Mesh(cube,gilding)
   rail.position.set(-s*.91,y,.105);rail.scale.set(1.64,.063,.045);hinge.add(rail)
  }
  for(const x of [.12,1.7]){
   const rail=new T.Mesh(cube,gilding)
   rail.position.set(-s*x,2.8,.105);rail.scale.set(.054,5.35,.045);hinge.add(rail)
  }
  for(let i=0;i<24;i++){
   const x=s*(2.76+.027*i),z=13.8+i*.36
   box(blue,x,-.175*i-.3,z,.52,1.51,.38)
   box(stone,x,-.175*i+.5,z,.6,.18,.4)
  }
  for(let i=0;i<6;i++){
   const x=s*(8.5+rand()),z=11-i*3.6
   cyl(dark,x,1,z,.3,2,.3)
   for(let j=0;j<9;j++)shape(rock,i%2?0x194664:0x225766,x,1.3+j*.51,z,1.55-j*.135,2.4,1.4-j*.12,0,j)
  }
  for(const x of [2.25,4.55,6.85])pillar(s*x,12.1,7.7,stone)
  box(blue,4.6*s,4,9.5,5.4,8,.45)
  box(navy,1.92*s,2.9,9.6,.28,5.8,.65)
  box(gold,1.89*s,2.9,9.96,.075,5.8,.07)
  box(stone,s*4,9.5,11,8.6,.32,3.75,0,0,-s*.29)
  for(let i=9;i<20;i++)box(stone,s*(i+.5)*.39,7.79,12.68,.22,.25,.34)
  for(const x of [3.38,5.7]){
   box(navy,s*x,4,9.82,1.64,5.8,.16)
   for(let j=0;j<10;j++)box(gold,s*x,1.2+j*.6,9.95,1.62,.045,.13)
  }
 }
 box(blue,0,7,9.5,4,2.7,.45)
 box(gold,0,5.68,9.9,4.3,.18,.3)
 box(stone,0,8.05,11,16,.6,3.4)
 box(navy,0,8.37,11,16,.12,3.5)
 for(let i=-38;i<=38;i++)box(blue,i*.2,8.4+(38-Math.abs(i))*.03,11,.21,.1+(38-Math.abs(i))*.06,3.2)
 for(let i=0;i<3;i++)shape(band,gold,0,9.34,12.65,.71,.71,.71,0,i*.86,i)
 shape(ball,gold,0,9.34,12.68,.61,.61,.61)
 // A domed observatory rises above the portico.
 const spire=own(new T.CylinderGeometry(.015,.5,1,12))
 const flame=0xffe6ab
 const dome=own(new T.SphereGeometry(.5,40,20,0,tau,0,pi/2))
 // Broad, fractured terraces taper to the island's keel. The front notch
 // follows the stairs so the landing stays clear throughout the approach.
 const cliffPalette=[0x303951,0x51576d,0x666a7c,0x394962,0x77655f]
 const fingers=own(new T.CylinderGeometry(.54,.06,1,6))
 function island(x,y,z,w,d,depth,count){
  const ring=[]
  for(let i=0;i<count;i++){
   const a=tau*i/count,r=.94+.06*Math.sin(5*a)+rand()*.05
   const u=Math.sin(a)*r,v=Math.cos(a)*r
   const notch=count>40&&v>0?T.MathUtils.smoothstep(Math.abs(u),.09,.29):1
   ring.push([u*w,v*d*(.77+.23*notch)])
  }
  const points=[],tones=[]
  function triangle(a,b,c,color){
   points.push(...a,...b,...c)
   const rgb=new T.Color(color).toArray()
   tones.push(...rgb,...rgb,...rgb)
  }
  let last=ring.map(([u,v])=>[u,0,v])
  for(let i=0;i<count;i++)triangle([0,0,0],last[i],last[(i+1)%count],0x344f44)
  for(const [scale,level] of [[1.02,.067],[.91,.27],[.65,.46],[.37,.73],[.06,.96],[0,1]]){
   const next=ring.map(([u,v])=>{
    const r=scale*(.95+rand()*.09)
    return [u*r,-level*depth*(scale?.85+rand()*.28:1),v*r]
   })
   for(let i=0;i<count;i++){
    const j=(i+1)%count,color=cliffPalette[Math.floor(rand()*cliffPalette.length)]
    triangle(last[i],next[i],last[j],color)
    triangle(next[i],next[j],last[j],color)
   }
   last=next
  }
  const geo=own(new T.BufferGeometry())
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(tones,3));geo.computeVertexNormals()
  const cliff=new T.Mesh(geo,own(new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})))
  cliff.position.set(x,y,z);outside.add(cliff)
  for(const [u,v] of ring){
   const h=depth*(.11+rand()*.27),size=w*(.05+rand()*.085)
   shape(fingers,cliffPalette[Math.floor(rand()*5)],x+u,y-h/2-.08,z+v,size,h,size,0,rand()*pi,-u/w*.41)
   shape(rock,0x345648,x+u,y-.035,z+v,size,.25+rand()*.45,size,0,rand()*tau)
  }
 }
 island(0,-.56,0,21.4,16.6,15,106)
 const foliage=[0x183c37,0x274e44,0x284449,0x49604a,0x4a5242]
 function cypress(x,y,z,h){
  cyl(dark,x,y+h*.29,z,h*.041,h*.58,h*.041)
  const shade=foliage[Math.floor(rand()*foliage.length)]
  for(let k=0;k<6;k++){
   const r=h*(.31-.039*k)
   shape(rock,shade,x,y+h*(.24+.126*k),z,r,h*.41,r,0,k*2)
  }
 }
 for(const s of [-1,1]){
  for(let i=0;i<45;i++){
   const a=rand()*2.12-.77,r=.62+rand()*.23
   const x=s*(10+Math.cos(a)*r*9),z=Math.sin(a)*r*17
   if(z<4||Math.abs(x)<12)cypress(x,-.61,z,1.8+rand()*4.8+Math.max(0,4-z)*.29)
  }
  for(let i=0;i<145;i++){
   const a=rand()*1.62,r=.74+rand()*.19
   const x=s*21*r*Math.cos(a),z=16*r*Math.sin(a)
   if(Math.abs(x)<4)continue
   shape(rock,foliage[i%5],x,-.24,z,1+rand()*2,rand()*1.55,1.9,0,a)
   if(i%5===0)shape(ball,0xffe6ab,x,.58,z,.075,.075,.075)
  }
  // Arcaded promenades and copper-roofed belvederes flank the library.
  const arch=own(new T.TorusGeometry(1,.075,6,20,pi))
  for(let j=0;j<5;j++){
   const x=s*(8.3+1.64*j),z=9.44-j*.69
   cyl(stone,x,1.04,z,.34,3.24,.34)
   for(const y of [-.33,2.59])cyl(gold,x,y,z,.56,.16,.56)
   if(j<4)shape(arch,stone,x+s*.82,2.62,z-.345,.89,1.08,1,0,s*.398)
  }
  const x=s*14.86,z=6.68
  cyl(blue,x,-.18,z,4,.9,4)
  for(let j=0;j<8;j++){
   const a=tau*j/8
   cyl(stone,x+1.39*Math.cos(a),1.95,z+1.39*Math.sin(a),.24,3.67,.24)
  }
  cyl(gold,x,3.87,z,3.58,.2,3.58)
  shape(dome,navy,x,3.94,z,3.66,3.53,3.66)
  cyl(gold,x,6,z,.08,1.45,.08)
  shape(ball,flame,x,2.07,z,.6,1.6,.6)
  for(let i=0;i<3;i++){
   const px=s*[31,54,39][i],py=[3,-6,14][i]+s*1.7,pz=[-7,-23,-38][i],r=[4.4,3.2,2.25][i]
   island(px,py,pz,r,r*.86,r*1.65,16)
   for(let j=0;j<6;j++)cypress(px+(rand()-.5)*r,py,pz+(rand()-.5)*r,1.5+rand()*3)
  }
 }
 // Fine, windblown streams fade into mist beneath the cliffs.
 const flow={value:0}
 const falls=own(new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  uniforms:{clock:flow},
  vertexShader:`
   varying vec2 v;
   uniform float clock;
   void main(){
    v=uv;
    float t=1.-uv.y;
    vec3 p=position;
    p.z+=sqrt(t)*.22;
    p.x+=t*t*(.5+.13*sin(clock+t*6.));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec2 v;
   uniform float clock;
   void main(){
    float t=1.-v.y;
    float x=v.x+.015*sin(9.*t+clock)+.02*sin(24.*t-clock)*t;
    float f=sin(23.*x+sin(5.*t+clock))*.6+sin(57.*x+sqrt(t)*3.-clock)*.4;
    float a=(.37+.13*f+.065*sin(sqrt(t)*54.-clock*7.+x*12.));
    a*=smoothstep(0.,.13,min(x,1.-x))*(1.-smoothstep(.18,1.,t));
    gl_FragColor=vec4(.54,.84,1.,a);
   }`
 }))
 const curtain=own(new T.PlaneGeometry(1,1,6,36))
 for(const s of [-1,1]){
  const x=s*9.55,z=15.7
  for(const j of [-1,0,1]){
   const stream=new T.Mesh(curtain,falls)
   const h=j?12:17
   stream.scale.set(j?.44:1.27,h,5);stream.position.set(x+j*1.02,-h/2-.24,z-j*.15*s)
   outside.add(stream)
  }
  shape(rock,0x5d877e,x,-.48,z-1.03,4,.61,3.2)
  for(let j=0;j<8;j++){
   const mist=new T.Sprite(vaporMat)
   mist.position.set(x+rand()*2-1,-10-rand()*5,z+1)
   mist.scale.set(3+rand()*3,1+rand()*3,1);outside.add(mist)
  }
 }
 const domeRib=own(new T.TorusGeometry(1,.007,6,48,pi))
 box(blue,0,12.13,9.58,14.85,8.8,.45)
 for(const y of [10,15.89,16.24,16.58])box(y===16.24?gold:stone,0,y,9.66,15.2,.13,1)
 shape(dome,navy,0,16.42,2,14.7,8.2,15.4)
 for(let i=0;i<12;i++)shape(domeRib,gold,0,16.42,2,7.73,4.17,7.8,0,i*pi/12)
 cyl(stone,0,20.78,2,1.3,.65,1.3)
 shape(spire,gold,0,21.94,2,1.36,2,1.36)
 for(const s of [-1,1]){
  for(const [x,z,h,r] of [[6.36,9.3,16.96,1.54],[7.6,5,14.12,1.1],[7.9,-4,17.42,1.32]]){
   cyl(blue,s*x,h/2,z,r*2,h,r*2)
   for(const y of [7.8,10.35,h-4,h-.46,h]){
    cyl(stone,s*x,y,z,2.18*r,.22,2.18*r)
    cyl(gold,s*x,y+.16,z,2.22*r,.07,2.22*r)
   }
   for(let i=0;i<14;i++){
    const a=tau*i/14,b=a+pi/14
    box(stone,s*x+r*Math.sin(a),h-3.4,z+r*Math.cos(a),.11,6.8,.19,0,a)
    box(flame,s*x+r*.98*Math.sin(b),h-2.16,z+r*.98*Math.cos(b),.17*r,2.64,.1,0,b)
   }
   shape(spire,navy,s*x,h+2*r,z,2.32*r,4*r,2.32*r)
   shape(ball,gold,s*x,h+4*r,z,.34,.34,.34)
   cyl(gold,s*x,h+4*r+.4,z,.065,1,.065)
  }
  for(let j=0;j<4;j++){
   const x=s*(2.91+j*.54)
   box(stone,x,13,9.95,.12,5.89,.22)
   box(flame,x+s*.24,13,9.83,.1,3.72,.045)
  }
  for(const i of [0,7,15,23]){
   const x=s*(2.76+i*.027),z=13.8+i*.36,y=1-i*.175
   cyl(blue,x,y,z,.43,1,.43)
   cyl(gold,x,y+.51,z,.58,.12,.58)
   shape(ball,flame,x,y+.78,z,.28,.58,.28)
   const light=new T.Sprite(vaporMat)
   light.position.set(x,y+.78,z+.15);light.scale.setScalar(1.4);outside.add(light)
  }
 }
 const rose=paint(512,512,c=>{
  const g=c.createRadialGradient(256,256,0,256,256,256)
  g.addColorStop(0,'#ffffe8');g.addColorStop(.48,'#ffcd83');g.addColorStop(1,'#a55b28')
  c.fillStyle=g;c.fillRect(0,0,512,512)
  c.translate(256,256);c.strokeStyle='#282135';c.lineWidth=8
  for(let i=0;i<24;i++){
   c.rotate(pi/12);c.beginPath();c.ellipse(0,137,20,101,0,0,tau);c.stroke()
   c.beginPath();c.arc(0,154,49,0,tau);c.stroke()
  }
 })
 const wheel=new T.Mesh(own(new T.CircleGeometry(2.28,72)),own(new T.MeshBasicMaterial({map:rose})))
 wheel.position.set(0,13.24,9.85);outside.add(wheel)
 for(const r of [2.28,2.4,2.55])shape(band,gold,0,13.24,9.96,r,r,3)
 flush(outside)
 // A common engraved sun motif ties together the bronze doors, banners and pediment.
 function dial(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r/200,r/200)
  c.strokeStyle='#dfb971';c.lineWidth=3
  for(const radius of [45,52,87,152,165,192,199]){
   c.beginPath();c.arc(0,0,radius,0,tau);c.stroke()
  }
  for(let i=0;i<72;i++){
   c.rotate(tau/72)
   c.fillStyle=i%3?'#d5a856':'#ffe6a6'
   c.fillRect(-1,169,2,i%3?9:19)
   if(i%3===0){
    c.beginPath();c.moveTo(-7,55);c.lineTo(0,i%9?118:150);c.lineTo(7,55);c.fill()
    c.beginPath();c.ellipse(0,113,19,39,0,0,tau);c.stroke()
   }
  }
  c.fillStyle='#ffdc8b';c.beginPath();c.arc(0,0,34,0,tau);c.fill();c.restore()
 }
 const doorPanel=paint(512,1536,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,0)
  ;['#160f13','#533226','#321c1e','#693e2a','#221418'].forEach((v,i)=>g.addColorStop(i/4,v))
  c.fillStyle=g;c.fillRect(0,0,w,h)
  for(let i=0;i<6800;i++){
   c.fillStyle=i%2?'#12071333':'#e8924914'
   c.fillRect(rand()*w,rand()*h,rand()*3,rand()*180)
  }
  for(const y of [98,812]){
   for(const offset of [0,11,28]){
    c.lineWidth=offset===11?7:2;c.strokeStyle=offset===11?'#180c12':'#d4a354'
    c.strokeRect(52+offset,y+offset,408-2*offset,623-2*offset)
   }
   for(const s of [-1,1])for(const t of [-1,1]){
    c.save();c.translate(256+s*171,y+311+t*278);c.scale(-s,-t)
    for(const r of [28,64,73,108]){
     c.beginPath();c.arc(0,0,r,0,pi/2);c.stroke()
    }
    c.restore()
   }
   dial(c,256,y+311,144)
  }
 })
 const standard=paint(256,960,(c,w,h)=>{
  c.fillStyle='#112948';c.fillRect(0,0,w,h)
  for(let i=0;i<256;i++){
   c.fillStyle='rgba(0,0,0,'+(.24+.21*Math.sin(i*.088))+')'
   c.fillRect(i,0,1,h)
  }
  c.strokeStyle='#d9af66';c.lineWidth=3
  for(const d of [6,15,25])c.strokeRect(d,d,w-d*2,h-d*2)
  for(let y=52;y<920;y+=32)for(const x of [37,219]){
   c.fillStyle='#cca45e';c.fillRect(x-2,y,4,4)
  }
  for(const y of [171,784])dial(c,128,y,61)
  dial(c,128,480,92)
  for(const y of [310,646])letter(c,'✦',128,y,52,100)
 })
 const amberGlow=own(new T.SpriteMaterial({map:vapor,depthWrite:false,blending:T.AdditiveBlending,color:0xffaa48,opacity:.26}))
 function warm(x,y,z,diameter){
  const glow=new T.Sprite(amberGlow);glow.position.set(x,y,z);glow.scale.setScalar(diameter);outside.add(glow)
 }
 const fret=own(new T.TorusGeometry(1,.044,6,32,pi))
 const ember=0xffe6ab
 for(const s of [-1,1]){
  // The two panels move with their hinges, including their ring pulls.
  const leaf=doors[s<0?0:1]
  print(leaf,doorPanel,1.82,5.6,-s*.91,2.8,.087)
  print(leaf,doorPanel,1.82,5.6,-s*.91,2.8,-.087,pi)
  shape(band,gold,-s*1.45,2.52,-.174,.128,.158,.94)
  shape(ball,gold,-s*1.45,2.68,-.157,.123,.12,.124)
  shape(band,gold,-s*1.45,2.52,.174,.128,.158,.94)
  shape(ball,gold,-s*1.45,2.68,.157,.123,.12,.124)
  for(let j=0;j<19;j++)for(const x of [.12,1.7])shape(ball,gold,-s*x,.39+j*.268,.145,.062,.062,.05)
  flush(leaf)
 }
 for(const s of [-1,1]){
  for(const x of [3.38,5.7]){
   print(outside,standard,1.31,5.12,s*x,4.08,10.06)
   for(const y of [1.51,6.66])box(gold,s*x,y,10.06,1.58,.058,.12)
   for(let i=-8;i<=8;i++)cyl(gold,s*x+i*.076,1.42,10.06,.019,.1+.1*Math.cos(i*.72)**2,.019)
  }
  for(const x of [2.25,4.55,6.85]){
   for(const y of [.55,6.83,7.15])cyl(gold,s*x,y,12.1,.86,.048,.86)
   for(let i=0;i<12;i++){
    const a=tau*i/12
    shape(ball,stone,s*x+.425*Math.sin(a),7.04,12.1+.425*Math.cos(a),.18,.48,.154,0,a,.18)
   }
   for(const j of [-1,1])shape(band,gold,s*x+j*.31,7.39,12.625,.146,.146,1.85)
  }
  for(let i=0;i<24;i++){
   const y=-.175*i,z=13.8+i*.36
   box(gold,s*1.04,y+.013,z,.043,.013,.368)
   box(gold,s*.97,y+.013,z,.012,.014,.368)
   box(gold,s*1.04,y-.086,z+.204,.043,.18,.013)
   for(const x of [1.55,2.3])box(0x6d6357,s*x,y+.003,z,.011,.007,.36)
  }
  for(const i of [0,7,15,23]){
   const x=s*(2.76+i*.027),z=13.8+i*.36,y=1-i*.175
   for(const k of [-1,1])for(const j of [-1,1])cyl(gold,x+.18*k,y+.84,z+.18*j,.025,.61,.025)
   cyl(gold,x,y+1.13,z,.58,.057,.58)
   shape(ball,navy,x,y+1.165,z,.51,.29,.51)
   shape(ball,gold,x,y+1.34,z,.074,.14,.074)
   warm(x,y+.8,z+.24,1.85)
  }
  for(const y of [7.66,8.34])box(gold,4*s,y,12.78,8,.043,.18)
  box(gold,s*4,9.72,12.92,8.54,.064,.09,0,0,-s*.29)
  for(let j=0;j<18;j++){
   const x=.94+j*.32
   box(gold,s*x,8.66,12.69,.046,(6.76-x)*.19,.052,0,0,-s*.44)
  }
 }
 for(let i=0;i<24;i++){
  const y=-i*.175,z=13.8+i*.36
  box(0x162340,0,y+.006,z,2.22,.01,.367)
  box(0x162340,0,y-.086,z+.202,2.22,.18,.009)
 }
 for(const r of [1.74,1.93,2.06])shape(fret,gold,0,5.59,9.95,r,r,1)
 for(let i=0;i<17;i++){
  const a=i*pi/16
  shape(ball,ember,1.83*Math.cos(a),5.59+1.83*Math.sin(a),10.02,.059,.059,.059)
 }
 const fan=paint(512,256,c=>{
  c.fillStyle='#091624';c.fillRect(0,0,512,256);dial(c,256,256,242)
 })
 print(outside,fan,3.46,1.73,0,6.503,9.797)
 // Balconies, lanterns, roof ribs and trailing gardens.
 const rail=own(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(0,0,1.78),new T.Vector3(0,6.16,0)),1,.024,5,false))
 for(const s of [-1,1]){
  const x=s*6.36
  for(let j=0;j<12;j++){
   const a=tau*j/12
   shape(rail,gold,x,16.96,9.3,1,1,1,0,a)
  }
  for(const y of [12.62,16.61]){
   cyl(blue,x,y,9.3,3.85,.21,3.85)
   cyl(gold,x,y+.13,9.3,3.9,.048,3.9)
   for(let i=0;i<32;i++){
    const a=tau*i/32
    cyl(stone,x+1.82*Math.sin(a),y+.42,9.3+1.82*Math.cos(a),.072,.52,.072)
   }
   shape(band,gold,x,y+.69,9.3,1.82,1.82,3.2,pi/2)
  }
  for(let i=0;i<9;i++){
   const px=s*(4.1+i*.47)
   for(const y of [.17,.88])box(stone,px,y,13.18,.5,.105,.31)
   cyl(stone,px,.51,13.18,.127,.72,.127)
   cyl(gold,px,.68,13.18,.18,.045,.18)
   if(i%4===0){
    cyl(blue,px,.53,13.18,.36,1.06,.36)
    cyl(gold,px,1.06,13.18,.43,.076,.43)
    shape(ball,ember,px,1.24,13.18,.23,.34,.23)
    warm(px,1.24,13.3,1.17)
   }
  }
  for(let i=0;i<95;i++){
   const x=s*(3.84+rand()*12.3),z=Math.sqrt(1-(x/21.4)**2)*15.45
   if(Math.abs(Math.abs(x)-9.55)<1.42)continue
   const length=2+Math.floor(rand()**2*14)
   for(let j=0;j<length;j++){
    const u=x+.105*Math.sin(i+j*.72),v=z+.12*Math.sin(i)+j*.054
    shape(rock,foliage[(i+j)%5],u,.05-j*.21,v,.32,.41,.33,0,i,j)
    if(j%3===0&&i%2===0)shape(rock,i%4?0xbb8db8:0xffcb8a,u+.06,.09-j*.21,v+.16,.115,.11,.11)
   }
  }
  for(let i=0;i<18;i++){
   const x=s*(4.18+rand()*6.1),z=13.63+rand()*.73
   for(let j=0;j<6;j++){
    const px=x+rand()*.4,h=.12+rand()*.56
    shape(rock,0x455c44,px,h/2,z,.11,h*1.8,.11,.12,0,rand()-.5)
    shape(rock,i%2?0xc6a3cf:0xdab48b,px,h,z,.127,.23,.128)
   }
  }
  warm(s*14.86,2.07,7.3,3.7)
 }
 flush(outside)
 const inscription=paint(1024,96,c=>{c.fillStyle='#101929';c.fillRect(0,0,1024,96);letter(c,'A R C H I V E   N O E S I S',512,50,56,970)})
 print(outside,inscription,6.8,.56,0,8.04,12.94)
 const signs=[],faces=[],targets=[],spin=new T.Group(),volumes=[]
 const effects=new T.Group();room.add(effects)
 const local=(x,z,a)=>{const g=new T.Group();g.position.set(x,0,z);g.rotation.y=a;room.add(g);return g}
 let marble,reflection,plan
 function build(){
  const light=new T.PointLight(0x9de4ff,11,10,1.65)
  light.position.set(0,3,-2);room.add(light)
  const motes=own(new T.BufferGeometry())
  motes.setAttribute('position',new T.Float32BufferAttribute(
   Array.from({length:380},()=>[(rand()-.5)*12,.65+rand()*6,(rand()-.5)*17]).flat(),3))
  const dust=new T.Points(motes,own(new T.PointsMaterial({
   map:vapor,size:.027,transparent:true,opacity:.56,depthWrite:false,blending:T.AdditiveBlending
  })))
  effects.add(dust)
  const glow=own(new T.SpriteMaterial({map:vapor,color:0xffb156,blending:T.AdditiveBlending,depthWrite:false,opacity:.26}))
  // Full-height nave and two tiers of recessed galleries.
  const arc=own(new T.TorusGeometry(1,.034,8,52,pi))
  const rib=own(new T.TorusGeometry(1,.009,6,64,pi))
  const lit=0xffe6ab
  const aura=paint(128,128,c=>{
   const g=c.createRadialGradient(64,64,0,64,64,64)
   for(const [r,a] of [[0,1],[.07,.74],[.21,.26],[.48,.075],[1,0]])g.addColorStop(r,'rgba(255,245,220,'+a+')')
   c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  glow.map=aura;glow.opacity=.8
  function flare(parent,x,y,z,size,mat=glow){
   const m=new T.Sprite(mat);m.position.set(x,y,z);m.scale.setScalar(size);parent.add(m)
  }
  const blueHaze=own(new T.SpriteMaterial({map:aura,color:0x74cfff,blending:T.AdditiveBlending,depthWrite:false,opacity:.48}))
  const lantern=(x,y,z,top)=>{
   cyl(gold,x,(y+top)/2,z,.022,top-y,.022)
   for(const s of [-1,1]){
    cyl(gold,x,y+s*.29,z,.34,.045,.34)
    cyl(dark,x,y+s*.34,z,.24,.06,.24)
    shape(ball,gold,x,y+s*.41,z,.09,.19,.09)
   }
   shape(ball,lit,x,y,z,.19,.52,.19)
   for(let i=0;i<6;i++)cyl(gold,x+.142*Math.sin(i*tau/6),y,z+.142*Math.cos(i*tau/6),.019,.57,.019)
   flare(effects,x,y,z,2.6)
  }
  box(dark,0,8,-9.65,14.7,16,.48)
  box(dark,0,11,9.26,14.7,11,.3)
  for(const s of [-1,1]){
   box(wood,s*7.18,5,0,.36,10,19)
   box(wood,s*4.6,3,9.22,5.4,6,.1)
   box(gold,s*1.84,2.74,9.1,.15,5.48,.32)
   for(const z of [-7.5,-2.5,2.5,7.5]){
    pillar(s*6.15,z,9.1,ivory)
    for(const y of [3.38,3.56,6.6,6.78,8.84])cyl(gold,s*6.15,y,z,.93,.07,.93)
    lantern(s*5.74,2.64,z,3.47)
   }
   for(const y of [3.4,6.65,9.6]){
    box(wood,s*6.43,y,0,1.54,.34,19)
    for(const dy of [-.17,.1,.22])box(gold,s*5.64,y+dy,0,.08,.045,19)
    for(let i=-44;i<=44;i++){
     cyl(gold,s*5.77,y+.57,i*.21,.033,.78,.033)
     if(i%3===0)shape(ball,gold,s*5.77,y+.97,i*.21,.085,.12,.085)
    }
    box(wood,s*5.77,y+.96,0,.12,.11,19)
    box(gold,s*5.77,y+1.03,0,.08,.026,19)
    box(wood,s*4.72,y,-8.84,4.6,.25,.9)
    box(gold,s*4.72,y,-8.37,4.62,.045,.07)
   }
   for(const z of [-5,0,5]){
    for(const y of [5.63,8.83]){
     shape(arc,ivory,s*5.87,y,z,2.4,1.02,2,0,pi/2)
     shape(rib,gold,s*5.78,y,z,2.32,.94,2,0,pi/2)
    }
    lantern(s*4.65,4.45,z,10.3)
   }
  }
  // Barrel vault clad in a field of stars, with gilded transverse ribs.
  const heavens=paint(1024,1024,(c,w,h)=>{
   c.fillStyle='#080f24';c.fillRect(0,0,w,h)
   for(let i=0;i<3600;i++){
    c.fillStyle=i%7?'#a1cfff66':'#fff1bc'
    const r=rand()**5*2+.4;c.fillRect(rand()*w,rand()*h,r,r)
   }
   c.strokeStyle='#b4955844'
   for(let j=0;j<8;j++)for(let k=0;k<8;k++){
    c.beginPath();c.arc(64+128*j,64+128*k,88,0,tau);c.stroke()
   }
  })
  const vault=new T.Mesh(own(new T.CylinderGeometry(7.1,7.1,19,72,1,true,pi/2,pi)),own(new T.MeshBasicMaterial({map:heavens,side:T.BackSide})))
  vault.rotation.x=pi/2;vault.position.y=9.3;vault.scale.x=1;vault.scale.z=.87
  room.add(vault)
  for(const z of [-9,-7.5,-2.5,2.5,7.5,9]){
   shape(arc,wood,0,9,z,6.84,6.05,6)
   for(const dz of [-.15,.15])shape(rib,gold,0,9,z+dz,6.66,5.86,6)
  }
  for(let j=0;j<15;j++){
   const a=(j+.5)*pi/15
   box(gold,6.62*Math.cos(a),9+5.82*Math.sin(a),0,.045,.065,18.7)
  }
  // Inlaid stone floor with baked edge shading and warm pools of window light.
  const floor=paint(1536,2048,(c,w,h)=>{
   for(let i=0;i<12;i++)for(let j=0;j<16;j++){
    const x=i*128,y=j*128
    c.fillStyle=(i+j)%2?'#212636':'#242b38';c.fillRect(x,y,128,128)
    c.strokeStyle='#080b11';c.strokeRect(x,y,128,128)
    c.fillStyle='#987551';c.fillRect(x,y,9,9)
   }
   for(let i=0;i<45000;i++){c.fillStyle='#9aacb811';c.fillRect(rand()*w,rand()*h,rand()*20,2)}
   c.fillStyle='#101828';c.fillRect(574,0,388,h)
   for(const x of [582,596,614,920,938,952]){
    c.fillStyle='#836840';c.fillRect(x,0,3,h)
    for(let i=0;i<h;i+=30)c.fillRect(x-4,i,11,9)
   }
   c.translate(768,704)
   for(const r of [425,410,360,350,233,222,170]){
    c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=r===425||r===350?'#101722':'#68462d'
    if(r===425||r===360||r===350)c.fill()
    c.strokeStyle='#947042';c.lineWidth=4;c.stroke()
   }
   for(let i=0;i<32;i++){
    c.rotate(pi/16);c.beginPath();c.moveTo(-14,226);c.lineTo(0,i%4?267:342);c.lineTo(14,226);c.fillStyle='#987447';c.fill()
   }
   c.resetTransform()
   const shadow=c.createRadialGradient(768,704,125,768,704,212)
   shadow.addColorStop(0,'#100918e0');shadow.addColorStop(1,'#10091800')
   c.fillStyle=shadow;c.fillRect(0,0,w,h)
   for(let i=0;i<2;i++){
    const g=c.createLinearGradient(0,0,i?0:w,i?h:0)
    ;[0,.14,.86,1].forEach(t=>g.addColorStop(t,t===0||t===1?'#1d0d08ef':'#371e1800'))
    c.fillStyle=g;c.fillRect(0,0,w,h)
   }
   for(let i=0;i<130;i++){
    let x=rand()*w,y=rand()*h;c.beginPath();c.moveTo(x,y)
    for(let k=0;k<60;k++)c.lineTo(x+=rand()*10-2,y+=rand()*10-4)
    c.strokeStyle='#b3c2d119';c.lineWidth=rand()*1.6;c.stroke()
   }
  })
  // A low-resolution mirrored pass is sampled through the stone's grain.
  const target=own(new T.WebGLRenderTarget(512,320))
  const mirror=new T.PerspectiveCamera()
  const uniforms={stone:{value:floor},skyline:{value:target.texture},shine:{value:0}}
  marble=new T.Mesh(plane,own(new T.ShaderMaterial({
   uniforms,
   vertexShader:`
    varying vec2 coords;
    varying vec4 projected;
    varying vec3 world;
    void main(){
     coords=uv;
     world=(modelMatrix*vec4(position,1.)).xyz;
     projected=projectionMatrix*viewMatrix*vec4(world,1.);
     gl_Position=projected;
    }`,
   fragmentShader:`
    varying vec2 coords;
    varying vec4 projected;
    varying vec3 world;
    uniform sampler2D stone,skyline;
    uniform float shine;
    void main(){
     vec3 base=texture2D(stone,coords).rgb;
     vec2 p=projected.xy/projected.w*vec2(.5,-.5)+.5;
     float edge=1.-abs(normalize(cameraPosition-world).y);
     vec2 d=vec2(.002,.004)*(1.+edge);
     p+=sin(coords.yx*1840.)*.0014+base.r*.004;
     vec3 light=texture2D(skyline,p).rgb*.4;
     light+=.15*(texture2D(skyline,p+d).rgb+texture2D(skyline,p-d).rgb+
      texture2D(skyline,p+vec2(d.x,-d.y)).rgb+texture2D(skyline,p+vec2(-d.x,d.y)).rgb);
     gl_FragColor=vec4(base+light*shine*(.04+.28*pow(edge,2.)),1.);
     #include <colorspace_fragment>
    }`
  })))
  marble.scale.set(14,19,1);marble.rotation.x=-pi/2;marble.position.y=.02;room.add(marble)
  let previous=''
  reflection=(renderer,camera,enabled,time)=>{
   uniforms.shine.value=enabled?1:0
   if(!enabled)return
   const stamp=[...camera.position.toArray(),camera.rotation.x,camera.rotation.y,camera.aspect,Math.floor(time*12)].join('/')
   if(stamp===previous)return
   previous=stamp
   mirror.copy(camera);mirror.position.y=.04-camera.position.y
   mirror.rotation.x=-camera.rotation.x
   marble.visible=false
   renderer.setRenderTarget(target);renderer.render(scene,mirror)
   renderer.setRenderTarget(null);marble.visible=true
  }


  // Moonlit tracery. Layer the leadwork over mottled blue glass.
  const windowMap=paint(768,1536,(c,w,h)=>{
   c.fillStyle='#0b0f1c';c.fillRect(0,0,w,h)
   c.translate(w/2,0)
   c.beginPath();c.moveTo(-356,h);c.lineTo(-356,585)
   c.bezierCurveTo(-356,290,-248,146,0,12)
   c.bezierCurveTo(248,146,356,290,356,585);c.lineTo(356,h);c.closePath()
   c.lineWidth=14;c.strokeStyle='#bf9552';c.stroke();c.clip()
   const g=c.createRadialGradient(0,620,10,0,655,908)
   ;['#fff9dc','#93dcfa','#4777ad','#1b315b','#080e23'].forEach((v,i)=>g.addColorStop(i/4,v))
   c.fillStyle=g;c.fillRect(-384,0,w,h)
   for(let i=0;i<9000;i++){
    c.fillStyle=i%3?'#08204a16':'#fffade1b';c.fillRect(rand()*w-384,rand()*h,rand()*12,rand()*18)
   }
   c.strokeStyle='#13233988';c.lineWidth=2
   for(let i=-36;i<=36;i++){
    c.beginPath();c.moveTo(-384,i*58);c.lineTo(384,i*58+768)
    c.moveTo(384,i*58);c.lineTo(-384,i*58+768);c.stroke()
   }
   c.lineWidth=11;c.strokeStyle='#101626'
   for(let i=-1;i<=1;i++){
    c.beginPath();c.moveTo(i*226-106,h);c.lineTo(i*226-106,864)
    c.quadraticCurveTo(i*226-106,721,i*226,629-Math.abs(i)*110)
    c.quadraticCurveTo(i*226+106,721,i*226+106,864);c.lineTo(i*226+106,h);c.stroke()
   }
   c.translate(0,398)
   for(const r of [38,61,192,212,227]){
    c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
   }
   c.lineWidth=7
   for(let i=0;i<16;i++){
    c.rotate(pi/8);c.beginPath();c.ellipse(0,126,24,66,0,0,tau);c.stroke()
    c.beginPath();c.arc(0,211,11,0,tau);c.stroke()
   }
  })
  for(const s of [-1,1]){
   for(const x of [2.48,6.25])pillar(s*x,-8.57,9.48,ivory)
   for(const z of [-5,0,5])print(room,windowMap,3.85,4.8,s*6.87,11.96,z,-s*pi/2)
  }
  for(const z of [-9.21,9.03]){
   const back=z<0
   print(room,windowMap,4.63,back?10.65:6.88,0,back?8.12:10.03,z,back?0:pi)
   for(const r of [2.34,2.42])shape(arc,gold,0,9.44,z+(back?.25:-.25),r,4.12,1.3)
   for(const s of [-1,1])print(room,windowMap,3.38,4.32,s*4.22,11.12,z,back?0:pi)
  }
  flare(effects,0,8,-8.08,12,blueHaze)
  const stacks=paint(1024,512,(c,w,h)=>{
   c.fillStyle='#271715';c.fillRect(0,0,w,h)
   for(let y=96;y<h;y+=103){
    for(let x=0;x<w;){
     const size=7+rand()*12,height=66+rand()*29
     c.fillStyle=['#462723','#604433','#224459','#355456','#72402c','#775537'][Math.floor(rand()*6)]
     c.fillRect(x,y-height,size-2,height)
     c.fillStyle='#d6ae7077'
     for(let j=0;j<5;j++)c.fillRect(x+2,y-height*.46-j*3,size-6,1)
     for(const t of [6,12,height-12])c.fillRect(x,y-t,size-2,2)
     c.fillStyle='#160a0555';c.fillRect(x,y-height,4,height);x+=size
    }
    const g=c.createLinearGradient(0,y-93,0,y)
    g.addColorStop(0,'#100400cc');g.addColorStop(.6,'#12040022');g.addColorStop(1,'#10040077')
    c.fillStyle=g;c.fillRect(0,y-93,w,93)
    c.fillStyle='#694536';c.fillRect(0,y+1,w,4)
   }
  })
  for(const s of [-1,1]){
   for(const y of [5.03,8.21]){
    print(room,stacks,4.4,3.19,s*4.67,y,-8.85)
    for(const z of [-5,0,5])print(room,stacks,4.89,3.21,s*6.91,y,z,-s*pi/2)
   }

   for(const y of [3.37,6.61,9.7])lantern(s*2.32,y-1.02,-7.98,y)
   const amber=new T.PointLight(0xff963d,17,8,1.65)
   amber.position.set(s*4.65,3.12,-1);room.add(amber)
  }
  flush(room)
  // The interior vestibule frames the moving door leaves. A second gallery
  // spans the side bays, leaving the high window clear above the lintel.
  for(const s of [-1,1]){
   const x=s*2.09
   box(dark,x,2.78,8.98,.54,5.56,.38)
   for(const dx of [-.19,.19])cyl(gold,x+dx,2.77,8.72,.048,5.54,.048)
   cyl(ivory,x,2.77,8.74,.245,5.54,.245)
   for(const y of [.16,.36,5.18,5.42])cyl(gold,x,y,8.74,.39,.096,.39)
   for(const y of [3.4,6.65,9.6]){
    box(wood,s*4.55,y,8.65,4.74,.25,.84)
    box(gold,s*4.55,y,8.215,4.74,.044,.036)
    if(y>4){
     for(let j=0;j<21;j++)cyl(gold,s*(2.46+j*.2),y+.46,8.29,.039,.73,.039)
     box(wood,s*4.49,y+.85,8.29,4.33,.103,.11)
    }
   }
   for(const y of [5.03,8.21]){
    print(room,stacks,4.49,3.12,s*4.61,y,9.02,pi)
    shape(arc,wood,s*4.36,y+.45,8.29,2.1,1.04,1.8)
    shape(rib,gold,s*4.36,y+.45,8.22,2.03,.96,1)
   }
   lantern(s*2.17,3.38,8.05,5.4)
   lantern(s*4.43,5.15,8.11,6.57)
   const wash=new T.PointLight(0xffb66b,9,6,1.6)
   wash.position.set(s*2.75,3.35,7.21);room.add(wash)
   for(const dx of [1.86,1.95]){
    box(wood,s*dx,2.77,9.43,.14,5.56,.94)
    box(gold,s*dx,2.77,8.92,.026,5.56,.065)
   }
  }
  box(dark,0,5.59,9.48,4.1,.16,1.04)
  box(gold,0,.01,9.62,3.86,.07,.81)
  for(const y of [5.53,5.78,6.59]){
   box(wood,0,y,8.93,4.64,.18,.62)
   box(gold,0,y,8.607,4.66,.042,.036)
  }
  const portal=paint(1024,192,(c,w,h)=>{
   c.fillStyle='#121927';c.fillRect(0,0,w,h)
   for(const x of [82,942])dial(c,x,96,59)
   letter(c,'A R C H I V E   N O E S I S',512,98,54,704)
  })
  print(room,portal,4.21,.74,0,6.17,8.68,pi)
  // Clickable floor plan, opposite the personal bookcase.
  flush(room)
  const chart=local(4.04,8.58,pi)
  box(wood,0,1.68,-.24,3.98,3.32,.48)
  for(const y of [.18,3.23])box(gold,0,y,.064,3.9,.07,.125)
  for(const side of [-1,1])box(gold,1.91*side,1.7,.064,.07,3.03,.125)
  flush(chart)
  plan=print(chart,null,3.71,2.94,0,1.705,.048)
  plan.userData.action='plan';targets.push(plan)
  // Empty walnut bays. The only volumes below the gallery are catalog records.
  const panel=paint(768,512,(c,w,h)=>{
   c.fillStyle='#341f1b';c.fillRect(0,0,w,h)
   for(let i=0;i<5500;i++){
    c.fillStyle=i%2?'#cd855713':'#08030728'
    const x=rand()*w,y=rand()*h
    c.fillRect(x,y,rand()*2,rand()*126)
   }
   for(let x=0;x<w;x+=96){
    c.fillStyle='#120c0c';c.fillRect(x,0,3,h)
    c.fillStyle='#684034';c.fillRect(x+3,0,2,h)
   }
   for(const [y,bottom] of [[0,171],[171,341],[341,512]]){
    const g=c.createLinearGradient(0,y,0,bottom)
    g.addColorStop(0,'#04040aef');g.addColorStop(.7,'#0e08094d');g.addColorStop(1,'#090609a0')
    c.fillStyle=g;c.fillRect(0,y,w,bottom-y)
   }
  })
  const invisible=own(new T.MeshBasicMaterial({visible:false}))
  for(const [x,z,a] of [...bays,savedBay]){
   const group=local(x,z,a)
   box(dark,0,1.63,-.464,3.94,3.26,.06)
   print(group,panel,3.75,2.59,0,1.497,-.43)
   for(const y of [.202,1.067,1.932,2.797,3.30]){
    box(wood,0,y,0,4,.088,.92);box(gold,0,y,.465,3.98,.016,.02)
    box(dark,0,y-.05,.42,3.98,.022,.09)
   }
   for(const i of [-1,1]){
    box(wood,i*1.88,1.64,0,.18,3.1,.87)
    box(gold,i*1.88,1.64,.44,.036,3.1,.02)
   }
   flush(group)
   const sign=print(group,null,3.53,.416,0,3.05,.458)
   signs.push(sign);targets.push(sign)
   const face={material:own(new T.MeshBasicMaterial()),group,userData:{}}
   faces.push(face)
   face.userData.slots=Array.from({length:caseSize},()=>{
    // A single box per volume. Its six faces sample a shared bookcase atlas.
    const volume=new T.Mesh(own(cube.clone()),face.material)
    group.add(volume);volumes.push(volume)
    const slot=new T.Mesh(plane,invisible)
    slot.visible=volume.visible=false;group.add(slot);volume.userData.slot=slot
    targets.push(slot,volume)
    return volume
   })
  }
  const pedestal=local(0,-3,0)
  for(const [y,w,h,color] of [[.14,2.6,.22,dark],[.3,2.35,.12,gold],[.83,2.13,1,wood],[1.31,2.38,.12,gold],[1.43,2.55,.14,navy],[1.65,.4,.4,gold]]){
   cyl(color,0,y,0,w,h,w)
  }
  box(gold,0,1,1.15,2.02,.72,.21)
  flush(pedestal)
  // Include the gaps between the rings when aiming at the directory.
  const marker=new T.Mesh(cube,own(new T.MeshBasicMaterial({visible:false})))
  marker.scale.set(2.25,4.65,2.25);marker.position.y=2.34
  marker.userData.action='directory';pedestal.add(marker);targets.push(marker)
  const directory=print(pedestal,paint(768,240,(c,w,h)=>{
   c.fillStyle='#18283c';c.fillRect(0,0,w,h)
   letter(c,'✦   D I R E C T O R Y   ✦',384,95,54,719)
   letter(c,'Browse all subjects',384,168,43,670,'white')
  }),1.94,.63,0,1,1.27)
  directory.userData.action='directory';targets.push(directory)
  pedestal.add(spin);spin.position.y=3.15
  // Suspended celestial instrument and engraved horizon dial.
  const lunar=paint(512,256,(c,w,h)=>{
   c.fillStyle='#d3f9ff';c.fillRect(0,0,w,h)
   for(let i=0;i<3800;i++){
    const x=rand()*w,y=rand()*h,r=rand()**7*39+2
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,i%2?'#19437879':'#ffffff78');g.addColorStop(1,'#19376500')
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
   }
  })
  const moon=new T.Mesh(own(new T.SphereGeometry(.56,56,36)),own(new T.MeshBasicMaterial({map:lunar})))
  spin.add(moon)
  const haloMat=own(blueHaze.clone());haloMat.opacity=.89
  flare(pedestal,0,3.15,.63,4.3,haloMat)
  moon.material.color.setRGB(1.28,1.65,1.7)
  // Tapered shafts of scattered moonlight beneath the clerestory.
  const beam=paint(256,512,(c,w,h)=>{
   for(let x=0;x<w;x++){
    const g=c.createLinearGradient(0,0,0,h)
    const a=Math.sin(pi*x/w)**2*(.14+rand()*.06+.045*Math.cos(x*.11))
    g.addColorStop(0,'rgba(148,201,255,0)')
    g.addColorStop(.18,'rgba(148,201,255,'+a+')')
    g.addColorStop(1,'rgba(148,201,255,0)')
    c.fillStyle=g;c.fillRect(x,0,1,h)
   }
  })
  const shaft=own(new T.MeshBasicMaterial({map:beam,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}))
  for(const s of [-1,1])for(const z of [-6.1,-1.4,4.2]){
   const ray=new T.Mesh(plane,shaft)
   ray.scale.set(3.1,13,1);ray.position.set(s*3.24,5.75,z)
   ray.rotation.z=-s*.57;effects.add(ray)
  }
  for(let i=0;i<6;i++){
   const r=.78+.118*i
   shape(band,gold,0,0,0,r,r,r,i*.53,.41*i,.2)
   shape(ball,i%2?gold:lit,Math.cos(i)*r,Math.sin(i)*r,0,.09,.09,.09)
  }
  for(let i=0;i<96;i++){
   const a=tau*i/96
   box(i%4?gold:lit,1.4*Math.cos(a),1.4*Math.sin(a),0,i%4?.044:.12,.012,.02,0,0,a)
  }
  shape(band,gold,0,0,0,1.48,1.48,1.48)
  flush(spin)
 }
 const palette=['#182941','#133632','#482333','#352942','#503020','#273344','#293522','#351d27']
 function update(sections,savedCase){
  const oldMap=plan.material.map
  if(oldMap){oldMap.dispose();resources.delete(oldMap)}
  plan.material.map=paint(928,736,(c,w,h)=>{
   c.fillStyle='#101a28';c.fillRect(0,0,w,h)
   c.strokeStyle='#9c7948';c.lineWidth=3;c.strokeRect(14,14,w-28,h-28)
   letter(c,'D I R E C T O R Y',464,83,55,700)
   dial(c,464,362,116)
   const places=[[184,345],[744,345],[624,163],[304,163],[184,233],[744,233],[184,457],[744,457]]
   plan.userData.regions=places.map(([x,y],i)=>({x,y,section:sections[i]}))
   plan.userData.regions.push({x:744,y:551,section:savedCase})
   places.forEach(([x,y],i)=>{
    const entry=sections[i]
    c.fillStyle=entry?'#24364a':'#121b28';c.fillRect(x-132,y-27,264,54)
    c.strokeRect(x-132,y-27,264,54)
    if(entry)letter(c,entry.label,x,y,27,244)
   })
   letter(c,'✦   Entrance   ✦',464,551,32,380)
   letter(c,'Saved',744,551,31,224)
   letter(c,'Browse all subjects',464,655,42,700,'#fff3da')
  })
  plan.material.needsUpdate=true
  for(const [index,face] of faces.entries()){
   const section=index===bays.length?savedCase:sections[index],sign=signs[index]
   if(face.userData.section===section)continue
   face.userData.section=section
   for(const v of face.userData.slots){
    v.visible=v.userData.slot.visible=false
    v.userData.progress=0
   }
   for(const mesh of [face,sign]){
    const old=mesh.material.map
    if(old){old.dispose();resources.delete(old);mesh.material.map=null}
    mesh.visible=!!section
    mesh.material.needsUpdate=true
   }
   if(!section)continue
   const {books,label,number}=section
   sign.userData={action:'shelf',section}
   sign.material.map=paint(1024,128,(c,w,h)=>{
    c.fillStyle=section.saved?'#441929':'#10141c';c.fillRect(0,0,w,h)
    c.strokeStyle='#a5824d';c.lineWidth=3;c.strokeRect(7,7,w-14,h-14);c.strokeRect(14,14,w-28,h-28)
    letter(c,(section.saved?'✦':String(number).padStart(2,'0'))+'   •   '+label,512,68,62,951)
   })
   const n=books.length,width=320,stride=512,scale=.625
   face.visible=!!n
   if(!n)continue
   const atlasWidth=stride*Math.min(n,perTier),atlasHeight=480*Math.ceil(n/perTier)
   Object.assign(face.userData,{books,width,stride,scale})
   books.forEach((book,i)=>{
    const volume=face.userData.slots[i],slot=volume.userData.slot
    const height=.714-(i%3)*.024
    const {x,y}=bookPosition(i,n)
    volume.visible=slot.visible=true
    slot.position.set(x,y,.46)
    slot.scale.set(.227,height,1)
    slot.userData={action:'book',book,slot:true,volume}
    volume.position.set(x,y,.231)
    volume.rotation.y=pi/2
    Object.assign(volume.userData,{action:'book',book,progress:0})
    volume.scale.set(.45,height,.216)
    const uv=volume.geometry.attributes.uv
    const ox=(i%perTier)*stride,oy=Math.floor(i/perTier)*480
    // Three.js box face order is right, left (spine), top, bottom, front, back.
    const bounds=[[453,490],[321,446],[453,490],[453,490],[4,316],[497,510]]
    bounds.forEach(([left,right],side)=>{
     for(let j=0;j<4;j++)uv.setXY(side*4+j,(ox+(j%2?right:left))/atlasWidth,1-(oy+(j<2?3:477))/atlasHeight)
    })
    uv.needsUpdate=true
   })
   face.material.map=paint(atlasWidth*scale,atlasHeight*scale,(c,w,h)=>{
    c.scale(scale,scale)
    books.forEach((b,i)=>{
     c.save()
     c.translate(0,Math.floor(i/perTier)*480)
     const x=i%perTier*stride,color=palette[(index+i)%palette.length]
     c.fillStyle=color;c.fillRect(x,0,stride,480)
     c.fillStyle='#e5ce9e';c.fillRect(x+452,14,40,452)
     c.fillStyle='#9b7145'
     for(let k=17;k<465;k+=6)c.fillRect(x+452,k,40,1)
     c.save();c.translate(x+width,0)
     c.fillStyle=color;c.fillRect(0,0,128,480)
     const sheen=c.createLinearGradient(0,0,128,0)
     for(const [t,col] of [[0,'#000e'],[.14,'#fff2'],[.32,'#fff1'],[.7,'#0001'],[1,'#000c']])sheen.addColorStop(t,col)
     c.fillStyle=sheen;c.fillRect(0,0,128,480)
     c.fillStyle='#d8ac61'
     for(const y of [10,16,78,84,403,409,463,469])c.fillRect(4,y,120,3)
     c.strokeStyle='#b18c50';c.lineWidth=2;c.strokeRect(11,92,106,304)
     letter(c,b.code,64,49,25,107)
     letter(c,'✦',64,438,34,90)
     c.translate(64,244);c.rotate(pi/2)
     const title=b.title.length>32?b.title.slice(0,31)+'…':b.title
     const spineWords=title.split(' '),split=spineWords.length>1&&title.length>15?Math.ceil(spineWords.length/2):spineWords.length
     letter(c,spineWords.slice(0,split).join(' '),0,split===spineWords.length?0:-19,34,281)
     if(split<spineWords.length)letter(c,spineWords.slice(split).join(' '),0,19,34,281)
     c.restore()
     c.fillStyle=color;c.fillRect(x+4,6,width-8,468)
     c.strokeStyle='#efc581';c.lineWidth=3;c.strokeRect(x+12,16,width-24,448)
     letter(c,b.code,x+width/2,63,36,width-35)
     letter(c,'✦',x+width/2,218,75,width-22)
     const words=b.title.split(' '),mid=Math.ceil(words.length/2)
     ;[words.slice(0,mid),words.slice(mid)].forEach((line,j)=>letter(c,line.join(' '),x+width/2,373+j*44,36,width-34,'white'))
     const grad=c.createLinearGradient(x,0,x+width,0)
     grad.addColorStop(0,'#0008');grad.addColorStop(.13,'#fff2');grad.addColorStop(.24,'#fff0');grad.addColorStop(1,'#0004')
     c.fillStyle=grad;c.fillRect(x,0,width,480);c.restore()
    })
   })
  }
 }
 const images=new Map()
 function nearby(camera,artURL){
  for(const face of faces){
   if(!face.visible||face.group.getWorldPosition(tmp.position).distanceTo(camera.position)>8&&!face.userData.slots.some(v=>v.userData.progress))continue
   const map=face.material.map
   if(map.userData.started)continue
   map.userData.started=true
   const {books,width,stride,scale}=face.userData
   books.forEach((b,i)=>{
    const url=artURL(b.art)
    if(!images.has(url)){
     const img=new Image();img.crossOrigin='anonymous';img.src=url
     images.set(url,img.decode().then(()=>img).catch(()=>null))
     if(images.size>32)images.delete(images.keys().next().value)
    }
    images.get(url).then(img=>{
     if(!img||face.material.map!==map||!resources.has(map))return
     const size=Math.min(224,width-40),x=i%perTier*stride+(width-size)/2
     const ctx=map.image.getContext('2d')
     ctx.save();ctx.setTransform(scale,0,0,scale,0,0);ctx.translate(0,Math.floor(i/perTier)*480)
     ctx.fillStyle='#d4b888';ctx.fillRect(x,216-size/2,size,size)
     ctx.globalCompositeOperation='multiply';ctx.drawImage(img,x,216-size/2,size,size);ctx.restore()
     map.needsUpdate=true
    })
   })
  }
 }
 function animate(time,camera,active,dt,decorative,reduced){
  const z=camera.position.z
  effects.visible=decorative
  const inside=1-T.MathUtils.smoothstep(z,9,16)
  scene.fog.color.set(0x63657d).lerp(new T.Color(0x152440),inside)
  scene.fog.density=.011+.022*inside
  sun.intensity=1.36-inside*.67
  ambient.intensity=.92-inside*.33
  if(decorative&&effects.children.length){
   effects.children[0].position.set(Math.sin(time*.24)*.42,Math.sin(time*.31)*.28,0)
  }
  orbit.rotation.z=.17+Math.sin(time*.17)*.07
  flow.value=time
  clouds.position.x=Math.sin(time*.05)*3
  spin.rotation.y=.68*Math.sin(time*.29);spin.rotation.z=time*.09
  doors.forEach((door,i)=>door.rotation.y=(1-2*i)*1.55*(1-T.MathUtils.smoothstep(z,13,21))*T.MathUtils.smoothstep(z,7.08,9.04))
  // Pull the whole book past its neighbours before turning the cover out.
  // Reverse the same path on release, one volume at a time.
  const returning=volumes.some(v=>v.visible&&v.userData.progress>0&&v!==active)
  for(const v of volumes)if(v.visible){
   const state=v.userData
   const selected=v===active
   const show=selected&&(!returning||reduced)
   const p=state.progress=reduced?Number(show):T.MathUtils.clamp(state.progress+dt*(show?1.7:-2.6),0,1)
   const pull=T.MathUtils.smoothstep(p,0,.61),turn=T.MathUtils.smoothstep(p,.53,1)
   v.position.z=.231+pull*.548+turn*.18
   v.position.y=state.slot.position.y+pull*.022
   v.scale.set(.45+turn*.24,state.slot.scale.y*(1+turn*.46),.216)
   v.rotation.y=(1-turn)*pi/2
   if(turn){
    const eye=v.parent.worldToLocal(tmp.position.copy(camera.position))
    v.rotation.y+=turn*T.MathUtils.clamp(Math.atan2(eye.x-v.position.x,eye.z-v.position.z),-.7,.7)
   }
  }
  outside.visible=z>8.8
 }
 return {build,update,nearby,animate,reflect:(...args)=>reflection?.(...args),targets,dispose(){resources.forEach(x=>x.dispose());resources.clear();images.clear()}}
}
