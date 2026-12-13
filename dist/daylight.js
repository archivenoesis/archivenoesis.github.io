import * as T from './vendor/three.module.min.js'
import {elevations,levels,rise,back} from './levels.js'

// Painted stars and high clouds stay on the sphere. The luminous disc and
// halo use the same projected coordinates as the accessible drag target.
export function atmosphere(sky,stars,moon){
 return new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{
   sky:{value:sky},stars:{value:stars},moonMap:{value:moon},disc:{value:new T.Vector3()},source:{value:new T.Vector3()},
   day:{value:1},dusk:{value:0},sunlight:{value:1}
  },
  vertexShader:`
   varying vec2 v;
   varying float altitude,facing;
   uniform vec3 source;
   void main(){
    v=uv;
    vec3 ray=normalize(position);
    altitude=ray.y;
    facing=dot(ray,source);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform sampler2D sky,stars,moonMap;
   uniform vec3 disc;
   uniform float day,dusk,sunlight;
   varying vec2 v;
   varying float altitude,facing;
   void main(){
    vec2 delta=(gl_FragCoord.xy-disc.xy)/max(1.,disc.z);
    float r=disc.z>0.?length(delta):1000.;
    float up=smoothstep(-.04,.65,altitude);
    float below=smoothstep(.0,.62,-altitude);
    float scatter=exp(-abs(altitude)*6.);
    // Scattering continues past the screen edge and falls off towards
    // the opposite horizon, independent of camera orientation.
    float nearLight=exp(5.*(facing-1.));
    float skyLight=.22+.78*smoothstep(-.65,1.,facing);
    vec3 zenith=mix(vec3(.012,.025,.078)*skyLight,vec3(.085,.34,.68),day);
    vec3 horizon=mix(vec3(.088,.146,.265)*skyLight,vec3(.69,.84,.94),day);
    vec3 depths=mix(vec3(.021,.042,.096)*skyLight,vec3(.25,.46,.7),day);
    vec3 color=mix(mix(horizon,zenith,up),depths,below);
    color=mix(color,vec3(1.,.47,.21),dusk*scatter*(.18+.79*nearLight));
    color+=vec3(.46,.14,.08)*dusk*nearLight;
    float cloud=texture2D(sky,v).r;
    float night=1.-smoothstep(.01,.46,day);
    if(night>0.){
     float visibility=smoothstep(-.15,.14,altitude)*(1.-smoothstep(.02,.42,cloud));
     vec2 atlas=vec2(v.x,1.-(1.-v.y)*12./7.);
     color+=texture2D(stars,atlas).rgb*visibility*night*(1.-.85*nearLight);
    }
    color+=cloud*mix(vec3(.14,.24,.43)*skyLight,vec3(.96,.94,.9),day);
    vec3 glow=mix(vec3(.28,.51,1.),vec3(1.,.79,.48),sunlight);
    color+=glow*(.29*exp(-max(r-1.,0.)*1.8)+.27*exp(-r*.32))*(.45+.55*sunlight);
    if(r<1.08){
     float surface=texture2D(moonMap,delta*.5+.5).r;
     float limb=sqrt(max(0.,1.-r*r));
     vec3 moon=vec3(.93,.965,1.)*(.12+surface*(.61+.30*limb-.1*delta.x));
     vec3 sun=mix(vec3(1.,1.,.96),vec3(1.,.79,.46),dusk*(1.-limb*.57));
     color=mix(color,mix(moon,sun,sunlight),1.-smoothstep(.96,1.04,r));
    }
    gl_FragColor=vec4(color,1.);
   }`
 })
}

// Bake lamp spill and soft contact shadows into the red and green channels
// of one half-metre grid. Neither depends on the camera or time of day.
export function lampField(outside,amberGlow,glass,rose,trees){
 const width=96,height=64,depth=128
 const bytes=new Uint8Array(width*height*depth*2)
 const point=new T.Vector3()
 function pool(radius,power){
  const cx=point.x*2+47.5,cy=point.y*2+15.5,cz=point.z*2+63.5
  const r=radius*2
  for(let z=Math.max(1,Math.ceil(cz-r));z<=Math.min(depth-2,cz+r);z++){
   for(let y=Math.max(1,Math.ceil(cy-r));y<=Math.min(height-2,cy+r);y++){
    const row=(z*height+y)*width
    for(let x=Math.max(1,Math.ceil(cx-r));x<=Math.min(width-2,cx+r);x++){
     const d=((cx-x)**2+(cy-y)**2+(cz-z)**2)/(r*r)
     if(d>=1)continue
     const i=2*(row+x)
     bytes[i]=Math.min(255,bytes[i]+Math.round(power*(1-d)**2/(1+5*d)))
    }
   }
  }
 }
 outside.updateMatrixWorld(true)
 outside.traverse(node=>{
  const mat=node.material
  if(!mat)return
  point.setFromMatrixPosition(node.matrixWorld)
  if(mat===amberGlow)pool(Math.max(3.1,node.scale.x*1.45),216)
  else if(mat.map===glass.pane)pool(3,82)
  else if(mat.map===rose||mat.map===glass.big)pool(5.2,82)
 })
 // Rounded patches deepen the contact at the base of each support, the
 // underside of a projecting ledge, and the ground below a canopy.
 function shade(x,y,z,rx,ry,rz,strength){
  const cx=x*2+47.5,cy=y*2+15.5,cz=z*2+63.5
  for(let k=Math.max(1,Math.ceil(cz-2*rz));k<=Math.min(depth-2,cz+2*rz);k++){
   const dz=((k-cz)/(2*rz))**2
   for(let j=Math.max(1,Math.ceil(cy-2*ry));j<=Math.min(height-2,cy+2*ry);j++){
    const yz=dz+((j-cy)/(2*ry))**2
    if(yz>=1)continue
    const start=(k*height+j)*width
    for(let i=Math.max(1,Math.ceil(cx-2*rx));i<=Math.min(width-2,cx+2*rx);i++){
     const d=yz+((i-cx)/(2*rx))**2
     if(d>=1)continue
     const at=2*(start+i)+1
     bytes[at]=Math.max(bytes[at],Math.round(strength*(1-d)**2))
    }
   }
  }
 }
 for(const [x,y,z,h,w] of trees){
  const radius=.57+h*w*.43
  shade(x,y+.03,z,radius,1.35,radius,212)
 }
 for(const s of [-1,1]){
  for(const x of [2.25,4.55,6.85]){
   shade(s*x,.03,12.1,1.52,1.12,1.52,232)
   shade(s*x,7.65,12.1,1.1,.95,1.09,164)
  }
 }
 for(const {side,edge,piers} of elevations){
  const face=edge+Math.sign(edge)*.64
  for(const u of piers){
   const x=side?face:u,z=side?u:face
   shade(x,0,z,1.84,1.32,1.85,196)
   for(let i=1;i<=levels;i++)shade(x,i*rise-.23,z,side?1.3:5,.74,side?5:1.3,139)
  }
 }
 for(let x=-7;x<=7;x+=2){
  shade(x,.03,9.95,3,1.16,2.6,188)
  shade(x,7.68,10.31,3,2.9,3.1,178)
  shade(x,0,back-.5,3.3,1.5,2.1,182)
 }
 const map=new T.Data3DTexture(bytes,width,height,depth)
 map.format=T.RGFormat
 map.magFilter=map.minFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}

export function daylight({renderer,scene,sky,sun,ambient,skyMist,spray,water,lanterns,porch,windows,ornaments,tracks,lampPower}){
 const uniforms=sky.uniforms
 const mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep
 const color=new T.Color(),cached=new T.Vector3()
 let lastHour=-1
 return ({hour,x,y,radius,inFront,source})=>{
  const {width,height}=renderer.domElement
  uniforms.disc.value.set(x*width,(1-y)*height,inFront?radius*height/innerHeight:0)
  if(hour===lastHour&&uniforms.source.value.equals(source))return
  lastHour=hour
  uniforms.source.value.copy(source)
  const angle=(hour-6)*Math.PI/12
  const altitude=Math.sin(angle)
  const day=smooth(altitude,-.24,.43),dusk=1-smooth(Math.abs(altitude),.01,.36)
  const solar=smooth(altitude,-.12,0)
  uniforms.day.value=day;uniforms.dusk.value=dusk;uniforms.sunlight.value=solar
  // Use the actual world ray to the disc. The camera never drives exposure.
  // Keep the shadow projection and the light aligned. Reuse the cached
  // map between significant changes, especially at normal clock speed.
  if(source.distanceToSquared(cached)>.00008){
   cached.copy(source)
   sun.position.copy(cached).multiplyScalar(58)
   renderer.shadowMap.needsUpdate=true
  }
  sun.color.set(0x9ac1ff).lerp(color.set(0xfff3db),day).lerp(color.set(0xff9946),dusk)
  sun.intensity=mix(.32,3.25,day)*(1-.42*dusk)
  ambient.color.set(0x809dd5).lerp(color.set(0xc5e2ff),day).lerp(color.set(0xc7b9ec),dusk*.62)
  ambient.groundColor.set(0x4e4667).lerp(color.set(0xb99d83),day)
  ambient.intensity=.195+1.48*day
  scene.fog.color.set(0x101834).lerp(color.set(0xafd2ed),day).lerp(color.set(0xe2a083),dusk*.65)
  scene.fog.density=.0043
  skyMist.color.set(0x384f7e).lerp(color.set(0xfffdf4),day).lerp(color.set(0xffaa79),dusk*.85)
  spray.color.copy(skyMist.color)
  water.set(.19+.81*day,.28+.72*day,.46+.54*day)
  porch.intensity=(1-day)*17
  lampPower.value=1-day
  for(const lamp of lanterns)lamp.opacity=.32-.24*day
  for(const material of windows)material.color.setScalar(.42+.58*day)
  for(const material of ornaments)material.color.setScalar(.23+.77*day)
  for(const track of tracks)track.opacity=.36+.45*day
 }
}

// Define the arc once in the direction of the doors. Like the distant
// stars, it has no translation parallax as the camera circles the island.
export function skyClock(world,hud,on,wake,reduced,camera,frontElevation){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 const arc=document.createElementNS(svg.namespaceURI,'path')
 svg.id='timeArc';svg.setAttribute('aria-hidden','true');svg.append(arc)
 const handle=document.createElement('div')
 handle.id='skyTime';handle.tabIndex=0;handle.setAttribute('role','slider')
 handle.setAttribute('aria-label','Time of day')
 handle.setAttribute('aria-valuemin','0');handle.setAttribute('aria-valuemax','1439')
 handle.setAttribute('aria-description','Drag along the sky or use the arrow keys. Escape restores local time.')
 handle.hidden=true
 const label=document.createElement('span')
 handle.append(label);world.append(handle,svg)
 const state={hour:0,localSeconds:0,x:.5,y:.1,radius:18,source:new T.Vector3()}
 // At high zoom the roof can eclipse the disc. Leave a small grip on
 // the same arc without painting the actual sun over the foreground.
 const sight=new T.Ray(),roof=new T.Box3(new T.Vector3(-7.7,0,-10),new T.Vector3(7.7,18,10))
 const dome=new T.Sphere(new T.Vector3(0,16,0),5)
 const front=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-frontElevation)
 const toView=new T.Quaternion(),toFront=new T.Quaternion(),point=new T.Vector3()
 const grab=new T.Vector2(),lastView=new T.Quaternion()
 let preview=null,released=null,pointer=null,timer,previous='',bounds,dirty=true,lastX,lastY
 const hold=3000,restore=12000
 function resize(orbitLens){
  const {bottom,right}=hud.getBoundingClientRect()
  const w=innerWidth,h=innerHeight,pad=Math.max(36,w*.075)
  state.radius=T.MathUtils.clamp(Math.min(w,h)*.032,14,29)
  const span=w-2*pad
  const focal=h*orbitLens/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2)))
  // Both bodies graze the horizon at dawn and dusk. Keep the light above
  // the island even at the low points of the arc.
  const horizon=h/2-focal*Math.tan(frontElevation+.035)
  const clearance=Math.max(0,(w/2-right-18)/span)
  const peak=Math.max(h*(w<h ? .16 : .09),bottom+state.radius+9-(horizon-h*.09)*Math.sin(clearance*2*Math.PI)**2)
  const moonPeak=Math.max(peak,bottom+state.radius+9,h*.15)
  bounds={w,h,span,peak,moonPeak,horizon,focal}
  dirty=true;lastX=lastY=undefined
 }
 function project(hour,source){
  const {w,h,span,peak,moonPeak,horizon,focal}=bounds
  const t=hour/24-.5
  const y=T.MathUtils.lerp(Math.abs(t)>.25?moonPeak:peak,horizon,Math.sin(t*2*Math.PI)**2)
  point.set(span*t,h/2-y,-focal)
  if(source)source.copy(point).normalize().applyQuaternion(front)
  point.applyQuaternion(toView)
  if(point.z>=-.001)return false
  point.multiplyScalar(-.5*h*camera.projectionMatrix.elements[5]/point.z)
  point.set(w/2+point.x,h/2-point.y,0)
  return true
 }
 function updateArc(){
  if(!dirty&&lastView.equals(camera.quaternion))return
  lastView.copy(camera.quaternion);dirty=false
  const points=[]
  let move=true
  for(let i=0;i<=96;i++){
   if(!project(i/4)){move=true;continue}
   points.push((move?'M':'L')+point.x.toFixed(2)+','+point.y.toFixed(2))
   move=false
  }
  arc.setAttribute('d',points.join(' '))
 }
 // The guide is only painted for hover, keyboard focus or an active drag.
 // In reduced motion these may be the only events that request a frame.
 on(handle,'pointerenter',wake)
 on(handle,'focus',wake)
 function sample(now,ready,orbiting){
  const visible=ready&&orbiting
  const date=new Date()
  // The gable clocks keep device time even when the sky is being previewed.
  state.localSeconds=date.getHours()*3600+date.getMinutes()*60+date.getSeconds()
  const local=state.localSeconds/3600
  if(preview!==null&&released!==null){
   const elapsed=now-released-hold
   if(elapsed>=(reduced.matches?0:restore))preview=released=null
  }
  const blend=released===null?0:T.MathUtils.smoothstep(now-released,hold,hold+restore)
  const hour=state.hour=preview===null?local:T.MathUtils.lerp(preview,local,blend)
  // Reduced motion sleeps until interaction, a minute change or the end
  // of a preview. Keep the same schedule when the clock control is hidden.
  if(timer){clearTimeout(timer);timer=null}
  if(ready&&reduced.matches&&pointer===null){
   timer=setTimeout(wake,preview===null?60000-date.getTime()%60000:Math.max(1,released+hold-now))
  }
  // The hall uses the same daylight, even while the clock control is hidden.
  if(ready&&!orbiting){
   if(!handle.hidden)handle.hidden=true
   return state
  }
  const {w,h}=bounds
  toView.copy(camera.quaternion).invert().multiply(front)
  const inFront=state.inFront=project(hour,state.source)
  // Keep the disc circular, including near the edge of a wide portrait
  // lens. Points behind the camera must never mirror onto the front sky.
  const x=inFront?point.x:0,y=inFront?point.y:0
  state.x=x/w;state.y=y/h
  const interactive=visible&&inFront&&x>=0&&x<=w&&y>=0&&y<=h
  if(handle.hidden===interactive)handle.hidden=!interactive
  if(interactive){
   if(pointer!==null||handle.matches(':hover,:focus-visible'))updateArc()
   const minutes=Math.min(1439,Math.floor(hour*60))
   const text=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
   const status=preview===null?'Local time':blend?'Returning':'Preview'
   const value=status+' · '+text
   if(value!==previous){
    previous=value
    handle.setAttribute('aria-valuenow',minutes)
    handle.setAttribute('aria-valuetext',value)
    label.textContent=value
   }
   if(x!==lastX||y!==lastY){
    lastX=x;lastY=y
    handle.style.left=x+'px';handle.style.top=y+'px'
    label.style.left=T.MathUtils.clamp(x,86,w-86)-x+24+'px'
   }
   const f=Math.tan(T.MathUtils.degToRad(camera.fov/2))/camera.zoom
   sight.origin.copy(camera.position)
   sight.direction.set((2*state.x-1)*f*camera.aspect,(1-2*state.y)*f,-1).normalize().applyQuaternion(camera.quaternion)
   handle.classList.toggle('eclipsed',sight.intersectsBox(roof)||sight.intersectsSphere(dome))
   handle.classList.toggle('preview',preview!==null)
  }
  return state
 }
 function release(e){
  if(pointer===null||(e&&e.pointerId!==pointer))return
  pointer=null
  handle.classList.remove('held')
  if(preview!==null)released=performance.now()
  wake()
 }
 on(handle,'pointerdown',e=>{
  e.stopPropagation()
  if(e.button!==0||pointer!==null)return
  handle.focus({preventScroll:true})
  handle.setPointerCapture(e.pointerId)
  pointer=e.pointerId
  grab.set(e.clientX-state.x*bounds.w,e.clientY-state.y*bounds.h)
  if(preview!==null){preview=state.hour;released=null}
  handle.classList.add('held')
  wake()
 })
 on(handle,'pointermove',e=>{
  if(pointer!==e.pointerId)return
  // Undo the camera rotation to read the hour along the original arc.
  const {w,h,focal,span}=bounds
  toFront.copy(toView).invert()
  point.set(e.clientX-grab.x-w/2,h/2-e.clientY+grab.y,-.5*h*camera.projectionMatrix.elements[5]).applyQuaternion(toFront)
  if(point.z>=0)return
  preview=T.MathUtils.clamp(12-24*focal*point.x/(point.z*span),0,1439/60)
  wake()
 })
 for(const event of ['pointerup','pointercancel','lostpointercapture'])on(handle,event,release)
 on(handle,'keydown',e=>{
  const delta={ArrowLeft:-.5,ArrowDown:-.5,ArrowRight:.5,ArrowUp:.5,PageDown:-3,PageUp:3}
  if(e.key==='Escape')preview=released=null
  else if(e.key==='Home'||e.key==='End'||Object.hasOwn(delta,e.key)){
   const hour=e.key==='Home'?0:e.key==='End'?24:(preview!==null&&performance.now()-released<hold?preview:state.hour)+delta[e.key]
   preview=T.MathUtils.clamp(hour,0,1439/60);released=performance.now()
  }else return
  e.preventDefault();wake()
 })
 return {sample,resize,release,dispose:()=>clearTimeout(timer)}
}
