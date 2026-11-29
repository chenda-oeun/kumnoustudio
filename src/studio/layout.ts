import { clamp, type Project, type Rect } from './model.ts'
import { templates } from './templates.ts'

export const artWidth = 1000
export const artHeight = (p: Project) => artWidth * p.height / p.width
export const templateFor = (p: Project) => templates.find(t=>t.id===p.template) ?? templates[0]!
const splitRows = (count: number, rows: number) => Array.from({length:rows},(_,i)=>Math.floor(count/rows)+(i<count%rows?1:0))
export function memberBoxes(p: Project): Record<string, Rect> {
  const t = templateFor(p)
  const h = artHeight(p)
  const wide = h < 830
  const l = p.layout
  const members = p.members
  const n = members.length
  const style = ({'Equal Size':'grid','Featured Member':'hero','Tactical Formation':'tactical','Custom Grid':'grid'} as Record<string,string>)[l.mode] ?? t.layout
  const margin = clamp(l.margin,12,220)
  const rail = ['rail','column','broadcast','ticket'].includes(style) && (wide || n > 4) ? 128 : 0
  const alley = style==='duel'||style==='bracket'||style==='newsprint' ? 58 : 0
  const top = h*(t.score ? .39 : wide ? .25 : ['banner','ribbon','score-stack'].includes(style) ? .37 : ['postcard','filmstrip','ticket'].includes(style) ? .35 : .32)
  const bottom = h*(style==='postcard' ? .875 : .91)
  const bodyW = 1000-2*margin-rail
  const availableH = bottom-top
  const side = n>=3 && (style==='feature-left'||style==='feature-right')
  const sideWidth = side ? bodyW*.39 : 0
  const sideGap = side ? clamp(l.gapX+10,10,42) : 0
  const availableW = bodyW-sideWidth-sideGap
  const gridX = margin+rail+(side && style==='feature-left'?sideWidth+sideGap:0)
  const heroes = n>=3 && (side||style==='hero'||style==='duo-feature')
    ? [...members.filter(m=>m.featured),...members.filter(m=>!m.featured)].slice(0,style==='duo-feature'?2:1) : []
  const items = members.filter(m=>!heroes.includes(m))
  const idealCols = Math.max(1,Math.min(n, (l.columns || (l.rows ? Math.ceil(n/l.rows) : (wide ? t.columns+2 : t.columns)+(n>16?1:0)))))
  const result: Record<string,Rect> = {}
  const stackedHero = heroes.length>0&&!side
  const cols = stackedHero ? Math.min(4,idealCols) : idealCols
  const minRows = Math.ceil(items.length/cols)
  const rows = Math.min(items.length,Math.max(1,minRows,l.rows || 0))
  const counts = splitRows(items.length,rows)
  if ((style==='tactical' || style==='diamond' || style==='crown') && items.length>=6 && !l.rows && !l.columns) {
    const offset = style==='diamond' || style==='crown' ? 1 : 0
    if (rows === 3) counts.splice(0,3,Math.floor(n/3)-1,Math.floor(n/3)+1+offset,n-2*Math.floor(n/3)-offset)
    if (rows >= 4 && counts[0]! > 1) { counts[0]!--; counts[1]!++ }
  }
  if(style==='temple'&&rows>=3&&counts[0]!>2&&!l.rows&&!l.columns){counts[0]!--;counts[1]!++}
  const heroH = stackedHero ? availableH*(n>14?.23:.36) : 0
  const gapY = Math.min(l.gapY,(availableH-heroH)/Math.max(1,rows*3))
  const gapX = Math.min(l.gapX,availableW/Math.max(1,Math.max(...counts)*3))
  const usableW = availableW-alley-(['diagonal','stagger','postcard','wave','scanline'].includes(style)?42:0)
  const maxCount = Math.max(1,...counts)
  const cellH = Math.max(1,(availableH-heroH-(rows-1)*gapY-(stackedHero?gapY:0))/rows)
  const cellW = Math.max(1,(usableW-(maxCount-1)*gapX)/maxCount)
  if(side){
    const x=style==='feature-left'?margin+rail:gridX+availableW+sideGap
    result[heroes[0]!.id]={x,y:top,w:sideWidth,h:availableH,rotation:0}
  }else if(heroes.length){
    const heroGap=heroes.length===2?Math.max(12,gapX):0
    const w=heroes.length===2?(usableW-heroGap)*.42:Math.min(usableW,Math.max(cellW*1.8,heroH*1.42))
    const x=gridX+(availableW-heroes.length*w-heroGap)/2
    heroes.forEach((member,index)=>{result[member.id]={x:x+index*(w+heroGap),y:top,w,h:heroH,rotation:0}})
  }
  let start = 0
  counts.forEach((count,row)=>{
    const distributed = l.distribute==='Spread' || (['split','bands','panorama','mosaic','banner','ribbon','dashboard','newsprint'].includes(style) && count>1)
    const rowW = distributed ? Math.min(cellW*1.65,(usableW-(count-1)*gapX)/count) : cellW
    const extra = usableW-count*rowW-(count-1)*gapX
    const bias = l.align==='Left'?0:l.align==='Right'?1:.5
    const stagger = style==='stagger' ? (row%2===0 ? 0 : 42) : style==='diagonal' ? row/Math.max(1,rows-1)*42 : style==='postcard'&&row%2===0 ? 24 : style==='wave' ? (1+Math.sin(row*1.8))*21 : style==='scanline' ? row%3*20 : 0
    for(let col=0;col<count;col++){
      const member=items[start+col]!
      const y=top+(stackedHero?heroH+gapY:0)+row*(cellH+gapY)
      const x=gridX+extra*bias+stagger+col*(rowW+gapX)+(count===1?alley/2:col>=Math.ceil(count/2)?alley:0)
      const distance=Math.abs(col-(count-1)/2)/Math.max(1,(count-1)/2)
      const inset = style==='mosaic'&&(row+col)%3===1 ? .16 :
        style==='stack'&&row%2===1 ? .12 :
        style==='carousel' ? .24*distance :
        style==='orbit' ? .45*distance :
        style==='gallery'&&(row+col)%2===1 ? .19 :
        style==='dashboard'&&row%2===0 ? .2 :
        style==='filmstrip' ? .09 : 0
      const w=Math.max(1,rowW*l.width/100-2*l.padding)
      const height=Math.max(1,cellH*(l.height/100-inset)-2*l.padding)
      result[member.id]={x:x+(rowW-w)/2,y:y+(cellH-height)/2,w,h:height,rotation:l.rotation}
    }
    start+=count
  })
  for(const member of members) if (l.mode==='Free Layout' && member.box) result[member.id]=member.box
  return result
}
export function elementBox(p:Project, role: string | undefined, stored:Rect): Rect {
  if (!role || stored.w !== 500 || stored.y !== 370 || stored.x !== 250 || stored.h !== 110 || stored.rotation !== 0) return stored
  const h=artHeight(p), t=templateFor(p), wide=h<830
  const center=t.header==='center', right=t.header==='right'
  const headerX=right?430:64
  const dimensions:Record<string,Rect>={
    badge:{x:center?461:right?853:65,y:h*.035,w:78,h:78,rotation:0},
    team:{x:center?68:headerX,y:h*.035+(wide?15:87),w:center?864:right?410:830,h:31,rotation:0},
    title:{x:62,y:h*(wide?.104:.146),w:876,h:h*(wide?.102:.107),rotation:0},
    subtitle:{x:66,y:h*(wide?.209:.263),w:868,h:27,rotation:0},
    footer:{x:72,y:h*.943,w:856,h:24,rotation:0},
    score:{x:310,y:h*.315,w:380,h:h*.045,rotation:0},
  }
  if(wide) {
    const side=Math.min(52,h*.14)
    dimensions.badge={x:t.header==='left'?930-side:66,y:h*.04,w:side,h:side,rotation:0}
    dimensions.team!.y=h*.034
  }
  return dimensions[role] ?? stored
}
export const sameBox = (a:Rect,b:Rect) => a.x===b.x && a.y===b.y && a.w===b.w && a.h===b.h && a.rotation===b.rotation
