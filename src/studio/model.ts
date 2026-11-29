import { defaultTemplateCopy, templates, type BackgroundType, type Palette, type Shape, type PosterTemplate } from './templates.ts'
export const LIMIT = 30
export const uid = () => crypto.randomUUID()
export const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))
export const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))
export const number = (value: string | number, low: number, high: number, fallback = low) => Number.isFinite(Number(value)) ? clamp(Number(value), low, high) : fallback
export interface Rect { x: number; y: number; w: number; h: number; rotation: number }
export interface Layer { id: string; name: string; hidden: boolean; locked: boolean; group?: string }
export interface Frame {
  shape: Shape; fill: string; opacity: number; border: string; borderTo: string; thickness: number; radius: number;
  borderStyle: string; shadow: string; shadowBlur: number; shadowX: number; shadowY: number; glow: string; glowSize: number; inner: number; rotation: number;
}
export interface Photo {
  fit: string; zoom: number; x: number; y: number; rotation: number; flipX: boolean; flipY: boolean;
  brightness: number; contrast: number; saturation: number; opacity: number; grayscale: number; blur: number;
}
export interface Member extends Layer { jersey: string; position: string; featured: boolean; info: boolean; asset?: string; frame: Partial<Frame>; photo: Photo; box?: Rect }
export interface DesignElement extends Layer {
  kind: 'text' | 'graphic'; content: string; role?: string; asset?: string; box: Rect; color: string; colorTo: string; opacity: number;
  font: string; fontSize: number; autoSize?: boolean; weight: number; italic: boolean; align: string; tracking: number; lineHeight: number; case: string;
  stroke: string; strokeWidth: number; shadow: string; shadowBlur: number; glow: string; glowSize: number;
}
export interface Background extends Photo {
  type: BackgroundType; asset?: string; angle: number; stops: { color: string; offset: number; opacity?: number }[];
  overlay: string; overlayOpacity: number; spotlight: number; vignette: number; glow: number; texture: number;
}
export interface LayoutSettings {
  mode: string; rows: number; columns: number; gapX: number; gapY: number; margin: number; padding: number; width: number; height: number;
  align: string; distribute: string; rotation: number;
}
export interface PosterDesign {
  template: string; width: number; height: number; members: Member[];
  elements: DesignElement[]; order: string[]; palette: Palette; frame: Frame; background: Background; layout: LayoutSettings;
  hideEmpty: boolean;
}
export interface Project extends PosterDesign {
  version: 1; id: string; name: string; updated: number;
  designKey?: string; drafts?: Record<string, PosterDesign>;
}
export const modes = ['Smart Auto', 'Free Layout', 'Equal Size', 'Featured Member', 'Tactical Formation', 'Custom Grid']
export const photoDefaults: Photo = {fit:'Fill', zoom:100, x:0, y:0, rotation:0, flipX:false, flipY:false, brightness:100, contrast:100, saturation:100, opacity:100, grayscale:0, blur:0}
export const layoutDefaults: LayoutSettings = {mode:'Smart Auto',rows:0,columns:0,gapX:15,gapY:15,margin:52,padding:0,width:100,height:100,align:'Center',distribute:'Packed',rotation:0}
export const frameDefaults = (t: PosterTemplate): Frame => ({
  shape:t.shape, fill:t.palette.frame, opacity:33, border:t.palette.border, borderTo:'', thickness:1.4, radius:12,
  borderStyle:'Solid', shadow:t.palette.shadow, shadowBlur:0, shadowX:0, shadowY:4, glow:t.palette.glow, glowSize:0, inner:0, rotation:0,
})
export const backgroundDefaults = (t: PosterTemplate): Background => ({
  ...photoDefaults, type:t.motif, angle:130, stops:[], overlay:'#000000',overlayOpacity:0,spotlight:35,vignette:28,glow:22,texture:46,
})
export const createMember = (index = 0): Member => ({
  id:uid(), name:'', jersey:String(index+1).padStart(2,'0'), position:'', hidden:false, locked:false, featured:false, info:true, frame:{}, photo:{...photoDefaults},
})
export function createElement(kind: DesignElement['kind'], content: string, changes: Partial<DesignElement> = {}): DesignElement {
  return {
    id:uid(), name:content, hidden:false, locked:false, kind, content, box:{x:250,y:370,w:500,h:110,rotation:0}, color:'', colorTo:'', opacity:100,
    font:'Barlow Condensed', fontSize:58, weight:700, italic:false, align:'Center', tracking:0, lineHeight:105, case:'Original',
    stroke:'#000000',strokeWidth:0,shadow:'#000000',shadowBlur:0,glow:'#ffffff',glowSize:0,...changes,
  }
}
const defaultTextFonts = {team:'Barlow Condensed',title:'Koulen',subtitle:'Battambang',footer:'Battambang'} as const
const previousDefaultText = {team:'FOOTBALL CLUB',title:'MATCHDAY',subtitle:'OFFICIAL SQUAD  /  2026',footer:'THE BEAUTIFUL GAME'} as const

export function localizeSavedDefault(project: Project) {
  const defaultId=templates[0]!.id
  const designs=[project.designKey===undefined&&project.template===defaultId?project:undefined,project.drafts?.[defaultId]]
  for(const design of designs){
    if(!design)continue
    for(const role of ['team','title','subtitle','footer'] as const){
      const text=design.elements.find(el=>el.kind==='text'&&el.role===role&&el.content===previousDefaultText[role])
      if(!text)continue
      text.content=defaultTemplateCopy[role]
      if(text.font==='Barlow Condensed')text.font=defaultTextFonts[role]
    }
  }
}

function defaultDesign(t: PosterTemplate, members = Array.from({length:12}, (_,index)=>createMember(index))): PosterDesign {
  const isDefault = t.id===templates[0]!.id
  const stockCopy = isDefault ? defaultTemplateCopy : {
    team:t.collection===10&&/[\u1780-\u17ff]/u.test(t.title)?'ក្រុមបាល់ទាត់':'FOOTBALL CLUB',
    title:t.title,
    subtitle:t.caption??['NEXT FIXTURE  /  KICKOFF','TOURNAMENT EDITION','YOUTH FOOTBALL  /  SEASON','LEAGUE NIGHT  /  GAME ON'][t.collection-6]??'OFFICIAL SQUAD  /  2026',
    footer:'THE BEAUTIFUL GAME',
  }
  const elements = [
    createElement('graphic',t.badge??'Shield',{role:'badge',name:'Club crest',font:isDefault?'Barlow Condensed':t.font,align:'Template'}),
    ...(['team','title','subtitle','footer'] as const).map((role,index)=>createElement('text',stockCopy[role],{
      role,
      name:['Team name','Poster title','Season & tournament','Footer'][index]!,
      font:isDefault?defaultTextFonts[role]:t.font,
      align:role==='footer'?'Center':'Template',
    })),
  ]
  if(t.score)elements.push(createElement('text',t.score,{role:'score',name:'Scoreboard',font:t.font,weight:900}))
  return {
    template:t.id, width:1080, height:1350, members,elements,order:[...members,...elements].map(layer=>layer.id),
    palette:{...t.palette},frame:frameDefaults(t),background:backgroundDefaults(t),layout:{...layoutDefaults},hideEmpty:false,
  }
}
export function newProject(t = templates[0]!, name = 'Matchday Poster'): Project {
  return {...defaultDesign(t), version:1, id:uid(), name, updated:Date.now()}
}
export function addMembers(project: Project, assets: string[] = [], addBlank = false) {
  if (addBlank && project.members.length < LIMIT) {
    const member = createMember(project.members.length)
    project.members.push(member)
    project.order.push(member.id)
  }
  let added = 0
  for (const asset of assets) {
    let member = project.members.find(candidate => !candidate.asset && !candidate.locked)
    if (!member && project.members.length < LIMIT) {
      member = createMember(project.members.length)
      project.members.push(member)
      project.order.push(member.id)
    }
    if (!member) break
    member.asset = asset
    added++
  }
  return added
}
export const activeDesignKey = (p: Project) => p.designKey ?? p.template
export function designFields({template,width,height,members,elements,order,palette,frame,background,layout,hideEmpty}: PosterDesign): PosterDesign {
  return {template,width,height,members,elements,order,palette,frame,background,layout,hideEmpty}
}
export const captureDesign = (p: PosterDesign) => clone(designFields(p))

// Inactive designs are replaced as a map. History can retain the old map without copying its contents.
export function snapshotProject(p: Project): Project {
  return {...p,...captureDesign(p)}
}
export function applyTemplate(project: Project, template: PosterTemplate, custom?: {key:string;design:PosterDesign}) {
  const currentKey = activeDesignKey(project)
  const nextKey = custom?.key ?? template.id
  if(currentKey === nextKey)return

  const existing = project.drafts?.[nextKey]
  const drafts = {...project.drafts, [currentKey]:captureDesign(project)}
  delete drafts[nextKey]
  let next: PosterDesign
  if(existing) next = captureDesign(existing)
  else {
    const members = project.members.map(({name,jersey,position,asset},index)=>({...createMember(index),name,jersey,position,asset}))
    if(custom){
      next = captureDesign(custom.design)
      const memberIds = new Set(next.members.map(member=>member.id))
      next.order = [...members.map(member=>member.id),...next.order.filter(id=>!memberIds.has(id))]
      next.members = members
    }else next = defaultDesign(template,members)
  }
  Object.assign(project,next,{designKey:custom?.key,drafts})
}
export function resetDesignStyling(project: Project, template: PosterTemplate){
  project.palette={...template.palette}
  project.frame=frameDefaults(template)
  project.background=backgroundDefaults(template)
  project.layout={...layoutDefaults}
  for(const member of project.members){member.frame={};delete member.box}
}
export const projectDesigns = (p: Project): PosterDesign[] => [p,...Object.values(p.drafts??{})]
export const designAssetHolders = (design: PosterDesign) => [design.background,...design.members,...design.elements]
export const getAssets = (p: Project) => [...new Set(projectDesigns(p).flatMap(design=>designAssetHolders(design).map(item=>item.asset)).filter((id):id is string=>Boolean(id)))]
