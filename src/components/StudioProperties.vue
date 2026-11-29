<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { ChevronDown, ChevronsRight, CircleHelp, ImagePlus, Link2, Link2Off, Paintbrush, Pipette, RotateCcw, Shuffle, SlidersHorizontal, X, Expand, Palette as PaletteIcon, Layers3 } from '@lucide/vue'
import Field from './FieldControl.vue'
import { useStudio } from '../studio/store'
import { backgrounds, fontGroups, presets, shapes, type BackgroundType, type Palette } from '../studio/templates'
import { backgroundDefaults, clamp, clone, frameDefaults, layoutDefaults, modes, photoDefaults, type DesignElement, type Frame, type Member, type Photo, type Rect } from '../studio/model'
import { templateFor } from '../studio/layout'
import { renderedFontSize } from '../studio/art'
const emit=defineEmits<{close:[];help:[];upload:[target:'members'|'background'|'logo',id?:string]}>()
const store=useStudio()
const p=computed(()=>store.project)
const current=computed(()=>store.selection[0])
const member=computed(()=>current.value&&'jersey' in current.value?current.value as Member:undefined)
const element=computed(()=>current.value&&'kind' in current.value?current.value as DesignElement:undefined)
const tab=ref('Design'), aspect=ref(false), customPreset=ref(false), dimensions=ref<HTMLElement>()
watch(()=>p.value.id,()=>customPreset.value=false)
const preset=computed(()=>customPreset.value?'Custom dimensions':presets.find(item=>item[1]===p.value.width&&item[2]===p.value.height)?.[0]??'Custom dimensions')
function resize(axis:'width'|'height',value:number){
  store.edit(p=>{const other=axis==='width'?'height':'width';if(aspect.value)p[other]=clamp(Math.round(p[other]*value/p[axis]),100,10000);p[axis]=value})
}
function changePreset(value:string){
  const match=presets.find(d=>d[0]===value)
  customPreset.value=!match
  if(match)store.edit(p=>{p.width=match[1];p.height=match[2]})
  else nextTick(()=>dimensions.value?.querySelector('input')?.focus())
}
const paletteNames:Record<keyof Palette,string>={primary:'Primary',secondary:'Secondary',accent:'Accent',background:'Background',frame:'Frame',border:'Border',text:'Text',shadow:'Shadow',glow:'Glow'}
const paletteKeys=Object.keys(paletteNames) as (keyof Palette)[]
const recent=ref<string[]>([])
const rgbInput=ref('')
const activeColor=ref<keyof Palette>('accent')
const paletteSets=[['#dfb875','#372820','#f5ca7a','#100e10','#fff0d0'],['#ad95ff','#32295d','#d3a9ff','#181530','#f2ecff'],['#51e5aa','#145038','#b1ffba','#081b16','#f0ffe9'],['#ff625f','#69212b','#ffc05f','#260915','#fff2eb'],['#3a5775','#b1cbdc','#246db0','#f3f0eb','#182a3c']]
function setPalette(key:keyof Palette,value:string){
  if(!/^#[0-9a-f]{6}$/i.test(value)){store.notice('Enter a six-digit hex color such as #E9B866.');return}
  store.edit(p=>{p.palette[key]=value
    const related=({frame:'fill',border:'border',shadow:'shadow',glow:'glow'} as const)[key as 'frame'|'border'|'shadow'|'glow']
    if(related)p.frame[related]=value
  },'palette-'+key)
  recent.value=[value,...recent.value.filter(v=>v!==value)].slice(0,9)
}
function usePalette(colors:string[]){
  if(colors.length<5)return
  store.edit(p=>{
    const [primary,secondary,accent,background,text,frame=secondary,border=accent,shadow=p.palette.shadow,glow=accent]=colors as [string,string,string,string,string,...string[]]
    Object.assign(p.palette,{primary,secondary,accent,background,text,frame,border,shadow,glow})
    Object.assign(p.frame,{fill:frame,border,shadow,glow})
  })
}
function applyRGB(){
  const match=rgbInput.value.match(/^\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*$/)
  if(!match||match.slice(1).some(v=>Number(v)>255)){store.notice('Enter RGB as three values from 0 to 255.');return}
  setPalette(activeColor.value,'#'+match.slice(1).map(v=>Number(v).toString(16).padStart(2,'0')).join(''))
}
async function eyedropper(){
  const E=(window as Window&{EyeDropper?:new()=>{open:()=>Promise<{sRGBHex:string}>}}).EyeDropper
  if(E)try{setPalette(activeColor.value,(await new E().open()).sRGBHex)}catch{return}
  else store.notice('The eyedropper is unavailable in this browser. Use the color picker or RGB fields.')
}
async function extract(){
  const id=member.value?.asset??p.value.elements.find(e=>e.role==='badge')?.asset??p.value.background.asset??store.uploads[0]?.id
  if(!id||!store.assets[id]){store.notice('Upload a photo or logo to extract its colors.');return}
  const img=new Image();img.src=store.assets[id];await img.decode()
  const canvas=document.createElement('canvas');canvas.width=24;canvas.height=24
  const ctx=canvas.getContext('2d')!;ctx.drawImage(img,0,0,24,24)
  const pixels=ctx.getImageData(0,0,24,24).data, counts=new Map<string,number>()
  for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]!>160){
    const color='#',[r,g,b]=[pixels[i]!,pixels[i+1]!,pixels[i+2]!].map(c=>Math.min(255,Math.round(c/32)*32).toString(16).padStart(2,'0'))
    const key=color+r+g+b;counts.set(key,(counts.get(key)??0)+1)
  }
  const colors=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([c])=>c)
  if(!colors.length){store.notice('This image has no opaque colors to extract.');return}
  while(colors.length<5)colors.push(paletteSets[0]![colors.length]!)
  usePalette(colors)
}
const picked=computed<Frame>(()=>({...p.value.frame,...member.value?.frame}))
type SettingsItem={key:string;label:string;type?:string;options?:readonly string[];optionGroups?:typeof fontGroups;min?:number;max?:number;step?:number}
const n=(key:string,label:string,min:number,max:number,step=1):SettingsItem=>({key,label,type:'number',min,max,step})
const r=(key:string,label:string,min:number,max:number):SettingsItem=>({...n(key,label,min,max),type:'range'})
const o=(key:string,label:string,options:readonly string[]):SettingsItem=>({key,label,options})
const c=(key:string,label:string):SettingsItem=>({key,label,type:'color'})
const f=(key:string,label:string):SettingsItem=>({key,label,type:'checkbox'})
const fieldProps=({key,...props}:SettingsItem)=>{ void key; return props }
const frameFields=[o('shape','Frame shape',shapes),o('borderStyle','Border style',['Solid','Dashed','Dotted','Gradient','None']),c('fill','Frame fill'),c('border','Border'),c('borderTo','Gradient end'),n('thickness','Thickness',0,36,.2),n('radius','Corner radius',0,200),n('opacity','Fill opacity',0,100),n('rotation','Frame rotation',-360,360),c('shadow','Shadow color'),n('shadowBlur','Shadow blur',0,70),n('shadowX','Shadow X',-80,80),n('shadowY','Shadow Y',-80,80),n('inner','Inner shadow',0,70),c('glow','Glow color'),n('glowSize','Glow intensity',0,70)]
const photoFields=[o('fit','Fit mode',['Fill','Fit','Stretch']),r('zoom','Zoom',20,400),r('x','Position X',-100,100),r('y','Position Y',-100,100),
  r('rotation','Rotation',-180,180),f('flipX','Flip horizontally'),f('flipY','Flip vertically'),r('brightness','Brightness',0,200),
  r('contrast','Contrast',0,200),r('saturation','Saturation',0,200),r('opacity','Opacity',0,100),r('grayscale','Grayscale',0,100),r('blur','Blur',0,30)]
const layoutFields=[o('mode','Layout mode',modes),n('columns','Columns (0 = auto)',0,30),n('rows','Rows (0 = auto)',0,30),n('gapX','Horizontal gap',0,150),n('gapY','Vertical gap',0,150),n('margin','Margins',12,220),n('padding','Cell padding',0,35),n('width','Member width %',10,100),n('height','Member height %',10,100),n('rotation','Cell rotation',-180,180),o('align','Alignment',['Left','Center','Right']),o('distribute','Distribution',['Packed','Spread'])]
const bgFields=[o('type','Background type',backgrounds),r('angle','Gradient angle',0,360),c('overlay','Overlay color'),r('overlayOpacity','Overlay opacity',0,100),r('spotlight','Spotlight',0,100),r('vignette','Vignette',0,100),r('glow','Glow',0,100),r('texture','Texture',0,100)]
const transformFields=[n('x','X position',-10000,10000),n('y','Y position',-10000,10000),n('w','Width',1,10000),n('h','Height',1,10000),n('rotation','Rotation',-360,360)]
const elementFields=[{key:'content',label:'Text',type:'textarea'},{key:'font',label:'Font family',optionGroups:fontGroups},n('fontSize','Font size',8,1000),n('weight','Font weight',100,900,100),f('italic','Italic'),
  o('align','Text alignment',['Template','Left','Center','Right']),o('case','Letter case',['Original','Uppercase','Lowercase']),n('tracking','Letter spacing',-20,100),n('lineHeight','Line height %',40,300),
  c('color','Color'),c('colorTo','Gradient end'),n('opacity','Opacity',0,100),c('stroke','Text stroke'),n('strokeWidth','Stroke width',0,50),c('shadow','Shadow color'),
  n('shadowBlur','Shadow blur',0,100),c('glow','Glow color'),n('glowSize','Glow size',0,100)]
const assign=(object:object,key:string,value:unknown)=>Object.assign(object,{[key]:value})
function read(object:object,key:string):string|number|boolean{
  return (object as Record<string,string|number|boolean>)[key]??''
}
function editSelection(key:string,value:unknown){
  store.edit(p=>{
    const layers=member.value?p.members:element.value?p.elements.filter(el=>el.kind===element.value?.kind):[]
    for(const item of layers.filter(l=>store.selected.includes(l.id)&&!l.locked)){
      assign(item,key,value)
      if('kind' in item&&key==='fontSize')item.autoSize=false
    }
  })
}
function editFrame(key:string,value:unknown){
  store.edit(p=>{
    const members=p.members.filter(m=>store.selected.includes(m.id)&&!m.locked)
    if(members.length)for(const m of members)assign(m.frame,key,value)
    else if(!store.selection.length)assign(p.frame,key,value)
  })
}
function editPhoto(key:keyof Photo,value:unknown){
  store.edit(p=>{const m=p.members.find(m=>m.id===member.value?.id);if(m&&!m.locked)assign(m.photo,key,value)},'photo-'+member.value?.id+'-'+key)
}
function setRect(key:keyof Rect,value:number){
  store.edit(p=>{if(current.value&&!current.value.locked){const box=store.rect(current.value.id);if(box)store.place(p,current.value.id,{...box,[key]:value})}})
}
function updateBackground(key:string,value:unknown){store.edit(p=>assign(p.background,key,value),'background-'+key)}
function resetGlobals(){store.edit(p=>{const t=templateFor(p);p.palette={...t.palette};p.frame=frameDefaults(t)})}
function resetSelected(){
  store.edit(p=>{
    for(const m of p.members.filter(m=>store.selected.includes(m.id)&&!m.locked)){m.frame={};m.photo={...photoDefaults};delete m.box}
    for(const e of p.elements.filter(e=>store.selected.includes(e.id)&&!e.locked)){e.color='';e.colorTo='';e.opacity=100;e.box={x:250,y:370,w:500,h:110,rotation:0}}
  })
}
const copied=ref<Partial<Frame>>()
const inheritedKey=ref<keyof Frame>('shape')
function resetProperty(){
  store.edit(p=>{for(const m of p.members)if(store.selected.includes(m.id)&&!m.locked)delete m.frame[Object.hasOwn(m.frame,inheritedKey.value)?inheritedKey.value:Object.keys(m.frame)[0] as keyof Frame]})
}
function applyToAll(){
  store.edit(p=>{p.frame={...picked.value};for(const m of p.members)if(!m.locked)m.frame={}})
}
const box=computed(()=>current.value?store.rect(current.value.id):undefined)
const backgroundStyle=computed(()=>`linear-gradient(135deg,${p.value.palette.secondary},${p.value.palette.background})`)
function setKind(type:BackgroundType){updateBackground('type',type)}
function resetLayout(){store.edit(p=>{p.layout={...layoutDefaults};for(const m of p.members)delete m.box})}
function addStop(){store.edit(p=>{if(!p.background.stops.length)p.background.stops=[{color:p.palette.secondary,offset:0},{color:p.palette.background,offset:100}];if(p.background.stops.length<12)p.background.stops.push({color:p.palette.accent,offset:50})})}
defineExpose({setTab:(next:string)=>tab.value=next,usePalette})
</script>

<template>
  <aside class="properties">
    <header class="properties-header"><div class="section-overline"><SlidersHorizontal/> INSPECTOR</div><button class="icon-btn" title="Collapse properties" aria-label="Collapse properties" @click="emit('close')"><ChevronsRight/></button></header>
    <div class="property-title"><h2>{{store.selection.length>1?'Multiple layers':member?'Member details':element?element.kind==='text'?'Text properties':'Graphic properties':'Canvas settings'}}</h2><p>{{store.selection.length>1?store.selection.length+' layers selected':current?current.name||'Member '+member?.jersey:'Fine-tune your poster.'}}</p></div>
    <div v-if="!current" class="inspector-tabs" aria-label="Inspector tabs">
      <button v-for="item in ['Design','Layout']" :key="item" :class="{active:tab===item}" @click="tab=item">{{item}}</button>
    </div>
    <div class="property-scroll">
      <template v-if="!current&&tab==='Design'">
        <div class="inspector-section">
          <h3><Expand/> Dimensions</h3>
          <Field label="Canvas preset" :options="[...presets.map(d=>d[0]),'Custom dimensions']" :model-value="preset" @update="changePreset(String($event))"/>
          <div ref="dimensions" class="dimension-row">
            <Field label="Width" type="number" :min="100" :max="10000" :model-value="p.width" @update="resize('width',Number($event))"/>
            <button class="icon-btn link-btn" :class="{pressed:aspect}" aria-label="Lock aspect ratio" title="Lock aspect ratio" @click="aspect=!aspect"><Link2 v-if="aspect"/><Link2Off v-else/></button>
            <Field label="Height" type="number" :min="100" :max="10000" :model-value="p.height" @update="resize('height',Number($event))"/>
          </div>
        </div>
        <div class="inspector-section">
          <h3><Layers3/> Background</h3>
          <div class="background-preview">
            <span :style="{background:backgroundStyle}"></span><div><strong>{{p.background.type}}</strong><small>Poster background</small></div>
            <button class="icon-btn" title="Upload background" aria-label="Upload background" @click="emit('upload','background')"><ImagePlus/></button>
          </div>
          <Field label="Background type" :options="backgrounds" :model-value="p.background.type" @update="setKind($event as BackgroundType)"/>
          <details class="details"><summary>Background adjustments <ChevronDown/></summary>
            <Field v-for="item in [...bgFields.slice(1),...photoFields]" :key="item.key" v-bind="fieldProps(item)" :model-value="read(p.background,item.key)" @update="updateBackground(item.key,$event)"/>
            <button v-if="p.background.asset" class="outline-btn" @click="store.edit(p=>{delete p.background.asset;p.background.type='Solid'})">Remove image</button>
            <button class="outline-btn" @click="store.edit(p=>p.background=backgroundDefaults(templateFor(p)))">Reset background</button>
          </details>
          <details v-if="p.background.type.includes('gradient')" class="details"><summary>Gradient stops <ChevronDown/></summary>
            <div v-for="(stop,i) in p.background.stops" :key="i" class="inline-fields">
              <Field :label="'Stop '+(i+1)" type="color" :model-value="stop.color" @update="store.edit(()=>stop.color=String($event))"/>
              <Field label="Position %" type="number" :min="0" :max="100" :model-value="stop.offset" @update="store.edit(()=>stop.offset=Number($event))"/>
              <button class="icon-btn" title="Remove gradient stop" :aria-label="'Remove stop '+(i+1)" @click="store.edit(p=>p.background.stops.splice(i,1))"><X/></button>
              <Field class="stop-opacity" :label="'Stop '+(i+1)+' opacity'" type="range" :min="0" :max="100" :model-value="stop.opacity??100" @update="store.edit(()=>stop.opacity=Number($event),'stop-opacity-'+i)"/>
            </div>
            <button class="outline-btn" @click="addStop">Add gradient stop</button>
          </details>
        </div>
        <div class="inspector-section">
          <h3><PaletteIcon/> Poster palette <button class="icon-btn section-action" aria-label="Reset palette" title="Reset palette" @click="resetGlobals"><RotateCcw/></button></h3>
          <div class="swatches">
            <label v-for="key in ['primary','secondary','accent','background','text'] as const" :key="key" :title="paletteNames[key]"><input type="color" :aria-label="paletteNames[key]" :value="p.palette[key]" @input="setPalette(key,($event.target as HTMLInputElement).value)"/></label>
          </div>
          <details class="details">
            <summary>Advanced colors <ChevronDown/></summary>
            <div class="field-pair"><Field v-for="key in paletteKeys" :key="key" :label="paletteNames[key]" type="color" :model-value="p.palette[key]" @update="setPalette(key,String($event))"/></div>
            <Field label="Color to edit" :options="paletteKeys" :model-value="activeColor" @update="activeColor=$event as keyof Palette"/>
            <Field label="HEX" :model-value="p.palette[activeColor]" @update="setPalette(activeColor,String($event))"/>
            <Field label="RGB" :model-value="rgbInput" placeholder="255, 220, 140" @update="rgbInput=String($event);applyRGB()"/>
            <div class="compact-actions"><button class="outline-btn" @click="eyedropper"><Pipette/> Pick</button><button class="outline-btn" @click="extract"><Paintbrush/> Extract</button><button class="icon-btn" title="Random palette" aria-label="Random palette" @click="usePalette(Array.from({length:5},()=> '#'+Math.floor(Math.random()*16777216).toString(16).padStart(6,'0')))"><Shuffle/></button></div>
            <div v-if="recent.length" class="swatches recent"><button v-for="color in recent" :key="color" :style="{background:color}" :title="color" :aria-label="'Use '+color" @click="setPalette(activeColor,color)"></button></div>
          </details>
        </div>
        <div class="inspector-section">
          <h3><Paintbrush/> Global member frame</h3>
          <details class="details"><summary>Frame styling <ChevronDown/></summary><div class="field-pair">
            <Field v-for="item in frameFields" :key="item.key" v-bind="fieldProps(item)" :model-value="read(p.frame,item.key)" @update="editFrame(item.key,$event)"/>
          </div></details>
          <Field label="Hide empty slots" type="checkbox" :model-value="p.hideEmpty" @update="store.edit(p=>p.hideEmpty=Boolean($event))"/>
        </div>
      </template>
      <div v-else-if="!current" class="inspector-section">
        <h3><SlidersHorizontal/> Member layout</h3>
        <Field v-for="item in layoutFields" :key="item.key" v-bind="fieldProps(item)" :model-value="read(p.layout,item.key)" @update="store.edit(p=>assign(p.layout,item.key,$event))"/>
        <button class="outline-btn" @click="resetLayout"><RotateCcw/> Reset layout</button>
      </div>
      <template v-else>
        <div v-if="store.selection.length>1" class="inspector-section">
          <h3><Layers3/> Align and distribute</h3>
          <div class="action-grid"><button v-for="action in ['Left','Center','Right','Top','Middle','Bottom','Horizontal','Vertical']" :key="action" class="outline-btn" @click="store.arrange(action)">{{action}}</button></div>
        </div>
        <div v-if="member" class="inspector-section">
          <h3><ImagePlus/> Member photo</h3>
          <div class="compact-actions"><button class="outline-btn" @click="emit('upload','members',member.id)">{{member.asset?'Replace photo':'Upload photo'}}</button><button v-if="member.asset" class="icon-btn" title="Remove photo" aria-label="Remove photo" @click="editSelection('asset',undefined)"><X/></button></div>
          <Field label="Member name" :model-value="member.name" placeholder="Enter name" @update="editSelection('name',$event)"/>
          <div class="field-pair"><Field label="Jersey number" :model-value="member.jersey" @update="editSelection('jersey',$event)"/><Field label="Position" :model-value="member.position" @update="editSelection('position',$event)"/></div>
          <Field label="Featured member" type="checkbox" :model-value="member.featured" @update="editSelection('featured',$event)"/>
          <Field label="Show member information" type="checkbox" :model-value="member.info" @update="editSelection('info',$event)"/>
          <details class="details"><summary>Crop and photo adjustments <ChevronDown/></summary>
            <Field v-for="item in photoFields" :key="item.key" v-bind="fieldProps(item)" :model-value="read(member.photo,item.key)" @update="editPhoto(item.key as keyof Photo,$event)"/>
            <button class="outline-btn" @click="editSelection('photo',{...photoDefaults})">Reset photo</button>
          </details>
          <details class="details"><summary>Member frame <ChevronDown/></summary>
            <p class="help-text">{{Object.keys(member.frame).length?'Custom frame overrides':'Inherits global frame style'}}</p>
            <div class="field-pair"><Field v-for="item in frameFields" :key="item.key" v-bind="fieldProps(item)" :model-value="read(picked,item.key)" @update="editFrame(item.key,$event)"/></div>
            <div class="compact-actions"><button class="outline-btn" @click="copied=clone(picked)">Copy style</button><button class="outline-btn" :disabled="!copied" @click="editSelection('frame',clone(copied!))">Paste style</button></div>
            <button class="outline-btn" @click="editSelection('frame',{})">Use global frame</button>
            <button class="outline-btn" @click="applyToAll">Set as global style</button>
            <div v-if="Object.keys(member.frame).length" class="compact-actions">
              <Field label="Inherit property" :options="Object.keys(member.frame)" :model-value="Object.hasOwn(member.frame,inheritedKey)?inheritedKey:Object.keys(member.frame)[0]!" @update="inheritedKey=$event as keyof Frame"/>
              <button class="outline-btn" @click="resetProperty">Reset property</button>
            </div>
          </details>
        </div>
        <div v-if="element" class="inspector-section">
          <h3><Paintbrush/> {{element.kind==='text'?'Typography':'Appearance'}}</h3>
          <Field v-if="element.kind==='graphic'" label="Layer name" :model-value="element.name" @update="editSelection('name',$event)"/>
          <button v-if="element.role==='badge'" class="outline-btn" @click="emit('upload','logo')">Replace team logo</button>
          <Field v-for="item in element.kind==='text'?elementFields:elementFields.filter(f=>['color','colorTo','opacity'].includes(f.key))" :key="item.key" v-bind="fieldProps(item)"
            :model-value="item.key==='fontSize'&&box?Math.round(renderedFontSize(element,box.w,box.h)):item.type==='color'?(read(element,item.key)||p.palette.text):read(element,item.key)"
            @update="editSelection(item.key,$event)"/>
          <Field v-if="element.role&&element.kind==='text'" label="Use template font size" type="checkbox" :model-value="element.autoSize??element.fontSize===58" @update="editSelection('autoSize',Boolean($event))"/>
          <button v-if="element.colorTo" class="outline-btn" @click="editSelection('colorTo','')">Remove color gradient</button>
        </div>
        <div v-if="box && store.selection.length===1" class="inspector-section">
          <h3><Expand/> Transform</h3>
          <div class="field-pair"><Field v-for="item in transformFields" :key="item.key" v-bind="fieldProps(item)" :model-value="Math.round(Number(read(box,item.key)))" @update="setRect(item.key as keyof Rect,Number($event))"/></div>
        </div>
        <div class="inspector-section">
          <h3><Layers3/> Layer settings</h3>
          <Field label="Visible" type="checkbox" :model-value="!current.hidden" @update="store.edit(p=>{for(const l of [...p.members,...p.elements])if(store.selected.includes(l.id))l.hidden=!$event})"/>
          <Field label="Locked" type="checkbox" :model-value="current.locked" @update="store.edit(p=>{for(const l of [...p.members,...p.elements])if(store.selected.includes(l.id))l.locked=Boolean($event)})"/>
          <button class="outline-btn" @click="resetSelected"><RotateCcw/> Reset selected styling</button>
        </div>
      </template>
    </div>
    <div class="inspector-footer"><button class="text-btn" @click="emit('help')"><CircleHelp/> Keyboard shortcuts</button></div>
  </aside>
</template>
