// Rebuild the standalone viewer as a static site using Node built-ins.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { brotliDecompressSync, gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
function read(id) {
  if (id !== 'kandy') return brotliDecompressSync(readFileSync('data/' + id + '.br'))
  const parts = [1, 2, 3, 4].map(n => readFileSync('data/kandy.br.part' + n))
  return brotliDecompressSync(Buffer.concat(parts))
}
const hash = bytes => createHash('sha256').update(bytes).digest('hex').slice(0,16)
mkdirSync('dist/assets',{recursive:true})
function save(prefix, bytes, suffix){
  const path = 'assets/' + prefix + '-' + hash(bytes) + suffix
  writeFileSync('dist/' + path, bytes)
  return path
}
function packageData(name){
  const bytes = gzipSync(read(name), {level:5})
  const files = []
  const step = 8*1024*1024
  for(let offset=0;offset<bytes.length;offset+=step){
    const chunk = bytes.subarray(offset,offset+step)
    const url = save(name,chunk,'.bin')
    files.push({url,offset,length:chunk.length})
  }
  return {files,size:bytes.length}
}
const manifest = {geo:packageData('geo'),payload:packageData('kandy')}
const script = save('viewer',read('site'),'.js')
const html = read('layout').toString('utf8')
  .replace('ASSET_MANIFEST',JSON.stringify(manifest)).replace('SITE_SCRIPT',script)
writeFileSync('dist/index.html',html)
console.log('Built Kandy in dist/')
