<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Crop, Grid3X3, Maximize, Minus, Plus, Scan, Move, MousePointer2, Copy, Trash2, Type } from '@lucide/vue'
import PosterArt from './PosterArt.vue'
import { useStudio } from '../studio/store'
import { artHeight, templateFor } from '../studio/layout'
import { hasKhmer, pointer, renderedFontSize, resizeFromCorner, rotateBox, textTypography } from '../studio/art'
import { activeDesignKey, clamp, snapshotProject, type Photo, type Project, type Rect } from '../studio/model'

const props=defineProps<{grid:boolean;snap:boolean;guides:boolean;rulers:boolean;safe:boolean}>()
const emit=defineEmits<{grid:[];preview:[];context:[event:MouseEvent];properties:[]}>()
const store=useStudio()
const viewport=ref<HTMLElement>(), art=ref<SVGSVGElement>(), textInput=ref<HTMLTextAreaElement>()
const zoom=ref(1),fit=ref(.4), pan=ref({x:0,y:0}), hand=ref(false), space=ref(false)
const crop=ref(false), dragging=ref(false)
const viewportSize=ref({width:0,height:0})
const h=computed(()=>artHeight(store.project))
const base=computed(()=>fit.value*zoom.value)
const currentZoom=computed(()=>Math.round(1000*base.value/store.project.width*100))
const drawn=computed(()=>store.selection.filter(l=>!l.hidden).map(l=>({
  layer:l,box:store.rect(l.id)!, frameRotation:'jersey' in l?(l.frame.rotation??store.project.frame.rotation):0,
})).filter(l=>l.box))
const photoMember=computed(()=>store.selection.length===1 ? store.project.members.find(m=>m.id===store.selected[0]&&m.asset&&!m.locked&&!m.hidden) : undefined)
watch(photoMember,()=>crop.value=false)
const ticksX=computed(()=>Array.from({length:21},(_,i)=>i*50))
const ticksY=computed(()=>Array.from({length:Math.min(24,Math.floor(h.value/50)+1)},(_,i)=>i*50))
const boardLeft=computed(()=>(viewportSize.value.width-1000*base.value)/2+pan.value.x)
const boardTop=computed(()=>(viewportSize.value.height-h.value*base.value+13)/2+pan.value.y)
const guides=ref<{x?:number;y?:number}>({})
const textSession=ref<{id:string;original:string}>()
const editableText=(id?:string)=>store.project.elements.find(e=>e.id===id&&e.kind==='text'&&!e.locked&&!e.hidden)
const selectedText=computed(()=>store.selected.length===1?editableText(store.selected[0]):undefined)
const editingText=computed(()=>editableText(textSession.value?.id))
const editingBox=computed(()=>textSession.value?store.rect(textSession.value.id):undefined)
const liveContent=computed({
  get:()=>editingText.value?.content??'',
  set:(value:string)=>{ if(editingText.value)editingText.value.content=value },
})
const editorPosition=computed(()=>{
  const box=editingBox.value
  if(!box)return
  const scale=base.value
  return {left:box.x*scale+'px',top:box.y*scale+'px',width:box.w*scale+'px',height:box.h*scale+'px',transform:`rotate(${box.rotation}deg)`}
})
let measurement:CanvasRenderingContext2D|null=null
const inputStyle=computed(()=>{
  const text=editingText.value,box=editingBox.value
  if(!text||!box)return
  const scale=base.value
  const type=textTypography(text,box,templateFor(store.project).header)
  const size=type.size*scale
  const lineHeight=Math.max(1,type.lineHeight*scale)
  measurement??=document.createElement('canvas').getContext('2d')
  if(measurement)measurement.font=`${type.style} ${type.weight} ${size}px ${type.family}`
  const metrics=measurement?.measureText(hasKhmer(text.content)?'កំពូល':'Hg')
  const baseline=metrics?(lineHeight+metrics.fontBoundingBoxAscent-metrics.fontBoundingBoxDescent)/2:lineHeight*.8
  const lineCount=text.content.split('\n').length
  return {
    top:Math.round(type.baseline*scale-baseline)+'px',height:Math.ceil(Math.max(20,lineHeight*lineCount+2))+'px',
    color:text.color||store.project.palette[text.role==='subtitle'?'accent':'text'],
    fontFamily:type.family,fontWeight:type.weight,fontSize:size+'px',fontStyle:type.style,lineHeight:lineHeight+'px',
    textAlign:type.align==='left'?'left' as const:type.align==='right'?'right' as const:'center' as const,
    letterSpacing:type.tracking*scale+'px',
  }
})
function finishText(cancel=false){
  const session=textSession.value,text=editingText.value
  if(session&&text&&text.content!==session.original){
    if(cancel)text.content=session.original
    else {
      const before=snapshotProject(store.project)
      before.elements.find(el=>el.id===session.id)!.content=session.original
      store.checkpoint(before)
    }
  }
  textSession.value=undefined
}
function editText(id=selectedText.value?.id){
  const text=editableText(id)
  if(!text)return false
  if(textSession.value?.id===id){textInput.value?.focus();return true}
  finishText()
  store.select(text.id)
  textSession.value={id:text.id,original:text.content}
  hand.value=false
  nextTick(()=>{textInput.value?.focus({preventScroll:true});textInput.value?.select()})
  return true
}
function editKey(e:KeyboardEvent){
  if(e.isComposing)return
  if(e.key==='Escape'||(e.key==='Enter'&&(e.ctrlKey||e.metaKey))){
    e.preventDefault();e.stopPropagation();finishText(e.key==='Escape');viewport.value?.focus({preventScroll:true})
  }
}
function doubleClick(e:MouseEvent){
  const id=(e.target as Element).closest('[data-text-layer]')?.getAttribute('data-text-layer')
  if(!id||!editText(id))emit('properties')
}
watch(()=>[store.project.id,activeDesignKey(store.project)],()=>{textSession.value=undefined})
defineExpose({editText,finishText})
type Drag={mode:string;startX:number;startY:number;layers:{id:string;box:Rect;frameRotation:number;fontSize?:number}[];photo?:Photo;before:Project;changed:boolean;pan:{x:number;y:number}}
let drag:Drag|undefined, resize:ResizeObserver|undefined
function autoFit(){
  if(!viewport.value)return
  const {clientHeight,clientWidth}=viewport.value
  viewportSize.value={width:clientWidth,height:clientHeight}
  fit.value=Math.max(.001, Math.min((clientWidth-64)/1000,(clientHeight-94)/h.value,.68))
}
function reset(){zoom.value=1;pan.value={x:0,y:0};autoFit()}
watch(()=>[store.project.width,store.project.height],reset)
function key(e:KeyboardEvent){
  if((e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return
  if(e.key==='F2'&&e.type==='keydown'&&editText())e.preventDefault()
  if(e.code==='Space'&&!(e.target as HTMLElement)?.closest('button')){e.preventDefault();space.value=e.type==='keydown'}
}
onMounted(()=>{
  resize=new ResizeObserver(autoFit); if(viewport.value)resize.observe(viewport.value)
  window.addEventListener('keydown',key);window.addEventListener('keyup',key)
})
onBeforeUnmount(()=>{resize?.disconnect();window.removeEventListener('keydown',key);window.removeEventListener('keyup',key)})
const setZoom=(factor:number)=>zoom.value=clamp(zoom.value*factor,.28,5)
let touchPoints=new Map<number,{x:number;y:number}>()
let pinch:{distance:number;zoom:number;x:number;y:number;pan:{x:number;y:number}}|undefined
function start(e:PointerEvent){
  if(!art.value || e.button===2)return
  finishText()
  if(e.pointerType==='touch'){
    touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(touchPoints.size===2){
      const [a,b]=[...touchPoints.values()]
      if(a&&b){pinch={distance:Math.hypot(a.x-b.x,a.y-b.y),zoom:zoom.value,x:(a.x+b.x)/2,y:(a.y+b.y)/2,pan:{...pan.value}};finishDrag()}
      viewport.value?.setPointerCapture(e.pointerId);return
    }
  }
  const target=e.target as Element
  const action=target.closest('[data-handle]')?.getAttribute('data-handle')
  const id=target.closest('[data-layer]')?.getAttribute('data-layer')
  if(!action&&!hand.value&&!space.value&&e.button!==1){
    if(id){if(e.shiftKey||!store.selected.includes(id))store.select(id,e.shiftKey)}
    else {if(!e.shiftKey)store.select('');return}
  }
  const mode=hand.value||space.value||e.button===1?'pan':action||(crop.value&&id===photoMember.value?.id?'crop':'move')
  const pt=pointer(art.value,e.clientX,e.clientY)
  drag={mode,startX:mode==='pan'?e.clientX:pt.x,startY:mode==='pan'?e.clientY:pt.y,
    before:snapshotProject(store.project),pan:{...pan.value},changed:false,layers:drawn.value.filter(l=>!l.layer.locked).map(l=>({id:l.layer.id,box:{...l.box},frameRotation:l.frameRotation,fontSize:'kind' in l.layer&&l.layer.kind==='text'?renderedFontSize(l.layer,l.box.w,l.box.h):undefined})),photo:mode==='crop'&&photoMember.value?{...photoMember.value.photo}:undefined}
  dragging.value=true
  if(mode==='pan'||action||e.pointerType==='touch')viewport.value?.setPointerCapture(e.pointerId)
}
function move(e:PointerEvent){
  if(touchPoints.has(e.pointerId))touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(pinch && touchPoints.size===2){const [a,b]=[...touchPoints.values()];if(a&&b){
    zoom.value=clamp(pinch.zoom*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,pinch.distance),.28,5)
    pan.value={x:pinch.pan.x+(a.x+b.x)/2-pinch.x,y:pinch.pan.y+(a.y+b.y)/2-pinch.y}
  }return}
  if(!drag||!art.value)return
  if(drag.mode==='pan'){pan.value={x:drag.pan.x+e.clientX-drag.startX,y:drag.pan.y+e.clientY-drag.startY};return}
  const pt=pointer(art.value,e.clientX,e.clientY)
  let dx=pt.x-drag.startX,dy=pt.y-drag.startY
  if(!drag.changed&&Math.abs(dx)+Math.abs(dy)<4)return
  if(viewport.value&&!viewport.value.hasPointerCapture(e.pointerId))viewport.value.setPointerCapture(e.pointerId)
  guides.value={}
  const active=drag.layers[0]
  if(!active)return
  if(drag.mode==='crop'&&drag.photo&&photoMember.value){
    const a=-(active.box.rotation+active.frameRotation)*Math.PI/180
    photoMember.value.photo.x=clamp(drag.photo.x+(dx*Math.cos(a)-dy*Math.sin(a))*100/active.box.w,-100,100)
    photoMember.value.photo.y=clamp(drag.photo.y+(dx*Math.sin(a)+dy*Math.cos(a))*100/active.box.h,-100,100)
    drag.changed=true
    return
  }
  if(drag.mode==='move'){
    if(props.snap){dx=Math.round((active.box.x+dx)/20)*20-active.box.x;dy=Math.round((active.box.y+dy)/20)*20-active.box.y}
    if(props.guides&&!e.altKey){
      const ignored=new Set(drag.layers.map(l=>l.id))
      const other=store.layers.filter(l=>!l.hidden&&!ignored.has(l.id)).map(l=>store.rect(l.id)!).filter(Boolean)
      const gx=[0,500,1000,...other.flatMap(b=>[b.x,b.x+b.w/2,b.x+b.w])]
      const gy=[0,h.value/2,h.value,...other.flatMap(b=>[b.y,b.y+b.h/2,b.y+b.h])]
      const xs=[active.box.x,active.box.x+active.box.w/2,active.box.x+active.box.w]
      const ys=[active.box.y,active.box.y+active.box.h/2,active.box.y+active.box.h]
      for(const x of xs){const snap=gx.find(x2=>Math.abs(x2-x-dx)<6);if(snap!==undefined){dx=snap-x;guides.value.x=snap;break}}
      for(const y of ys){const snap=gy.find(y2=>Math.abs(y2-y-dy)<6);if(snap!==undefined){dy=snap-y;guides.value.y=snap;break}}
    }
  }
  for(const {id,box,frameRotation,fontSize} of drag.layers){
    let next={...box}
    if(drag.mode==='move'){
      next.x=clamp(box.x+dx,-box.w*.75,1000-box.w*.25)
      next.y=clamp(box.y+dy,-box.h*.75,h.value-box.h*.25)
    }else if(drag.mode==='rotate'){
      const x=box.x+box.w/2,y=box.y+box.h/2
      next.rotation=box.rotation+(Math.atan2(pt.y-y,pt.x-x)-Math.atan2(drag.startY-y,drag.startX-x))*180/Math.PI
      if(e.shiftKey)next.rotation=Math.round(next.rotation/15)*15
    }else{
      next=resizeFromCorner(box,dx,dy,drag.mode,e.shiftKey,h.value*2,frameRotation)
      const text=fontSize!==undefined?store.project.elements.find(e=>e.id===id):undefined
      if(text&&fontSize!==undefined){text.autoSize=false;text.fontSize=clamp(fontSize*next.h/box.h,8,1000)}
    }
    store.place(store.project,id,next);drag.changed=true
  }
}
function finishDrag(){if(drag?.changed)store.checkpoint(drag.before);drag=undefined;dragging.value=false;guides.value={}}
function end(e:PointerEvent){touchPoints.delete(e.pointerId);if(touchPoints.size<2)pinch=undefined;finishDrag()}
function openContext(e:MouseEvent){
  const id=(e.target as Element).closest('[data-layer]')?.getAttribute('data-layer')
  if(id&&!store.selected.includes(id))store.select(id)
  if(store.selected.length)emit('context',e)
}
function wheel(e:WheelEvent){if(e.ctrlKey||e.metaKey){e.preventDefault();setZoom(e.deltaY<0?1.10:.91)}else if(hand.value||space.value){e.preventDefault();pan.value={x:pan.value.x-e.deltaX,y:pan.value.y-e.deltaY}}}
</script>

<template>
  <section class="workspace" :aria-busy="!store.ready">
    <div ref="viewport" class="stage" :class="{panning:hand||space,grid,dragging}" @pointerdown="start" @pointermove="move" @pointerup="end" @pointercancel="end" @wheel="wheel" @contextmenu.prevent="openContext" tabindex="-1" @dblclick="doubleClick">
      <div v-if="rulers" class="ruler ruler-x"><span v-for="n in ticksX" :key="n" :style="{left:boardLeft+n*base+'px'}">{{Math.round(n*store.project.width/1000)}}</span></div>
      <div v-if="rulers" class="ruler ruler-y"><span v-for="n in ticksY" :key="n" :style="{top:boardTop+n*base+'px'}">{{Math.round(n*store.project.width/1000)}}</span></div>
      <div class="canvas-meta"><span class="mini-dot"></span>{{store.project.width}} × {{store.project.height}} <span>PX</span></div>
      <div class="canvas-tools" @pointerdown.stop>
        <button class="icon-btn" :class="{pressed:!hand}" title="Select" aria-label="Select" @click="hand=false"><MousePointer2/></button>
        <button class="icon-btn" :class="{pressed:hand}" title="Pan (Space)" aria-label="Pan" @click="hand=!hand"><Move/></button>
        <template v-if="drawn.length"><i></i><button v-if="selectedText" class="icon-btn" title="Edit text on canvas (F2)" aria-label="Edit text on canvas" @click="editText()"><Type/></button><button v-if="photoMember" class="icon-btn" :class="{pressed:crop}" :aria-pressed="crop" title="Reposition photo inside its frame" aria-label="Reposition photo" @click="crop=!crop;hand=false"><Crop/></button><button class="icon-btn" title="Duplicate" aria-label="Duplicate selection" @click="store.duplicate"><Copy/></button><button class="icon-btn" title="Delete" aria-label="Delete selection" @click="store.remove"><Trash2/></button></template>
      </div>
      <div class="board" :style="{width:1000*base+'px',height:h*base+'px',transform:`translate(${pan.x}px,${pan.y}px)`}">
        <div v-if="!store.ready" class="board-skeleton" aria-hidden="true"><i></i><b></b><div><span v-for="slot in 12" :key="slot"></span></div></div>
        <PosterArt v-else :key="activeDesignKey(store.project)" :project="store.project" prefix="live" :assets="store.assets" interactive :editing-id="textSession?.id"/>
        <div v-if="editingText" class="canvas-text-editor" :style="editorPosition" @pointerdown.stop @dblclick.stop>
          <textarea ref="textInput" v-model="liveContent" :style="inputStyle" :aria-label="'Edit '+editingText.name+' on canvas'"
            maxlength="2000" wrap="off" spellcheck="false" @keydown="editKey" @blur="finishText()"></textarea>
        </div>
        <svg ref="art" class="editor-overlay" :viewBox="`0 0 1000 ${h}`" aria-hidden="true">
          <template v-if="grid">
            <defs><pattern id="editor-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#dfcaff" :stroke-width=".7/base" opacity=".42"/></pattern></defs>
            <rect width="1000" :height="h" fill="url(#editor-grid)"/>
          </template>
          <rect v-if="safe" x="48" y="48" width="904" :height="Math.max(0,h-96)" fill="none" stroke="#b783ff" stroke-width="2" stroke-dasharray="6 6"/>
          <line v-if="guides.x!==undefined" :x1="guides.x" :x2="guides.x" y1="0" :y2="h" stroke="#da98ff" stroke-width="2"/>
          <line v-if="guides.y!==undefined" x1="0" x2="1000" :y1="guides.y" :y2="guides.y" stroke="#da98ff" stroke-width="2"/>
          <g v-for="{layer,box,frameRotation} in textSession?[]:drawn" :key="layer.id" :transform="rotateBox({...box,rotation:box.rotation+frameRotation})" fill="none" stroke="#c5a1ff" :stroke-width="2/base" :stroke-dasharray="layer.locked?'6 6':undefined">
            <rect :width="box.w" :height="box.h"/>
            <template v-if="!layer.locked && drawn.length===1">
              <path :d="`M${box.w/2} 0v${-18/base}`"/>
              <circle class="handle rotate" :cx="box.w/2" :cy="-21/base" :r="5/base" fill="white" data-handle="rotate"/>
              <rect v-for="corner in [{x:0,y:0,d:'nw'},{x:box.w,y:0,d:'ne'},{x:0,y:box.h,d:'sw'},{x:box.w,y:box.h,d:'se'}]" :key="corner.d" class="handle" :class="corner.d" :data-handle="corner.d" :x="corner.x-4/base" :y="corner.y-4/base" :width="8/base" :height="8/base" :rx="2/base" fill="white"/>
            </template>
          </g>
        </svg>
      </div>
    </div>
    <footer class="canvas-footer">
      <span class="footer-dim"><span class="orientation-icon"></span>{{store.project.width}} × {{store.project.height}} <span>px</span></span>
      <div class="zoom-controls">
        <button class="icon-btn" aria-label="Zoom out" title="Zoom out" @click="setZoom(.83)"><Minus/></button><button class="zoom-value" title="Reset zoom" @click="reset">{{currentZoom}}%</button><button class="icon-btn" aria-label="Zoom in" title="Zoom in" @click="setZoom(1.2)"><Plus/></button>
        <i></i><button class="icon-btn" title="Fit to screen" aria-label="Fit to screen" @click="reset"><Scan/></button>
      </div>
      <div class="view-controls"><button class="icon-btn" :class="{pressed:grid}" aria-label="Toggle grid" title="Toggle grid" @click="emit('grid')"><Grid3X3/></button><button class="icon-btn" aria-label="Preview poster" title="Preview poster" @click="emit('preview')"><Maximize/></button></div>
    </footer>
  </section>
</template>
