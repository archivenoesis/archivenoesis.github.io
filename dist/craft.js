import * as T from './vendor/three.module.min.js'

const pi=Math.PI,tau=pi*2

// The recess below the great window. All of the gilt lines, star fields
// and graduations are ink on one sheet, inside a frame with real depth.
function celestialAtlas(paint,letter,dial){
 let seed=781
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 return paint(1600,750,(c,w,h)=>{
  const circle=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,tau)}
  const tint=c.createLinearGradient(0,0,w,h)
  ;['#88542f','#ffd789','#edb762','#ffeca7','#b16c38'].forEach((v,i)=>tint.addColorStop(i/4,v))
  c.fillStyle='#102138';c.fillRect(0,0,w,h)
  c.strokeStyle=tint
  for(const d of [10,18,34]){
   c.lineWidth=d===18?5:2;c.strokeRect(d,d,w-2*d,h-2*d)
  }
  for(const x of [42,w-42])for(const y of [42,h-42]){
   c.save();c.translate(x,y);c.scale(x>800?-1:1,y>375?-1:1)
   for(const r of [122,133,148,208,215]){
    c.beginPath();c.arc(0,0,r,0,pi/2);c.stroke()
   }
   dial(c,57,57,43);c.restore()
  }
  for(const [i,x] of [440,1160].entries()){
   c.save();c.translate(x,375)
   c.save();circle(0,0,284);c.clip()
   const sky=c.createRadialGradient(0,0,5,0,0,284)
   sky.addColorStop(0,'#26618a');sky.addColorStop(.67,'#143e62');sky.addColorStop(1,'#0a1c36')
   c.fillStyle=sky;c.fillRect(-284,-284,568,568)
   // A band of pale nebulae crosses both halves of the chart.
   for(let j=0;j<450;j++){
    const u=rnd()*590-295,v=(rnd()+rnd()+rnd()-1.5)*106+u*(i?.63:-.63)+76
    const r=2+rnd()*26
    circle(u,v,r);c.fillStyle=j%3?'#ace4fb0b':'#adc2ff0c';c.fill()
   }
   c.lineWidth=1.3;c.strokeStyle='#98e2ff55'
   for(let k=1;k<=6;k++){
    circle(0,0,46*k);c.stroke()
    c.beginPath();c.ellipse(0,0,46*k,284,0,0,tau);c.stroke()
   }
   for(let j=0;j<1800;j++){
    const u=rnd()*568-284,v=rnd()*568-284,r=.38+rnd()**6*1.93
    c.fillStyle=j%3?'#dfefeea8':'#ffe1a9';c.fillRect(u,v,r,r)
   }
   for(let j=0;j<18;j++){
    const a=j*2.4,d=Math.sqrt((j+.4)/18)*244
    let u=d*Math.cos(a),v=d*Math.sin(a)
    c.strokeStyle='#f7d696aa';c.lineWidth=1.6
    for(let k=0;k<6;k++){
     const f=a+k*.71+rnd()*2,step=21+rnd()*29
     c.beginPath();c.moveTo(u,v);u+=Math.cos(f)*step;v+=Math.sin(f)*step
     c.lineTo(u,v);c.stroke()
     c.fillStyle=k%3?'#fff2c6':'#ffffff'
     circle(u,v,k%3?2.4:4);c.fill()
     if(!k){c.fillRect(u-10,v-1,20,2);c.fillRect(u-1,v-10,2,20)}
    }
   }
   c.restore()
   c.strokeStyle=tint
   for(const r of [284,291,312,337,343]){
    c.lineWidth=r===284||r===337?4:1.8;circle(0,0,r);c.stroke()
   }
   for(let j=0;j<144;j++){
    c.fillStyle=tint;c.fillRect(-1,-312,2,j%6?10:21)
    if(j%6===0)letter(c,String(j/6||24),0,-324,20,36)
    c.rotate(tau/144)
   }
   c.restore()
  }
  for(const y of [141,609])dial(c,800,y,73)
  for(const x of [76,800,1524])for(let y=261;y<510;y+=57){
   c.save();c.translate(x,y);c.rotate(pi/4);c.fillStyle=tint;c.fillRect(-6,-6,12,12);c.restore()
  }
  for(const x of [116,1484]){
   const light=c.createRadialGradient(x,542,12,x,542,358)
   light.addColorStop(0,'#ffb14f78');light.addColorStop(1,'#d47a3900')
   c.fillStyle=light;c.fillRect(0,0,w,h)
  }
  for(let j=0;j<23000;j++){
   c.fillStyle=j%2?'#ffdc8914':'#07112026';c.fillRect(rnd()*w,rnd()*h,1+rnd()*3,2)
  }
 })
}

export function atlasDesk({room,own,paint,print,letter,dial,shape,box,cyl,ball,flush,wood,gold,dark,flare,effects}){
 const chart=celestialAtlas(paint,letter,dial)
 box(wood,0,1.9,-9.29,4.04,1.93,.23)
 print(room,chart,3.64,1.706,0,1.91,-9.16)
 for(const s of [-1,1]){
  const x=s*1.9
  cyl(wood,x,1.9,-9.1,.195,1.9,.195)
  for(const y of [1.1,1.22,2.6,2.72])cyl(gold,x,y,-9.1,.218,.054,.218)
  for(const w of [1.812,1.99])box(gold,s*w,1.9,-9.025,.034,1.78,.06)
  box(wood,0,1.91+s*.885,-9.1,4,.083,.28)
  box(gold,0,1.91+s*.853,-8.946,4,.026,.032)
 }
 // Recessed drawers and brass pulls under the walnut writing surface.
 box(dark,0,.49,-8.695,3.59,.95,1.246)
 for(const [y,width,d,tint] of [[.09,3.77,1.36,wood],[.174,3.71,1.34,gold],[.872,3.75,1.39,gold],[.935,3.86,1.48,wood]]){
  box(tint,0,y,-8.695,width,y===.09?.149:tint===gold?.026:.1,d)
 }
 for(const x of [-1.29,-.43,.43,1.29])for(const y of [.365,.694]){
  box(wood,x,y,-8.054,.811,.289,.105)
  box(0x723f2a,x,y,-7.995,.729,.218,.021)
  box(gold,x,y,-7.976,.25,.091,.026)
  shape(ball,gold,x,y,-7.927,.085,.085,.094)
 }
 for(const s of [-1,1]){
  for(const [u,z,h] of [[1.47,-8.59,.68],[1.23,-8.39,.43],[1.64,-8.29,.295]]){
   const x=s*u
   cyl(gold,x,1.012,z,.196,.05,.196)
   cyl(gold,x,1+h*.17,z,.052,h*.34,.052)
   cyl(gold,x,1+h*.34,z,.142,.047,.142)
   cyl(0xffdfa7,x,1+h*.67,z,.086,h*.66,.086)
   shape(ball,0xffe6ab,x,1.066+h,z,.044,.112,.044)
   flare(effects,x,1.065+h,z+.032,.97)
  }
 }
 // A bound index on a sloped book rest. The pages bow out of the gutter.
 const tilt=-.86
 box(wood,0,1.084,-8.52,.86,.205,.28)
 box(dark,0,1.174,-8.39,1.23,.779,.078,tilt)
 box(gold,0,1.012,-8.073,1.25,.058,.07)
 box(0x792428,0,1.214,-8.356,1.18,.724,.036,tilt)
 box(0xb7925d,0,1.245,-8.329,1.133,.673,.052,tilt)
 flush(room)
 const pages=paint(1024,616,(c,w,h)=>{
  const paper=c.createLinearGradient(0,0,w,0)
  for(const [at,tint] of [[0,'#c08a49'],[.08,'#ffedbc'],[.38,'#efd299'],[.49,'#bb8b55'],[.5,'#684334'],[.52,'#d4a868'],[.63,'#ffebb5'],[.91,'#fff2ca'],[1,'#b98a59']])paper.addColorStop(at,tint)
  c.fillStyle=paper;c.fillRect(0,0,w,h)
  c.strokeStyle='#893d24'
  for(const x of [0,512])for(const d of [26,36]){
   c.lineWidth=d===26?4:2;c.strokeRect(x+d,d,512-d*2,h-d*2)
  }
  c.fillStyle='#193c56';c.beginPath();c.arc(256,308,180,0,tau);c.fill()
  dial(c,256,308,176)
  letter(c,'✦',768,151,77,112,'#9d472d')
  letter(c,'Index',768,273,119,372,'#492521')
  letter(c,'Search subjects',768,376,50,371,'#663229')
  letter(c,'❦',768,477,73,96,'#9d472d')
 })
 const book=print(room,pages,1.13,.672,0,1.267,-8.31,0,tilt)
 book.geometry=own(new T.PlaneGeometry(1,1,48,1))
 const pos=book.geometry.attributes.position
 for(let i=0;i<pos.count;i++){
  const u=Math.abs(pos.getX(i))*2
  pos.setZ(i,.045*Math.sin(pi*Math.sqrt(u)))
 }
 return book
}

// Fractures run across several treads. Separate the stones along selected
// sections of the fault, keeping their bevels, inlays and rubble together.
export function causeway({outside,own,weather,box,cyl,shape,flush,ball,rock,stone,blue,gold,warm}){
 let state=7109
 const random=()=>((state=state*16807%2147483647)/2147483647)
 const material=weather(own(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))
 const vertices=[],colors=[],piecesByVertex=[],bones=[]
 const flights=[]
 const fragments=[]
 const breaks=[
  // Intact landing, sheared runs and isolated remnants. Last two values
  // are the surviving widths on either side of the centre line.
  // steps, gap, offset, rise, roll, yaw, left, right
  [7,0,0,0,0,0,1,1],[3,.55,-.15,.02,.035,-.036,1,.79],
  [1,1.04,.44,-.24,-.13,.12,.52,.93],[5,1.62,.27,-.11,-.052,.065,.87,1],
  [2,.79,-.52,-.28,.11,-.09,.97,.42],[4,1.83,-.28,.07,.043,-.14,.84,.96],
  [1,1.15,.72,-.36,-.17,.19,.36,.72],[1,.72,-.64,-.55,.12,-.12,.65,.31]
 ]
 // Side, first tread, length, lateral separation, drop, advance, roll, yaw.
 // A missing half leaves a bite out of the shorter flights.
 const fractures=[
  [[1,5,2,.18,.085,.07,-.065,.035]],
  [[1,1,2,.49,.26,.17,-.18,-.12]],
  [[-1,0,1,.87,.39,-.23,.25,.31]],
  [[-1,0,3,.61,.11,.07,.13,-.16],[-1,3,1],[1,4,1,.48,.46,.13,-.22,.26]],
  [[1,1,1]],
  [[1,0,4,.83,.35,-.12,-.14,.19],[-1,3,1,.53,.4,.28,.31,-.27]],
  [[-1,0,1]],
  [[1,0,1,1.18,.36,-.27,.38,.42]]
 ]
 let index=0,depth=13.96
 for(const [count,gap,offset,height,tilt,yaw,left,right] of breaks){
  depth+=gap
  const flight=new T.Bone()
  const i=flights.length
  flight.position.set(offset,-index*.184+height,depth)
  flight.rotation.set(i?(random()-.5)*.1:0,yaw,tilt)
  flights.push({flight,base:flight.position.y,tilt,phase:random()*tau,speed:.73/Math.sqrt(count),lift:.19/count**.6})
  outside.add(flight)
  const attached={piece:flight,treads:[]}
  const pieces=fractures[i].map(([side,start,length,gapX,drop,advance,roll,turn])=>{
   if(gapX===undefined)return null
   const pivot=new T.Group(),piece=new T.Bone()
   const center=start+(length-1)*.5
   piece.position.set(-side*1.17,center*.184,-center*.45)
   pivot.position.copy(piece.position).negate()
   pivot.position.x+=side*gapX
   pivot.position.y-=drop
   pivot.position.z+=advance
   pivot.rotation.set(roll*.63,turn,roll)
   pivot.add(piece);flight.add(pivot)
   fragments.push({pivot,roll,base:pivot.position.y,phase:random()*tau,speed:.42+random()*.39,lift:gapX*.13})
   return {piece,treads:[]}
  })
  let cut=(random()-.5)*.88
  for(let j=0;j<count;j++,index++){
   const next=T.MathUtils.clamp(cut+(random()-.5)*.86,-.53,.53)
   const seam=[cut,cut+random()*.34-.17,next+random()*.38-.19,next]
   cut=next
   for(const s of [-1,1]){
    const part=fractures[i].findIndex(([side,start,length])=>side===s&&j>=start&&j<start+length)
    const group=part<0?attached:pieces[part]
    if(group)group.treads.push({s,j,seam,w:2.47+index*.026})
   }
  }
  for(const group of [attached,...pieces])if(group)buildPiece(group)
  depth+=count*.45

  function buildPiece({piece,treads}){
   const start=vertices.length/3
   function tri(a,b,c,tint){
    vertices.push(...a,...b,...c)
    const rgb=new T.Color(tint).toArray()
    colors.push(...rgb,...rgb,...rgb)
   }
   function slab(points,x,y,z,tint){
    const rim=(scale,h)=>points.map(([u,v])=>[x+(u-x)*scale,y+h,z+(v-z)*scale])
    const rims=[rim(.975,0),rim(1,-.033),rim(.99,-.19),rim(.92,-.255)]
    for(let k=0;k<points.length;k++){
     const j=(k+1)%points.length
     tri([x,y,z],rims[0][k],rims[0][j],tint)
     tri([x,y-.33,z],rims[3][j],rims[3][k],0x433d38)
     for(let level=0;level<3;level++){
      const a=rims[level],b=rims[level+1],color=[0xdccdad,0x938473,0x635648][level]
      tri(a[k],b[k],b[j],color);tri(a[k],b[j],a[j],color)
     }
    }
   }
   for(const {s,j,seam,w} of treads){
    const z=j*.45,y=-j*.184
    const edge=Math.max(.87,w*(s<0?left:right)-random()*(i ? .38 : .1)-(i&&j===count-1?random()*.51:0)),x=s*edge
    const split=s*(.011+random()*.024)
    const outline=[-.22,-.05,.07,.22].map((v,k)=>[split+seam[k],z+v])
    outline.push([s*(edge-.08-random()*.22),z+.22],[x,z+.04+random()*.13],
     [s*(edge+random()*.19),z-.13],[s*(edge-.09),z-.22])
    if(s===1)outline.reverse()
    const fault=(seam[0]+seam[3])*.5
    slab(outline,(x+fault)*.5,y,z,[0xc6b59a,0xb5aa93,0xcfc2a9,0xbdb09e][Math.floor(random()*4)])
    for(const u of [1.12,1.21])if(edge>u+.24)box(gold,s*u,y+.006,z,.027,.012,.427)
    if(random()>.32&&edge>1.8)box(0x645a50,s*1.58,y+.005,z,.018,.009,.425)
    if(j===0||random()<.45)shape(rock,0x594d46,x*.85,y-.33,z,.6+random()*.7,.5,.42,.12,random(),.24)
    if(i>0&&j===count-1){
     for(let u=s*fault+.23;u<edge;u+=.31+random()*.41){
      const h=.28+random()**2*.91
      shape(rock,random()<.5?0x6e6760:0x484344,s*u,y-.21-h*.29,z-.07,.47+random()*.57,h,.42+random()*.27,.18,random(),random()-.5)
     }
    }
    if(j!==0||!(i===0||i===1&&s<0||i===3&&s>0||i===5&&s<0))continue
    const u=s*(edge-.21)
    box(blue,u,y+.1,z,.56,.34,.56)
    box(stone,u,y+.3,z,.63,.083,.63)
    cyl(blue,u,y+.65,z,.29,.66,.29)
    for(const v of [.38,.89,1.01,1.57])cyl(gold,u,y+v,z,.49,.066,.49)
    for(const a of [-.14,.14])for(const b of [-.14,.14])cyl(gold,u+a,y+1.3,z+b,.024,.55,.024)
    shape(ball,0xffe6ab,u,y+1.3,z,.29,.58,.29)
    shape(ball,blue,u,y+1.62,z,.5,.25,.5)
    shape(ball,gold,u,y+1.8,z,.085,.24,.085)
    warm(u,y+1.29,z+.15,1.83,piece)
   }
   for(let k=start;k<vertices.length/3;k++)piecesByVertex.push(bones.length,0,0,0)
   bones.push(piece)
   flush(piece)
  }
 }
 // One draw for the whole stair. Each vertex belongs entirely to one
 // rigid fragment, already in that fragment's local coordinates.
 const geo=own(new T.BufferGeometry())
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('skinIndex',new T.Uint8BufferAttribute(piecesByVertex,4))
 const weights=new Uint8Array(piecesByVertex.length)
 for(let i=0;i<weights.length;i+=4)weights[i]=1
 geo.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4))
 geo.computeVertexNormals()
 const stairs=new T.SkinnedMesh(geo,material)
 stairs.bind(own(new T.Skeleton(bones,bones.map(()=>new T.Matrix4()))),new T.Matrix4())
 stairs.boundingSphere=new T.Sphere(new T.Vector3(0,-2,22),15)
 stairs.userData.floating=true
 outside.add(stairs)
 // A single dynamic instance buffer holds all the levitating scree.
 const chips=own(new T.InstancedMesh(rock,weather(own(new T.MeshLambertMaterial())),86))
 const temp=new T.Object3D()
 const bits=Array.from({length:chips.count},(_,i)=>{
  const size=.055+random()**3*.68
  const {position:p}=flights[1+Math.floor(random()*(flights.length-1))].flight
  const s=random()<.68?Math.sign(p.x):-Math.sign(p.x),spread=random()**2
  const x=p.x+s*(2.7+spread*2.55),y=p.y-.55-random()*.9+spread*(random()-.5)*3,z=p.z-.4+random()*1.46
  chips.setColorAt(i,new T.Color([0x594f47,0x958873,0x746958,0xc6b69e,0x464855][i%5]))
  return {x,y,z,size,phase:random()*tau,speed:.26+random()*.49,aspect:.48+random()*.61}
 })
 chips.instanceMatrix.setUsage(T.DynamicDrawUsage)
 chips.userData.floating=true
 chips.boundingSphere=new T.Sphere(new T.Vector3(0,-2,22),15)
 outside.add(chips)
 let last=-1
 return time=>{
  if(last===time)return
  last=time
  flights.forEach(({flight,base,tilt,lift,speed,phase},i)=>{
   if(!i)return
   flight.position.y=base+lift*Math.sin(time*speed+phase)
   flight.rotation.z=tilt+lift*.21*Math.sin(time*speed*.71+phase)
  })
  for(const {pivot,roll,base,phase,speed,lift} of fragments){
   const a=time*speed+phase
   pivot.position.y=base+lift*Math.sin(a)
   pivot.rotation.z=roll+lift*.37*Math.sin(a*.81)
  }
  bits.forEach(({x,y,z,size,phase,speed,aspect},i)=>{
   const a=time*speed+phase
   temp.position.set(x+.15*Math.sin(a*.72),y+.43*Math.sin(a),z+.18*Math.cos(a*.75))
   temp.rotation.set(a*.46,a*.29+phase,a*.36)
   temp.scale.set(size,size*aspect,size*.72)
   temp.updateMatrix();chips.setMatrixAt(i,temp.matrix)
  })
  chips.instanceMatrix.needsUpdate=true
  // Update the transforms used by the shared trim buffers before upload.
  for(const {flight} of flights)flight.updateMatrixWorld()
  return true
 }
}

// Loose leaves caught in the updrafts either side of the island.
export function loosePages({outside,own,paint}){
 const map=paint(192,256,(c,w,h)=>{
  c.fillStyle='#fff1cd';c.fillRect(0,0,w,h)
  c.strokeStyle='#ae7540';c.lineWidth=3;c.strokeRect(6,6,w-12,h-12)
  c.fillStyle='#374567'
  c.fillRect(67,26,58,6)
  for(let i=0;i<17;i++){
   const y=49+i*10
   for(let j=0;j<(i%6===5?3:6);j++)c.fillRect(24+j*24,y,16+5*Math.sin(i*7+j*3),3)
  }
  c.fillRect(89,232,14,3)
 })
 const leaves=[
  // anchor, length, phase, bank
  [-30,15,18,2.85,.2,-.6],[-23,19,11,2.05,1.7,.81],
  [-26,-4,21,2.49,4.3,.47],[27,17,17,2.67,3.1,-.54],[32,2,9,2.23,5.2,.79]
 ].map(([x,y,z,size,phase,bank])=>{
  const geo=own(new T.PlaneGeometry(.75,1,4,12))
  geo.attributes.position.setUsage(T.DynamicDrawUsage)
  geo.boundingSphere=new T.Sphere(new T.Vector3(),.8)
  const mat=own(new T.MeshLambertMaterial({map,side:T.DoubleSide,transparent:true,emissive:0x655543}))
  mat.forceSinglePass=true
  const page=new T.Mesh(geo,mat)
  page.scale.setScalar(size)
  page.userData.floating=true
  outside.add(page)
  return {page,x,y,z,phase,bank}
 })
 const eye=new T.Vector3(),inverse=new T.Quaternion()
 return (time,camera,enabled,day)=>{
  inverse.copy(camera.quaternion).invert()
  const gust=Math.sin(time*.41)+.38*Math.sin(time*.77)
  for(const {page,x,y,z,phase,bank} of leaves){
   page.visible=enabled
   if(!enabled)continue
   const a=time*(.22+.018*phase)+phase,b=time*.81+phase
   page.position.set(x+2.6*Math.sin(a)+gust,y+1.64*Math.cos(a*1.36)+.31*Math.sin(b),z+2*Math.cos(a))
   // Fade out near the sightline to the doors during orbit and approach.
   eye.copy(page.position).sub(camera.position).applyQuaternion(inverse)
   if(eye.z>page.scale.x){page.visible=false;continue}
   page.material.emissiveIntensity=.08+.92*day
   page.material.opacity=T.MathUtils.smoothstep(Math.hypot(eye.x,eye.y)/Math.max(1,-eye.z),.21,.39)
   if(!page.material.opacity){page.visible=false;continue}
   page.rotation.set(.24+.66*Math.sin(b*.68),.75*Math.sin(a+gust*.36),bank+.45*Math.cos(b*.57),'YXZ')
   // A travelling bend reaches the trailing corners a little later.
   const {position,uv}=page.geometry.attributes
   for(let i=0;i<position.count;i++){
    const u=uv.getX(i)-.5,v=uv.getY(i)-.5
    position.setZ(i,.11*Math.sin(6*v+u-b*1.83)+.29*u*v*Math.cos(b)+.28*v*v)
   }
   position.needsUpdate=true
   page.geometry.computeVertexNormals()
  }
 }
}

// Both sides of the roof use this footprint. The interior follows the
// copper shell and the rear pitch, inset by the thickness of the frame.
const roofProfile={
 centerZ:2,spring:16.92,radius:7.37,height:4.37,
 eave:16.46,run:7.96,rise:3.18,clockY:17.62,hands:[[-1,126],[1.04,193]]
}

// Oxidised sheet copper with staggered folded joints and rain streaks.
export function observatory({own,outside,paint,weather,shape,box,cyl,ball,band,rock:rockGeometry,dome,spire,stone,gold,blue,grain,flush,warm}){
 let state=2497
 const rnd=()=>((state=state*16807%2147483647)/2147483647)
 const copper=paint(1024,512,(c,w,h)=>{
  for(let j=0;j<16;j++)for(let i=-1;i<16;i++){
   const x=i*64+(j%2)*32,y=j*32
   const b=22+rnd()*19,shade=c.createLinearGradient(x,y,x+4,y+32)
   shade.addColorStop(0,'rgb('+b+' '+(b+29)+' '+(b+44)+')')
   shade.addColorStop(.89,'rgb('+(b+17)+' '+(b+51)+' '+(b+62)+')')
   shade.addColorStop(1,'#0b1922')
   c.fillStyle=shade;c.fillRect(x,y,64,32)
   c.fillStyle='#b1d3c873';c.fillRect(x+1,y,1,32)
   c.fillStyle='#071d22a0';c.fillRect(x,y,1,32)
  }
  for(let i=0;i<39000;i++){
   c.fillStyle=i%4?'#9edad114':'#13101d30'
   c.fillRect(w*rnd(),h*rnd(),1+rnd()*3,1+rnd()**3*41)
  }
 })
 copper.wrapS=copper.wrapT=T.RepeatWrapping
 copper.repeat.set(4,1)
 const metal=weather(own(new T.MeshPhongMaterial({map:copper,bumpMap:grain,bumpScale:.073,specular:0x5a747a,shininess:21})))
 const dark=0x172539,patina=0x42636a,lit=0xffe6ab
 const {centerZ,spring,radius,height,eave,run,rise}=roofProfile
 const shell=new T.Mesh(own(new T.SphereGeometry(radius,64,24,0,tau,0,pi/2)),metal)
 shell.position.set(0,spring,centerZ);shell.scale.y=height/radius;outside.add(shell)
 const rib=own(new T.TorusGeometry(1,.0056,4,36,pi))
 for(let i=0;i<16;i++)shape(rib,gold,0,spring,centerZ,radius+.02,height+.03,radius+.02,0,i*pi/16)
 for(const [y,d,h,tint] of [[16.66,14.9,.55,blue],[16.5,15.15,.14,gold],[16.99,15.12,.15,stone],[17.12,14.93,.08,gold],[21.24,2.68,.2,patina],[21.4,2.82,.12,gold],[21.57,2.37,.24,blue],[22.69,2.35,.13,stone],[22.78,2.46,.07,gold]])cyl(tint,0,y,centerZ,d,h,d)
 for(let i=0;i<32;i++){
  const a=i*pi/16
  shape(ball,gold,7.44*Math.sin(a),16.73,centerZ+7.44*Math.cos(a),.13,.23,.13)
  if(i%2)continue
  cyl(stone,.99*Math.sin(a),22.16,centerZ+.99*Math.cos(a),.115,1.03,.115)
 }
 cyl(lit,0,22.16,centerZ,1.56,1.02,1.56)
 warm(0,22.16,centerZ,4.9)
 shape(dome,patina,0,22.8,centerZ,2.36,1.89,2.36)
 shape(spire,gold,0,24.3,centerZ,.43,1.74,.43)
 shape(ball,gold,0,24.08,centerZ,.47,.47,.47)
 // A slate transept covers the rear of the roof. Stone voussoirs frame a
 // clock on the gable and dormers rise out of both pitches.
 box(dark,0,16.34,-.26,15.84,.23,20.53)
 const length=Math.hypot(rise,run),angle=Math.atan2(rise,run)
 const pitch=own(new T.BoxGeometry(length,.17,8.85))
 const slates=own(copper.clone())
 slates.repeat.set(1.29,1.7);slates.needsUpdate=true
 const slate=weather(own(new T.MeshPhongMaterial({map:slates,color:0xb8bdd4,specular:0x354759,shininess:18})))
 const profile=new T.Shape()
 profile.moveTo(-run,0);profile.lineTo(0,rise);profile.lineTo(run,0);profile.closePath()
 const gable=new T.Mesh(own(new T.ExtrudeGeometry(profile,{depth:8.54,bevelEnabled:false})),weather(own(new T.MeshLambertMaterial({color:blue}))))
 gable.position.set(0,eave-.04,-10.56);outside.add(gable)
 for(const s of [-1,1]){
  const roof=new T.Mesh(pitch,slate)
  roof.position.set(s*run/2,eave+rise/2,-6.29);roof.rotation.z=-s*angle;outside.add(roof)
  for(let j=0;j<17;j++)box(patina,s*run/2,16.57+rise/2,-10.6+j*.54,length,.07,.058,0,0,-s*angle)
  for(const [y,h,tint] of [[16.37,.24,stone],[16.53,.057,gold],[16.7,.046,gold]]){
   box(tint,s*run/2,y+rise/2,-10.71,length+.43,h,.38,0,0,-s*angle)
  }
  for(let j=0;j<12;j++)box(stone,s*(j+.5)*.61,16.44+(11-j)*.12,-10.59,.143,.22+j*.24,.12)
  for(let j=0;j<3;j++){
   const z=-9.45+j*1.9
   box(blue,s*5.68,17.61,z,1.6,1.04,1.17)
   box(lit,s*6.49,17.63,z,.035,.72,.79)
   for(let k=-1;k<=1;k++)box(stone,s*6.52,17.63,z+k*.42,.12,.93,.073)
   for(const k of [-1,1])box(patina,s*5.72,18.32,z+k*.37,1.92,.12,.93,k*.53)
   box(gold,s*6.51,17.15,z,.17,.082,1.37)
  }
  for(const [x,z] of [[7.55,-9.93],[7.67,-1.69],[7.67,1.85]]){
   box(stone,s*x,16.87,z,.68,1.13,.68)
   cyl(gold,s*x,17.47,z,.86,.12,.86)
   shape(spire,patina,s*x,18.42,z,.9,1.8,.9)
   shape(ball,gold,s*x,19.36,z,.19,.25,.19)
  }
  // Projecting cornices and alternating brass balusters along the eaves.
  for(const y of [16.59,17.11])box(y>17?gold:stone,s*8,y,-.31,.21,.085,20.24)
  for(let k=0;k<=80;k++)cyl(k%4?patina:stone,s*8,16.85,k/4-10.31,k%4?.054:.14,.5,k%4?.054:.14)
  for(const [x,z,h,r] of [[7.6,5,14.12,1.1],[7.9,-4,17.42,1.32],[6.36,9.3,16.96,1.54]]){
   for(let i=0;i<5;i++){
    const d=r*(2.34-i*.405)
    cyl(i%2?patina:gold,s*x,h+.16+i*r*.69,z,d,.068,d)
   }
  }
 }
 const dial=paint(512,512,(c,w,h)=>{
  c.translate(w/2,h/2);c.fillStyle='#152437';c.fillRect(-256,-256,w,h)
  c.strokeStyle='#ffce78';c.lineWidth=6
  for(const r of [136,144,227,251]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
  c.font='bold 46px Georgia';c.textAlign='center';c.fillStyle='#fff1b6'
  for(const hour of ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']){
   c.fillText(hour,0,-168);c.fillRect(-4,-250,8,20)
   c.beginPath();c.ellipse(0,69,14,58,0,0,tau);c.stroke();c.rotate(pi/6)
  }
  for(const [a,len] of roofProfile.hands){
   c.save();c.rotate(a);c.fillRect(-10,-len,20,len+42);c.restore()
  }
 })
 const clock=new T.Mesh(own(new T.CircleGeometry(1.12,64)),own(new T.MeshBasicMaterial({map:dial})))
 clock.rotation.y=pi;clock.position.set(0,roofProfile.clockY,-10.83);outside.add(clock)
 for(const r of [1.14,1.23,1.3])shape(band,gold,0,roofProfile.clockY,-10.85,r,r,5)
 // Stone path, coping and lamps around the rear gardens.
 for(const s of [-1,1]){
  for(let j=0;j<31;j++){
   const z=-10.9+j*.78
   box(0x897b6d,s*9.44,.022,z,2.26,.028,.025)
   for(const x of [8.76,10.42])box(0x776252,s*x,.029,z,.09,.037,.77)
   if(j%5)continue
   const x=s*10.39
   box(blue,x,.35,z,.35,.69,.35)
   box(gold,x,.71,z,.46,.065,.46)
   shape(ball,lit,x,.94,z,.27,.45,.27)
   warm(x,.98,z,2.4)
  }
  for(let i=0;i<220;i++){
   const x=s*(10.92+rnd()*5),z=rnd()*20-10,y=.32+rnd()*.62
   shape(rockGeometry,[0x213e37,0x42563e,0x567056,0x3d5348][i%4],x,-.42+y*.36,z,1+rnd(),y*1.4,.88+rnd(),0,i)
   if(i%3===0)shape(rockGeometry,i%2?0xd3a575:0xbda4cb,x,y-.25,z,.12,.24,.12)
  }
 }
 flush(outside)
}

export function innerRoof({room,own,paint,chart,shape,box,band,ball,wood,gold,flare,effects,glow}){
 const {centerZ,spring,radius,height,eave,run,rise}=roofProfile
 const R=radius-.71,base=spring-.52,deck=eave-.51
 const join=centerZ-R-.2,back=-9.43,front=9.18,half=7.05,lit=0xffe6ab
 // Match the exterior ellipsoid. Project the chart along the vertical
 // axis so the zenith stays closed and no seam cuts through a figure.
 const cap=own(new T.SphereGeometry(R,64,18,0,tau,0,pi/2))
 const {position,uv}=cap.attributes
 for(let i=0;i<position.count;i++){
  uv.setXY(i,.5+position.getX(i)/(2*R),.5+position.getZ(i)/(2*R))
 }
 const shell=new T.Mesh(cap,own(new T.MeshBasicMaterial({map:chart,side:T.BackSide})))
 shell.position.set(0,base,centerZ);shell.scale.y=height/R
 room.add(shell)
 // The flat spandrels close the four corners around the drum.
 const outline=new T.Shape()
 outline.moveTo(-half,join);outline.lineTo(half,join);outline.lineTo(half,front);outline.lineTo(-half,front)
 outline.closePath()
 const opening=new T.Path()
 opening.absarc(0,centerZ,R,0,tau,true);outline.holes.push(opening)
 const trim=own(new T.MeshBasicMaterial({color:0x122442,side:T.DoubleSide}))
 const border=paint(768,768,(c,w)=>{
  c.translate(w/2,w/2)
  const shade=c.createRadialGradient(0,0,349,0,0,496)
  shade.addColorStop(0,'#030816');shade.addColorStop(.55,'#1b4261');shade.addColorStop(1,'#0b1222')
  c.fillStyle=shade;c.fillRect(-384,-384,w,w)
  c.strokeStyle='#cf9c57';c.lineWidth=2
  for(const r of [368,373,388]){
   c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
  }
  for(let i=0;i<4;i++){
   c.rotate(pi/2)
   c.strokeRect(0,0,365,365)
   c.save();c.translate(312,312)
   for(const r of [31,36,44]){
    c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
   }
   for(let k=0;k<8;k++){
    c.rotate(pi/4);c.beginPath();c.moveTo(-5,0);c.lineTo(0,k%2?18:30);c.lineTo(5,0)
    c.fillStyle=k%2?'#cf9c57':'#ffdfa0';c.fill()
   }
   c.restore()
  }
 })
 const surround=own(new T.ShapeGeometry(outline,32))
 const vertices=surround.attributes.position
 for(let i=0;i<vertices.count;i++){
  surround.attributes.uv.setXY(i,.5+vertices.getX(i)/(2*half),.5+(centerZ-vertices.getY(i))/(2*half))
 }
 const corners=new T.Mesh(surround,own(new T.MeshBasicMaterial({map:border})))
 corners.rotation.x=pi/2;corners.position.y=deck
 const drum=new T.Mesh(own(new T.CylinderGeometry(R,R,base-deck,64,1,true)),trim)
 drum.position.set(0,(base+deck)/2,centerZ)
 room.add(corners,drum)
 const rib=own(new T.TorusGeometry(1,.007,4,24,Math.acos(.345)))
 for(let j=0;j<8;j++){
  const a=(j+.5)*pi/4
  shape(rib,gold,0,base,centerZ,R-.07,height-.08,R-.07,0,a)
 }
 for(const [r,y,tint] of [[R,deck,wood],[R-.07,deck-.06,gold],[R-.05,base,gold],
  [R*.88,base+height*Math.sqrt(1-.88**2)-.1,gold],[R*.34,base+height*Math.sqrt(1-.34**2)-.1,gold]]){
  shape(band,tint,0,y,centerZ,r,r,5,pi/2)
 }
 for(let j=0;j<32;j++){
  const a=j*pi/16,x=(R-.08)*Math.sin(a),z=centerZ+(R-.08)*Math.cos(a)
  box(gold,x,(base+deck)/2,z,.078,base-deck,.08,0,a)
  if(j%2===0)shape(ball,lit,x,deck-.1,z,.102,.104,.102)
 }
 flare(effects,0,base+height-.18,centerZ,4.8,glow)

 // The clock gable continues over the rear gallery. Its rafters have the
 // same slope as the slates, and meet the dome at a transverse beam.
 const ridge=eave+rise-.64,angle=Math.atan2(rise,run),edge=ridge-half*rise/run
 const mid=(back+join)/2,span=join-back
 const panels=paint(640,384,(c,w,h)=>{
  const blue=c.createLinearGradient(0,0,w,0)
  for(const [k,color] of [[0,'#091325'],[.45,'#173964'],[1,'#0b1932']])blue.addColorStop(k,color)
  c.fillStyle=blue;c.fillRect(0,0,w,h)
  let seed=443
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<1650;i++){
   c.fillStyle=i%9?'#99caff87':'#ffdf9f'
   const r=1+rnd()**5*2;c.fillRect(rnd()*w,rnd()*h,r,r)
  }
  c.strokeStyle='#e4b462';c.lineWidth=2
  for(const d of [14,22])c.strokeRect(d,d,w-d*2,h-d*2)
  // The Moon waxes toward the centre of each panel, then wanes.
  for(const y of [77,307]){
   c.beginPath();c.moveTo(36,y);c.lineTo(w-36,y);c.stroke()
   for(let i=0;i<24;i++)c.fillRect(43+i*24,y-3,6,6)
  }
  for(let i=-2;i<=2;i++){
   const x=w/2+i*116,r=i===0?65:39
   c.beginPath();c.arc(x,192,r+6,0,tau);c.stroke()
   c.beginPath();c.arc(x,192,r,0,tau);c.fillStyle='#ffdfa4';c.fill()
   c.save();c.clip()
   if(i){
    c.beginPath();c.arc(x+Math.sign(i)*(3-Math.abs(i))*.5*r,192,r,0,tau)
    c.fillStyle='#142343';c.fill()
   }
   c.restore()
  }
 })
 const gable=new T.Shape()
 gable.moveTo(-half,deck);gable.lineTo(-half,edge);gable.lineTo(0,ridge)
 gable.lineTo(half,edge);gable.lineTo(half,deck);gable.closePath()
 const end=own(new T.ShapeGeometry(gable))
 for(const z of [back,join]){
  const wall=new T.Mesh(end,trim);wall.position.z=z;room.add(wall)
 }
 const slant=half/Math.cos(angle)
 const panel=own(new T.PlaneGeometry(slant,span))
 const enamel=own(new T.MeshBasicMaterial({map:panels,side:T.DoubleSide}))
 for(const s of [-1,1]){
  const ceiling=new T.Mesh(panel,enamel)
  ceiling.position.set(s*half/2,(ridge+edge)/2,mid)
  ceiling.rotation.set(pi/2,0,-s*angle,'ZXY');room.add(ceiling)
  box(wood,s*6.94,15.6,0,.32,.77,18.8)
  for(const y of [15.21,15.73,15.9])box(gold,s*6.76,y,0,.09,.055,18.8)
  box(wood,s*6.97,deck,mid,.2,.8,span)
  for(const z of [back+.12,join-.12]){
   box(wood,s*half/2,(ridge+edge)/2-.1,z,slant,.19,.23,0,0,-s*angle)
   box(gold,s*half/2,(ridge+edge)/2-.2,z,slant,.047,.24,0,0,-s*angle)
  }
 }
 box(wood,0,ridge-.16,mid,.29,.32,span)
 box(gold,0,ridge-.335,mid,.15,.045,span)
 for(const z of [back+.13,join,front-.09]){
  box(wood,0,deck-.19,z,14,.43,.26)
  for(const y of [deck-.42,deck-.12])box(gold,0,y,z,14,.05,.29)
 }
 // Exposed braces on the inside of the clock gable.
 for(const s of [-1,1]){
  box(gold,2.57*s,17,back+.1,.065,2.21,.1)
  box(wood,3.735*s,16.53,back+.12,2.56,.095,.11,0,0,s*.425)
 }
 const {clockY,hands}=roofProfile
 for(const r of [.61,.72])shape(band,gold,0,clockY,back+.15,r,r,3)
 for(let i=0;i<12;i++){
  const a=i*pi/6
  shape(ball,lit,.665*Math.sin(a),clockY+.665*Math.cos(a),back+.17,.062,.062,.062)
 }
 // From inside, the same hands are seen from behind.
 for(const [a,len] of hands){
  const offset=(len-42)*.0014
  box(gold,-offset*Math.sin(a),clockY+offset*Math.cos(a),back+.16,.065,(len+42)*.0028,.084,0,0,a)
 }
}

// The inner gallery reveals line up with the lower arches in the outer wall.
export const galleryWindows={spacing:3.2,width:1.12,side:[-4.8,-1.6,1.6,4.8],rear:[-3.2,3.2]}

// Leaded glass and structural tracery are separate. The wheel and rose have
// equal horizontal and vertical scale even in very tall windows.
export function clerestory({room,own,paint,print,shape,cyl,box,band,ball,flush,gold,ivory,flare,effects,blueHaze}){
 let seed=114
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const bronze=0x736047,slate=0x484353
 const glass=(width,height,roseY,count,slender=false)=>paint(width,height,(c,w,h)=>{
  c.clearRect(0,0,w,h)
  c.translate(w/2,0)
  const peak=w*.56,r=w*.466
  c.beginPath();c.moveTo(-r,h);c.lineTo(-r,peak)
  c.quadraticCurveTo(-r,w*.19,0,w*.022)
  c.quadraticCurveTo(r,w*.19,r,peak);c.lineTo(r,h);c.closePath()
  c.lineWidth=w*.022;c.strokeStyle='#c79d56';c.stroke();c.clip()
  const g=c.createRadialGradient(0,roseY,0,0,roseY,h*.78)
  ;['#e8f6ff','#75bcee','#344e91','#141f45','#091733'].forEach((s,i)=>g.addColorStop(i*.25,s))
  c.fillStyle=g;c.fillRect(-w/2,0,w,h)
  const diamond=(x,y,a,b,color)=>{
   c.beginPath();c.moveTo(x,y-b);c.lineTo(x+a,y);c.lineTo(x,y+b);c.lineTo(x-a,y);c.closePath()
   c.fillStyle=color;c.fill();c.stroke()
  }
  c.strokeStyle='#0a143296';c.lineWidth=1.8
  for(let i=-11;i<=11;i++)for(let j=0;j<h/(w*.066)+1;j++)
   diamond(i*w*.045,(j+(i%2)*.5)*w*.066,w*.045,w*.033,['#dbf8ff4d','#46b8da44','#332c7161','#f7eabe45'][Math.floor(rand()*4)])
  const lead='#101a34'
  const circle=(x,y,r,color)=>{
   c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();c.stroke()
  }
  const radius=w*.34
  for(let j=-1;j<=1;j++){
   const x=w*.286*j,top=roseY+radius*(j===0?1.04:.61),a=w*.126
   c.save();c.translate(x,top)
   c.beginPath();c.moveTo(-a,h);c.lineTo(-a,a*2)
   c.quadraticCurveTo(-a,a*.78,0,0);c.quadraticCurveTo(a,a*.78,a,a*2);c.lineTo(a,h)
   c.strokeStyle=lead;c.lineWidth=w*.023;c.stroke();c.strokeStyle='#e2ba79';c.lineWidth=w*.004;c.stroke();c.clip()
   c.strokeStyle='#293759';c.lineWidth=w*.006
   for(let y=a*1.44;y<h;y+=a*2.2){
    c.fillStyle='#86c5f238';c.fillRect(-a,y-a,a*2,2*a)
    diamond(0,y,a*.82,a*1.06,'#335aab83')
    diamond(0,y,a*.54,a*.81,'#97ebffb0')
    circle(0,y,a*.28,'#e1c892')
    for(const sign of [-1,1]){
     circle(sign*a*.83,y+a*.82,a*.26,'#732f4f')
     circle(sign*a*.83,y+a*.82,a*.14,'#ffc765')
    }
   }
   c.restore()
  }
  c.save();c.translate(0,roseY);c.scale(radius/250,radius/250)
  c.strokeStyle=lead;c.lineWidth=9
  circle(0,0,257,'#cca064');circle(0,0,245,'#24315e')
  for(let i=0;i<count;i++){
   c.rotate(tau/count)
   c.beginPath();c.moveTo(0,36);c.bezierCurveTo(-31,89,-64,168,0,214);c.bezierCurveTo(64,168,31,89,0,36)
   c.fillStyle=i%2?'#76cef7':'#388abd';c.fill();c.stroke()
   diamond(0,132,22,62,i%2?'#e6faff':'#ffe09c')
   circle(0,218,14,'#ffe494')
   c.save();c.rotate(pi/count);circle(0,203,23,'#823c57');circle(0,203,10,'#ffc04b');c.restore()
  }
  circle(0,0,62,'#f7be62');circle(0,0,48,'#fcffe7')
  c.restore()
  // Uneven transmission and fine striations within each pane.
  const flecks=slender?3200:26000
  for(let j=0;j<flecks;j++){
   c.fillStyle=j%3?'#08236218':'#fffede30'
   c.fillRect((rand()-.5)*w,rand()*h,rand()*12,rand()*23)
  }
  const shade=c.createLinearGradient(-w/2,0,w/2,0)
  ;['#03071dec','#0e133719','#e2feff12','#0e133719','#03071dec'].forEach((s,i)=>shade.addColorStop(i*.25,s))
  c.fillStyle=shade;c.fillRect(-w/2,0,w,h)
 })
 const big=glass(896,2048,536,16),small=glass(576,744,292,12),portal=glass(640,960,346,14)
 const narrow=glass(320,960,179,8,true),tint=new T.Color()
 const archPath=new T.QuadraticBezierCurve3(new T.Vector3(-.47,-.56,0),new T.Vector3(-.47,-.19,0),new T.Vector3(0,-.022,0))
 const half=own(new T.TubeGeometry(archPath,10,.017,4,false))
 const ring=own(new T.TorusGeometry(1,.044,6,44))
 // Unit-width frames, grouped by wall to batch their mouldings together.
 function lancet(x,top,w,h,map,y,petals){
  const pane=print(mount,map,w,h,x,top-h/2,0).material
  pane.alphaTest=.4;pane.color=tint
  if(map===narrow){
   // Small windows share the painted tracery, with real recessed sills,
   // splayed jambs and an arch in front of the glass.
   const bottom=top-h,length=h-.56*w
   box(0x151828,x,top-h/2,-.062,w+.09,h+.08,.08)
   for(const s of [-1,1]){
    shape(half,gold,x,top,.047,w,w,w,0,s<0?0:pi)
    box(bronze,x+s*w*.5,bottom+length/2,.089,.05,length,.22,0,s*.13)
    box(gold,x+s*w*.464,bottom+length/2,.046,.023,length,.035)
    box(gold,x+s*w*.513,bottom+length/2,.203,.026,length,.033)
    box(gold,x+s*w*.50,bottom+length,.119,.099,.066,.23)
   }
   box(bronze,x,bottom,.12,w+.11,.134,.47)
   box(gold,x,bottom+.06,.339,w+.12,.029,.052)
   shape(ball,gold,x,top+.006,.075,.082,.103,.075)
   return
  }
  const center=top-y*w,r=w*.345
  for(const s of [-1,1]){
   for(const [tint,k,depth] of [[slate,1.1,.035],[ivory,1.04,.078],[bronze,1,.124],[gold,.97,.149]]){
    shape(half,tint,x,top,.01+depth,w*k,w*k,w*k,0,s<0?0:pi)
    const height=h-.56*w*k
    cyl(tint,x+s*.47*w*k,top-h+height/2,.01+depth,w*k*.037,height,w*k*.037)
   }
   for(const level of [top-h+.095,top-.56*w]){
    box(bronze,x+s*.49*w,level,.13,.34,.15,.34)
    box(gold,x+s*.49*w,level+.081,.15,.37,.033,.35)
   }
  }
  shape(ring,slate,x,center,.063,r,r,1.35)
  for(const k of [1.045,.935,.24]){
   shape(band,gold,x,center,.136,r*k,r*k,1.7)
  }
  for(let j=0;j<petals;j++){
   const a=tau*(j+.5)/petals
   box(bronze,x+.51*r*Math.sin(a),center+.51*r*Math.cos(a),.066,.035,r*.56,.07,0,0,-a)
   shape(ball,gold,x+.81*r*Math.sin(a),center+.81*r*Math.cos(a),.088,.075,.075,.068)
  }
  const bottom=top-h
  box(ivory,x,bottom,.12,w+.3,.17,.4)
  box(gold,x,bottom+.11,.23,w+.4,.045,.33)
  for(const sign of [-1,1]){
   const len=center-r-bottom
   cyl(bronze,x+sign*w*.144,bottom+len/2,.055,.068,len,.068)
  }
  box(gold,x,top-.05,.18,.18,.18,.2,0,0,pi/4)
 }
 let mount
 for(const z of [-9.21,9.03]){
  mount=new T.Group();mount.position.z=z;mount.rotation.y=z<0?0:pi;room.add(mount)
  if(z<0){
   lancet(0,13.68,4.51,10.75,big,536/896,16)
   for(const x of galleryWindows.rear)lancet(x,6.33,galleryWindows.width,2.68,narrow)
  }
  else lancet(0,13.53,4.51,6.81,portal,346/640,14)
  for(const s of [-1,1]){
   lancet(s*4.25,13.08,3.08,3.94,small,292/576,12)
   for(const x of [2.58,5.98]){
    cyl(ivory,s*x,11.05,.28,.24,3.52,.24)
    for(const h of [9.48,9.67,12.44,12.56])cyl(gold,s*x,h,.28,.34,.068,.34)
    shape(ball,bronze,s*x,12.8,.28,.31,.65,.31)
    shape(ball,gold,s*x,13.16,.28,.112,.19,.112)
   }
  }
  flush(mount)
 }
 for(const s of [-1,1]){
  mount=new T.Group();mount.position.x=s*6.87;mount.rotation.y=-s*pi/2;room.add(mount)
  for(const x of [-5,0,5])lancet(x,14.25,3.68,4.72,small,292/576,12)
  for(const x of galleryWindows.side)lancet(x,6.33,galleryWindows.width,2.68,narrow)
  flush(mount)
  // The lower light wells turn inward to the gaps between fixed bookcases.
  mount=new T.Group();mount.position.x=s*6.28;mount.rotation.y=-s*pi/2;room.add(mount)
  for(const x of [-2.5,2.5]){
   lancet(x,2.94,.78,2.46,narrow)
   box(slate,x,.22,.105,.91,.42,.37)
   box(0x281e22,x,.247,.291,.74,.206,.025)
   box(gold,x,.315,.31,.66,.014,.017)
   box(gold,x,.179,.31,.66,.014,.017)
   box(gold,x,.247,.316,.106,.106,.024,0,0,pi/4)
   box(bronze,x,.079,.141,.99,.158,.44)
   for(const sign of [-1,1]){
    cyl(ivory,x+sign*.437,1.77,.272,.109,2.88,.109)
    for(const y of [.51,2.51,2.99])cyl(gold,x+sign*.437,y,.272,.132,.066,.132)
   }
  }
  flush(mount)
  flare(effects,s*4.25,11.49,-8.82,3.95,blueHaze)
 }
 flare(effects,0,10.98,-8.76,6.8,blueHaze)
 return {tint,narrow}
}

// Bake the fine twigs once. Crossed silhouettes and layered crowns give
// the trees volume even from above, with no camera-facing rotation.
export function boughs({own,paint,outside,trees}){
 if(!trees.length)return ()=>{}
 let seed=782
 const rng=()=>((seed=seed*16807%2147483647)/2147483647)
 // A temporary canvas stamps the atlas without registering an extra texture.
 const needles=document.createElement('canvas')
 needles.width=384;needles.height=192
 {
  const c=needles.getContext('2d'),w=needles.width
  const twig=(x,y,u,v,size,color)=>{
   c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=size;c.stroke()
  }
  c.lineCap='round'
  twig(0,96,378,96,5,'#7d6a47')
  for(let j=0;j<54;j++){
   const t=j/55,x=t*355,side=j%2?1:-1
   const spread=(.63+.37*rng())*Math.sin(pi*(.09+.9*t))**.67
   const dx=(w-x)*.3+16,dy=side*79*spread
   twig(x,96,x+dx,96+dy,3,'#40543c')
   for(let k=0;k<26;k++){
    const f=k/26,u=x+f*dx,v=96+f*dy
    const a=(k%2?-.53:.53)+Math.atan2(dy,dx)
    const len=(.55+rng()*.62)*(20-9*f)
    const hue=85+rng()*24,light=25+t*20+f*17+rng()*13
    twig(u,v,u+len*Math.cos(a),v+len*Math.sin(a),2+rng()*3,'hsl('+hue+' 34% '+light+'%)')
   }
  }
 }
 // One atlas for the profile, the overhead view and the close-up bough.
 const sheet=Math.min(innerWidth,innerHeight)<600?512:1024
 const atlas=paint(sheet,sheet,c=>{
  c.scale(sheet/1024,sheet/1024)
  const branch=(x,y,a,length,width)=>{
   c.save();c.translate(x,y);c.rotate(a)
   c.drawImage(needles,0,-width/2,length,width)
   c.restore()
  }
  c.fillStyle='#644633'
  c.beginPath();c.moveTo(233,1018);c.lineTo(256,36);c.lineTo(279,1018);c.fill()
  for(let level=0;level<18;level++){
   const t=level/18,y=798-t*795
   for(let j=0;j<8;j++){
    const reach=Math.sin(j*2.4+level)*(.71+.29*rng())
    const len=234*(1-t)**.76
    c.globalAlpha=.72+.28*rng()
    branch(256,y+rng()*19,(reach<0?pi:0)+Math.sign(reach)*(.41-.79*t-rng()*.35),
     13+Math.abs(reach)*len,14+len*(.18+rng()*.21))
   }
  }
  branch(256,97,-pi/2,94,38)
  c.globalAlpha=1
  for(let j=0;j<42;j++)branch(768,256,j*2.4,162+90*rng(),96+rng()*70)
  c.drawImage(needles,520,644,496,248)
 })
 // Keep each plane's lighting radial on both sides, including in shadow.
 const foliage=own(new T.MeshLambertMaterial({map:atlas,vertexColors:true,side:T.DoubleSide,alphaTest:.36,alphaToCoverage:true}))
 foliage.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
   '#include <normal_fragment_begin>\nnormal*=faceDirection;')
 }
 function geometry(detail){
  const positions=[],uv=[],colors=[],normals=[],indices=[]
  const vertex=(x,y,z,u,v,shade,nx,ny,nz)=>{
   positions.push(x,y,z)
   uv.push(u/1024,1-v/1024)
   colors.push(.33*shade,.60*shade,.67*shade)
   const d=Math.hypot(nx,ny,nz)
   normals.push(nx/d,ny/d,nz/d)
  }
  if(!detail){
   // Six radial half-profiles. The three spreading skirts fill the gaps
   // when looking down from an elevated orbit.
   for(let j=0;j<6;j++){
    const x=Math.cos(j*pi/3),z=Math.sin(j*pi/3),i=positions.length/3
    for(const t of [0,1]){
     vertex(0,t,0,256,1023-t*1022,.28+.27*t,x,.7,z)
     vertex(x*.31,t,z*.31,j%2?2:510,1023-t*1022,.99+.63*t,x,.88,z)
    }
    indices.push(i,i+1,i+2,i+2,i+1,i+3)
   }
   for(let k=0;k<3;k++){
    const i=positions.length/3,y=.17+k*.226,r=.265-k*.061
    vertex(0,y+.18,0,768,256,.49,0,1,0)
    for(let j=0;j<4;j++){
     const a=j*pi/2+k*1.23,x=Math.cos(a)-Math.sin(a),z=Math.cos(a)+Math.sin(a)
     vertex(x*r,y,z*r,768+(j===1||j===2?-253:253),j<2?3:509,1.14,x,1.4,z)
     indices.push(i,i+1+(j+1)%4,i+1+j)
    }
   }
  }else{
   for(let k=0;k<9;k++){
    const t=k/9,n=7-Math.floor(4*t)
    for(let j=0;j<n;j++){
     const a=k*2.39+j*tau/n+rng()*.4,x=Math.cos(a),z=Math.sin(a)
     const length=(.24+.12*rng())*(1-t)**.8
     const y=.2+t*.81+rng()*.036,tip=y+length*(t*.53-.13-rng()*.21)
     const i=positions.length/3
     for(const f of [0,1])for(const side of [-1,1]){
      const d=length*side*.43
      vertex(f*length*x-d*z,f?tip:y,f*length*z+d*x,520+496*f,768+124*side,
       (.4+f*.80)*(.79+t*.47),x,.98,z)
     }
     indices.push(i,i+1,i+2,i+2,i+1,i+3)
    }
   }
  }
  const geo=own(new T.BufferGeometry())
  for(const [name,array,size] of [['position',positions,3],['normal',normals,3],['uv',uv,2],['color',colors,3]]){
   geo.setAttribute(name,new T.Float32BufferAttribute(array,size))
  }
  geo.setIndex(indices)
  return geo
 }
 const core=own(new T.InstancedMesh(geometry(false),foliage,trees.length))
 const tips=own(new T.InstancedMesh(geometry(true),foliage,trees.length))
 outside.add(core,tips)
 const pose=new T.Object3D()
 const stands=trees.map(([x,y,z,h,width],i)=>{
  pose.position.set(x,y,z)
  pose.scale.set(h*width,h,h*width)
  pose.rotation.set((rng()-.5)*.08,rng()*tau,(rng()-.5)*.065)
  pose.updateMatrix();core.setMatrixAt(i,pose.matrix)
  const tint=new T.Color().setRGB(.65+rng()*.53,.78+rng()*.34,.79+rng()*.5)
  core.setColorAt(i,tint)
  return {center:new T.Vector3(x,y+h*.5,z),h,matrix:pose.matrix.clone(),tint}
 })
 // The permanent silhouettes cast the cached shadows. Only nearby trees
 // get individual branches, which grow out of the core over a range of
 // projected sizes. No shadow-map rebuilds or per-tree draws on orbit.
 tips.userData.floating=true
 tips.instanceMatrix.setUsage(T.DynamicDrawUsage)
 tips.setColorAt(0,stands[0].tint)
 tips.instanceColor.setUsage(T.DynamicDrawUsage)
 tips.count=0
 tips.frustumCulled=false
 const last=new T.Vector3(),relative=new T.Vector3(),inverse=new T.Quaternion(),rotation=new T.Quaternion()
 const size=new T.Vector3(),matrix=new T.Matrix4()
 let lastFocal=0,lastAspect=0
 return camera=>{
  const focal=innerHeight*.5*camera.projectionMatrix.elements[5]
  if(lastFocal===focal&&lastAspect===camera.aspect&&last.distanceToSquared(camera.position)<.0025&&
    rotation.equals(camera.quaternion))return
  last.copy(camera.position);rotation.copy(camera.quaternion);lastAspect=camera.aspect;lastFocal=focal
  inverse.copy(camera.quaternion).invert()
  tips.count=0
  for(const tree of stands){
   relative.copy(tree.center).sub(camera.position).applyQuaternion(inverse)
   const range=-relative.z/focal
   if(range<=0||Math.abs(relative.x)>innerWidth*.5*range+tree.h*.65||
    Math.abs(relative.y)>innerHeight*.5*range+tree.h*.65)continue
   const pixels=tree.h*focal/relative.length()
   if(pixels<=70)continue
   const extent=T.MathUtils.smoothstep(pixels,70,135)
   matrix.copy(tree.matrix).scale(size.set(extent,1,extent))
   tips.setMatrixAt(tips.count,matrix)
   tips.setColorAt(tips.count++,tree.tint)
  }
  if(tips.count)tips.instanceMatrix.needsUpdate=tips.instanceColor.needsUpdate=true
 }
}



