import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { activeDesignKey, addMembers, clone, createElement, designFields, type DesignElement, getAssets, LIMIT, newProject, type Project, type Rect, snapshotProject, uid } from './model.ts'
import { artHeight, elementBox, memberBoxes } from './layout.ts'
import { assetFromFile, db, type StoredProject } from './storage.ts'

export const useStudio=defineStore('studio',()=>{
  const project=ref(newProject())
  const projects=ref<StoredProject[]>([])
  const selected=ref<string[]>([])
  const past=ref<Project[]>([]), future=ref<Project[]>([])
  const assets=ref<Record<string,string>>({})
  const uploads=ref<{id:string;name:string}[]>([])
  const ready=ref(false), status=ref('Loading…'), message=ref('')
  const boxes=computed(()=>memberBoxes(project.value))
  const layers=computed(()=>[...project.value.members,...project.value.elements])
  const selection=computed(()=>layers.value.filter(layer=>selected.value.includes(layer.id)))
  let saveTimer:ReturnType<typeof setTimeout>|undefined, noticeTimer:ReturnType<typeof setTimeout>|undefined
  let saving=Promise.resolve()
  let revision=0
  let editing:{key:string;time:number}|undefined
  function notice(value:string){
    message.value=value; clearTimeout(noticeTimer); noticeTimer=setTimeout(()=>message.value='',4600)
  }
  async function updateAssets(){
    const stored=await db.assets.toArray()
    uploads.value=stored.map(({id,name})=>({id,name}))
    for(const item of stored) if(!assets.value[item.id]) assets.value[item.id]=URL.createObjectURL(item.preview)
  }
  async function refreshProjects(){
    projects.value=(await db.projects.toArray()).sort((a,b)=>b.data.updated-a.data.updated)
  }
  async function init(){
    try {
      await refreshProjects()
      const last=(await db.settings.get('last'))?.value
      const session=projects.value.find(p=>p.id===last)??projects.value[0]
      if(session) project.value=clone(session.data)
      await updateAssets()
      if(getAssets(project.value).some(id=>!assets.value[id])) notice('Some images are missing. Re-upload them from the Members or Background panel.')
      ready.value=true; status.value='All changes saved'
      if(!session) await save()
    } catch { ready.value=true;status.value='Storage unavailable';notice('Browser storage is unavailable. Export a project backup to keep your work.') }
  }
  function save(){
    clearTimeout(saveTimer)
    const data=clone(project.value); data.updated=Date.now()
    const savedRevision=revision
    status.value='Saving…'
    saving=saving.catch(()=>{}).then(async()=>{
      try {
        await db.transaction('rw',db.projects,db.settings,async()=>{
          const existing=await db.projects.get(data.id)
          await db.projects.put({id:data.id,data,thumbnail:existing?.thumbnail})
          if(project.value.id===data.id) await db.settings.put({id:'last',value:data.id})
        })
        if(project.value.id===data.id&&savedRevision===revision) status.value='All changes saved'
        await refreshProjects()
      } catch { status.value='Save failed'; notice('Could not save locally. Free up browser storage or download a project backup.') }
    })
    return saving
  }
  function scheduleSave(){
    if(!ready.value)return
    revision++
    status.value='Unsaved changes'; clearTimeout(saveTimer);saveTimer=setTimeout(save,500)
  }
  watch(()=>({...designFields(project.value),id:project.value.id,name:project.value.name}),scheduleSave,{deep:true,flush:'sync'})
  watch(()=>project.value.drafts,scheduleSave,{flush:'sync'})
  function checkpoint(before=snapshotProject(project.value)){
    editing=undefined
    past.value=[...past.value.slice(-49),before];future.value=[]
  }
  function edit(update:(p:Project)=>void,historyKey?:string){
    const before=snapshotProject(project.value)
    update(project.value)
    if(before.name===project.value.name && before.drafts===project.value.drafts && JSON.stringify(designFields(before))===JSON.stringify(designFields(project.value)))return
    const time=performance.now()
    if(!historyKey||editing?.key!==historyKey||time-editing.time>550)checkpoint(before)
    if(historyKey)editing={key:historyKey,time}
  }
  function undo(){
    editing=undefined
    const last=past.value.pop()
    if(!last)return
    future.value.push(snapshotProject(project.value));project.value=last
    selected.value=selected.value.filter(id=>layers.value.some(l=>l.id===id))
  }
  function redo(){
    editing=undefined
    const next=future.value.pop()
    if(!next)return
    past.value.push(snapshotProject(project.value));project.value=next
    selected.value=selected.value.filter(id=>layers.value.some(l=>l.id===id))
  }
  function select(id:string, append=false){
    const layer=layers.value.find(l=>l.id===id)
    if(!layer){selected.value=[];return}
    const ids=layer.group?layers.value.filter(l=>l.group===layer.group).map(l=>l.id):[id]
    selected.value=append ? selected.value.includes(id)?selected.value.filter(k=>!ids.includes(k)):[...new Set([...selected.value,...ids])] : ids
  }
  function rect(id:string){
    const element=project.value.elements.find(e=>e.id===id)
    return element?elementBox(project.value,element.role,element.box):boxes.value[id]
  }
  function place(p:Project,id:string,box:Rect){
    const element=p.elements.find(e=>e.id===id)
    if(element) element.box=box
    const member=p.members.find(m=>m.id===id)
    if(member){
      if(p.layout.mode!=='Free Layout'){
        const current=memberBoxes(p)
        for(const item of p.members) item.box={...current[item.id]!}
        p.layout.mode='Free Layout'
      }
      member.box=box
    }
  }
  function addBlank(){
    if(project.value.members.length>=LIMIT){notice('Member limit reached (30).');return}
    edit(p=>addMembers(p,[],true));select(project.value.members.at(-1)!.id)
  }
  async function upload(files:File[], target:'members'|'background'|'graphic'|'logo'|'assets', memberId?:string){
    try {
      const projectId=project.value.id
      const designKey=activeDesignKey(project.value)
      const capacity=target==='members' && !memberId ? LIMIT-project.value.members.length+project.value.members.filter(m=>!m.asset&&!m.locked).length : target==='assets'?files.length:1
      if(!capacity){notice('Member limit reached (30).');return}
      if(files.length>capacity) notice(target==='members'?'Only available slots will be filled. The maximum is 30 members.':'Choose one image for this layer.')
      const uploaded:string[]=[]
      for(const file of files.slice(0,capacity)){
        try {
          const asset=await assetFromFile(file,file.name)
          uploaded.push(asset.id)
          if(!assets.value[asset.id]) assets.value[asset.id]=URL.createObjectURL(asset.preview)
          if(!uploads.value.some(a=>a.id===asset.id)) uploads.value.push({id:asset.id,name:asset.name})
        } catch(error){notice(error instanceof Error?error.message:'Could not read this image.')}
      }
      if(!uploaded.length)return
      if(projectId!==project.value.id || designKey!==activeDesignKey(project.value)){notice('Images were saved in Uploads while you switched designs.');return}
      if(target==='members' && !memberId) edit(p=>addMembers(p,uploaded))
      else if(target==='members') edit(p=>{const m=p.members.find(m=>m.id===memberId);if(m&&!m.locked)m.asset=uploaded[0]})
      else if(target==='background') edit(p=>{p.background.type='Image';p.background.asset=uploaded[0]})
      else if(target==='logo'){
        const logo=project.value.elements.find(e=>e.role==='badge')
        if(logo?.locked)notice('Unlock the team logo layer first.')
        else if(logo)edit(()=>logo.asset=uploaded[0])
        else addGraphic('Image',uploaded[0])
      }
      else if(target==='graphic') addGraphic('Image',uploaded[0])
    } catch(error){notice(error instanceof Error?error.message:'Upload failed.')}
  }
  function addGraphic(content:string,asset?:string){
    addElement('graphic',content,{asset,box:{x:440,y:artHeight(project.value)*.43,w:120,h:120,rotation:0}})
  }
  function addElement(kind:DesignElement['kind'],content:string,settings:Partial<DesignElement>={}){
    if(project.value.elements.length>=500){notice('This poster has reached the 500 element limit.');return}
    const el=createElement(kind,content,settings)
    edit(p=>{p.elements.push(el);p.order.push(el.id)});select(el.id)
  }
  function remove(){
    const ids=new Set(selection.value.filter(l=>!l.locked).map(l=>l.id))
    edit(p=>{
      const remaining=p.members.filter(m=>!ids.has(m.id))
      if(!remaining.length&&p.members.length){ids.delete(p.members[0]!.id);notice('A poster needs at least one member.')}
      p.members=p.members.filter(l=>!ids.has(l.id));p.elements=p.elements.filter(l=>!ids.has(l.id));p.order=p.order.filter(id=>!ids.has(id))
    })
    selected.value=selected.value.filter(id=>!ids.has(id))
  }
  function duplicate(){
    const result:string[]=[]
    edit(p=>{
      for(const layer of selection.value){
        const box=rect(layer.id)
        const id=uid()
        if('jersey' in layer){
          if(p.members.length>=LIMIT){notice('Member limit reached (30).');continue}
          p.members.push({...clone(layer),id,group:undefined,locked:false,box:box?{...box,x:box.x+20,y:box.y+20}:undefined})
        } else {
          if(p.elements.length>=500){notice('Element limit reached.');continue}
          p.elements.push({...clone(layer),id,group:undefined,locked:false,box:{...box!,x:box!.x+20,y:box!.y+20}})
        }
        p.order.push(id);result.push(id)
      }
    })
    if(result.length) selected.value=result
  }
  async function open(data:Project){
    if(data.id!==project.value.id) await save()
    editing=undefined
    project.value=clone(data);past.value=[];future.value=[];selected.value=[]
    await save();await updateAssets()
  }
  async function removeProject(id:string){
    if(id===project.value.id){
      const next=projects.value.find(p=>p.id!==id)?.data??newProject()
      await open(next)
    }
    await db.projects.delete(id);await refreshProjects()
  }
  async function copyProject(data:Project){
    await open({...clone(data),id:uid(),name:data.name+' copy',updated:Date.now()})
  }
  function reorder(id:string,target:string,list:'layers'|'members'){
    if(id===target)return
    edit(p=>{
      if(list==='layers'){
        const from=p.order.indexOf(id), to=p.order.indexOf(target)
        if(from<0||to<0)return
        p.order.splice(from,1);p.order.splice(to,0,id)
      }else{
        const from=p.members.findIndex(m=>m.id===id), to=p.members.findIndex(m=>m.id===target)
        if(from<0||to<0)return
        const [member]=p.members.splice(from,1);p.members.splice(to,0,member!)
      }
    })
  }
  function order(direction:string){
    edit(p=>{
      const keys=p.order.filter(id=>selected.value.includes(id))
      if(direction==='front'||direction==='back'){
        const remaining=p.order.filter(id=>!keys.includes(id))
        p.order=direction==='front'?[...remaining,...keys]:[...keys,...remaining];return
      }
      const forward=direction==='forward'
      for(const id of forward?[...keys].reverse():keys){
        const i=p.order.indexOf(id), j=i+(forward?1:-1)
        if(j>=0&&j<p.order.length&&!keys.includes(p.order[j]!)) [p.order[i],p.order[j]]=[p.order[j]!,p.order[i]!]
      }
    })
  }
  function arrange(direction:string){
    const chosen=selection.value.filter(l=>!l.locked).map(l=>({id:l.id,box:rect(l.id)!}))
    if(chosen.length<2)return
    edit(p=>{
      const minX=Math.min(...chosen.map(l=>l.box.x)), minY=Math.min(...chosen.map(l=>l.box.y))
      const maxX=Math.max(...chosen.map(l=>l.box.x+l.box.w)),maxY=Math.max(...chosen.map(l=>l.box.y+l.box.h))
      const horizontal=direction==='Horizontal'
      if(direction==='Horizontal'||direction==='Vertical') chosen.sort((a,b)=>horizontal?a.box.x-b.box.x:a.box.y-b.box.y)
      const gap=(horizontal?maxX-minX-chosen.reduce((sum,l)=>sum+l.box.w,0):maxY-minY-chosen.reduce((sum,l)=>sum+l.box.h,0))/(chosen.length-1)
      let next=horizontal?minX:minY
      for(const {id,box} of chosen){
        const b={...box}
        if(direction==='Left')b.x=minX
        if(direction==='Right')b.x=maxX-b.w
        if(direction==='Center')b.x=(minX+maxX-b.w)/2
        if(direction==='Top')b.y=minY
        if(direction==='Bottom')b.y=maxY-b.h
        if(direction==='Middle')b.y=(minY+maxY-b.h)/2
        if(direction==='Horizontal'){b.x=next;next+=b.w+gap}
        if(direction==='Vertical'){b.y=next;next+=b.h+gap}
        place(p,id,b)
      }
    })
  }
  return {project,projects,selected,past,future,assets,uploads,ready,status,message,boxes,layers,selection,init,save,notice,checkpoint,edit,undo,redo,select,rect,place,upload,addBlank,addElement,addGraphic,remove,duplicate,open,removeProject,copyProject,reorder,order,arrange}
})
