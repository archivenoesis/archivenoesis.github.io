import * as T from './vendor/three.module.min.js'
import {atmosphere,daylight} from './daylight.js'
import {causeway,loosePages,observatory,clerestory,boughs,atlasDesk} from './craft.js'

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

export function architecture(scene,renderer,wake){
 const resources=new Set(), own=x=>(resources.add(x),x)
 const cube=own(new T.BoxGeometry()), column=own(new T.CylinderGeometry(.48,.5,1,24))
 const spindle=own(new T.CylinderGeometry(.48,.5,1,6))
 const post=own(new T.CylinderGeometry(.48,.5,1,12))
 const ball=own(new T.SphereGeometry(.5,20,14)), rock=own(new T.IcosahedronGeometry(.55))
 const bead=own(new T.SphereGeometry(.5,6,4))
 const knob=own(new T.SphereGeometry(.5,9,6))
 const band=own(new T.TorusGeometry(1,.012,8,72))
 const trim=own(new T.TorusGeometry(1,.012,4,30))
 const matte=own(new T.MeshLambertMaterial()), brass=own(new T.MeshPhongMaterial({specular:0xb49162,shininess:52}))
 const luminous=own(new T.MeshBasicMaterial())
 const batches=new Map(), tmp=new T.Object3D()
 function shape(geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  // Match tessellation to the moulding's diameter, not its length.
  if(geo===column)geo=w<.15?spindle:w<.65?post:column
  if(geo===ball)geo=w<.15?bead:w<.62?knob:ball
  if(geo===band&&w<.58)geo=trim
  const mat=color===0xffe6ab?luminous:color===gold?brass:matte
  const key=geo.id+'-'+mat.id
  if(!batches.has(key))batches.set(key,{geo,mat,items:[]})
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix()
  batches.get(key).items.push([tmp.matrix.clone(),new T.Color(color)])
 }
 function flush(parent){
  for(const {geo,mat,items} of batches.values()){
   const m=own(new T.InstancedMesh(geo,mat,items.length))
   m.userData.batch=true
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
  if(map)m.userData.print=true
  m.position.set(x,y,z);m.scale.set(w,h,1);m.rotation.set(rx,ry,0,'YXZ');parent.add(m)
  return m
 }
 // Collapse fixed runs of columns, trim and repeated illustrations across
 // construction groups. Doors, floating steps, the orrery and picking stay local.
 function pack(parent,moving){
  parent.updateMatrixWorld(true)
  const groups=new Map(),local=new T.Matrix4(),color=new T.Color()
  parent.traverse(m=>{
   if(m.userData.floating||(!m.userData.batch&&!m.userData.print))return
   if(m.parent===moving||m.userData.action)return
   const key=m.userData.print?'print'+m.material.map.id:m.geometry.id+'-'+m.material.id
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(m)
  })
  for(const meshes of groups.values()){
   if(meshes.length<2)continue
   const first=meshes[0]
   const count=meshes.reduce((n,m)=>n+(m.count??1),0)
   const batch=own(new T.InstancedMesh(first.geometry,first.material,count))
   let k=0
   for(const m of meshes){
    if(m.isInstancedMesh){
     for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,local);m.getColorAt(i,color)
      batch.setMatrixAt(k,local.premultiply(m.matrixWorld));batch.setColorAt(k++,color)
     }
     resources.delete(m);m.dispose()
    }else{
     batch.setMatrixAt(k++,m.matrixWorld)
     if(m!==first){resources.delete(m.material);m.material.dispose()}
    }
    m.removeFromParent()
   }
   parent.add(batch)
  }
 }
 function letter(c,text,x,y,size,width,color='#ffe3a0'){
  c.fillStyle=color;c.font='bold '+size+'px Georgia';c.textAlign='center';c.textBaseline='middle'
  c.fillText(text,x,y,width)
 }
 // Continuous grain in world units keeps long stone courses and thin joinery
 // at the same scale, including across the seams of instanced geometry.
 const grain=paint(512,512,(c,w)=>{
  const tile=document.createElement('canvas'),ctx=tile.getContext('2d')
  for(let size=8;size<=w;size*=2){
   tile.width=tile.height=size
   const data=ctx.createImageData(size,size)
   for(let i=0;i<data.data.length;i+=4){
    const v=rand()*255
    data.data.set([v,v,v,255],i)
   }
   ctx.putImageData(data,0,0)
   c.globalAlpha=size===8?1:.34
   c.drawImage(tile,0,0,w,w)
  }
 })
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.colorSpace=T.NoColorSpace
 function weather(material){
  material.onBeforeCompile=shader=>{
   shader.uniforms.grain={value:grain}
   shader.vertexShader='varying vec3 surface;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    vec4 localPoint=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     localPoint=instanceMatrix*localPoint;
    #endif
    surface=(modelMatrix*localPoint).xyz;
    #include <project_vertex>`)
   shader.fragmentShader='uniform sampler2D grain; varying vec3 surface;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 st=surface.xy+vec2(.63,-.79)*surface.z;
    float speckle=texture2D(grain,st*.43).r-.5;
    float strata=texture2D(grain,st*vec2(.085,.64)).r-.5;
    float pore=texture2D(grain,st*2.2).g-.5;
    diffuseColor.rgb*=clamp(.97+speckle*.85+strata*.9+pore*.6,.55,1.36);`)
  }
  return material
 }
 weather(matte);weather(brass)
 seed=241
 const sun=new T.DirectionalLight(0xffdbac,1.36)
 sun.position.set(-32,39,26)
 // Only the static exterior casts into the sun's cached map.
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 renderer.shadowMap.needsUpdate=true
 sun.castShadow=true
 sun.shadow.mapSize.setScalar(innerWidth<700?1024:2048)
 Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:10,far:100})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.042;sun.shadow.bias=-.0003;sun.shadow.radius=2
 const ambient=new T.HemisphereLight(0xb2cfff,0xad8375,.92)
 scene.add(sun,ambient)
 const outside=new T.Group(), room=new T.Group()
 scene.add(outside,room)
 const sky=paint(2048,1024,c=>{
  // Add the stars and cloud masks independently so the daytime clouds
  // have no holes where the night sky contains bright stars.
  c.fillStyle='#000';c.fillRect(0,0,2048,1024)
  for(let i=0;i<5000;i++){
   c.fillStyle=i%6?'#0000ff88':'#0000ff';const size=.35+rand()**6*1.28
   c.fillRect(rand()*2048,rand()*492,size,size)
  }
 })
 sky.colorSpace=T.NoColorSpace
 const heavensSphere=new T.Mesh(own(new T.SphereGeometry(195,48,32)),own(atmosphere(sky,grain)))
 // Draw after opaque geometry so the hall can occlude the sky cheaply.
 heavensSphere.renderOrder=1
 scene.add(heavensSphere)
 scene.fog=new T.FogExp2(0x63657d,.011)
 const clouds=new T.Group()
 const vapor=paint(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#fffdf6');g.addColorStop(.58,'#fffcf3ba');g.addColorStop(1,'#f7fbff00')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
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
 // Faint high clouds and a distant lower deck keep depth in steep orbit views.
 const haze=sky.image.getContext('2d')
 haze.globalCompositeOperation='lighter'
 for(let i=0;i<125;i++){
  const x=rand()*2048,y=i<54?360+rand()*131:545+rand()*285
  const w=88+rand()*365,h=i<54?9+rand()*28:60+rand()*123
  haze.globalAlpha=(i<54 ? .12 : .28)*rand()
  for(const dx of [0,-2048])haze.drawImage(bank.image,x+dx,y,w,h)
 }
 haze.globalAlpha=1
 // Draw the whole cloud bank in a single pass, with far puffs first.
 const puffs=[]
 for(let i=0;i<72;i++){
  const a=tau*i/72,r=30+rand()*50
  puffs.push({x:r*Math.cos(a),y:-13+rand()*8,z:r*Math.sin(a),w:19+rand()*30,h:5+rand()*10})
 }
 const skyMist=own(new T.MeshBasicMaterial({map:bank,depthWrite:false,transparent:true,opacity:.76}))
 function billboard(shader){
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
   vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
   mvPosition.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
   gl_Position=projectionMatrix*mvPosition;`)
 }
 skyMist.onBeforeCompile=billboard
 // Additive shafts and halos do not need per-object sorting.
 function packLight(parent){
  const runs=new Map()
  for(const light of parent.children){
   if(light.material?.blending!==T.AdditiveBlending||(!light.isSprite&&light.geometry!==plane))continue
   const key=light.material
   if(!runs.has(key))runs.set(key,[])
   runs.get(key).push(light)
  }
  for(const [source,lights] of runs){
   if(lights.length<2)continue
   let material=source
   if(source.isSpriteMaterial){
    material=own(new T.MeshBasicMaterial({map:source.map,color:source.color,opacity:source.opacity,
     blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
    material.onBeforeCompile=billboard
   }
   material.forceSinglePass=true
   if(source===amberGlow)lanterns.push(material)
   const batch=own(new T.InstancedMesh(plane,material,lights.length))
   lights.forEach((light,i)=>{
    light.updateMatrix();batch.setMatrixAt(i,light.matrix)
    light.removeFromParent()
   })
   parent.add(batch)
  }
 }
 const bankMesh=own(new T.InstancedMesh(plane,skyMist,puffs.length))
 bankMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 bankMesh.frustumCulled=false;bankMesh.renderOrder=-1;clouds.add(bankMesh)
 const lastEye=new T.Vector3(0,1e4,0),puffMatrix=new T.Matrix4()
 function arrangeClouds(eye){
  if(eye.distanceToSquared(lastEye)<1)return
  lastEye.copy(eye)
  for(const p of puffs)p.distance=(eye.x-p.x)**2+(eye.y-p.y)**2+(eye.z-p.z)**2
  puffs.sort((a,b)=>b.distance-a.distance)
  puffs.forEach((p,i)=>bankMesh.setMatrixAt(i,puffMatrix.makeScale(p.w,p.h,1).setPosition(p.x,p.y,p.z)))
  bankMesh.instanceMatrix.needsUpdate=true
 }
 // Give the landscape a stable seed independent of cloud and star detail.
 seed=144334454
 outside.add(clouds)
 // Each plane precesses around its own inclined axis. Even at the shallowest
 // angle the front arc stays below the ruined steps and clear of the flight.
 const tracks=[]
 const path=own(new T.TorusGeometry(1,.0021,5,192))
 const wire=own(new T.MeshBasicMaterial({color:0xffd27b,transparent:true,opacity:.81,depthWrite:false}))
 const inlay=own(new T.MeshBasicMaterial({color:0xb4daff,transparent:true,opacity:.77,depthWrite:false}))
 for(const [radius,tilt,roll,cone,phase,speed,drift,material,planets] of [
  [30,.89,.32,.35,1.74,.158,-.049,wire,[[2.96,1.85],[-.79,1.05]]],
  [34,.84,-.33,.32,-1.96,-.121,.043,inlay,[[.43,3.08],[4.03,1.41]]]
 ]){
  const axis=new T.Group(),planeTilt=new T.Group(),track=new T.Group()
  axis.position.set(0,6,0);axis.rotation.set(pi/2+tilt,0,roll,'ZXY')
  planeTilt.rotation.set(cone,0,0,'ZXY')
  outside.add(axis);axis.add(planeTilt);planeTilt.add(track)
  tracks.push({planeTilt,track,phase,speed,drift})
  const ring=new T.Mesh(path,material)
  ring.scale.setScalar(radius)
  track.add(ring)
  const point=angle=>[radius*Math.cos(angle),radius*Math.sin(angle),0]
  for(let j=0;j<48;j++){
   const size=j%4?.084:.17
   shape(bead,0xffe6ab,...point(j*tau/48),size,size,size)
  }
  for(const [angle,size] of planets){
   const p=point(angle)
   shape(ball,0x859fc7,...p,size,size,size)
   if(size>1.5){
    for(const r of [.72,.82])shape(band,gold,...p,size*r,size*r,size*r,-.64,.1,.33)
   }
  }
  flush(track)
  track.traverse(m=>{m.userData.floating=true})
 }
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
 const doors=[],trees=[]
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
  for(let i=0;i<6;i++){
   const x=s*(8.5+rand()),z=11-i*3.6
   trees.push([x,0,z,6.1,.56])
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
 // Share the crest profile between the rock and the water. Leave a
 // shallow notch under each spillway, including the overhanging strata.
 const riverX=9.55
 const crest=x=>15.68-.23*(Math.abs(x)-riverX)+.11*Math.sin(x*3.6)
 const channel=x=>1-T.MathUtils.smoothstep(Math.abs(Math.abs(x)-riverX),1.65,3.15)
 function island(x,y,z,w,d,depth,count){
  function shore(u,v,level){
   if(count<=40||v<10)return v
   const edge=crest(u)-.27-level
   return T.MathUtils.lerp(v,level?Math.min(v,edge):edge,channel(u))
  }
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
  let last=ring.map(([u,v])=>[u,0,shore(u,v,0)])
  for(let i=0;i<count;i++)triangle([0,0,0],last[i],last[(i+1)%count],0x344f44)
  for(const [scale,level] of [[1.02,.067],[.91,.27],[.65,.46],[.37,.73],[.06,.96],[0,1]]){
   const next=ring.map(([u,v])=>{
    const r=scale*(.95+rand()*.09)
    return [u*r,-level*depth*(scale?.85+rand()*.28:1),shore(u*r,v*r,level)]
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
  const cliff=new T.Mesh(geo,weather(own(new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}))))
  cliff.position.set(x,y,z);outside.add(cliff)
  for(const [u,v] of ring){
   const h=depth*(.11+rand()*.27),size=w*(.05+rand()*.085)
   const bank=shore(u,v,0)-(count>40&&v>10?channel(u)*size*.55:0)
   shape(fingers,cliffPalette[Math.floor(rand()*5)],x+u,y-h/2-.08,z+bank,size,h,size,0,rand()*pi,-u/w*.41)
   shape(rock,0x345648,x+u,y-.035,z+bank,size,.25+rand()*.45,size,0,rand()*tau)
  }
 }
 island(0,-.56,0,21.4,16.6,15,106)
 const foliage=[0x183c37,0x274e44,0x284449,0x49604a,0x4a5242]
 function cypress(x,y,z,h){
  trees.push([x,y,z,h,.76+rand()*.44])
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
   const bankZ=Math.min(z,15.05-3.5*channel(x))
   shape(rock,foliage[i%5],x,-.24,bankZ,1+rand()*2,rand()*1.55,1.9,0,a)
   if(i%5===0)shape(ball,0xffe6ab,x,.58,bankZ,.075,.075,.075)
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
   const px=s*[64,88,44][i],py=[3,-6,14][i]+s*1.7,pz=[-55,-23,-78][i],r=[5.4,4.2,3.25][i]
   island(px,py,pz,r,r*.86,r*1.65,16)
   for(let j=0;j<6;j++)cypress(px+(rand()-.5)*r,py,pz+(rand()-.5)*r,1.5+rand()*3)
  }
 }
 // One continuous surface per cascade, from the stream bed through
 // the curved lip to the spray. Its second UV is travel time in seconds.
 const flow={value:0}
 const falls=own(new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  uniforms:{clock:flow,grain:{value:grain},riverX:{value:riverX},tint:{value:new T.Vector3()}},
  vertexShader:`
   varying vec2 v;
   uniform float clock;
   void main(){
    v=uv;
    vec3 p=position;
    float t=max(0.,v.y);
    p.x+=t*t*(.28+.11*sin(clock*.73-t*1.8));
    p.z+=.045*t*sin(v.x*8.+t*3.-clock*2.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec2 v;
   uniform float clock;
   uniform float riverX;
   uniform vec3 tint;
   uniform sampler2D grain;
   void main(){
    float t=v.y, drop=max(0.,t);
    vec2 st=vec2(v.x,t-clock);
    float eddy=texture2D(grain,st*vec2(.31,.21)).r-.5;
    float x=v.x+eddy*(.09+.19*drop);
    float fine=texture2D(grain,vec2(x*.93,st.y*.37)).r;
    float run=texture2D(grain,vec2(x*.43,st.y*.13)).r;
    // Flow divides around a projecting stone, then frays into spray.
    float right=step(0.,v.x);
    float across=v.x-sign(v.x)*riverX;
    float split=abs(x-sign(v.x)*riverX-mix(.68,-.31,right)+drop*(.08-right*.22));
    float gap=smoothstep(.045,.21,split+drop*.14);
    float channel=mix(1.,gap,smoothstep(-.45,0.,t));
    float bank=abs(across)+eddy*(.22+.61*drop)+right*.23;
    float edge=1.-smoothstep(1.04,1.44,bank);
    float volume=mix(.86,.58,right)+.65*(run-.5)-.24*abs(across);
    float veil=1.-smoothstep(.45+volume,1.35+volume,drop+.62*(.5-fine));
    float foam=smoothstep(.42,.73,fine+eddy*.36+.19*(1.-gap));
    float crest=1.-smoothstep(0.,.49,abs(t+.04));
    float froth=foam*(.45+.55*crest)+crest*.26;
    vec3 deep=mix(vec3(.10,.34,.36),vec3(.28,.60,.73),smoothstep(-.45,.25,t));
    vec3 water=mix(deep,vec3(.91,.99,1.),clamp(froth+.46*(run-.26),0.,1.));
    float spray=smoothstep(.28,1.6,drop)*(1.-smoothstep(.22,.53,run+.22*eddy));
    float alpha=edge*channel*veil*(1.-spray*.91)*smoothstep(-1.68,-1.24,t)*(1.-smoothstep(2.,2.5,t));
    gl_FragColor=vec4(water*tint,alpha*clamp(.71+froth*.46-drop*.17,.15,.98));
   }`
 }))
 const spray=own(new T.SpriteMaterial({map:vapor,depthWrite:false,opacity:.14}))
 for(const s of [-1,1]){
  const x=s*riverX,z=crest(x)
  const sheet=own(new T.PlaneGeometry(1,1,44,60))
  const {position,uv}=sheet.attributes
  for(let i=0;i<position.count;i++){
   const offset=(uv.getX(i)-.5)*2.9,u=x+offset
   const t=(1-uv.getY(i))*4.2-1.68,fall=Math.max(0,t)
   const drift=.14*Math.sin(u*4.2)+.08*Math.sin(u*9.3)
   const speed=1.96+drift
   const gather=.23*(1-Math.exp(-fall*4))
   position.setXYZ(i,u+fall*(.08*offset+drift*.64)-gather*offset,
    -.18-t*.065-4.9*fall*fall+.025*Math.cos(u*8+t*5),
    crest(u)+speed*t)
   uv.setXY(i,u,t)
  }
  outside.add(new T.Mesh(sheet,falls))
  // Mossy shoulders and a dark stone visible through the fork in the water.
  for(const side of [-1,1])for(let j=0;j<9;j++){
   const u=x+side*((s<0?1.48:1.28)+.13*Math.sin(j*3.7+s)),v=crest(u)-j*.42
   const r=.83+.26*Math.cos(j*1.4+side)
   shape(rock,j%3?0x3b5048:0x535655,u,-.36+.09*Math.sin(j*5),v,r,.64*r,.99,.18,j)
   shape(rock,0x3c4149,u,-.83,v-.21,r*1.2,1.2,1.14,0,j)
   if(j>2)shape(rock,foliage[j%5],u,.02,v,r*1.13,r*.72,1,0,j)
  }
  // The spring emerges below a moss-covered shelf beside the terrace.
  for(let j=0;j<6;j++){
   const u=x+(j-2.5)*.48
   shape(rock,foliage[j%5],u,.04,13.43+.13*Math.sin(j*4+s),1.17,.45+.21*Math.cos(j+s),1.21,0,j)
  }
  const fork=x+(s<0?.68:-.31)
  shape(rock,0x46514c,fork,-.34,crest(fork)-.14,.45,.6,.75,.22,s)
  for(let j=0;j<8;j++){
   const mist=new T.Sprite(spray)
   mist.position.set(x+rand()*3,-(s<0?9:6)-rand()*6,z+3)
   mist.scale.set(3+rand()*3,1+rand()*3,1);outside.add(mist)
  }
 }
 box(blue,0,12.13,9.58,14.85,8.8,.45)
 for(const y of [10,15.89,16.24,16.58])box(y===16.24?gold:stone,0,y,9.66,15.2,.13,1)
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
 const lanterns=[amberGlow]
 const porch=new T.PointLight(0xffb05c,0,10,2)
 porch.position.set(0,3.9,12.7);outside.add(porch)
 function warm(x,y,z,diameter,parent=outside){
  const glow=new T.Sprite(amberGlow);glow.position.set(x,y,z);glow.scale.setScalar(diameter);parent.add(glow)
 }
 const floatRuins=causeway({outside,own,weather,box,cyl,shape,flush,ball,rock,stone,blue,gold,warm})
 const turnPages=loosePages({outside,own,paint})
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
  for(const y of [7.66,8.34])box(gold,4*s,y,12.78,8,.043,.18)
  box(gold,s*4,9.72,12.92,8.54,.064,.09,0,0,-s*.29)
  for(let j=0;j<18;j++){
   const x=.94+j*.32
   box(gold,s*x,8.66,12.69,.046,(6.76-x)*.19,.052,0,0,-s*.44)
  }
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
   if(Math.abs(Math.abs(x)-riverX)<1.42)continue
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
    const px=x+rand()*.4,h=.12+rand()*.56,tilt=rand()-.5
    if(Math.abs(Math.abs(px)-riverX)<1.34)continue
    shape(rock,0x455c44,px,h/2,z,.11,h*1.8,.11,.12,0,tilt)
    shape(rock,i%2?0xc6a3cf:0xdab48b,px,h,z,.127,.23,.128)
   }
  }
  warm(s*14.86,2.07,7.3,3.7)
 }
 flush(outside)
 const inscription=paint(1024,96,c=>{c.fillStyle='#101929';c.fillRect(0,0,1024,96);letter(c,'A R C H I V E   N O E S I S',512,50,56,970)})
 print(outside,inscription,6.8,.56,0,8.04,12.94)
 const signs=[],faces=[],targets=[],spin=new T.Group()
 let pulled=null
 // The ambulatory wraps around three sides and sits outside the interior walls.
 const glazing=paint(256,768,(c,w,h)=>{
  c.fillStyle='#101928';c.fillRect(0,0,w,h)
  c.beginPath();c.moveTo(12,h);c.lineTo(12,171)
  c.quadraticCurveTo(12,74,128,12);c.quadraticCurveTo(244,74,244,171);c.lineTo(244,h);c.clip()
  const light=c.createLinearGradient(0,0,0,h)
  ;['#384968','#f2b170','#99573a','#ffd994','#633822'].forEach((color,i)=>light.addColorStop(i/4,color))
  c.fillStyle=light;c.fillRect(0,0,w,h)
  for(let j=0;j<24;j++)for(let i=0;i<8;i++){
   c.fillStyle=rand()<.5?'#31182244':'#fff7bc36';c.fillRect(32*i,32*j,30,30)
  }
  c.fillStyle='#30252a'
  for(let i=0;i<5;i++)c.fillRect(i*64-5,0,10,h)
  for(let i=1;i<6;i++)c.fillRect(0,i*128,w,10)
  c.strokeStyle='#4a3020';c.lineWidth=8
  for(const r of [42,56]){c.beginPath();c.arc(128,130,r,0,tau);c.stroke()}
 })
 for(const [angle,offset,n] of [[pi,10.15,5],[-pi/2,7.52,6],[pi/2,7.52,6]]){
  const wall=new T.Group()
  wall.rotation.y=angle;wall.position.set(Math.sin(angle)*offset,0,Math.cos(angle)*offset);outside.add(wall)
  const length=n*3.2
  box(blue,0,8.15,0,length,16.3,.32)
  for(const y of [.3,.64,6.9,7.33,14.76,15.81,16.22]){
   box(stone,0,y,.19,length+.27,.24,.57)
   box(gold,0,y+.15,.47,length+.25,.06,.08)
  }
  for(let i=0;i<=n;i++){
   const x=i*3.2-length/2
   box(0x726e66,x,7.52,.28,.56,14.9,.56)
   pillar(x,.62,14.65,stone)
   box(blue,x,7.5,.78,.9,.36,.72)
   box(gold,x,7.72,.78,1,.069,.85)
   box(stone,x,14.97,.6,1.15,.44,1.03)
   box(stone,x,15.89,.42,.57,1.57,.53)
   for(const j of [-1,1])box(gold,x+j*.21,15.91,.72,.04,1.36,.06)
   if(i===n)continue
   for(let j=0;j<4;j++)box(0xb9af99,x+j*.8,15.5,.35,.22,.38,.24)
   for(const y of [3.65,10.93]){
    print(wall,glazing,1.71,5.37,x+1.6,y,.187)
    box(stone,x+1.6,y-2.77,.42,2.27,.21,.72)
    for(let j=0;j<9;j++){
     const u=x+.58+j*.255
     cyl(stone,u,y-2.42,.72,.071,.56,.071)
     cyl(gold,u,y-2.29,.72,.115,.057,.115)
    }
    box(gold,x+1.6,y-2.11,.72,2.29,.085,.15)
    for(const j of [-1,1])box(0x564746,x+1.6+j*.82,y-3.03,.42,.26,.49,.44,.32)
    for(const s of [-1,1]){
     cyl(stone,x+1.6+s*.92,y-.47,.28,.165,4.55,.165)
     box(stone,x+1.6+s*.46,y+2.18,.28,.17,1.36,.28,0,0,s*.76)
    }
   }
  }
  flush(wall)
 }
 observatory({own,outside,paint,weather,shape,box,cyl,ball,band,rock,dome,spire,stone,gold,blue,grain,flush,warm})
 for(let i=-9;i<=9;i++){
  const x=i*.86,z=-11.4-rand()*2.3
  cypress(x,-.42,z,2+rand()*4)
  shape(rock,foliage[Math.abs(i)%5],x,-.27,z,2,1.25,2)
 }
 flush(outside)
 boughs({own,paint,outside,trees})
 packLight(outside)
 pack(outside)
 outside.traverse(mesh=>{
  if(mesh===bankMesh)return
  if(mesh.isMesh&&(mesh.material.isMeshLambertMaterial||mesh.material.isMeshPhongMaterial)){
   mesh.receiveShadow=true
   mesh.castShadow=mesh.userData.floating!==true
  }
 })
 const effects=new T.Group();room.add(effects)
 const local=(x,z,a)=>{const g=new T.Group();g.position.set(x,0,z);g.rotation.y=a;room.add(g);return g}
 let marble,reflection,plan,turnRings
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
  box(0x3d3941,0,8,-9.65,14.7,16,.48)
  box(0x3d3941,0,11,9.26,14.7,11,.3)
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
   for(const z of [-9,-7.5,-2.5,2.5,7.5,9]){
    const x=6.6*Math.cos(a),y=9+5.79*Math.sin(a)
    shape(ball,gold,x,y,z,.19,.19,.28)
    box(wood,x,y,z,.25,.115,.34,0,0,a-pi/2)
   }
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
   // Occlusion at the feet of the colonnades and warm lantern spill.
   for(const s of [-1,1])for(const z of [-7.5,-2.5,2.5,7.5]){
    const x=768+s*670,y=1024+z*108
    const pool=c.createRadialGradient(x-s*114,y,0,x-s*114,y,198)
    pool.addColorStop(0,'#e6984944');pool.addColorStop(1,'#bf642600')
    c.fillStyle=pool;c.fillRect(x-s*114-198,y-198,396,396)
    const contact=c.createRadialGradient(x,y,46,x,y,132)
    contact.addColorStop(0,'#08050aed');contact.addColorStop(1,'#0e071200')
    c.fillStyle=contact;c.fillRect(x-132,y-132,264,264)
   }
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
  const lastPosition=new T.Vector3(),lastRotation=new T.Quaternion()
  let lastAspect=0,lastReflection=-1
  reflection=(renderer,camera,enabled,time)=>{
   uniforms.shine.value=enabled?1:0
   if(!enabled)return
   const moving=!lastPosition.equals(camera.position)||!lastRotation.equals(camera.quaternion)
   if(camera.aspect===lastAspect&&time-lastReflection<(moving?1/30:1/10)&&(!moving||time>0))return
   lastPosition.copy(camera.position);lastRotation.copy(camera.quaternion)
   lastAspect=camera.aspect;lastReflection=time
   mirror.copy(camera);mirror.position.y=.04-camera.position.y
   mirror.rotation.x=-camera.rotation.x
   marble.visible=false
   renderer.setRenderTarget(target);renderer.render(scene,mirror)
   renderer.setRenderTarget(null);marble.visible=true
  }


  for(const s of [-1,1])for(const x of [2.48,6.25])pillar(s*x,-8.57,9.48,ivory)
  flush(room)
  clerestory({room,own,paint,print,shape,cyl,box,band,ball,flush,gold,ivory,flare,effects,blueHaze})
  flare(effects,0,8,-8.08,12,blueHaze)
  // Project the clerestory through dust, with depth-tested slices so that
  // columns, the orrery and gallery rails break up the light from any angle.
  const rays=paint(512,512,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h)
   g.addColorStop(0,'#c5e5ff00');g.addColorStop(.45,'#b1dfff');g.addColorStop(1,'#98d7ff00')
   c.fillStyle=g
   for(let x=0;x<w;x++){
    c.globalAlpha=Math.sin(pi*x/w)**2*(.24+.7*Math.cos(x*.035)**8)*(.6+.4*Math.sin(x*.157)**2)
    c.fillRect(x,0,1,h)
   }
  })
  const scattering=own(new T.MeshBasicMaterial({map:rays,transparent:true,depthWrite:false,opacity:.066,blending:T.AdditiveBlending,side:T.DoubleSide}))
  for(let j=0;j<16;j++){
   const slice=new T.Mesh(plane,scattering)
   const t=j/16
   slice.position.set(2.85*t,8.4-10*t,-9+11*t)
   slice.scale.set(5+t,9,1);effects.add(slice)
  }
  const daylight=new T.PointLight(0x8acaff,32,11,1.75)
  daylight.position.set(0,7.4,-6.6);room.add(daylight)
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
    for(let j=0;j<5;j++){
     const level=y-1.56+j*.64
     box(wood,s*4.67,level,-8.71,4.36,.068,.31)
     box(gold,s*4.67,level,-8.549,4.36,.013,.022)
     box(wood,s*6.76,level,0,.31,.068,15)
    }
    for(const x of [3.72,5.56]){
     box(wood,s*x,y,-8.63,.13,3.19,.45)
     box(gold,s*x,y,-8.395,.035,3.19,.022)
    }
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
  const index=atlasDesk({room,own,paint,print,letter,dial,shape,box,cyl,ball,flush,wood,gold,dark,flare,effects})
  index.userData.action='search';targets.push(index)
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
  const binding=own(cube.clone())
  // One atlas cell per book. The spine, leaves and cover share the same
  // local UVs on every instance, regardless of the number of populated tiers.
  const bounds=[[453,490],[321,446],[453,490],[453,490],[4,316],[497,510]]
  bounds.forEach(([left,right],side)=>{
   for(let j=0;j<4;j++)binding.attributes.uv.setXY(side*4+j,(j%2?right:left)/512,(j<2?3:477)/480)
  })
  for(const [x,z,a] of [...bays,savedBay]){
   const group=local(x,z,a)
   box(dark,0,1.63,-.464,3.94,3.26,.06)
   box(wood,0,3.05,.34,3.78,.44,.18)
   for(const side of [-1,1])shape(ball,gold,side*1.14,3.05,.43,.073,.073,.04)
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
   sign.visible=false
   signs.push(sign);targets.push(sign)
   const mat=own(new T.MeshBasicMaterial())
   const grid=new T.Vector2()
   mat.onBeforeCompile=shader=>{
    shader.uniforms.grid={value:grid}
    shader.vertexShader='uniform vec2 grid;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
     #include <uv_vertex>
     #ifdef USE_MAP
      float cell=float(gl_InstanceID);
      vMapUv=(vMapUv+vec2(mod(cell,grid.x),floor(cell/grid.x)))/grid;
      vMapUv.y=1.-vMapUv.y;
     #endif`)
   }
   const face=own(new T.InstancedMesh(binding,mat,caseSize))
   face.visible=false;face.group=group;face.userData.grid=grid
   face.boundingSphere=new T.Sphere(new T.Vector3(0,1.5,.5),2.55)
   group.add(face)
   faces.push(face)
   face.userData.slots=Array.from({length:caseSize},(_,index)=>{
    // The slot covers all faces of the resting book, including the exposed
    // side seen from down the aisle. It never follows the animation.
    const volume=new T.Mesh(cube,invisible)
    volume.userData={face,index}
    // Proxies are outside the render tree. Only intersected cases need
    // their world-space transforms, even when the room holds 200 books.
    const slot=new T.Mesh(cube,invisible)
    slot.visible=volume.visible=false;volume.userData.slot=slot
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
    // Carry markings across the texture seam as the moon turns.
    if(x<r||x+r>w){
     c.save();c.translate(x<r?w:-w,0);c.fillRect(x-r,y-r,2*r,2*r);c.restore()
    }
   }
   const poles=c.createLinearGradient(0,0,0,h)
   for(const t of [0,.16,.84,1])poles.addColorStop(t,t===0||t===1?'#8abddf':'#8abddf00')
   c.fillStyle=poles;c.fillRect(0,0,w,h)
  })
  lunar.wrapS=T.RepeatWrapping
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
  // Six gimbals, one draw for all bands and one for the moving lights.
  // Precompute bounds for their whole sweep to avoid culling a tilted hoop.
  const hoops=own(new T.InstancedMesh(band,brass,6))
  const lights=own(new T.InstancedMesh(knob,luminous,6))
  for(const batch of [hoops,lights]){
   batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
   batch.boundingSphere=new T.Sphere(new T.Vector3(),1.44)
   spin.add(batch)
  }
  for(let i=0;i<6;i++){
   hoops.setColorAt(i,new T.Color(i%2?0xffce83:gold))
   lights.setColorAt(i,new T.Color(i%2?0xaeeaff:lit))
  }
  turnRings=time=>{
   spin.rotation.set(0,.24*Math.sin(.17*time),.043*time)
   moon.rotation.y=time*.105
   for(let i=0;i<6;i++){
    const r=.78+.118*i,a=i*2.4+time*(.63-i*.043)
    const angle=.57+i*1.18+time*(i%2?-1:1)*(.34-i*.031)
    tmp.position.set(0,0,0);tmp.scale.setScalar(r)
    tmp.rotation.set(angle,0,i*pi/6,'ZXY')
    tmp.updateMatrix();hoops.setMatrixAt(i,tmp.matrix)
    tmp.position.set(r*Math.cos(a),r*Math.sin(a),0).applyQuaternion(tmp.quaternion)
    tmp.scale.setScalar(.092)
    tmp.updateMatrix();lights.setMatrixAt(i,tmp.matrix)
   }
   hoops.instanceMatrix.needsUpdate=lights.instanceMatrix.needsUpdate=true
  }
  for(let i=0;i<96;i++){
   const a=tau*i/96
   box(i%4?gold:lit,1.4*Math.cos(a),1.4*Math.sin(a),0,i%4?.044:.12,.012,.02,0,0,a)
  }
  shape(band,gold,0,0,0,1.48,1.48,1.48)
  flush(spin)
  pack(room,spin)
  packLight(effects)
 }
 const palette=['#182941','#133632','#482333','#352942','#503020','#273344','#293522','#351d27']
 function update(sections,savedCase){
  // Bookmark changes need only rebuild the saved case, not the room plan.
  const oldMap=plan.material.map
  const regions=plan.userData.regions
  if(oldMap&&regions.slice(0,bays.length).every((region,i)=>region.section===sections[i])){
   regions[bays.length].section=savedCase
  }else drawPlan(sections,savedCase,oldMap)
  updateVolumes(sections,savedCase)
 }
 function drawPlan(sections,savedCase,oldMap){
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
 }
 function updateVolumes(sections,savedCase){
  for(const [index,face] of faces.entries()){
   const section=index===bays.length?savedCase:sections[index],sign=signs[index]
   if(face.userData.section===section)continue
   face.userData.section=section
   for(const v of face.userData.slots){
    if(pulled===v)pulled=null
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
   const n=books.length,width=320,stride=512
   const scale=Math.min(.625,renderer.capabilities.maxTextureSize/(stride*perTier))
   face.visible=!!n
   if(!n)continue
   const atlasWidth=stride*Math.min(n,perTier),atlasHeight=480*Math.ceil(n/perTier)
   face.count=n;face.userData.grid.set(Math.min(n,perTier),Math.ceil(n/perTier))
   Object.assign(face.userData,{books,width,stride,scale})
   books.forEach((book,i)=>{
    const volume=face.userData.slots[i],slot=volume.userData.slot
    const height=.714-(i%3)*.024
    const {x,y}=bookPosition(i,n)
    volume.visible=slot.visible=true
    slot.position.set(x,y,.231)
    slot.scale.set(.227,height,.458)
    slot.updateMatrix()
    slot.userData={action:'book',book,slot:true,volume}
    volume.position.set(x,y,.231)
    volume.rotation.y=pi/2
    Object.assign(volume.userData,{action:'book',book,progress:0})
    volume.scale.set(.45,height,.216)
    volume.updateMatrix();face.setMatrixAt(i,volume.matrix)
   })
   face.instanceMatrix.needsUpdate=true
   face.material.map=paint(Math.ceil(atlasWidth*scale),Math.ceil(atlasHeight*scale),(c,w,h)=>{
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
 let celestial
 function loadImage(url){
  const img=new Image();img.crossOrigin='anonymous';img.src=url
  return img.decode().then(()=>img).catch(()=>null)
 }
 function nearby(camera,artURL,preload=false){
  const pending=preload?[]:null
  for(const face of faces){
   if(!face.visible)continue
   const map=face.material.map
   if(map.userData.started)continue
   if(!preload&&face.group.position.distanceToSquared(camera.position)>64&&!face.userData.slots.some(v=>v.userData.progress))continue
   map.userData.started=true
   const {books,width,stride,scale}=face.userData
   books.forEach((b,i)=>{
    const url=artURL(b.art)
    if(!images.has(url)){
     images.set(url,loadImage(url))
     if(images.size>32)images.delete(images.keys().next().value)
    }
    const frame=plainCovers.has(b.art)?(celestial??=loadImage('celestial.svg')):null
    const task=Promise.all([images.get(url),frame]).then(([img,ornament])=>{
     if(!img||face.material.map!==map||!resources.has(map))return
     const size=Math.min(224,width-40),x=i%perTier*stride+(width-size)/2
     const ctx=map.image.getContext('2d')
     ctx.save();ctx.setTransform(scale,0,0,scale,0,0);ctx.translate(0,Math.floor(i/perTier)*480)
     ctx.fillStyle='#d4b888';ctx.fillRect(x,216-size/2,size,size)
     ctx.globalCompositeOperation='multiply'
     if(ornament)ctx.drawImage(ornament,x,216-size/2,size,size)
     const side=ornament?size*.84:size
     ctx.drawImage(img,x+(size-side)/2,216-side/2,side,side);ctx.restore()
     map.needsUpdate=true
     wake()
    })
    pending?.push(task)
   })
  }
  if(preload)return Promise.all(pending)
 }
 const indoorFog=new T.Color(0x152440)
 const illuminate=daylight({renderer,scene,sky:heavensSphere.material,sun,ambient,skyMist,spray,
  water:falls.uniforms.tint.value,lanterns,porch,indoorFog})
 function animate(time,camera,active,dt,decorative,reduced,orbiting,clock){
  const z=orbiting?50:camera.position.z
  heavensSphere.position.copy(camera.position)
  effects.visible=decorative
  const inside=1-T.MathUtils.smoothstep(z,9,16)
  illuminate(clock,inside)
  if(decorative&&effects.children.length){
   effects.children[0].position.set(Math.sin(time*.24)*.42,Math.sin(time*.31)*.28,0)
  }
  flow.value=time
  clouds.position.x=Math.sin(time*.05)*3
  doors.forEach((door,i)=>door.rotation.y=(1-2*i)*1.55*(1-T.MathUtils.smoothstep(z,13,21))*T.MathUtils.smoothstep(z,7.08,9.04))
  // Pull the whole book past its neighbours before turning the cover out.
  // Reverse the same path on release, one volume at a time.
  function pose(v,show){
   const state=v.userData
   const p=state.progress=reduced?Number(show):T.MathUtils.clamp(state.progress+dt*(show?1.7:-2.6),0,1)
   const pull=T.MathUtils.smoothstep(p,0,.61),turn=T.MathUtils.smoothstep(p,.53,1)
   v.position.z=.231+pull*.548+turn*.18
   v.position.y=state.slot.position.y+pull*.022
   v.scale.set(.45+turn*.24,state.slot.scale.y*(1+turn*.46),.216)
   v.rotation.y=(1-turn)*pi/2
   if(turn){
    const eye=state.face.group.worldToLocal(tmp.position.copy(camera.position))
    v.rotation.y+=turn*T.MathUtils.clamp(Math.atan2(eye.x-v.position.x,eye.z-v.position.z),-.7,.7)
   }
   v.updateMatrix()
   state.face.setMatrixAt(state.index,v.matrix)
   state.face.instanceMatrix.needsUpdate=true
  }
  if(pulled&&pulled!==active){
   pose(pulled,false)
   if(!pulled.userData.progress)pulled=null
  }
  if(active?.visible&&(!pulled||pulled===active))pose(pulled=active,true)
  outside.visible=z>8.8
  if(outside.visible){
   for(const {planeTilt,track,phase,speed,drift} of tracks){
    planeTilt.rotation.z=phase+time*speed
    track.rotation.z=-phase+time*drift
   }
   arrangeClouds(camera.position)
   floatRuins(reduced?0:time)
   turnPages(time,camera,decorative||reduced)
  }
  room.visible=z<22
  if(room.visible)turnRings?.(time)
 }
 const candidates=[],hits=[],range=new T.Sphere()
 function hitTest(ray,held=pulled){
  candidates.length=hits.length=0
  for(const object of targets)if(object.visible)candidates.push(object)
  for(const face of faces){
   if(!face.visible||!ray.ray.intersectsSphere(range.copy(face.boundingSphere).applyMatrix4(face.matrixWorld)))continue
   for(let i=0;i<face.count;i++){
    const v=face.userData.slots[i],slot=v.userData.slot
    slot.matrixWorld.multiplyMatrices(face.matrixWorld,slot.matrix)
    candidates.push(slot)
    // The visible cover can extend an existing hover or take a click, but
    // a retracting book passing under the cursor cannot start a new hover.
    if(v===pulled&&v===held){
     v.matrixWorld.multiplyMatrices(face.matrixWorld,v.matrix)
     candidates.push(v)
    }
   }
  }
  return ray.intersectObjects(candidates,false,hits)[0]
 }
 return {build,update,nearby,animate,prepare(){room.visible=true},reflect:(...args)=>reflection?.(...args),hitTest,dispose(){sun.shadow.dispose();resources.forEach(x=>x.dispose());resources.clear();images.clear()}}
}
