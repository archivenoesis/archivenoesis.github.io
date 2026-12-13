// Metres, relative to the entrance. Construction, collision and shelf jumps
// use the same floor heights, stair openings and centre lines.
export const rise=3.96,levels=4,eye=1.65
export const inner=4.2,outer=6.5,back=-22.5,front=9.2,wall=16.6
export const rows=[4.2,-2.6,-9.4,-16.2],stack=10.32
export const columns=[4.55,-3,-11.7,-20.42]
const desks=[.8,-6,-12.8,-19.6]
// Wall coordinates run along world X at the ends and world Z at the sides.
// Each elevation is read from both directions. The four reading windows
// align with the desks, leaving solid bays opposite the stacks.
const mirror=xs=>[...xs.map(x=>-x).reverse(),...xs]
export const elevations=[
 ...[-1,1].map(s=>({side:s,edge:s*wall,angle:s*Math.PI/2,panes:desks,
  piers:[-22.5,-16.2,-9.4,-2.6,4.2,9.2],panels:rows})),
 {edge:front,angle:0,panes:mirror([9.77,14.21]),piers:mirror([7.5,12,16.6]),panels:mirror([4.74])},
 {edge:back,angle:Math.PI,panes:mirror([11.85]),piers:mirror([2.85,7.5,16.6]),panels:mirror([5.15,8.69,15.01])}
]
export const windowSize={width:2.55,height:2.93,sill:.55}
export const indexWindow={width:4.51,top:14.93,height:11.91}
export const entranceRose={radius:2.28,y:13.24}
export const turrets=[[6.36,9.3,16.96,1.54],[16.44,9.09,16.4,1.06],[16.44,-22.41,16.58,1.23]]
const run=6.4,steps=22
const flights=Array.from({length:levels-1},(_,i)=>{
 const start=4.55-i*8.7
 return {start,end:start-run,base:i*rise}
})
export const bridge=flights.at(-1).end
export const orrery={z:-4.55,height:4.21,scale:1.19}
// On the ground floor a full case stands beneath the centre of each
// upper flight. Keep the landing routes at both ends of each bay clear.
const pairs=(x,z,y,underStairs=false)=>[-1,1].map(s=>[s*x,z,-s*Math.PI/2,y,underStairs])
export const floors=Array.from({length:levels},(_,i)=>rows.flatMap(z=>pairs(stack,z,i*rise)))
for(const {start,end} of flights.slice(1))floors[0].push(...pairs((inner+outer)/2,(start+end)/2,0,true))
export const bays=floors.flat()
export const floorStart=floors.map(f=>bays.indexOf(f[0])).concat(bays.length)
export function caseFace(bay,side=0){
 const [x,z,a,y]=bay
 return {x,z,angle:a+side*Math.PI,y,distance:bay===savedBay?3.36:side?3.42:3.52}
}
export const savedBay=[-4.18,8.58,Math.PI,0]
export const levelAt=y=>Math.max(0,Math.min(levels-1,Math.round((y-eye)/rise)))
export const landing=f=>f?[5.35,flights[f-1].end-1.15,f===levels-1?-2.42:-Math.PI/2,f*rise]:[0,6.35,0,0]

// Resolve a single short horizontal move. Inside a flight the eye follows
// the pitch line continuously. Entry and exit are only through level landings.
export function walkHeight(x,z,y){
 const a=Math.abs(x),f=levelAt(y),base=f*rise
 if(a>wall-.69||z<back+.66||z>8.35)return
 if(a<inner+.26&&f&&z>bridge-.26)return
 if(!f){
  if(Math.hypot(x,z-orrery.z)<1.82||a<2.3&&z<-20.58)return
  if(z>7.73&&a>1.53&&a<6.5)return
 }
 for(const [cx,cz] of floors[f])if(Math.abs(x-cx)<.83&&Math.abs(z-cz)<2.3)return
 if(a>13.79&&desks.some(r=>Math.abs(r-z)<1.55))return
 if(Math.abs(a-inner)<.55&&columns.some(r=>Math.abs(r-z)<.55))return
 if(a>inner-.24&&a<outer+.24){
  for(const stair of flights){
   if(y<eye+stair.base-.001||y>eye+stair.base+rise+.001)continue
   if(z>stair.start||z<stair.end)continue
   if(a<inner+.24||a>outer-.24)return
   const h=eye+stair.base+rise*(stair.start-z)/run
   return Math.abs(h-y)<.29?h:undefined
  }
 }
 if(Math.abs(eye+base-y)<.29)return eye+base
}

export function galleries({room,box,cyl,ball,shape,wood,gold,dark,ivory,flare,effects,paint,print,letter,obstacle,hang,finishes}){
 const ink=0x162239,brass=0xb58147,stone=0xac9781,lit=0xffe6ab
 const centre=(front+back)/2,length=front-back,mid=(inner+outer)/2
 box(ink,0,8,back-.18,wall*2,16.1,.36)
 box(ink,0,11.02,front+.18,wall*2,10.12,.36)
 const {coffer,runner,upholstery,tread}=finishes
 const signs=Array.from({length:levels},(_,i)=>paint(256,128,c=>{
  c.fillStyle='#142235';c.fillRect(0,0,256,128)
  c.strokeStyle='#d8ae68';c.lineWidth=4;c.strokeRect(6,6,244,116)
  c.lineWidth=1.5;c.strokeRect(12,12,232,104)
  for(const x of [14,242])for(const y of [14,114]){
   c.beginPath();c.arc(x,y,10,0,Math.PI*2);c.stroke()
  }
  letter(c,'FLOOR  '+(i+1),128,68,41,216)
 }))
 // Bake contact and lamplight once for the whole row of tables.
 function pool(color){
  return paint(128,128,c=>{
   const g=c.createRadialGradient(64,64,0,64,64,64)
   g.addColorStop(0,color+'ed');g.addColorStop(.58,color+'9c');g.addColorStop(1,color+'00')
   c.fillStyle=g;c.fillRect(0,0,128,128)
  })
 }
 const shade=pool('#070510'),warm=pool('#ffb748')
 function wash(map,w,d,x,y,z,opacity){
  const m=print(room,map,w,d,x,y,z,0,-Math.PI/2)
  Object.assign(m.material,{transparent:true,opacity,depthWrite:false})
 }
 const letterhead=paint(192,256,c=>{
  c.fillStyle='#e1be84';c.fillRect(0,0,192,256)
  c.strokeStyle='#89532f';c.strokeRect(8,8,176,240)
  for(let j=0;j<13;j++){
   const y=47+j*12
   c.beginPath();c.moveTo(23,y)
   for(let i=0;i<(j%4===3?39:68);i++)c.lineTo(23+i*2,y-5*Math.sin(i*(j+1))**4)
   c.stroke()
  }
  c.beginPath();c.arc(143,216,17,0,2*Math.PI);c.fillStyle='#8c2922';c.fill()
  letter(c,'✦',143,217,22,20)
 })
 // From the door, follow either staircase the whole way up. The aisles
 // meet each run on the flat, with no rail across the walking route.
 function rail(x,z,y,dx,dz,dy=0){
  const len=Math.hypot(dz,dx),slope=Math.atan2(dy,len)
  const count=Math.ceil(len/.32)
  for(let i=0;i<=count;i++){
   const t=i/count,end=i===0||i===count,w=end ? .115 : .032
   box(end?wood:brass,x+dx*t,y+dy*t+.49,z+dz*t,w,.99,w)
   if(end){
    box(gold,x+dx*t,y+dy*t+.92,z+dz*t,.137,.044,.137)
    shape(ball,gold,x+dx*t,y+dy*t+1.08,z+dz*t,.138,.209,.138)
   }
   else if(i%3===0){
    box(gold,x+dx*t,y+dy*t+.49,z+dz*t,dx ? .14 : .047,.14,dx ? .047 : .14,dx?0:Math.PI/4,0,dx?Math.PI/4:0)
   }
  }
  for(const [h,w,color] of [[.13,.057,brass],[.86,.036,gold],[.98,.107,wood],[1.04,.021,gold]])
   box(color,x+dx/2,y+h+dy/2,z+dz/2,dx?len:w,w,dx?w:Math.hypot(len,dy),slope)
 }
 const parquet=paint(256,256,(c,w,h)=>{
  const tones=['#283245','#282f42','#303848','#252e42']
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   c.fillStyle=tones[(i+3*j)%4];c.fillRect(i*64,j*64,64,64)
   c.strokeStyle='#151b2a';c.strokeRect(i*64,j*64,64,64)
  }
  for(let i=0;i<2400;i++){
   c.fillStyle=i%2?'#e6d7ce0c':'#05071215'
   c.fillRect((i*53)%w,(i*43+Math.sin(i)*29)%h,1,23)
  }
  c.lineWidth=1.5;c.strokeStyle='#73513b';c.strokeRect(4,4,248,248)
  for(const x of [10,246])for(const y of [10,246]){
   c.save();c.translate(x,y);c.rotate(Math.PI/4)
   c.fillStyle='#ba894e';c.fillRect(-5,-5,10,10);c.restore()
  }
 })
 function tiles(map,x,z,w,d,y,down){
  const nx=Math.max(1,Math.round(w/2.4)),nz=Math.max(1,Math.round(d/2.4))
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   // Put the opaque gallery surfaces into depth before the lit joinery.
   // The coffer shadows and parquet joints are already in the artwork.
   const tile=print(room,map,w/nx,d/nz,x+w*((i+.5)/nx-.5),y,z+d*((j+.5)/nz-.5),0,down?Math.PI/2:-Math.PI/2)
   tile.material.color.setScalar(down ? .22 : .47)
   tile.renderOrder=-2
  }
 }
 function deck(x,z,w,d,y){
  if(d<.001)return
  box(wood,x,y-.16,z,w,.31,d)
  tiles(parquet,x,z,w,d,y,false)
  tiles(coffer,x,z,w,d,y-.322,true)
  box(gold,x,y-.085,z,w+.022,.038,d+.022)
 }
 for(let f=1;f<levels;f++){
  deck(0,(back+bridge)/2,inner*2,bridge-back,f*rise)
  rail(-inner,bridge,f*rise,inner*2,0)
  if(f!==2)for(const s of [-1,1])hang(s*3.07,f*rise+.94,bridge,0)
 }
 for(const s of [-1,1]){
  // Leave the ground-floor books and the view through the central window clear.
  for(const [floor,z] of [[2,1.05],[3,-6.6]])hang(s*inner,floor*rise+.94,z,-s*Math.PI/2)
  box(ink,s*(wall+.13),8,centre,.26,16.1,length+.24)
  box(wood,s*(wall+1.81)/2,3,front+.14,wall-1.81,6,.28)
  box(ink,s*11.83,16.05,centre,9.62,.25,length)
  tiles(coffer,s*11.83,centre,9.62,length,15.91,true)
  for(const x of [7.18,11.85,16.43])box(wood,s*x,15.78,centre,.23,.39,length)
  for(const z of [front,...desks,back]){
   box(wood,s*11.83,15.76,z,9.63,.31,.27)
   box(gold,s*11.83,15.59,z,9.63,.038,.15)
  }
  for(let f=0;f<levels;f++){
   const y=f*rise
   if(f){
    const {start,end}=flights[f-1]
    deck(s*(wall+outer)/2,centre,wall-outer,length,y)
    deck(s*mid,(front+start)/2,outer-inner,front-start,y)
    deck(s*mid,(back+end)/2,outer-inner,end-back,y)
    // Guard the cutout on the upper floor, including its short end.
    rail(s*inner,start,y,s*(outer-inner),0)
    rail(s*outer,start,y,0,-run)
    rail(s*inner,front,y,0,start-front)
    const next=flights[f]
    if(next){
     rail(s*inner,end,y,0,next.start-end)
     // Below the upper landing, the gallery continues to the rear bridge.
     if(next.end>bridge)rail(s*inner,next.end,y,0,bridge-next.end)
    }
   }
   // Transverse ceiling joists seat the piers and divide the reading bays.
   for(const z of columns){
    const x=s*inner
    if(!f)obstacle(x,0,z,.45,levels*rise,.45)
    box(wood,s*10.25,y+3.74,z,12.6,.29,.42)
    box(gold,s*10.25,y+3.58,z,12.6,.028,.26)
    cyl(stone,x,y+1.85,z,.45,3.7,.45)
    for(const [h,w,d,color] of [[.15,.72,.3,wood],[.35,.61,.1,gold],[.46,.52,.12,ivory],[3.19,.52,.08,gold],[3.35,.63,.22,ivory],[3.51,.73,.1,brass],[3.69,.83,.28,wood]])
     cyl(color,x,y+h,z,w,d,w)
    for(let j=0;j<8;j++){
     const a=j*Math.PI/4
     box(ivory,x+.223*Math.sin(a),y+1.83,z+.223*Math.cos(a),.04,2.65,.027,0,a)
    }
    box(wood,x,y+3.83,z,.67,.28,.72)
    // Sconces face the nave clear of the stair handrail.
    box(brass,x-s*.32,y+2.4,z,.27,.1,.21)
    cyl(lit,x-s*.413,y+2.65,z,.17,.43,.17)
    for(const dz of [-.086,.086])box(brass,x-s*.448,y+2.65,z+dz,.024,.44,.024)
    for(const h of [2.44,2.87])cyl(gold,x-s*.413,y+h,z,.235,.051,.235)
    shape(ball,brass,x-s*.413,y+2.915,z,.128,.149,.128)
    flare(effects,x-s*.5,y+2.65,z,1.85)
   }
   for(const x of [8.08,12.79,16.26]){
    box(wood,s*x,y+3.68,centre,.15,.2,length)
    box(gold,s*x,y+3.57,centre,.06,.025,length)
   }
   for(const z of rows){
    const rug=print(room,runner,2.53,6.8,s*8.06,y+.031,z,0,-Math.PI/2)
    rug.material.color.setScalar(.5);rug.renderOrder=-3
    for(const x of [12.4,12.47,15.9])box(brass,s*x,y+.023,z,.026,.01,6.8)
   }
   // Shared oak tables, green leather writing pads, brass reading lamps.
   for(const z of desks){
    const x=s*15.31
    wash(shade,2.96,3.94,x-s*.43,y+.038,z,.93)
    box(wood,x,y+.78,z,1.22,.128,2.46)
    box(gold,x,y+.8,z,1.244,.035,2.48)
    wash(warm,1.2,2.36,x,y+.878,z,.27)
    const seat=(desks.indexOf(z)+f)%2?1:-1
    print(room,letterhead,.35,.47,x,y+.872,z+seat*.57,-s*1.46,-Math.PI/2)
    box(brass,x-s*.03,y+.887,z+seat*.85,.32,.021,.022,0,s*.13)
    cyl(ink,x+s*.28,y+.928,z+seat*.91,.106,.132,.106)
    cyl(brass,x+s*.28,y+.991,z+seat*.91,.11,.032,.11)
    for(const dz of [-1,1]){
     box(dark,x,y+.4,z+dz,1,.8,.17)
     box(brass,x,y+.12,z+dz,1.1,.08,.23)
     box(brass,x,y+.85,z+dz*.58,.83,.014,.82)
     box(0x164437,x,y+.861,z+dz*.58,.788,.012,.78)
     const chair=x-s*.94
     box(wood,chair,y+.46,z+dz*.59,.56,.12,.58)
     box(0x632538,chair,y+.54,z+dz*.59,.52,.066,.54)
     const spine=chair-s*.24
     box(wood,spine,y+.90,z+dz*.59,.09,.43,.55)
     print(room,upholstery,.46,.39,spine-s*.051,y+.90,z+dz*.59,-s*Math.PI/2,0,true)
     box(brass,chair-s*.24,y+1.12,z+dz*.59,.1,.04,.56)
     for(const k of [-1,1]){
      const along=z+dz*.59+k*.23
      box(wood,chair+s*.21,y+.21,along,.071,.42,.07)
      box(wood,spine,y+.58,along,.076,1.16,.074)
      shape(ball,brass,spine,y+1.165,along,.091,.107,.091)
     }
    }
    cyl(brass,x,y+.883,z,.34,.072,.34)
    cyl(gold,x,y+1.21,z,.045,.62,.045)
    cyl(lit,x,y+1.45,z,.43,.14,.43)
    shape(finishes.shade,0x1a715b,x,y+1.47,z,1,1,1)
    shape(ball,brass,x,y+1.76,z,.13,.135,.13)
    for(const [h,d] of [[.95,.144],[1.46,.51],[1.68,.32]])cyl(gold,x,y+h,z,d,.035,d)
    flare(effects,x,y+1.42,z,1.57)
   }
   const entry=f?flights[f-1].end-1.15:5.68
   print(room,signs[f],1.17,.585,s*mid,y+3.3,entry)
   box(wood,s*mid,y+3.32,entry-.047,1.24,.66,.078)
   for(const dx of [-.45,.45])cyl(gold,s*mid+dx,y+3.8,entry-.03,.023,.47,.023)
   if(f===levels-1)continue
   const {start}=flights[f],dz=run/steps,dy=rise/steps,cap=.084,nosing=.015
   if(f)hang(s*inner,y+rise*.67+.94,start-run*.67,-s*Math.PI/2,rise/run)
   for(let j=0;j<steps;j++){
    const h=dy*(j+1),z=start-(j+.5)*dz
    obstacle(s*mid,y,z,outer-inner,h,dz)
    // Seat the stone on top of the wood. Only the front lip overhangs
    // the riser, and the last tread meets the landing without overlap.
    const support=h-cap,width=outer-inner+(j===steps-1?0:.035)
    box(wood,s*mid,y+support/2,z,outer-inner,support,dz)
    box(stone,s*mid,y+h-cap/2,z+nosing/2,width,cap,dz+nosing)
    box(0x752436,s*mid,y+h-.082,z,1.5,dy+.01,dz+.044)
    print(room,tread,1.5,dz,s*mid,y+h+.015,z,0,-Math.PI/2,true)
    box(brass,s*mid,y+h-.035,z+dz/2+.026,1.52,.025,.024)
   }
   for(const edge of [inner,outer]){
    const face=s*(edge+(edge===inner?-.014:.014))
    for(let i=1;i<7;i++){
     const h=i*.56-.28,z=start-i*.9
     box(dark,face,y+h/2,z,.043,h,.76)
     box(brass,face,y+.15,z,.06,.023,.76)
     if(i<2)continue
     for(const k of [-1,1])box(brass,face,y+h/2,z+k*.32,.06,h-.3,.024)
     box(brass,face,y+h-.15,z,.06,.022,.66)
     box(gold,face,y+h/2,z,.065,.16,.16,Math.PI/4)
    }
    rail(s*edge,start,y,0,-run,rise)
    const angle=Math.atan2(rise,run)
    for(const h of [-.21,-.065])box(brass,s*edge,y+rise/2+h,start-run/2,.072,.06,Math.hypot(run,rise),angle)
   }
  }
 }
}
