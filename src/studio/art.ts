import { clamp, type DesignElement, type Frame, type Photo, type Rect } from './model.ts'
import { khmerFonts, type Shape } from './templates.ts'
import { Point } from 'fabric/es'

export function framePath(w:number,h:number,shape:Shape,radius:number):string {
  const r=Math.min(radius,h/2,w/2)
  if(shape==='Circle'||shape==='Oval'){
    const rx=shape==='Circle'?Math.min(w,h)/2:w/2, ry=shape==='Circle'?rx:h/2
    return `M ${w/2-rx} ${h/2} a ${rx} ${ry} 0 1 0 ${2*rx} 0 a ${rx} ${ry} 0 1 0 ${-2*rx} 0 Z`
  }
  if(shape==='Shield') return `M0 ${h*.08} Q ${w*.5} ${-h*.08} ${w} ${h*.08} V ${h*.58} Q ${w*.92} ${h*.86} ${w*.5} ${h} Q ${w*.08} ${h*.86} 0 ${h*.58} Z`
  if(shape==='Hexagon') return `M ${w*.17} 0 H ${w*.83} L ${w} ${h*.5} ${w*.83} ${h} H ${w*.17} L 0 ${h*.5} Z`
  if(shape==='Angled') return `M ${w*.12} 0 H ${w} L ${w*.88} ${h} H 0 Z`
  if(shape==='Rounded rectangle') return `M ${r} 0 H ${w-r} Q ${w} 0 ${w} ${r} V ${h-r} Q ${w} ${h} ${w-r} ${h} H ${r} Q 0 ${h} 0 ${h-r} V ${r} Q 0 0 ${r} 0Z`
  return `M0 0H${w}V${h}H0Z`
}
export const frameDash=(frame:Frame)=>frame.borderStyle==='Dashed'?'8 6':frame.borderStyle==='Dotted'?'2 5':undefined
export const rotateBox=(box:Rect)=>`translate(${box.x}, ${box.y}) rotate(${box.rotation}, ${box.w/2}, ${box.h/2})`
export const photoTransform=(p:Photo,w:number,h:number)=>`translate(${p.x*w/100} ${p.y*h/100}) translate(${w/2} ${h/2}) rotate(${p.rotation}) scale(${p.zoom/100*(p.flipX?-1:1)} ${p.zoom/100*(p.flipY?-1:1)}) translate(${-w/2} ${-h/2})`
export const photoFilter=(p:Photo)=>[
  p.brightness!==100?`brightness(${p.brightness}%)`:'',
  p.contrast!==100?`contrast(${p.contrast}%)`:'',
  p.saturation!==100?`saturate(${p.saturation}%)`:'',
  p.grayscale?`grayscale(${p.grayscale}%)`:'',
  p.blur?`blur(${p.blur}px)`:'',
].filter(Boolean).join(' ')||undefined
export const fitPhoto=(p:Photo)=>p.fit==='Stretch'?'none':p.fit==='Fit'?'xMidYMid meet':'xMidYMid slice'
export function pointer(svg:SVGSVGElement,x:number,y:number) {
  const matrix=svg.getScreenCTM()?.inverse()
  const local=matrix ? new DOMPoint(x,y).matrixTransform(matrix) : {x,y}
  return new Point(local.x,local.y)
}
export const vectors:Record<string,string> = {
  Star:'M50 5 60 35 94 36 67 57 76 91 50 72 24 91 33 57 6 36 40 35Z',
  Shield:'M50 3 91 17 86 55Q81 80 50 97 19 80 14 55L9 17Z M50 12 19 23 24 55Q29 73 50 87 71 73 76 55L81 23Z',
  Football:'M50 3A47 47 0 1 0 50 97 47 47 0 1 0 50 3ZM50 9A41 41 0 1 1 50 91 41 41 0 1 1 50 9ZM50 29 68 43 61 65H39L32 43ZM50 9V29L46 30V9ZM11 40 32 43 33 47 10 44ZM90 40 67 43 67 47 91 44ZM39 63 42 66 28 86 24 84ZM60 63 58 67 72 86 76 84Z',
  Trophy:'M24 9H76V18H91V31Q91 49 73 55H68Q63 64 55 66V82H74V91H26V82H45V66Q37 64 32 55H27Q9 49 9 31V18H24ZM17 26V31Q17 41 27 46L24 26ZM76 26 73 46Q83 41 83 31V26Z',
  Line:'M0 47H100V53H0Z', Diamond:'M50 1 99 50 50 99 1 50Z', Circle:'M50 2a48 48 0 1 0 0 96 48 48 0 1 0 0-96Z',
  Lightning:'M60 1 15 56H45L38 99 86 38H57Z',
}

export function resizeFromCorner(box:Rect,dx:number,dy:number,corner:string,lockRatio:boolean,maxHeight:number,frameRotation=0):Rect {
  const rotation=(box.rotation+frameRotation)*Math.PI/180
  const local=new Point(dx,dy).rotate(-rotation)
  const mx=corner.includes('w')?-1:1,my=corner.includes('n')?-1:1
  const w=clamp(box.w+mx*local.x,20,Math.min(2000,lockRatio?maxHeight*box.w/box.h:2000))
  const h=lockRatio?w*box.h/box.w:clamp(box.h+my*local.y,20,maxHeight)
  const centerChange=new Point(mx*(w-box.w)/2,my*(h-box.h)/2).rotate(rotation)
  return {...box,x:box.x+(box.w-w)/2+centerChange.x,y:box.y+(box.h-h)/2+centerChange.y,w,h}
}

export const hasKhmer = (text:string) => /[\u1780-\u17ff\u19e0-\u19ff]/u.test(text)
export function posterFontFamily(font:string,content:string) {
  const family=font==='Inter'?'Inter Variable':font
  return family+(font!=='Noto Sans Khmer'&&hasKhmer(content)?', Noto Sans Khmer':'')+', sans-serif'
}
const graphemes=typeof Intl.Segmenter==='function'?new Intl.Segmenter('km',{granularity:'grapheme'}):undefined
const splitGraphemes=(text:string)=>graphemes?Array.from(graphemes.segment(text),item=>item.segment):Array.from(text)
export const memberDisplayName=(name:string)=>hasKhmer(name)?splitGraphemes(name).slice(0,18).join(''):name.slice(0,24)

export function textLines(e:DesignElement) {
  return (e.case==='Uppercase'?e.content.toUpperCase():e.case==='Lowercase'?e.content.toLowerCase():e.content).split('\n')
}
export function renderedFontSize(e:DesignElement,width:number,height:number) {
  if(e.role && (e.autoSize??e.fontSize===58)){
    if(e.role==='title'){
      const khmer=hasKhmer(e.content)
      const length=Math.max(1,...textLines(e).map(line=>khmer?splitGraphemes(line).length:line.length))
      const ratio=khmer?(e.font==='Moul'||e.font==='Angkor'?1.17:.96):e.font==='Inter'?.70:e.font==='Playfair Display'||khmerFonts.some(font=>font===e.font)?.68:.55
      return Math.min(height*(khmer?.96:1.28),width/(length*ratio))
    }
    return e.role==='score'?Math.min(46,height*1.05):e.role==='team'?26:e.role==='subtitle'?20:15
  }
  return e.fontSize
}

export function textTypography(element:DesignElement,box:Rect,templateAlignment:string) {
  const size=renderedFontSize(element,box.w,box.h)
  const khmer=hasKhmer(element.content)
  return {
    size,
    family:posterFontFamily(element.font,element.content),
    weight:element.role==='title'&&element.weight===700?900:element.weight,
    style:element.italic?'italic':'normal',
    align:element.align==='Template'?templateAlignment:element.align.toLowerCase(),
    tracking:element.tracking||(!khmer&&element.role?(element.role==='title'?2:5):0),
    baseline:Math.max(box.h*.81,size*.76),
    lineHeight:size*(khmer&&element.lineHeight===105?145:element.lineHeight)/100,
  }
}
