import { dataURL } from './storage'
import { khmerFontFaces, type FontFaceAsset } from './khmerFonts'
import font0 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-100-normal.woff2?url'
import font1 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-200-normal.woff2?url'
import font2 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-300-normal.woff2?url'
import font3 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-400-normal.woff2?url'
import font4 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-400-italic.woff2?url'
import font5 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-500-normal.woff2?url'
import font6 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2?url'
import font7 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2?url'
import font8 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-700-italic.woff2?url'
import font9 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2?url'
import font10 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-900-normal.woff2?url'
import font11 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-900-italic.woff2?url'
import font12 from '@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2?url'
import font13 from '@fontsource/playfair-display/files/playfair-display-latin-400-normal.woff2?url'
import font14 from '@fontsource/playfair-display/files/playfair-display-latin-400-italic.woff2?url'
import font15 from '@fontsource/playfair-display/files/playfair-display-latin-500-normal.woff2?url'
import font16 from '@fontsource/playfair-display/files/playfair-display-latin-600-normal.woff2?url'
import font17 from '@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff2?url'
import font18 from '@fontsource/playfair-display/files/playfair-display-latin-700-italic.woff2?url'
import font19 from '@fontsource/playfair-display/files/playfair-display-latin-800-normal.woff2?url'
import font20 from '@fontsource/playfair-display/files/playfair-display-latin-900-normal.woff2?url'
import font21 from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url'
import font22 from '@fontsource-variable/inter/files/inter-latin-wght-italic.woff2?url'

const faces:FontFaceAsset[] = [
  {family:'Barlow Condensed', weight:'100', style:'normal', url:font0},
  {family:'Barlow Condensed', weight:'200', style:'normal', url:font1},
  {family:'Barlow Condensed', weight:'300', style:'normal', url:font2},
  {family:'Barlow Condensed', weight:'400', style:'normal', url:font3},
  {family:'Barlow Condensed', weight:'400', style:'italic', url:font4},
  {family:'Barlow Condensed', weight:'500', style:'normal', url:font5},
  {family:'Barlow Condensed', weight:'600', style:'normal', url:font6},
  {family:'Barlow Condensed', weight:'700', style:'normal', url:font7},
  {family:'Barlow Condensed', weight:'700', style:'italic', url:font8},
  {family:'Barlow Condensed', weight:'800', style:'normal', url:font9},
  {family:'Barlow Condensed', weight:'900', style:'normal', url:font10},
  {family:'Barlow Condensed', weight:'900', style:'italic', url:font11},
  {family:'Bebas Neue', weight:'100 900', style:'normal', url:font12},
  {family:'Playfair Display', weight:'400', style:'normal', url:font13},
  {family:'Playfair Display', weight:'400', style:'italic', url:font14},
  {family:'Playfair Display', weight:'500', style:'normal', url:font15},
  {family:'Playfair Display', weight:'600', style:'normal', url:font16},
  {family:'Playfair Display', weight:'700', style:'normal', url:font17},
  {family:'Playfair Display', weight:'700', style:'italic', url:font18},
  {family:'Playfair Display', weight:'800', style:'normal', url:font19},
  {family:'Playfair Display', weight:'900', style:'normal', url:font20},
  {family:'Inter Variable', weight:'100 900', style:'normal', url:font21},
  {family:'Inter Variable', weight:'100 900', style:'italic', url:font22},
  ...khmerFontFaces,
]

const cssRule=(face:FontFaceAsset,url=face.url)=>`@font-face{font-family:'${face.family}';font-style:${face.style};font-weight:${face.weight};src:url("${url}") format('woff2')${face.range?';unicode-range:'+face.range:''}}`
const embedded=new Map<string,Promise<string>>()
export function mountFontCatalog(){
  const style=document.createElement('style')
  style.textContent=faces.filter(face=>face.family!=='Inter Variable').map(face=>cssRule(face)).join('')
  document.head.append(style)
}
export async function exportFonts(source:SVGSVGElement){
  const families=new Set(Array.from(source.querySelectorAll('text[font-family],g[font-family]'))
    .flatMap(element=>(element.getAttribute('font-family')??'').split(',').map(family=>family.trim())))
  const rules=await Promise.all(faces.filter(face=>families.has(face.family)).map(face=>{
    if(!embedded.has(face.url))embedded.set(face.url,fetch(face.url).then(response=>{
      if(!response.ok)throw new Error('A bundled font could not be read.')
      return response.blob()
    }).then(dataURL).catch(error=>{embedded.delete(face.url);throw error}))
    return embedded.get(face.url)!.then(url=>cssRule(face,url))
  }))
  return rules.join('')
}
