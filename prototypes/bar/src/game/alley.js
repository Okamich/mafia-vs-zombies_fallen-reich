import {grid,rect,LAMPS} from '../data/enemies.js'
import {player,kills,shotsFired,state} from './state.js'
import {spawnFromPortal} from './waveManager.js'
import {mouse,keys} from '../engine/input.js'
import {S} from '../engine/audio.js'

const original=grid.slice(), lights=LAMPS.slice()
export let inAlley=false
export const CUE = {shot:2.4, stranger:5, bite:9, rise:12, advance:14, control:16}
let time=0, retreatAt=-1, driveTime=-1, arrivals=0
export const travelling=()=>inAlley&&driveTime>=0
export const locked=()=>inAlley&&(time<CUE.control||travelling())
export const arrived=()=>travelling()&&driveTime>=6
const progress=(a       ,b       ,t=time)=>Math.min(1,Math.max(0,(t-a)/(b-a)))
function visible(id       ,on        ){
  document.getElementById(id)?.classList.toggle('hidden',!on)
}
function say(line       ){
  const el=label()
  if(el&&el.textContent!==line)el.textContent=line
}
const exit={x:1010,y:548}
const label=()=>document.getElementById('objective')
export function selectMap(alley        ) {
  mouse.down=false
  for(const key in keys) keys[key]=false
  inAlley=alley
  time=arrivals=0
  driveTime=retreatAt=-1
  visible('arrival',false)
  if(alley)player.ang=Math.PI
  const el=label()
  if(el){el.style.display=alley?'block':'none';el.textContent='ЧИКАГО   /   ЗА ПОЛНОЧЬ'}
  if(!alley){
    grid.set(original)
    LAMPS.splice(0,LAMPS.length,...lights)
    return
  }
  grid.fill(0)
  rect(0,0,30,7);rect(0,15,30,7)
  rect(0,7,1,8);rect(29,7,1,8)
  LAMPS.splice(0,LAMPS.length,...[310,610,900,1180].map((x,i)=>({x,y:i%2?680:380,r:192,f:i})))
}
export function paintStreet(c                         ){
  c.fillStyle='#101720';c.fillRect(0,0,1440,1056)
  for(let y=0;y<1056;y+=16){
    const road=y>=336&&y<720
    for(let x=-(y%32);x<1440;x+=44){
      c.fillStyle=road?['#354350','#35414a','#303e47'][Math.floor(Math.random()*3)]:'#382d32'
      c.fillRect(x,y,42,road?15:14)
    }
  }
  for(const y of [336,696]){
    c.fillStyle='#78766d';c.fillRect(0,y,1440,24)
    for(let x=70;x<1400;x+=195){
      const top=y===336?244:722
      c.fillStyle='#121820';c.fillRect(x,top,120,90)
      c.fillStyle='#805032';c.fillRect(x+7,top+6,106,72)
      c.fillStyle='#201c21';c.fillRect(x+55,top,6,90);c.fillRect(x,top+40,120,6)
    }
  }
  for(let x=20;x<1440;x+=100){
    c.fillStyle='#9b865a';c.fillRect(x,526,38,3)
    c.fillStyle='#202931';c.fillRect(x,368,67,9);c.fillRect(x,680,67,9)
  }
}
export function drawStreet(c                         ){
  c.save()
  function man(x       ,y       ,coat       ){
    c.fillStyle=coat;c.beginPath();c.ellipse(x,y,14,20,0,0,7);c.fill()
    c.fillStyle='#bd986c';c.fillRect(x-11,y-8,19,16)
    c.fillStyle='#191b20';c.beginPath();c.arc(x+2,y,12,0,7);c.fill()
    c.fillStyle='#b18a54';c.fillRect(x-3,y-11,4,22)
  }

  const {shot,stranger,bite,rise,advance,control}=CUE
  function fallen(x       ,y       ,color       ,k       ){
    c.save();c.translate(x,y);c.rotate(k*1.3)
    c.fillStyle='#791e28';c.beginPath();c.ellipse(4,1,19*k,33*k,0,0,7);c.fill()
    c.fillStyle=color;c.fillRect(-8,-12,16,45*k)
    man(0,0,color);c.restore()
  }
  function trace(x       ,y       ,u       ,v       ){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
    c.strokeStyle='#ffda87';c.lineWidth=2;c.stroke()
    c.fillStyle='#fff4b7';c.beginPath();c.arc(x,y,6,0,7);c.fill()
  }
  fallen(622,604,'#343443',progress(shot,shot+.55))
  if(time<shot+.4){c.fillStyle='#cbab7d';c.fillRect(604,541,8,17);c.fillStyle='#171618';c.fillRect(606,557,5,10)}
  if(time>=shot&&time<shot+.16)trace(608,566,622,604)
  if(time<control){
    const walk=progress(stranger,bite)
    const approach=progress(advance,control)
    if(time>=stranger){
      const x=310+184*walk-20*progress(bite,bite+1)+52*approach
      const y=515+12*Math.sin(walk*Math.PI)-17*approach
      c.fillStyle='#81966b';c.fillRect(x,505-17*approach,29,6);c.fillRect(x,519-17*approach,29,6)
      man(x,y,'#485742')
      c.fillStyle='#ff5441';c.fillRect(x+10,y-4,3,8)
    }
    const killerX=610-91*progress(6,bite)+55*approach
    if(time<bite)man(killerX,530,'#c6a472')
    else{
      fallen(killerX,530+20*approach,time<rise?'#c6a472':'#879064',progress(bite,bite+.6)*(1-progress(rise,advance)))
      if(time>=rise){c.fillStyle='#ff4332';c.fillRect(killerX+9,526+20*approach,4,9)}
    }
  }
  const retreat=retreatAt<0?0:progress(0,5,time-retreatAt)*260
  man(720+retreat,420,'#947245');man(735+retreat,650,'#7e8996')
  // Cosmetic tracers only. Neither companion can claim the tutorial kill.
  if(time>=control&&shotsFired>0){
    if(time%.87<.09)trace(702+retreat,420,436,460)
    if(time%1.13<.09)trace(717+retreat,650,480,604)
  }
  c.translate(exit.x,exit.y)
  c.fillStyle='#101317';c.fillRect(-80,-37,164,74)
  c.fillStyle='#754330';c.fillRect(-73,-30,149,60)
  c.fillStyle='#343c42';c.fillRect(-60,-27,78,54)
  c.fillStyle='#94a8aa';c.fillRect(12,-26,9,52)
  c.fillStyle='#c59b57';c.fillRect(72,-28,5,56)
  for(const y of [-25,25]){
    c.fillStyle='#ffe09a';c.fillRect(77,y-5,6,10)
    c.fillStyle='#ffdf882b';c.beginPath();c.moveTo(83,y);c.lineTo(298,y-58);c.lineTo(298,y+58);c.fill()
  }

  if(retreatAt>=0){c.strokeStyle='#ffda77';c.lineWidth=3;c.strokeRect(-88,-46,180,92)}
  c.restore()
}

function story(){
  if(time<2.4)return 'ЧИКАГО   /   ЗА ПОЛНОЧЬ'
  if(time<5)return '— Всё. Уберите тело, пока никто не видел.'
  if(time<7)return '— Эй, там кто-то идёт.'
  if(time<9)return '— Приятель, тебе сюда нельзя!'
  if(time<12)return '— Чёрт! Он вцепился ему в шею!'
  if(time<14)return '— Стойте… Он же был мёртв.'
  return '— Томми! Они идут на нас!'
}
export function leaveAlley(){
  driveTime=0
  mouse.down=false
  visible('hud',false)
  say('— Предупреди дона! Он у Милли!')
}
export function tickAlley(dt       ){
  if(state!=='playing')return
  if(arrived())return
  if(travelling()){
    driveTime=Math.min(6,driveTime+dt)
    if(arrived()){visible('arrival',true);say('');const el=label();if(el)el.style.display='none'}
    return
  }
  const previous=time
  time+=dt
  const crossed=(t       )=>previous<t&&time>=t
  if(crossed(CUE.shot))S.shootPistol()
  if(crossed(CUE.stranger)||crossed(CUE.rise))S.growl()
  if(crossed(CUE.bite))S.hurt()
  if(time<CUE.control){say(story());return}
  if(crossed(CUE.control)){
    mouse.down=false
    for(const key in keys)keys[key]=false
    visible('hud',true)
    spawnFromPortal({x:526,y:498},'grunt',false)
    const killer=spawnFromPortal({x:574,y:550},'grunt',false)
    killer.coat='#879064'
  }
  if(shotsFired>0){
    for(const interval of [.87,1.13])if(Math.floor(time/interval)>Math.floor(previous/interval))S.shootPistol()
  }
  if(!player.mags[0]&&!player.reserves[0])player.reserves[0]=16
  if(kills<1){
    say('ЛКМ — огонь   /   R — перезарядка   /   WASD — движение')
    return
  }
  if(retreatAt<0)retreatAt=time
  while(arrivals<9&&time-retreatAt>=Math.floor(arrivals/3)*1.4){
    spawnFromPortal({x:270-60*Math.floor(arrivals/3),y:415+(arrivals%3)*115},'grunt')
    arrivals++
  }
  const near=Math.hypot(player.x-exit.x,player.y-exit.y)<96
  say(near?'Садись в машину!':'— Их слишком много! Томми, к машине! '+(player.x<exit.x?'→':'←'))
  if(near&&time-retreatAt>=1.6){
    leaveAlley()
  }
}

// Side-on travelling shot. The street slows as the car reaches the awning.
export function drawRide(c                         ,w       ,h       ){
  const t=driveTime, u=progress(0,6,t)
  const distance=2350*(1-(1-u)**2)
  const scale=Math.min(w/1040,h/590)
  c.save()
  c.translate(w/2,h/2);c.scale(scale,scale)
  const edge=Math.ceil(w/scale/2),top=Math.ceil(h/scale/2)
  const sky=c.createLinearGradient(0,-300,0,130)
  sky.addColorStop(0,'#0d1326');sky.addColorStop(1,'#885557')
  c.fillStyle=sky;c.fillRect(-edge,-top,2*edge,2*top)
  function box(x       ,y       ,width       ,height       ,color       ){
    c.fillStyle=color;c.fillRect(x,y,width,height)
  }
  for(let i=-Math.ceil(edge/85);i<=Math.ceil(edge/85)+5;i++){
    const x=i*85-distance*.12,y=-140-65*Math.sin(i*71)
    box(x,y,83,330,'#202130');box(x+13,y-22,40,24,'#202130')
    for(let j=0;j<4;j++)for(let k=0;k<7;k++)
      if((k+i*3+j*5)%4===0)box(x+9+j*18,y+12+k*22,8,12,'#b98956')
  }
  box(-edge,100,edge*2,top,'#141620')
  for(let i=-Math.ceil(edge/330);i<=Math.ceil(edge/330)+8;i++){
    const x=i*330-distance
    box(x,-86,325,190,'#39272c')
    box(x,-87,325,8,'#1b171f')
    for(let j=0;j<6;j++){
      box(x+14+51*j,-68,38,47,'#151724')
      if((i+j)%3===0)box(x+18+51*j,-64,30,39,'#aa6941')
    }
    box(x+12,2,300,93,'#171824')
    for(let j=0;j<5;j++)box(x+22+57*j,13,47,70,'#52373a')
    box(x,100,325,8,'#817069')
    if(i===7){
      box(x,-32,318,42,'#20141c')
      c.save();c.shadowBlur=16;c.shadowColor='#ff514b'
      c.fillStyle='#ffb483';c.textAlign='center';c.font='bold 30px Georgia'
      c.fillText("M I L L I E ’ S",x+159,-2);c.restore()
      for(let j=0;j<15;j++)box(x+9+j*20,10,20,18,j%2?'#a0342e':'#dca978')
      box(x+126,28,64,70,'#cc8b49');box(x+154,28,6,70,'#29161a')
    }
    const glow=c.createRadialGradient(x,5,0,x,5,120)
    glow.addColorStop(0,'#ffbd6f77');glow.addColorStop(1,'#ffb76600')
    c.fillStyle=glow;c.fillRect(x-120,-115,240,240)
    box(x-2,4,5,108,'#15131a');box(x-8,-8,16,16,'#ffe6ab')
    box(x-18,122,36,7,'#835737');box(x-36,136,72,3,'#5b4134')
    box(x,216,142,4,'#a78f66')
  }
  c.translate(-275+300*progress(0,5.9,t),160)
  c.fillStyle='#ffde8a55';c.beginPath();c.moveTo(109,-22);c.lineTo(430,-8);c.lineTo(417,32);c.fill()
  box(-117,-35,232,42,'#0c1018');box(-82,-76,122,51,'#10151f')
  box(-74,-68,45,29,'#584043');box(-21,-68,52,29,'#996549')
  box(-110,-33,224,5,'#9e623f');box(-100,-21,195,17,'#44262a')
  box(109,-28,10,14,'#fff1b3');box(-119,-21,9,10,'#e54731')
  for(const x of [-73,74]){
    c.save();c.translate(x,5);c.rotate(distance/21)
    for(const [r,color] of [[24,'#08090f'],[17,'#c8b998'],[13,'#242430']]         ){
      c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill()
    }
    box(-10,-2,20,4,'#b29d83');c.restore()
  }
  c.restore()
  if(t<.6){c.fillStyle='rgba(0,0,0,'+(1-t/.6)+')';c.fillRect(0,0,w,h)}
}
