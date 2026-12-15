import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
const page=readFileSync(new URL('./dist/Millies-Bar.html',import.meta.url),'utf8')
const {imports}=JSON.parse(page.match(/<script type="importmap">(.+?)<\/script>/)[1])
globalThis.barArt=JSON.parse(page.match(/globalThis.barArt=(.+?)<\/script>/)[1])
registerHooks({resolve(name,ctx,next){return next(imports[name]||name,ctx)}})
const stub=new Proxy(function(){return stub},{get:(_,k)=>k==='length'?0:k==='data'?[]:k==='width'?800:k==='height'?600:stub})
const elements=new Map([...page.matchAll(/ id="([^"]+)"/g)].map(([,id])=>[id,{style:{},getAttribute:stub,setAttribute:stub,appendChild:stub,dataset:{},querySelector:stub,classList:stub,getContext:()=>stub,children:[],querySelectorAll:()=>[],addEventListener:stub}]))
let frames=[]
Object.assign(globalThis,{window:globalThis,innerWidth:1024,innerHeight:768,addEventListener:stub,Image:class{},requestAnimationFrame:fn=>frames.push(fn),document:{addEventListener:stub,getElementById:id=>elements.get(id),createElement:()=>stub,querySelectorAll:()=>[]}})
await import('bar/src/main.js')
const game=await import('bar/src/game/state.js')
for(const [key,expected] of [['startBtn','playing'],['escBtn','paused'],['resumeBtn','playing'],['escBtn','paused'],['menuBtn1','menu'],['startBtn','playing']]){
  elements.get(key).onclick()
  assert.equal(game.state,expected)
  assert.equal(frames.length,1)
  frames.shift()(performance.now())
}
console.log('PASS: portable modules, menu, pause, resume, re-entry, one frame loop')
