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
  const portable=code.replace("road.src='drive.html'",()=> 'road.srcdoc='+JSON.stringify(read('drive.html').toString()))
  imports['bar/'+path]='data:text/javascript;base64,'+Buffer.from(portable).toString('base64')
}
const page=read('index.html').toString()
  .replace(/<link [^>]*https:[^>]*>/g,'')
  .replace(/\.\/src\/assets\/images\/[\w-]+\.jpg/g,key=>images[key])
  .replace('<script type="module" src="./src/main.js"></script>',
    '<script>globalThis.barArt='+JSON.stringify(images)+'</script>\n'+
    '<script type="importmap">'+JSON.stringify({imports})+'</script>\n'+
    '<script type="module">import "bar/src/main.js"</script>')
writeFileSync(join(root,'dist','Millies-Bar.html'),page)

// Publish one version-consistent test page without depending on query strings.
const testPage=page.replace('<html lang="ru">','<html lang="ru" data-transitions="auto">')
  .replace('<title>','<title>ТЕСТ · ')
  .replace('>БАР МИЛЛИ</button>','>СРАЗУ К ПОБЕДЕ</button>')
const paths=Object.fromEntries(Object.keys(images).map(path=>[path,path]))
const online=testPage.replace(/<script>globalThis.barArt=.*?<\/script>/,'<script>globalThis.barArt='+JSON.stringify(paths)+'</script>')
  .replace(/data:image\/\w+;base64,[A-Za-z0-9+/=]+/g,uri=>{
    const match=Object.keys(images).find(key=>images[key]===uri)
    if(!match)throw Error('Unresolved artwork')
    return match
  })
writeFileSync(join(root,'transitions.html'),online)
writeFileSync(join(root,'dist','transitions.html'),online)
writeFileSync(join(root,'dist','Fallen-Reich-Test.html'),testPage)
