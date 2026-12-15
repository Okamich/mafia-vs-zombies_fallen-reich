import {grid,rect,LAMPS} from '../data/enemies.js'
import {player,kills,shotsFired,state} from './state.js'
import {spawnFromPortal} from './waveManager.js'
import {mouse,keys} from '../engine/input.js'
import {S} from '../engine/audio.js'

const original=grid.slice(), lights=LAMPS.slice()
export let inAlley=false
let time=0, turned=false, arrivals=0, departure=0
const exit={x:1010,y:548}
const label=()=>document.getElementById('objective')
export function selectMap(alley        ) {
  mouse.down=false
  for(const key in keys) keys[key]=false
  inAlley=alley
  time=arrivals=departure=0
  turned=false
  const el=label()
  if(el){el.style.display=alley?'block':'none';el.textContent='ЧИКАГО  /  ПЕРЕУЛОК  •  WASD — движение'}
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
  c.fillStyle='#721e27';c.beginPath();c.ellipse(795,610,46,21,.4,0,7);c.fill()
  c.fillStyle='#15181b';c.fillRect(757,598,70,22)
}
export function drawStreet(c                         ){
  c.save()
  function man(x       ,y       ,coat       ){
    c.fillStyle=coat;c.beginPath();c.ellipse(x,y,14,20,0,0,7);c.fill()
    c.fillStyle='#bd986c';c.fillRect(x-11,y-8,19,16)
    c.fillStyle='#191b20';c.beginPath();c.arc(x+2,y,12,0,7);c.fill()
    c.fillStyle='#b18a54';c.fillRect(x-3,y-11,4,22)
  }
  if(!turned){
    const x=410+Math.min(1,time/3)*140
    man(x,529,'#647853')
    if(time<3.1)man(660-30*time,529,'#c6a472')
    else {c.fillStyle='#982633';c.fillRect(553,512,49,25)}
  }
  const retreat=Math.min(300,Math.max(0,time-5)*28)
  man(720+retreat,420,'#947245');man(735+retreat,650,'#7e8996')
  if(turned&&time<8&&time%0.6<0.10){
    c.strokeStyle='#ffde91';c.lineWidth=2
    c.beginPath();c.moveTo(705+retreat,420);c.lineTo(518,530);c.stroke()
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
  if(kills>=2){c.strokeStyle='#ffda77';c.lineWidth=3;c.strokeRect(-88,-46,180,92)}
  c.restore()
}
export function tickAlley(dt       ){
  if(state!=='playing') return false
  const previous=time
  time+=dt
  if(turned&&time<8&&Math.floor(time/.6)>Math.floor(previous/.6))S.shootPistol()
  if(time>=4.6&&!turned){
    turned=true;S.hurt()
    for(const x of [520,578])spawnFromPortal({x,y:529},'grunt')
  }
  if(turned&&shotsFired&&arrivals<6&&time>5+arrivals*.78){
    spawnFromPortal({x:230,y:395+arrivals*48},'grunt');arrivals++
  }
  // Keep the tutorial recoverable when all ammunition has been spent.
  if(!player.mags[0]&&!player.reserves[0])player.reserves[0]=16
  const near=Math.hypot(player.x-exit.x,player.y-exit.y)<96
  if(!departure && kills>=2 && near) departure=time
  const el=label()
  if(el)el.textContent=departure?'К БАРУ МИЛЛИ  •  ЧИКАГО':time<1.6?'ЧИКАГО  •  WASD — движение':time<3.1?'— Эй, приятель! Тебе помочь?':!turned?'— Он его укусил!':kills<2?'ЛКМ — огонь   /   R — перезарядка   •   '+kills+' / 2':'— Томми, предупреди дона!   •   К машине '+(player.x<exit.x?'→':'←')
  return departure>0&&time-departure>.65
}
export const canShoot=()=>!inAlley||turned
