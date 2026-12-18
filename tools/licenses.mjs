import fs from 'node:fs'
import path from 'node:path'
const {packages}=JSON.parse(fs.readFileSync('package-lock.json','utf8'))
const logs=[]
for(let [dir,pkg] of Object.entries(packages)){
 if(!dir||pkg.dev||!fs.existsSync(dir))continue
 const files=fs.readdirSync(dir).filter(f=>/^licen[cs]e(\..*)?$/i.test(f))
 logs.push('## '+dir.replace(/^node_modules\//,'')+' '+pkg.version+' · '+pkg.license)
 if(!files.length)console.warn('See repository notice for '+dir)
 for(let file of files)logs.push(fs.readFileSync(path.join(dir,file),'utf8'))
}
fs.writeFileSync('apps/client/public/NOTICES.txt',logs.join('\n\n'))
