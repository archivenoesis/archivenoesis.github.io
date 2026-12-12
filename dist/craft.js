import * as T from './vendor/three.module.min.js'

const pi=Math.PI,tau=pi*2

// Each tread is a pair of stones sharing a fault line. Build bevels, lit
// fracture lips and rough undersides into a single flight of steps.
export function causeway({outside,own,weather,box,cyl,shape,flush,ball,rock,stone,blue,gold,warm}){
 let state=7109
 const random=()=>((state=state*16807%2147483647)/2147483647)
 const material=weather(own(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))
 const flights=[]
 const breaks=[
  // steps, gap, transverse offset, height, roll
  [5,0,0,0,0],[4,.82,-.23,.04,.038],[2,1.26,.34,-.14,-.054],
  [4,1.09,-.13,-.08,-.018],[3,1.49,-.46,.06,.064],[3,1.11,.32,.04,-.046],[3,1.29,-.05,-.12,.032]
 ]
 let index=0,depth=13.96
 for(const [count,gap,offset,height,tilt] of breaks){
  depth+=gap
  const flight=new T.Group(),vertices=[],colors=[]
  const i=flights.length
  flight.position.set(offset,-index*.184+height,depth)
  flight.rotation.set(0,tilt*.7,tilt)
  flights.push({flight,base:flight.position.y,tilt})
  outside.add(flight)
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
  for(let j=0;j<count;j++,index++){
   const z=j*.45,y=-j*.184,w=2.47+index*.026,cut=random()*1.74-.87
   for(const s of [-1,1]){
    const edge=w-random()*(i ? .68 : .13)-(i===6&&s<0?j*.58:0),x=s*edge
    const split=cut+s*(.014+random()*.045)
    const outline=[[split,z-.22],[split+.13,z-.05],[split-.04,z+.07],[split+.12,z+.22],
     [s*(edge-.22),z+.22],[x,z+.11],[s*(edge+random()*.1),z-.13],[s*(edge-.09),z-.22]]
    if(s===1)outline.reverse()
    slab(outline,x*.54,y,z,[0xc6b59a,0xb5aa93,0xcfc2a9,0xbdb09e][Math.floor(random()*4)])
    for(const u of [1.12,1.21])if(edge>u+.24)box(gold,s*u,y+.006,z,.027,.012,.427)
    if(random()>.32&&edge>1.8)box(0x645a50,s*1.58,y+.005,z,.018,.009,.425)
    if(j===0||random()<.45)shape(rock,0x594d46,x*.85,y-.33,z,.6+random()*.7,.5,.42,.12,random(),.24)
    if(i>0&&j===count-1){
     for(let k=0;k<4;k++){
      const u=(k+.45)*edge*.24
      shape(rock,k%2?0x6e6760:0x484344,s*u,y-.39,z-.07,.81,.35+.29*Math.abs(Math.sin(i+k+s)),.43,.18,.22,.2*k)
     }
    }
    if(j!==0||![0,1,3,5].includes(i))continue
    const u=s*(edge-.21)
    box(blue,u,y+.1,z,.56,.34,.56)
    box(stone,u,y+.3,z,.63,.083,.63)
    cyl(blue,u,y+.65,z,.29,.66,.29)
    for(const v of [.38,.89,1.01,1.57])cyl(gold,u,y+v,z,.49,.066,.49)
    for(const a of [-.14,.14])for(const b of [-.14,.14])cyl(gold,u+a,y+1.3,z+b,.024,.55,.024)
    shape(ball,0xffe6ab,u,y+1.3,z,.29,.58,.29)
    shape(ball,blue,u,y+1.62,z,.5,.25,.5)
    shape(ball,gold,u,y+1.8,z,.085,.24,.085)
    warm(u,y+1.29,z+.15,1.83,flight)
   }
  }
  const geo=own(new T.BufferGeometry())
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  flight.add(new T.Mesh(geo,material))
  flush(flight)
  flight.traverse(mesh=>{mesh.userData.floating=true})
  depth+=count*.45
 }
 // A single dynamic instance buffer holds all the levitating scree.
 const chips=own(new T.InstancedMesh(rock,weather(own(new T.MeshLambertMaterial())),168))
 const temp=new T.Object3D()
 const bits=Array.from({length:chips.count},(_,i)=>{
  const size=.055+random()**3*.68,t=random(),s=i%2?1:-1
  const x=s*(2.45+random()*(1.15+3.7*t)),y=-t*4.5+(random()-.61)*4.3,z=14.6+15.6*t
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
  flights.forEach(({flight,base,tilt},i)=>{
   if(!i)return
   flight.position.y=base+.106*Math.sin(time*.6+i*1.6)
   flight.rotation.z=tilt+.014*Math.sin(time*.47+i*1.61)
  })
  bits.forEach(({x,y,z,size,phase,speed,aspect},i)=>{
   const a=time*speed+phase
   temp.position.set(x+.15*Math.sin(a*.72),y+.43*Math.sin(a),z+.18*Math.cos(a*.75))
   temp.rotation.set(a*.46,a*.29+phase,a*.36)
   temp.scale.set(size,size*aspect,size*.72)
   temp.updateMatrix();chips.setMatrixAt(i,temp.matrix)
  })
  chips.instanceMatrix.needsUpdate=true
 }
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
 const shell=new T.Mesh(own(new T.SphereGeometry(7.37,96,40,0,tau,0,pi/2)),metal)
 shell.position.set(0,16.92,2);shell.scale.y=4.37/7.37;outside.add(shell)
 const rib=own(new T.TorusGeometry(1,.0056,6,64,pi))
 for(let i=0;i<16;i++)shape(rib,gold,0,16.92,2,7.39,4.4,7.39,0,i*pi/16)
 for(const [y,d,h,tint] of [[16.66,14.9,.55,blue],[16.5,15.15,.14,gold],[16.99,15.12,.15,stone],[17.12,14.93,.08,gold],[21.24,2.68,.2,patina],[21.4,2.82,.12,gold],[21.57,2.37,.24,blue],[22.69,2.35,.13,stone],[22.78,2.46,.07,gold]])cyl(tint,0,y,2,d,h,d)
 for(let i=0;i<32;i++){
  const a=i*pi/16
  shape(ball,gold,7.44*Math.sin(a),16.73,2+7.44*Math.cos(a),.13,.23,.13)
  if(i%2)continue
  cyl(stone,.99*Math.sin(a),22.16,2+.99*Math.cos(a),.115,1.03,.115)
 }
 cyl(lit,0,22.16,2,1.56,1.02,1.56)
 warm(0,22.16,2,4.9)
 shape(dome,patina,0,22.8,2,2.36,1.89,2.36)
 shape(spire,gold,0,24.3,2,.43,1.74,.43)
 shape(ball,gold,0,24.08,2,.47,.47,.47)
 // A slate transept covers the rear of the roof. Stone voussoirs frame a
 // clock on the gable and dormers rise out of both pitches.
 box(dark,0,16.34,-.26,15.84,.23,20.53)
 const rise=3.18,run=7.96,length=Math.hypot(rise,run),angle=Math.atan2(rise,run)
 const pitch=own(new T.BoxGeometry(length,.17,8.85))
 const slates=own(copper.clone())
 slates.repeat.set(1.29,1.7);slates.needsUpdate=true
 const slate=weather(own(new T.MeshPhongMaterial({map:slates,color:0xb8bdd4,specular:0x354759,shininess:18})))
 const profile=new T.Shape()
 profile.moveTo(-run,0);profile.lineTo(0,rise);profile.lineTo(run,0);profile.closePath()
 const gable=new T.Mesh(own(new T.ExtrudeGeometry(profile,{depth:8.54,bevelEnabled:false})),weather(own(new T.MeshLambertMaterial({color:blue}))))
 gable.position.set(0,16.42,-10.56);outside.add(gable)
 for(const s of [-1,1]){
  const roof=new T.Mesh(pitch,slate)
  roof.position.set(s*run/2,16.46+rise/2,-6.29);roof.rotation.z=-s*angle;outside.add(roof)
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
  for(const [a,len] of [[-1,126],[1.04,193]]){
   c.save();c.rotate(a);c.fillRect(-10,-len,20,len+42);c.restore()
  }
 })
 const clock=new T.Mesh(own(new T.CircleGeometry(1.12,64)),own(new T.MeshBasicMaterial({map:dial})))
 clock.rotation.y=pi;clock.position.set(0,17.62,-10.83);outside.add(clock)
 for(const r of [1.14,1.23,1.3])shape(band,gold,0,17.62,-10.85,r,r,5)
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

// Leaded glass and structural tracery are separate. The wheel and rose have
// equal horizontal and vertical scale even in very tall windows.
export function clerestory({room,own,paint,print,shape,cyl,box,band,ball,flush,gold,ivory,flare,effects,blueHaze}){
 let seed=114
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const bronze=0x736047,slate=0x484353
 const glass=(width,height,roseY,count)=>paint(width,height,(c,w,h)=>{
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
  for(let j=0;j<26000;j++){
   c.fillStyle=j%3?'#08236218':'#fffede30'
   c.fillRect((rand()-.5)*w,rand()*h,rand()*12,rand()*23)
  }
  const shade=c.createLinearGradient(-w/2,0,w/2,0)
  ;['#03071dec','#0e133719','#e2feff12','#0e133719','#03071dec'].forEach((s,i)=>shade.addColorStop(i*.25,s))
  c.fillStyle=shade;c.fillRect(-w/2,0,w,h)
 })
 const big=glass(896,2048,536,16),small=glass(576,744,292,12),portal=glass(640,960,346,14)
 const archPath=new T.QuadraticBezierCurve3(new T.Vector3(-.47,-.56,0),new T.Vector3(-.47,-.19,0),new T.Vector3(0,-.022,0))
 const half=own(new T.TubeGeometry(archPath,24,.017,6,false))
 const ring=own(new T.TorusGeometry(1,.044,8,72))
 // Unit-width frames, grouped by wall to batch their mouldings together.
 function lancet(x,top,w,h,map,y,petals){
  const center=top-y*w,r=w*.345
  print(mount,map,w,h,x,top-h/2,0).material.alphaTest=.4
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
  if(z<0)lancet(0,13.68,4.51,10.75,big,536/896,16)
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
  flush(mount)
  flare(effects,s*4.25,11.49,-8.82,3.95,blueHaze)
 }
 flare(effects,0,10.98,-8.76,6.8,blueHaze)
}

// Intersecting sprays break up the silhouettes of the dense evergreen cores.
// No billboard rotation, so the tree keeps its shape from every orbit angle.
export function boughs({own,paint,outside,trees,plane}){
 let seed=782
 const rng=()=>((seed=seed*16807%2147483647)/2147483647)
 const needles=paint(256,512,(c,w,h)=>{
  for(let k=0;k<380;k++){
   const t=rng(),sign=k%2?1:-1,y=h*(.89-.85*t)
   const span=w*(.18+.3*rng())*(1-t)**.74
   const tilt=.4-.66*t
   const tint=['#24483e','#365f51','#537657','#35584c','#79955e'][Math.floor(rng()*5)]
   for(let j=0;j<24;j++){
    const u=j/24,x=128+sign*u*span,v=y+span*tilt*u-13*u*u
    c.fillStyle=j<10?'#16342f':tint
    c.beginPath();c.moveTo(x-5,v+4);c.lineTo(x+5,v+3)
    c.lineTo(x+sign*(4+rng()*11),v-7-rng()*17);c.closePath();c.fill()
   }
  }
 })
 const leaves=own(new T.InstancedMesh(plane,own(new T.MeshLambertMaterial({map:needles,side:T.DoubleSide,alphaTest:.4})),trees.length*3))
 const p=new T.Object3D()
 trees.forEach(([x,y,z,h],i)=>{
  for(let j=0;j<3;j++){
   p.position.set(x,y+h*.52,z);p.rotation.set((rng()-.5)*.08,j*pi/3+i,.055*(rng()-.5))
   p.scale.set(h*(.79+rng()*.22),h*1.04,1);p.updateMatrix()
   leaves.setMatrixAt(i*3+j,p.matrix)
  }
 })
 outside.add(leaves)
}



