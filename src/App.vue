<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ArrowDown, ArrowUp, ChevronDown, ChevronLeft, CircleHelp, Save, Copy, Download, Eye, EyeOff, FileDown, FilePlus2, FileUp, FolderOpen, GripVertical, Image, LayoutTemplate, Layers3, Lock, Menu, Moon, PanelRightOpen, Plus, Redo2, Search, Settings2, Shapes, Shield, SlidersHorizontal, Sun, Trash2, Type, Undo2, Unlock, Upload, Users, X } from '@lucide/vue'
import StudioCanvas from './components/StudioCanvas.vue'
import StudioProperties from './components/StudioProperties.vue'
import PosterArt from './components/PosterArt.vue'
import TemplateCard from './components/TemplateCard.vue'
import Field from './components/FieldControl.vue'
import { backgrounds, collectionNames, creativeCollectionStart, graphics, templates, type BackgroundType, type PosterTemplate } from './studio/templates'
import { activeDesignKey, applyTemplate, captureDesign, clone, type DesignElement, type Frame, newProject, type PosterDesign, type Project, resetDesignStyling, uid } from './studio/model'
import { useStudio } from './studio/store'
import { templateFor } from './studio/layout'
import { backup, db, download, restore } from './studio/storage'
import { exportPoster, type ExportSettings } from './studio/export'
import { framePresets, palettePresets, typographyPresets } from './studio/stylePresets'

const store=useStudio()
const brandIcon=import.meta.env.BASE_URL+'favicon.svg'
const nav=[
  {name:'Templates',icon:LayoutTemplate},{name:'Members',icon:Users},{name:'Uploads',icon:Upload},{name:'Backgrounds',icon:Image},{name:'Text',icon:Type},
  {name:'Elements',icon:Shapes},{name:'Styles',icon:SlidersHorizontal},{name:'Layers',icon:Layers3},{name:'Projects',icon:FolderOpen},{name:'Settings',icon:Settings2},
]
const active=ref('Templates'), left=ref(true), right=ref(true), query=ref(''), category=ref(-1), dark=ref(false)
const grid=ref(false),snap=ref(false),guides=ref(true),rulers=ref(false),safe=ref(false)
const projectMenu=ref(false), editName=ref(false), nameInput=ref<HTMLInputElement>()
const properties=ref<InstanceType<typeof StudioProperties>>(), canvas=ref<InstanceType<typeof StudioCanvas>>()
const styleTab=ref('Palettes'), templateScroll=ref<HTMLElement>()
watch([query,category],()=>{if(templateScroll.value)templateScroll.value.scrollTop=0},{flush:'post'})
const picker=ref<HTMLInputElement>(), pickerTarget=ref<'members'|'background'|'graphic'|'logo'|'assets'|'backup'>('members'), pickerId=ref<string>()
const dialog=ref<HTMLDialogElement>(), dialogKind=ref(''), busy=ref(false)
const exportRoot=ref<HTMLElement>(), exportURL=ref(''), exportError=ref('')
const format=ref<ExportSettings['format']>('png'), resolution=ref('1×'), quality=ref(95), fname=ref(''), transparency=ref(false), exportEmpty=ref(false), customW=ref(1080),customH=ref(1350)
const context=ref<{x:number;y:number}>(), dragged=ref(''), thumbnails=ref<Record<string,string>>({})
const palettes=ref<{name:string;colors:string[]}[]>([]), stylePresets=ref<{name:string;frame:Frame}[]>([]), customTemplates=ref<{key?:string;name:string;data:PosterDesign}[]>([])
const p=computed(()=>store.project)
const projectCustomTemplates=computed(()=>{
  const items=customTemplates.value.map((item,index)=>({...item,key:item.key??'custom-legacy-'+index}))
  const known=new Set(items.map(item=>item.key))
  const drafts=Object.entries(p.value.drafts??{})
  if(p.value.designKey)drafts.push([p.value.designKey,p.value])
  for(const [key,data] of drafts){
    if(key.startsWith('custom-')&&!known.has(key))items.push({key,name:'Custom '+templates.find(t=>t.id===data.template)?.name,data})
  }
  return items
})
const filtered=computed(()=>templates.filter(item=>(category.value===-1||item.collection===category.value||category.value===-2&&item.collection>=creativeCollectionStart)&&(!query.value||(item.name+' '+collectionNames[item.collection]).toLowerCase().includes(query.value.trim().toLowerCase()))))
const groups=computed(()=>collectionNames.map((name,index)=>({name,items:filtered.value.filter(t=>t.collection===index)})).filter(g=>g.items.length))
const layerList=computed(()=>[...p.value.order].reverse().flatMap(id=>{const l=store.layers.find(x=>x.id===id);return l?[l]:[]}))
const width=computed(()=>resolution.value==='Custom'?customW.value:p.value.width*Number(resolution.value[0]))
const height=computed(()=>resolution.value==='Custom'?customH.value:p.value.height*Number(resolution.value[0]))
const isMobile=()=>window.matchMedia('(max-width: 850px)').matches
function navigate(name:string){
  if(isMobile()){right.value=false;left.value=active.value!==name||!left.value}
  else left.value=true
  active.value=name
}
function choose(t:PosterTemplate){
  canvas.value?.finishText()
  store.edit(p=>applyTemplate(p,t));store.select('')
  if(isMobile())left.value=false
}
function selectLayer(id:string,e?:MouseEvent){
  store.select(id,Boolean(e?.shiftKey||e?.metaKey||e?.ctrlKey))
  if(!isMobile())right.value=true
}
function showProperties(){right.value=true;if(isMobile())left.value=false}
function clearSelection(){store.select('');showProperties()}
async function rename(){editName.value=true;projectMenu.value=false;await nextTick();nameInput.value?.focus();nameInput.value?.select()}
function commitName(e:Event){
  const name=(e.target as HTMLInputElement).value.trim()
  if(name)store.edit(p=>p.name=name)
  editName.value=false
}
function requestFile(target:typeof pickerTarget.value,id?:string){
  pickerTarget.value=target;pickerId.value=id
  nextTick(()=>picker.value?.click())
}
async function filesPicked(e:Event){
  const input=e.target as HTMLInputElement, files=Array.from(input.files??[])
  input.value=''
  if(!files.length)return
  if(pickerTarget.value==='backup'){
    try {await store.open(await restore(files[0]!));store.notice('Editable backup restored.');if(isMobile())left.value=false}
    catch(error){report(error,'Could not open the backup.')}
  }else await store.upload(files,pickerTarget.value,pickerId.value)
}
function report(error:unknown,fallback:string){store.notice(error instanceof Error?error.message:fallback)}
function dropFiles(e:DragEvent){const files=Array.from(e.dataTransfer?.files??[]);if(files.length)void store.upload(files,'members')}
function openDialog(kind:string){
  context.value=undefined
  dialogKind.value=kind
  if(kind==='export'){
    exportError.value=''
    fname.value=p.value.name;customW.value=p.value.width;customH.value=p.value.height
    transparency.value=p.value.background.type==='Transparent';exportEmpty.value=p.value.hideEmpty
  }
  nextTick(()=>{if(dialog.value&&!dialog.value.open)dialog.value.showModal()})
}
function closeDialog(){dialog.value?.close()}
function cleanDialog(){
  dialogKind.value=''
  clearRender()
}
function clearRender(){
  if(exportURL.value)URL.revokeObjectURL(exportURL.value)
  exportURL.value=''
  exportError.value=''
}
watch([format,resolution,quality,transparency,exportEmpty,customW,customH],clearRender)
async function runExport(preview=false){
  const svg=exportRoot.value?.querySelector('svg')
  if(!svg||busy.value)return
  busy.value=true
  exportError.value=''
  try{
    const scale=preview?Math.min(1,740/Math.max(width.value,height.value)):1
    const settings={width:Math.max(1,Math.round(width.value*scale)),height:Math.max(1,Math.round(height.value*scale)),format:format.value,quality:quality.value,transparent:transparency.value}
    const blob=await exportPoster(svg,settings,!preview)
    if(preview){
      if(exportURL.value)URL.revokeObjectURL(exportURL.value)
      if(dialogKind.value==='export')exportURL.value=URL.createObjectURL(blob)
    }else {
      download(blob,`${fname.value.trim()||p.value.name}.${format.value==='jpeg'?'jpg':format.value}`)
      store.notice('Poster downloaded.')
    }
  }catch(error){exportError.value=error instanceof Error?error.message:'Export failed. Try a smaller resolution.'}
  finally{busy.value=false}
}
let thumbnailTimer:ReturnType<typeof setTimeout>|undefined
watch(()=>store.status,status=>{
  clearTimeout(thumbnailTimer)
  if(status==='All changes saved')thumbnailTimer=setTimeout(()=>void saveThumbnail(false),450)
})
async function saveThumbnail(manual=true){
  const svg=document.querySelector<SVGSVGElement>('.board > .poster-art')
  if(manual)await store.save()
  if(!svg)return
  const data=clone(p.value)
  try{
    const scale=140/Math.max(data.width,data.height)
    const blob=await exportPoster(svg,{width:Math.max(1,Math.round(data.width*scale)),height:Math.max(1,Math.round(data.height*scale)),format:'png',quality:75,transparent:false},false)
    if(thumbnails.value[data.id])URL.revokeObjectURL(thumbnails.value[data.id]!)
    thumbnails.value[data.id]=URL.createObjectURL(blob)
    await db.projects.update(data.id,{thumbnail:blob})
  }catch{return}
}
async function doBackup(){
  try{await backup(clone(p.value));store.notice('Editable project backup downloaded.')}
  catch(error){report(error,'Backup failed.')}
}
async function createProject(){
  try{await saveThumbnail(false);await store.open(newProject());projectMenu.value=false;if(isMobile())left.value=false}
  catch(error){report(error,'Could not create project.')}
}
async function openProject(data:Project){
  if(data.id===p.value.id)return
  try{await saveThumbnail(false);await store.open(data);if(isMobile())left.value=false}
  catch(error){report(error,'Could not open project.')}
}
const pendingDelete=ref('')
function askDelete(id:string){pendingDelete.value=id;openDialog('delete')}
async function deleteProject(){
  try{
    const id=pendingDelete.value
    await store.removeProject(id)
    if(thumbnails.value[id]){URL.revokeObjectURL(thumbnails.value[id]!);delete thumbnails.value[id]}
    closeDialog();store.notice('Project deleted.')
  }catch(error){report(error,'Could not delete project.')}
}
function switchTheme(){dark.value=!dark.value}
function layerLabel(layer:typeof store.layers[number]){return layer.name || ('jersey' in layer?'Member '+layer.jersey:'Untitled layer')}
function toggleLayer(id:string,key:'locked'|'hidden'){
  store.edit(()=>{const l=store.layers.find(l=>l.id===id);if(l)l[key]=!l[key]})
}
function setGroup(grouped:boolean){
  const group=grouped?uid():undefined
  store.edit(()=>{for(const l of store.selection)l.group=group});context.value=undefined
}
function beginDrag(e:DragEvent,id:string){dragged.value=id;e.dataTransfer?.setData('text/studio-layer',id)}
function dropLayer(e:DragEvent,id:string,mode:'members'|'layers'){
  e.stopPropagation()
  const from=e.dataTransfer?.getData('text/studio-layer')||dragged.value
  if(from)store.reorder(from,id,mode)
  dragged.value=''
}
function contextMenu(e:MouseEvent){context.value={x:Math.max(8,Math.min(e.clientX,window.innerWidth-218)),y:Math.max(8,Math.min(e.clientY,window.innerHeight-340))}}
function background(type:BackgroundType){
  if(type==='Image')requestFile('background')
  else store.edit(p=>p.background.type=type)
}
const bgSwatches=['#333039','linear-gradient(140deg,#d69e55,#291d37)','radial-gradient(circle at 25% 20%,#b58fff,#1c213e)','linear-gradient(130deg,#3b76a3,#2c5936)','repeating-conic-gradient(#ccc 0 25%,#f2f2f2 0 50%) 50% / 12px 12px','linear-gradient(#171928,#41639a 42%,#101423)','repeating-linear-gradient(90deg,#114935 0 18px,#1c6244 18px 36px)','radial-gradient(ellipse,#6a4d6f,#1c1b32)','linear-gradient(160deg,#1a1314,#b1804f,#17121a)','linear-gradient(135deg,#71213b 28%,#ca5f64 29%,#232e70 31%,#28234d)','repeating-linear-gradient(45deg,#462e70 0 6px,#26284c 7px 20px)','#d8b693','#c4d4cf']
const artIcons:Record<string,string>={Star:'★',Shield:'⬟',Football:'⚽',Trophy:'♜',Line:'—',Diamond:'◆',Circle:'●',Lightning:'ϟ',Image:'▧'}
function openCanvasText(id=store.selected[0]){
  if(canvas.value?.editText(id)&&isMobile()){left.value=false;right.value=false}
}
function addText(size:number,font='Barlow Condensed',content=size>70?'Your headline':size>40?'Your subheading':'Your text'){
  store.addElement('text',content,{fontSize:size,font})
  openCanvasText()
}
async function storePreset(kind:'palettes'|'styles'|'templates'){
  try{
    if(kind==='palettes'){
      const {primary,secondary,accent,background,text,frame,border,shadow,glow}=p.value.palette
      palettes.value.push({name:'Custom palette '+(palettes.value.length+1),colors:[primary,secondary,accent,background,text,frame,border,shadow,glow]})
      await db.settings.put({id:kind,value:clone(palettes.value)})
    }else if(kind==='styles'){
      const m=store.selection.find(m=>'jersey' in m)
      stylePresets.value.push({name:'Frame style '+(stylePresets.value.length+1),frame:{...p.value.frame,...(m&&'jersey' in m?m.frame:{})}})
      await db.settings.put({id:kind,value:clone(stylePresets.value)})
    }else{
      customTemplates.value.push({key:'custom-'+uid(),name:p.value.name,data:captureDesign(p.value)})
      await db.settings.put({id:kind,value:clone(customTemplates.value)})
    }
    store.notice('Preset saved on this device.')
  }catch(error){report(error,'Preset could not be saved.')}
}
function applyPalette(colors:string[]){
  if(properties.value)properties.value.usePalette(colors)
  else store.edit(p=>{
    const [primary,secondary,accent,background,text,frame=secondary,border=accent,shadow=p.palette.shadow,glow=accent]=colors as [string,string,string,string,string,...string[]]
    Object.assign(p.palette,{primary,secondary,accent,background,text,frame,border,shadow,glow})
    Object.assign(p.frame,{fill:frame,border,shadow,glow})
  })
}
function useStyle(frame:Frame){
  store.edit(p=>{const selected=p.members.filter(m=>store.selected.includes(m.id)&&!m.locked)
    if(selected.length)for(const m of selected)m.frame={...frame};else p.frame={...frame}
  })
}
function useFramePreset(settings:Partial<Frame>){
  useStyle({...p.value.frame,borderStyle:'Solid',glowSize:0,shadowBlur:0,inner:0,rotation:0,...settings})
}
function useTypography(settings:Partial<DesignElement>){
  const selected=store.selection.filter(layer=>'kind' in layer&&layer.kind==='text'&&!layer.locked)
  const targets=selected.length?selected:p.value.elements.filter(layer=>layer.role==='title'&&!layer.locked)
  if(!targets.length){store.notice('Select an unlocked text layer to apply this style.');return}
  store.edit(()=>targets.forEach(layer=>Object.assign(layer,settings)))
}
function useCustomTemplate(item:typeof projectCustomTemplates.value[number]){
  const template=templates.find(t=>t.id===item.data.template)
  if(!template)return
  canvas.value?.finishText()
  store.edit(p=>applyTemplate(p,template,{key:item.key,design:item.data}))
  store.select('')
  if(isMobile())left.value=false
}
function shortcuts(e:KeyboardEvent){
  if((e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable]')||dialog.value?.open)return
  const mod=e.ctrlKey||e.metaKey,key=e.key.toLowerCase()
  if(e.key==='Escape'){context.value=undefined;projectMenu.value=false;store.select('');return}
  if((key==='delete'||key==='backspace')&&store.selected.length){e.preventDefault();store.remove()}
  if(mod&&['z','y','s','d','g','a'].includes(key)){
    e.preventDefault()
    if(key==='z')e.shiftKey?store.redo():store.undo()
    if(key==='y')store.redo()
    if(key==='s')void saveThumbnail()
    if(key==='d')store.duplicate()
    if(key==='g')setGroup(!e.shiftKey)
    if(key==='a')store.selected=store.layers.filter(l=>!l.hidden&&!l.locked).map(l=>l.id)
  }
  const direction:Record<string,[number,number]>={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}
  if(direction[key]&&store.selected.length){
    e.preventDefault();const [dx,dy]=direction[key], step=e.shiftKey?10:1
    store.edit(p=>{for(const l of store.selection.filter(l=>!l.locked)){
      const b=store.rect(l.id);if(b)store.place(p,l.id,{...b,x:b.x+dx*step,y:b.y+dy*step})
    }})
  }
}
function blurMenus(e:PointerEvent){
  if(!(e.target as HTMLElement)?.closest('.project-control'))projectMenu.value=false
  if(!(e.target as HTMLElement)?.closest('.context-menu'))context.value=undefined
}
function onHidden(){if(document.visibilityState==='hidden'&&store.ready)void store.save()}
watch(dark,value=>{document.documentElement.dataset.theme=value?'dark':'light';try{localStorage.setItem('studio-theme',String(value))}catch{return}})
onMounted(async()=>{
  if(isMobile()){left.value=false;right.value=false}
  try{dark.value=localStorage.getItem('studio-theme')==='true'}catch{/* use default theme */}
  window.addEventListener('keydown',shortcuts);window.addEventListener('pointerdown',blurMenus);document.addEventListener('visibilitychange',onHidden)
  await store.init()
  try{
    palettes.value=(await db.settings.get('palettes'))?.value as typeof palettes.value??[]
    stylePresets.value=(await db.settings.get('styles'))?.value as typeof stylePresets.value??[]
    customTemplates.value=(await db.settings.get('templates'))?.value as typeof customTemplates.value??[]
    for(const row of store.projects)if(row.thumbnail)thumbnails.value[row.id]=URL.createObjectURL(row.thumbnail)
  }catch{/* storage message handled by store */}
})
onBeforeUnmount(()=>{
  clearTimeout(thumbnailTimer)
  window.removeEventListener('keydown',shortcuts);window.removeEventListener('pointerdown',blurMenus);document.removeEventListener('visibilitychange',onHidden)
  Object.values(thumbnails.value).forEach(url=>URL.revokeObjectURL(url));Object.values(store.assets).forEach(url=>URL.revokeObjectURL(url))
})
</script>

<template>
  <div class="studio" @dragover.prevent @drop.prevent="dropFiles">
    <header class="topbar">
      <div class="brand"><img class="brand-mark" :src="brandIcon" alt=""/><div><strong>BONG BOTH</strong><span>FOOTBALL POSTER STUDIO</span></div></div>
      <div class="project-control">
        <input v-if="editName" ref="nameInput" aria-label="Project name" class="project-input" :value="p.name" maxlength="80" @blur="commitName" @keydown.enter="($event.target as HTMLInputElement).blur()" @keydown.esc="editName=false"/>
        <button v-else class="project-button" :aria-expanded="projectMenu" @click="projectMenu=!projectMenu">{{p.name}} <ChevronDown/></button>
        <div v-if="projectMenu" class="menu project-popover">
          <button @click="rename"><Type/> Rename project</button><button @click="createProject"><FilePlus2/> New project</button><button @click="projectMenu=false;navigate('Projects')"><FolderOpen/> Open projects</button>
          <button @click="projectMenu=false;saveThumbnail()"><Save/> Save now</button><button @click="projectMenu=false;doBackup()"><FileDown/> Download backup</button><button @click="projectMenu=false;requestFile('backup')"><FileUp/> Import backup</button>
        </div>
      </div>
      <div class="save-status" aria-live="polite"><Save :class="{saved:store.status==='All changes saved'}"/><span>{{store.status}}</span></div>
      <div class="top-spacer"></div>
      <div class="history-buttons"><button class="icon-btn" title="Undo (Ctrl/⌘ Z)" aria-label="Undo" :disabled="!store.past.length" @click="store.undo"><Undo2/></button><button class="icon-btn" title="Redo (Ctrl/⌘ Shift Z)" aria-label="Redo" :disabled="!store.future.length" @click="store.redo"><Redo2/></button></div>
      <i class="toolbar-divider"></i>
      <button class="icon-btn theme-toggle" :aria-label="dark?'Light mode':'Dark mode'" :title="dark?'Light mode':'Dark mode'" @click="switchTheme"><Sun v-if="dark"/><Moon v-else/></button>
      <button class="outline-btn preview-button" :disabled="!store.ready" @click="openDialog('preview')"><Eye/><span>Preview</span></button>
      <button class="primary-btn" :disabled="!store.ready" @click="openDialog('export')"><Download/> <span>Export</span></button>
    </header>

    <main class="editor-body" :class="{'left-open':left,'right-open':right}">
      <nav class="tool-rail" aria-label="Editor tools">
        <button v-for="tool in nav" :key="tool.name" :class="{active:active===tool.name&&left}" :aria-pressed="active===tool.name&&left" :title="tool.name" @click="navigate(tool.name)">
          <component :is="tool.icon"/><span>{{tool.name}}</span>
        </button>
      </nav>
      <aside v-if="left" class="library">
        <header class="library-header">
          <div class="library-heading"><div class="section-overline"><component :is="nav.find(n=>n.name===active)?.icon"/> STUDIO TOOLS</div><button class="icon-btn" title="Collapse tools" aria-label="Collapse tools" @click="left=false"><ChevronLeft/></button></div>
          <h1>{{active}}<span v-if="active==='Members'" class="count-pill">{{p.members.length}}/30</span></h1>
          <p v-if="active==='Templates'">Choose a design to make your own.</p>
          <p v-else-if="active==='Members'">Build and arrange your squad.</p>
          <p v-else-if="active==='Projects'">Your posters are saved on this device.</p>
        </header>
        <template v-if="active==='Templates'">
          <div class="library-filters">
            <label class="search"><Search/><input v-model="query" type="search" aria-label="Search templates" placeholder="Search templates…"/></label>
            <label class="collection-filter"><span>Collection</span><select v-model.number="category" aria-label="Filter by collection"><option :value="-1">All collections</option><option :value="-2">Latest 30 designs</option><option v-for="(name,index) in collectionNames" :key="name" :value="index">{{name}}</option></select></label>
          </div>
          <div ref="templateScroll" class="library-scroll template-list">
            <section v-for="group in groups" :key="group.name" class="template-group">
              <h2>{{group.name}} <small>{{group.items.length}}</small></h2>
              <div class="template-grid"><TemplateCard v-for="item in group.items" :key="item.id" :item="item" :active="activeDesignKey(p)===item.id" :draft="Boolean(p.drafts?.[item.id])" @choose="choose(item)"/></div>
            </section>
            <p v-if="!groups.length" class="help-text empty">No templates match this search.</p>
            <section v-if="projectCustomTemplates.length&&category===-1&&!query" class="template-group">
              <h2>Saved templates</h2><button v-for="item in projectCustomTemplates" :key="item.key" class="asset-row" :aria-pressed="activeDesignKey(p)===item.key" @click="useCustomTemplate(item)"><LayoutTemplate/> {{item.name}}</button>
            </section>
          </div>
          <footer class="library-footer"><span><LayoutTemplate/> {{filtered.length}} templates</span><button class="text-btn" @click="openDialog('help')"><CircleHelp/> Help</button></footer>
        </template>
        <div v-else class="library-scroll list-content">
          <template v-if="active==='Members'">
            <button class="primary-btn full" @click="requestFile('members')"><Upload/> Upload members</button>
            <button class="outline-btn full" :disabled="p.members.length>=30" @click="store.addBlank"><Plus/> Add blank member</button>
            <div v-for="member in p.members" :key="member.id" class="asset-row" :class="{selected:store.selected.includes(member.id)}" draggable="true" @dragstart="beginDrag($event,member.id)" @dragover.prevent @drop.prevent="dropLayer($event,member.id,'members')">
              <GripVertical class="grip"/><button class="row-main" :aria-pressed="store.selected.includes(member.id)" @click="selectLayer(member.id,$event);showProperties()"><img v-if="member.asset&&store.assets[member.asset]" :src="store.assets[member.asset]" alt=""/><span v-else class="layer-symbol"><Users/></span><span><strong>{{layerLabel(member)}}</strong><small>{{member.position||('No. '+member.jersey)}}</small></span></button>
              <button class="icon-btn" :title="member.asset?'Replace photo':'Upload photo'" :aria-label="(member.asset?'Replace photo for ':'Upload photo for ')+layerLabel(member)" :disabled="member.locked" @click="requestFile('members',member.id)"><Upload/></button>
            </div>
          </template>
          <template v-else-if="active==='Uploads'">
            <button class="primary-btn full" @click="requestFile('assets')"><Upload/> Upload images</button>
            <p v-if="!store.uploads.length" class="help-text empty">Uploaded photos and graphics appear here.</p>
            <div v-else class="upload-grid"><button v-for="asset in store.uploads" :key="asset.id" class="upload-card" :title="'Add '+asset.name+' as a graphic'" @click="store.addGraphic('Image',asset.id);showProperties()"><img :src="store.assets[asset.id]" alt=""/><span>{{asset.name}}</span></button></div>
          </template>
          <template v-else-if="active==='Backgrounds'">
            <button class="primary-btn full" @click="requestFile('background')"><Upload/> Upload background</button>
            <div class="background-grid"><button v-for="(item,i) in backgrounds" :key="item" :aria-pressed="p.background.type===item" @click="background(item);clearSelection()"><span :style="{background:bgSwatches[i]}"></span>{{item}}</button></div>
          </template>
          <template v-else-if="active==='Text'">
            <button class="primary-btn full" @click="addText(58)"><Plus/> Add text box</button>
            <button class="type-sample display-sample" @click="addText(100)">Add a headline</button>
            <button class="type-sample editorial-sample" @click="addText(55,'Playfair Display')">Editorial subheading</button>
            <button class="type-sample" @click="addText(32,'Inter')">Add body text</button>
            <h2 class="mini-heading">Khmer text</h2>
            <button class="type-preset" @click="addText(58,'Koulen','ថ្ងៃប្រកួត')"><strong lang="km" class="khmer-display">ថ្ងៃប្រកួត</strong><span>Khmer headline · Koulen</span></button>
            <button class="type-preset" @click="addText(32,'Battambang','ក្រុមបាល់ទាត់')"><strong lang="km" class="khmer-body">ក្រុមបាល់ទាត់</strong><span>Khmer body text · Battambang</span></button>
            <h2 class="mini-heading">Team information</h2>
            <button v-for="label in ['Team slogan','Season or year','Tournament name','Event information']" :key="label" class="asset-row" @click="addText(37,'Barlow Condensed',label)"><Plus/> {{label}}</button>
            <h2 class="mini-heading">Poster typography</h2>
            <button v-for="el in p.elements.filter(e=>e.kind==='text')" :key="el.id" class="asset-row" @click="openCanvasText(el.id)" :disabled="el.locked||el.hidden"><Type/> {{el.name}}</button>
          </template>
          <template v-else-if="active==='Elements'">
            <button class="outline-btn full" @click="requestFile('logo')"><Shield/> Upload team logo</button>
            <button class="primary-btn full" @click="requestFile('graphic')"><Upload/> Upload graphic or sponsor</button>
            <h2 class="mini-heading">Football graphics</h2>
            <div class="elements-grid"><button v-for="item in graphics.filter(g=>g!=='Image')" :key="item" @click="store.addGraphic(item);showProperties()"><span>{{artIcons[item]}}</span>{{item}}</button></div>
          </template>
          <template v-else-if="active==='Styles'">
            <div class="inspector-tabs style-tabs" aria-label="Style categories"><button v-for="label in ['Palettes','Frames','Type']" :key="label" :class="{active:styleTab===label}" :aria-pressed="styleTab===label" @click="styleTab=label">{{label}}</button></div>
            <template v-if="styleTab==='Palettes'">
              <button v-for="item in [...palettePresets,...palettes]" :key="item.name" class="palette-card" @click="applyPalette(item.colors)"><span class="palette-strip"><i v-for="(color,i) in item.colors" :key="i" :style="{background:color}"></i></span>{{item.name}}</button>
              <button class="outline-btn full" @click="storePreset('palettes')"><Plus/> Save current palette</button>
            </template>
            <template v-else-if="styleTab==='Frames'">
              <div class="frame-preset-grid"><button v-for="item in framePresets" :key="item.name" class="frame-preset" @click="useFramePreset(item.settings)"><span :data-shape="item.settings.shape"></span>{{item.name}}</button></div>
              <button v-for="item in stylePresets" :key="item.name" class="asset-row" @click="useStyle(item.frame)"><SlidersHorizontal/> {{item.name}}</button>
              <button class="outline-btn full" @click="storePreset('styles')"><Plus/> Save frame style</button>
            </template>
            <template v-else>
              <p class="help-text">Applies to selected text or the poster title.</p>
              <button v-for="item in typographyPresets" :key="item.name" class="type-preset" @click="useTypography(item.settings)"><strong :style="{fontFamily:item.settings.font,fontWeight:item.settings.weight,fontStyle:item.settings.italic?'italic':'normal'}">{{item.sample}}</strong><span>{{item.name}}</span></button>
            </template>
          </template>
          <template v-else-if="active==='Layers'">
            <p class="help-text">Shift-click to select multiple layers.</p>
            <div v-for="layer in layerList" :key="layer.id" class="asset-row layer-row" :class="{selected:store.selected.includes(layer.id)}" draggable="true" @dragstart="beginDrag($event,layer.id)" @dragover.prevent @drop.prevent="dropLayer($event,layer.id,'layers')">
              <GripVertical class="grip"/><button class="row-main" :aria-pressed="store.selected.includes(layer.id)" @click="selectLayer(layer.id,$event)" @dblclick="showProperties"><img v-if="layer.asset&&store.assets[layer.asset]" :src="store.assets[layer.asset]" alt=""/><span v-else class="layer-symbol"><Type v-if="'kind' in layer&&layer.kind==='text'"/><Image v-else/></span><strong>{{layerLabel(layer)}}</strong></button>
              <button class="icon-btn" :aria-label="(layer.hidden?'Show ':'Hide ')+layerLabel(layer)" @click="toggleLayer(layer.id,'hidden')"><EyeOff v-if="layer.hidden"/><Eye v-else/></button>
              <button class="icon-btn" :aria-label="(layer.locked?'Unlock ':'Lock ')+layerLabel(layer)" @click="toggleLayer(layer.id,'locked')"><Lock v-if="layer.locked"/><Unlock v-else/></button>
            </div>
            <div class="asset-row protected"><span class="layer-symbol"><Image/></span><strong>Background</strong><Lock/></div>
            <template v-if="store.selected.length">
              <div class="compact-actions"><button class="outline-btn" @click="store.duplicate"><Copy/> Duplicate</button><button class="outline-btn" @click="store.remove"><Trash2/> Delete</button></div>
              <div class="compact-actions"><button class="outline-btn" @click="store.order('forward')"><ArrowUp/> Forward</button><button class="outline-btn" @click="store.order('backward')"><ArrowDown/> Backward</button></div>
              <div class="compact-actions"><button v-if="store.selected.length>1" class="outline-btn" @click="setGroup(true)"><Layers3/> Group</button><button v-if="store.selection.some(l=>l.group)" class="outline-btn" @click="setGroup(false)">Ungroup</button></div>
            </template>
          </template>
          <template v-else-if="active==='Projects'">
            <button class="primary-btn full" @click="createProject"><Plus/> New project</button>
            <button class="outline-btn full" @click="requestFile('backup')"><FileUp/> Import backup</button>
            <button class="outline-btn full" @click="doBackup"><FileDown/> Download editable backup</button>
            <button class="outline-btn full" @click="storePreset('templates')"><LayoutTemplate/> Save as custom template</button>
            <h2 class="mini-heading">Recent projects</h2>
            <div v-for="row in store.projects" :key="row.id" class="asset-row" :class="{selected:row.id===p.id}">
              <button class="row-main" @click="openProject(row.data)"><img v-if="thumbnails[row.id]" :src="thumbnails[row.id]" alt=""/><span v-else class="layer-symbol"><FolderOpen/></span><span><strong>{{row.data.name}}</strong><small>{{row.id===p.id?'Open now':new Date(row.data.updated).toLocaleDateString()}}</small></span></button>
              <button class="icon-btn" :aria-label="'Duplicate '+row.data.name" @click="store.copyProject(row.id===p.id?p:row.data)"><Copy/></button><button class="icon-btn" :aria-label="'Delete '+row.data.name" @click="askDelete(row.id)"><Trash2/></button>
            </div>
            <p class="help-text">Clearing browser data may delete saved projects. Download an editable backup to keep a copy.</p>
          </template>
          <template v-else>
            <h2 class="mini-heading">Workspace</h2>
            <Field label="Dark mode" type="checkbox" :model-value="dark" @update="dark=Boolean($event)"/>
            <Field label="Show grid" type="checkbox" :model-value="grid" @update="grid=Boolean($event)"/>
            <Field label="Snap to grid" type="checkbox" :model-value="snap" @update="snap=Boolean($event)"/>
            <Field label="Snap to elements and guides" type="checkbox" :model-value="guides" @update="guides=Boolean($event)"/>
            <Field label="Show rulers" type="checkbox" :model-value="rulers" @update="rulers=Boolean($event)"/>
            <Field label="Show safe margins" type="checkbox" :model-value="safe" @update="safe=Boolean($event)"/>
            <button class="outline-btn full" @click="openDialog('help')"><CircleHelp/> Keyboard shortcuts</button>
            <button class="outline-btn full" @click="openDialog('reset')">Reset template styling</button>
          </template>
        </div>
      </aside>
      <div v-else class="collapsed-left"><button class="icon-btn" title="Open tools" aria-label="Open tools" @click="left=true"><Menu/></button></div>
      <StudioCanvas ref="canvas" :grid="grid" :snap="snap" :guides="guides" :rulers="rulers" :safe="safe" @grid="grid=!grid" @preview="openDialog('preview')" @context="contextMenu" @properties="showProperties"/>
      <StudioProperties v-if="right" ref="properties" @close="right=false" @upload="requestFile" @help="openDialog('help')"/>
      <div v-else class="collapsed-right"><button class="icon-btn" title="Open inspector" aria-label="Open inspector" @click="showProperties"><PanelRightOpen/></button></div>
    </main>

    <div v-if="context" class="menu context-menu" :style="{left:context.x+'px',top:context.y+'px'}">
      <button @click="showProperties();context=undefined"><SlidersHorizontal/> Properties</button>
      <button @click="store.duplicate();context=undefined"><Copy/> Duplicate</button>
      <button @click="store.order('front');context=undefined"><ArrowUp/> Bring to front</button><button @click="store.order('forward');context=undefined"><ArrowUp/> Bring forward</button>
      <button @click="store.order('backward');context=undefined"><ArrowDown/> Send backward</button><button @click="store.order('back');context=undefined"><ArrowDown/> Send to back</button>
      <button v-if="store.selected.length>1" @click="setGroup(true)"><Layers3/> Group layers</button><button v-if="store.selection.some(l=>l.group)" @click="setGroup(false)"><Layers3/> Ungroup</button>
      <button @click="store.edit(()=>store.selection.forEach(l=>l.locked=!l.locked));context=undefined"><Lock/> Toggle lock</button>
      <button @click="store.remove();context=undefined"><Trash2/> Delete</button>
    </div>
    <input ref="picker" class="visually-hidden" type="file" tabindex="-1" aria-label="Choose local files" :accept="pickerTarget==='backup'?'.football-studio,application/json':'image/png,image/jpeg,image/webp,image/avif,image/gif,image/bmp'" :multiple="(pickerTarget==='members'&&!pickerId)||pickerTarget==='assets'" @change="filesPicked"/>
    <Transition><div v-if="store.message" class="toast" role="status"><span>{{store.message}}</span><button class="icon-btn" aria-label="Dismiss message" @click="store.message=''"><X/></button></div></Transition>
    <dialog ref="dialog" class="studio-dialog" :class="'dialog-'+dialogKind" aria-labelledby="dialog-title" @close="cleanDialog" @click.self="closeDialog">
      <div class="dialog-content">
        <header><h2 id="dialog-title">{{dialogKind==='export'?'Export poster':dialogKind==='preview'?'Poster preview':dialogKind==='delete'?'Delete project?':dialogKind==='reset'?'Reset template styling?':'Keyboard shortcuts'}}</h2><button class="icon-btn" aria-label="Close dialog" @click="closeDialog"><X/></button></header>
        <template v-if="dialogKind==='export'">
          <div class="export-body">
            <div class="export-preview">
              <img v-if="exportURL" :src="exportURL" alt="Rendered export preview"/>
              <div ref="exportRoot" class="export-art" :class="{offscreen:exportURL}"><PosterArt :project="p" :assets="store.assets" prefix="export" :hide-empty="exportEmpty" :transparent="transparency&&format!=='jpeg'"/></div>
            </div>
            <div class="export-settings">
              <Field label="File name" :model-value="fname" @update="fname=String($event)"/>
              <Field label="Format" :options="['png','jpeg','webp']" :model-value="format" @update="format=$event as ExportSettings['format']"/>
              <Field label="Scale" :options="['1×','2×','4×','Custom']" :model-value="resolution" @update="resolution=String($event)"/>
              <div v-if="resolution==='Custom'" class="field-pair"><Field label="Width" type="number" :min="1" :max="16384" :model-value="customW" @update="customW=Number($event)"/><Field label="Height" type="number" :min="1" :max="16384" :model-value="customH" @update="customH=Number($event)"/></div>
              <Field v-if="format!=='png'" label="Quality" type="range" :min="10" :max="100" :model-value="quality" @update="quality=Number($event)"/>
              <Field v-if="format!=='jpeg'" label="Transparent background" type="checkbox" :model-value="transparency" @update="transparency=Boolean($event)"/>
              <Field label="Hide empty member slots" type="checkbox" :model-value="exportEmpty" @update="exportEmpty=Boolean($event)"/>
              <p class="help-text">{{width}} × {{height}} pixels</p>
            </div>
          </div>
          <p v-if="exportError" class="error-message" role="alert">{{exportError}}</p>
          <footer><button class="outline-btn" :disabled="busy" @click="runExport(true)"><Eye/> Render preview</button><button class="primary-btn" :disabled="busy" @click="runExport()"><Download/>{{busy?'Rendering…':'Download poster'}}</button></footer>
        </template>
        <div v-else-if="dialogKind==='preview'" class="full-preview"><PosterArt :project="p" :assets="store.assets" prefix="preview"/></div>
        <template v-else-if="dialogKind==='delete'"><p>Permanently remove this project from this browser?</p><footer><button class="outline-btn" @click="closeDialog">Cancel</button><button class="danger-btn" @click="deleteProject"><Trash2/> Delete project</button></footer></template>
        <template v-else-if="dialogKind==='reset'"><p>Restore the active template’s colors, frame, background, and layout. Member details and uploads are kept.</p><footer><button class="outline-btn" @click="closeDialog">Cancel</button><button class="primary-btn" @click="store.edit(p=>resetDesignStyling(p,templateFor(p)));closeDialog()">Reset styling</button></footer></template>
        <dl v-else class="shortcuts"><template v-for="[label,key] in [['Undo','Ctrl/⌘ Z'],['Redo','Ctrl/⌘ Shift Z'],['Save project','Ctrl/⌘ S'],['Duplicate','Ctrl/⌘ D'],['Select all','Ctrl/⌘ A'],['Group / ungroup','Ctrl/⌘ G / Shift G'],['Pan canvas','Space + drag'],['Multi-select','Shift + click'],['Nudge selected layer','Arrow keys'],['Remove selected layer','Delete'],['Edit selected text on canvas','F2'],['Finish inline text editing','Ctrl/⌘ Enter']]"><dt>{{label}}</dt><dd><kbd>{{key}}</kbd></dd></template></dl>
      </div>
    </dialog>
  </div>
</template>
