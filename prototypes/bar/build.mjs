import {stripTypeScriptTypes} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('.',import.meta.url))
copyFileSync(join(root,'../../src/campaign.mjs'),join(root,'src/game/campaign.ts'))
const seen=new Set()
function emit(path) {
  if(seen.has(path)) return
  seen.add(path)
  const out=join(root,'dist',path)
  mkdirSync(dirname(out),{recursive:true})
  if(path.endsWith('.jpg')) return copyFileSync(join(root,path),out)
  let code=readFileSync(join(root,path.replace(/\.js$/,'.ts')),'utf8')
  if(path.endsWith('.js')) {
    code=stripTypeScriptTypes(code).replace(/(from\s+['"])(\.[\w./]+)(['"])/g,(_,before,name,after)=>{
      emit(join(dirname(path),name+'.js'))
      return before+name+'.js'+after
    })
  }
  for(const [asset] of code.matchAll(/src\/assets\/images\/[\w-]+\.jpg/g)) emit(asset)
  writeFileSync(out,code)
  if(path.endsWith('.js'))writeFileSync(join(root,path),code)
}
emit('drive.html')
emit('indy.html')
emit('station.html')
emit('rescue.html')
emit('apartments.html')
emit('escort.html')
emit('departure.html')
emit('newark.html')
emit('arrival.html')
emit('chrysler.html')
emit('boss.html')
emit('port.html')
emit('index.html')
emit('src/main.js')
console.log('Built',seen.size,'files')

// Local file edition. Bare specifiers allow cyclic imports between data modules.
const read = path => readFileSync(join(root,'dist',path))
const images = {}, imports = {}
for(const path of seen) if(path.endsWith('.jpg')){
  const buf=read(path)
  const mime=buf[0]===137?'png':buf[0]===255?'jpeg':'webp'
  images['./'+path]='data:image/'+mime+';base64,'+buf.toString('base64')
}
for(const path of seen) if(path.endsWith('.js')){
  const code=read(path).toString().replace(/(from\s+['"])(\.[\w./]+)(['"])/g,(_,before,name,after)=>
    before+'bar/'+join(dirname(path),name)+after
  ).replace(/['"](\.\/src\/assets\/images\/[\w-]+\.jpg)['"]/g,(_,key)=>'globalThis.barArt['+JSON.stringify(key)+']')
  const portable=code.replace("road.src='drive.html?v=0.1.1'",()=> 'road.srcdoc='+JSON.stringify(read('drive.html').toString()))
    .replace("road.src='rescue.html?v=09'",()=> 'road.srcdoc='+JSON.stringify(read('rescue.html').toString()))
    .replace("road.src='apartments.html'",()=> 'road.srcdoc='+JSON.stringify(read('apartments.html').toString()))
    .replace("road.src='arrival.html?v=13'",()=> 'road.srcdoc='+JSON.stringify(read('arrival.html').toString()))
    .replace("road.src='chrysler.html?v=14'",()=> 'road.srcdoc='+JSON.stringify(read('chrysler.html').toString()))
    .replace("road.src='boss.html?v=0.1.1'",()=> 'road.srcdoc='+JSON.stringify(read('boss.html').toString()))
    .replace("road.src='port.html?v=0.1.1'",()=> 'road.srcdoc='+JSON.stringify(read('port.html').toString()))
    .replace("road.src='newark.html?v=12'" ,()=> 'road.srcdoc='+JSON.stringify(read('newark.html').toString()))
    .replace("road.src='departure.html?v=11'",()=> 'road.srcdoc='+JSON.stringify(read('departure.html').toString()))
    .replace("road.src='escort.html?v=10'",()=> 'road.srcdoc='+JSON.stringify(read('escort.html').toString()))
    .replace("road.src='station.html'",()=> 'road.srcdoc='+JSON.stringify(read('station.html').toString()))
    .replace("road.src='indy.html'",()=> 'road.srcdoc='+JSON.stringify(read('indy.html').toString()))
  imports['bar/'+path]='data:text/javascript;base64,'+Buffer.from(portable).toString('base64')
}
const page=read('index.html').toString()
  .replace(/<script type="importmap" id="sceneVersions">.*?<\/script>/,'')
  .replace(/<link [^>]*https:[^>]*>/g,'')
  .replace(/\.\/src\/assets\/images\/[\w-]+\.jpg/g,key=>images[key])
  .replace('<script type="module" src="./src/main.js?v=v0.1.1"></script>',
    '<script>globalThis.barArt='+JSON.stringify(images)+'</script>\n'+
    '<script type="importmap">'+JSON.stringify({imports})+'</script>\n'+
    '<script type="module">import "bar/src/main.js"</script>')
writeFileSync(join(root,'dist','Millies-Bar.html'),page)

