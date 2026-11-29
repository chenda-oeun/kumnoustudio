import Dexie, { type EntityTable } from 'dexie'
import { activeDesignKey, backgroundDefaults, clone, designAssetHolders, frameDefaults, getAssets, layoutDefaults, localizeSavedDefault, modes, photoDefaults, type PosterDesign, type Project, projectDesigns } from './model.ts'
import { backgrounds, fonts, shapes, templates } from './templates.ts'

export interface StoredAsset { id:string; original:Blob; preview:Blob; name:string }
export interface StoredProject { id:string; data:Project; thumbnail?:Blob }
interface Setting { id:string; value:unknown }
export const db = new Dexie('football-poster-studio') as Dexie & {
  projects:EntityTable<StoredProject,'id'>; assets:EntityTable<StoredAsset,'id'>; settings:EntityTable<Setting,'id'>
}
db.version(1).stores({projects:'id',assets:'id',settings:'id'})
db.version(2).stores({projects:'id',assets:'id',settings:'id'}).upgrade(transaction=>
  transaction.table<StoredProject>('projects').toCollection().modify(row=>localizeSavedDefault(row.data)),
)

const acceptedImages=/^image\/(jpeg|png|webp|avif|gif|bmp|x-icon)$/i
function processInWorker(file:Blob):Promise<{id:string;preview:Blob}>{
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./image.worker.ts',import.meta.url),{type:'module'})
    const finish=()=>{clearTimeout(timeout);worker.terminate()}
    const timeout=setTimeout(()=>{finish();reject(new Error('Image processing timed out.'))},25000)
    worker.onmessage=({data})=>{
      finish()
      if(data.error)reject(new Error(data.error));else resolve(data)
    }
    worker.onerror=()=>{finish();reject(new Error('Image worker could not start.'))}
    worker.postMessage(file)
  })
}
async function processOnMain(file:Blob){
  const bitmap=await createImageBitmap(file).catch(()=>{throw new Error('This image could not be opened.')})
  try{
    const hash=await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
    const id=Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,'0')).join('')
    const scale=Math.min(1,900/Math.max(bitmap.width,bitmap.height))
    const canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale))
    canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height)
    const preview=await new Promise<Blob>(resolve=>canvas.toBlob(blob=>resolve(blob??file),'image/webp',.86))
    return {id,preview}
  } finally {bitmap.close()}
}
export async function assetFromFile(file:Blob,name:string):Promise<StoredAsset>{
  if(file.size>55*1024*1024)throw new Error('Choose an image smaller than 55 MB.')
  if(!acceptedImages.test(file.type))throw new Error('Choose a JPG, PNG, WebP, AVIF, GIF or BMP image.')
  const {id,preview}=typeof Worker==='function'&&typeof OffscreenCanvas==='function'
    ?await processInWorker(file).catch(()=>processOnMain(file)):await processOnMain(file)
  const found=await db.assets.get(id)
  if(found)return found
  const asset={id,original:file,preview,name}
  await db.assets.put(asset)
  return asset
}
export const download=(blob:Blob,name:string)=>{
  const url=URL.createObjectURL(blob)
  const a=document.createElement('a'); a.href=url; a.download=name; a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1500)
}
export function dataURL(blob:Blob):Promise<string>{
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(String(reader.result)); reader.onerror=()=>reject(reader.error); reader.readAsDataURL(blob)
  })
}
type PackageAsset = {id:string;name:string;data:string}
export interface ProjectPackage {format:'football-poster-studio'; version:1; project:Project; assets:PackageAsset[]}
export function serializePackage(project:Project, assets:PackageAsset[]):string {
  return JSON.stringify({format:'football-poster-studio',version:1,project:clone(project),assets})
}
const color=/^#[a-f0-9]{6}$/i
const assetId=/^[a-f0-9]{64}$/
const object=(value:unknown):value is Record<string,unknown>=>Boolean(value&&typeof value==='object'&&!Array.isArray(value))
const validString=(value:unknown,limit=2000)=>typeof value==='string'&&value.length<=limit
const numeric=(value:unknown,min=-10000,max=10000):value is number=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max
const presentImage=(value:unknown)=>value===undefined||typeof value==='string'&&assetId.test(value)
const validColor=(value:unknown)=>typeof value==='string'&&color.test(value)
const matchesDefaults=(value:unknown,defaults:object,partial=false)=>
  object(value)&&Object.entries(defaults).every(([key,sample])=>{
    const field=value[key]
    if(partial&&field===undefined)return true
    if(typeof sample==='number')return numeric(field)
    if(typeof sample==='boolean')return typeof field==='boolean'
    if(typeof sample==='string')return sample.startsWith('#')?validColor(field):validString(field,50)
    return Array.isArray(field)
  })
const validBox=(box:unknown)=>object(box)&&numeric(box.x)&&numeric(box.y)&&numeric(box.w,1,10000)&&numeric(box.h,1,10000)&&numeric(box.rotation)
function validateDesign(p: PosterDesign){
  const t=templates.find(t=>t.id===p?.template)
  if(!t)throw new Error('This backup contains an unknown template.')
  const validFrame=(value:unknown,partial=false)=>{
    if(!matchesDefaults(value,frameDefaults(t),partial)||!object(value))return false
    return (partial&&value.shape===undefined||shapes.includes(value.shape as typeof shapes[number]))
      && (value.borderTo===undefined||value.borderTo===''||validColor(value.borderTo))
      && (partial&&value.borderStyle===undefined||['Solid','Dashed','Dotted','Gradient','None'].includes(String(value.borderStyle)))
  }
  const validPhoto=(value:unknown)=>matchesDefaults(value,photoDefaults)&&object(value)
    && ['Fill','Fit','Stretch'].includes(String(value.fit))&&numeric(value.zoom,20,400)
    &&numeric(value.opacity,0,100)&&numeric(value.blur,0,30)
  if(!Number.isInteger(p.width)||!Number.isInteger(p.height)||!numeric(p.width,100,10000)||!numeric(p.height,100,10000)||
     !Array.isArray(p.members)||p.members.length<1||p.members.length>30||!Array.isArray(p.elements)||p.elements.length>500||!Array.isArray(p.order)||
     !matchesDefaults(p.palette,t.palette)||!validFrame(p.frame)||!matchesDefaults(p.layout,layoutDefaults)||!modes.includes(p.layout.mode)||
     !matchesDefaults(p.background,backgroundDefaults(t))||!validPhoto(p.background)||!backgrounds.includes(p.background.type)||!presentImage(p.background.asset)||
     p.background.stops.length>12||p.background.stops.some(s=>!s||!validColor(s.color)||!numeric(s.offset,0,100)||s.opacity!==undefined&&!numeric(s.opacity,0,100))||typeof p.hideEmpty!=='boolean')
    throw new Error('This backup contains invalid poster settings.')
  const layers=[...p.members,...p.elements],ids=new Set(layers.map(l=>l?.id))
  const isLayer=(layer:typeof layers[number])=>layer&&typeof layer.id==='string'&&/^[a-z0-9-]{1,90}$/i.test(layer.id)&&validString(layer.name)
    &&typeof layer.hidden==='boolean'&&typeof layer.locked==='boolean'&&presentImage(layer.asset)&&(layer.group===undefined||validString(layer.group,90))
  if(ids.size!==layers.length||layers.some(l=>!isLayer(l))||
     p.members.some(m=>!validPhoto(m.photo)||!validFrame(m.frame,true)||m.box!==undefined&&!validBox(m.box)||!validString(m.jersey,100)||!validString(m.position)||typeof m.info!=='boolean'||typeof m.featured!=='boolean')||
     p.elements.some(e=>!validBox(e.box)||!['text','graphic'].includes(e.kind)||!validString(e.content)||!fonts.includes(e.font)||
       ![e.color,e.colorTo].every(c=>c===''||validColor(c))||![e.stroke,e.shadow,e.glow].every(validColor)||
       ![e.opacity,e.fontSize,e.weight,e.tracking,e.lineHeight,e.strokeWidth,e.shadowBlur,e.glowSize].every(v=>numeric(v))||
       typeof e.italic!=='boolean'||!['Template','Left','Center','Right'].includes(e.align)||!['Original','Uppercase','Lowercase'].includes(e.case))||
     p.order.length!==layers.length||new Set(p.order).size!==layers.length||p.order.some(id=>!ids.has(id)))
    throw new Error('This backup contains invalid layers.')
}

export function parsePackage(text:string):ProjectPackage {
  let data:ProjectPackage
  try{data=JSON.parse(text)}catch{throw new Error('This backup is not valid JSON.')}
  const p=data?.project
  const t=templates.find(t=>t.id===p?.template)
  if(data?.format!=='football-poster-studio'||data.version!==1||p?.version!==1||!t)throw new Error('This file is not a supported Studio backup.')
  const validKey = (key:string) => templates.some(t=>t.id===key) || /^custom-[a-z0-9-]{1,90}$/i.test(key)
  if(!validString(p.name,80)||!Array.isArray(data.assets) ||
     p.designKey!==undefined && (typeof p.designKey!=='string'||!p.designKey.startsWith('custom-')||!validKey(p.designKey)) ||
     p.drafts!==undefined && (!object(p.drafts)||Object.keys(p.drafts).length>200||
       Object.entries(p.drafts).some(([key,design])=>!validKey(key)||key===activeDesignKey(p)||(!key.startsWith('custom-')&&key!==design?.template))))
    throw new Error('This backup contains invalid poster settings.')
  for(const design of projectDesigns(p))validateDesign(design)
  const assets=new Map(data.assets.map(a=>[a?.id,a]))
  if(assets.size!==data.assets.length||getAssets(p).some(id=>!assets.has(id))||data.assets.some(a=>!a||!validString(a.name,255)||!assetId.test(a.id)||typeof a.data!=='string'||!(/^data:image\/(jpeg|png|webp|avif|gif|bmp|x-icon);base64,/).test(a.data)))throw new Error('This backup contains missing or invalid images.')
  return data
}
export async function backup(p:Project) {
  const rows=await db.assets.bulkGet(getAssets(p))
  if(rows.some(row=>!row))throw new Error('A referenced image is missing from this browser.')
  const bytes=rows.reduce((sum,row)=>sum+row!.original.size,0)
  if(bytes>250*1024*1024)throw new Error('The original images exceed the backup size limit. Use smaller source images in a copy of this project.')
  const assets:PackageAsset[]=[]
  for(const {id,name,original} of rows as StoredAsset[]) assets.push({id,name,data:await dataURL(original)})
  download(new Blob([serializePackage(p,assets)],{type:'application/json'}),p.name+'.football-studio')
}
export async function restore(file:File) {
  if(file.size>350*1024*1024) throw new Error('This backup is too large to open.')
  const {project,assets}=parsePackage(await file.text())
  const replacements:Record<string,string>={}
  for(const asset of assets) {
    const [header,encoded='']=asset.data.split(',')
    const blob=new Blob([Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))],{type:header!.slice(5,-7)})
    replacements[asset.id]=(await assetFromFile(blob,asset.name)).id
  }
  for(const design of projectDesigns(project))for(const item of designAssetHolders(design))if(item.asset)item.asset=replacements[item.asset]
  project.id=crypto.randomUUID(); project.updated=Date.now()
  await db.projects.put({id:project.id,data:project})
  return project
}
