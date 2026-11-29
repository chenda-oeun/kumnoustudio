import { exportFonts } from './fontCatalog'
import { dataURL, db } from './storage'
export interface ExportSettings { width:number; height:number; format:'png'|'jpeg'|'webp'; quality:number; transparent:boolean }
export async function exportPoster(source:SVGSVGElement,settings:ExportSettings,originals=true){
  const {width,height,format,quality,transparent}=settings
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>16384||height>16384||width*height>46_000_000)
    throw new Error('Choose smaller export dimensions. This browser editor supports up to 46 megapixels.')
  await document.fonts.ready
  const copy=source.cloneNode(true) as SVGSVGElement
  copy.setAttribute('width',String(width));copy.setAttribute('height',String(height))
  copy.setAttribute('preserveAspectRatio','none')
  const style=document.createElementNS('http://www.w3.org/2000/svg','style')
  style.textContent=await exportFonts(copy);copy.prepend(style)
  const srcs=new Map<string,Promise<string>>()
  const images=Array.from(copy.querySelectorAll('image[data-asset]'))
  await Promise.all(images.map(async image=>{
    const id=image.getAttribute('data-asset')!
    if(!srcs.has(id)) srcs.set(id,db.assets.get(id).then(asset=>{
      if(!asset)throw new Error('A referenced image is missing. Replace it before exporting.')
      return dataURL(originals?asset.original:asset.preview)
    }))
    image.setAttribute('href',await srcs.get(id)!)
  }))
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml;charset=utf-8'}))
  const canvas=document.createElement('canvas')
  try {
    const img=new Image();img.src=url;await img.decode()
    canvas.width=width;canvas.height=height
    const context=canvas.getContext('2d')
    if(!context)throw new Error('Canvas export is unavailable in this browser.')
    if(!transparent||format==='jpeg'){context.fillStyle='#ffffff';context.fillRect(0,0,width,height)}
    context.drawImage(img,0,0,width,height)
    const mime='image/'+format
    const result=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,mime,quality/100))
    if(result?.type!==mime)throw new Error('This browser could not create the selected image format.')
    return result
  } finally {URL.revokeObjectURL(url);canvas.width=1;canvas.height=1}
}
