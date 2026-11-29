import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createPinia, setActivePinia } from 'pinia'
import { collectionNames, defaultTemplateCopy, templates } from '../src/studio/templates.ts'
import { artHeight, memberBoxes } from '../src/studio/layout.ts'
import { addMembers, applyTemplate, captureDesign, createElement, createMember, LIMIT, localizeSavedDefault, newProject } from '../src/studio/model.ts'
import { parsePackage, serializePackage } from '../src/studio/storage.ts'
import { useStudio } from '../src/studio/store.ts'

test('80 templates contain 12 blank slots and sixteen complete collections',()=>{
  assert.equal(templates.length,80)
  assert.equal(new Set(templates.map(t=>t.id)).size,80)
  assert.ok(new Set(templates.map(t=>t.layout)).size>=12)
  for(let i=0;i<collectionNames.length;i++)assert.equal(templates.filter(t=>t.collection===i).length,5)
  for(const template of templates) {
    const p=newProject(template)
    assert.equal(p.members.length,12)
    assert.ok(p.members.every(m=>!m.asset))
  }
})

test('all templates fit 1–30 members in portrait, square and landscape without overlaps',()=>{
  for(const t of templates){
    for(const [width,height] of [[1080,1350],[1080,1080],[1920,1080],[1640,624]] as const){
      const p=newProject(t);p.width=width;p.height=height
      for(let count=1;count<=30;count++){
        p.members=Array.from({length:count},(_,i)=>createMember(i))
        const boxes=Object.values(memberBoxes(p))
        assert.equal(boxes.length,count,t.name)
        for(const b of boxes)assert.ok(b.x>=0&&b.y>=0&&b.w>0&&b.h>0&&b.x+b.w<=1000.01&&b.y+b.h<=artHeight(p)+.01,t.name)
        for(let a=0;a<boxes.length;a++)for(let b=a+1;b<boxes.length;b++){
          const x=boxes[a]!,y=boxes[b]!
          assert.ok(x.x+x.w<=y.x+.001||y.x+y.w<=x.x+.001||x.y+x.h<=y.y+.001||y.y+y.h<=x.y+.001,t.name)
        }
      }
    }
  }
})

test('bulk uploads fill empty slots then stop at the limit',()=>{
  const p=newProject()
  p.members[3]!.locked=true
  p.members[0]!.asset='original'
  assert.equal(addMembers(p,Array.from({length:40},(_,i)=>String(i))),28)
  assert.equal(p.members.length,LIMIT)
  assert.equal(p.members[0]!.asset,'original')
  assert.equal(p.members[3]!.asset,undefined)
  assert.equal(addMembers(p,['extra']),0)
  assert.equal(p.order.length,LIMIT+p.elements.length)
})

test('templates seed a roster once and isolate subsequent changes',()=>{
  const p=newProject()
  const original=templates[0]!, alternate=templates[9]!
  const first=p.members[0]!
  const clubPhoto='a'.repeat(64)
  first.name='Ada';first.asset=clubPhoto;first.jersey='64'
  const box={x:44,y:140,w:120,h:90,rotation:15}
  first.box=box;p.layout.mode='Free Layout'
  p.width=1600
  p.palette.accent='#ff2233'
  p.elements.find(e=>e.role==='title')!.content='Home match'
  const clubLogo=createElement('graphic','Image',{asset:'b'.repeat(64)})
  p.elements.push(clubLogo);p.order.push(clubLogo.id)
  applyTemplate(p,alternate)
  assert.notEqual(p.members[0],first)
  assert.equal(p.members[0]!.asset,clubPhoto)
  assert.equal(p.members[0]!.jersey,'64')
  assert.equal(p.members[0]!.box,undefined)
  assert.equal(p.layout.mode,'Smart Auto')
  assert.equal(p.width,1080)
  assert.equal(p.palette.accent,alternate.palette.accent)
  assert.equal(p.elements.find(e=>e.role==='title')?.content,alternate.title)
  assert.equal(p.elements.some(e=>e.id===clubLogo.id),false)
  p.members[0]!.name='Alex'
  p.elements.find(e=>e.role==='title')!.content='Away match'
  const backup=parsePackage(serializePackage(p,[clubPhoto,clubLogo.asset!].map(id=>({id,name:'asset.png',data:'data:image/png;base64,AA=='}))))
  assert.ok(backup.project.drafts?.[original.id])
  assert.throws(()=>parsePackage(serializePackage(p,[{id:clubPhoto,name:'one.png',data:'data:image/png;base64,AA=='}])),/missing or invalid images/)
  applyTemplate(p,original)
  assert.equal(p.members[0]!.name,'Ada')
  assert.deepEqual(memberBoxes(p)[first.id],box)
  assert.equal(p.width,1600)
  assert.equal(p.palette.accent,'#ff2233')
  assert.equal(p.elements.find(e=>e.role==='title')?.content,'Home match')
  applyTemplate(p,original)
  assert.equal(p.elements.find(e=>e.role==='title')?.content,'Home match')
  applyTemplate(p,alternate)
  assert.equal(p.members[0]!.name,'Alex')
  assert.equal(p.elements.find(e=>e.role==='title')?.content,'Away match')
})

test('saved variants of the same template have independent drafts',()=>{
  const p=newProject()
  const t=templates[0]!, custom={key:'custom-club',design:captureDesign(p)}
  applyTemplate(p,t,custom)
  p.elements.find(e=>e.role==='title')!.content='Variant'
  applyTemplate(p,t)
  assert.equal(p.elements.find(e=>e.role==='title')?.content,t.title)
  applyTemplate(p,t,custom)
  assert.equal(p.elements.find(e=>e.role==='title')?.content,'Variant')
})

test('undo and redo restore edit state and preserve image references',()=>{
  setActivePinia(createPinia())
  const store=useStudio()
  const member=store.project.members[0]!
  store.edit(()=>{member.name='Rory';member.asset='unchanged-asset-id'})
  store.addBlank()
  const next=store.project.members.at(-1)!.id
  store.undo()
  assert.equal(store.project.members.length,12)
  assert.equal(store.project.members[0]!.name,'Rory')
  assert.equal(store.project.members[0]!.asset,'unchanged-asset-id')
  store.undo()
  assert.equal(store.project.members[0]!.name,'')
  store.redo();store.redo()
  assert.equal(store.project.members.at(-1)!.id,next)
})

test('editable backup round trips and rejects incomplete or unsupported data',()=>{
  const p=newProject()
  const id='b'.repeat(64)
  p.members[0]!.asset=id
  const asset={id,name:'photo.png',data:'data:image/png;base64,AA=='}
  assert.deepEqual(parsePackage(serializePackage(p,[asset])).project,JSON.parse(JSON.stringify(p)))
  assert.throws(()=>parsePackage(serializePackage(p,[])),/missing or invalid images/)
  assert.throws(()=>parsePackage('{"format":"football-poster-studio","version":2}'),/supported Studio backup/)
  p.order=[...p.order,p.order[0]!]
  assert.throws(()=>parsePackage(serializePackage(p,[asset])),/invalid layers/)
})


test('default artwork localizes stock layers while preserving edited content and other templates',()=>{
  const p=newProject()
  const get=(role:string)=>p.elements.find(el=>el.role===role)!
  for(const [role,text] of Object.entries(defaultTemplateCopy))assert.equal(get(role).content,text)
  get('team').content='My Club'
  get('title').content='MATCHDAY';get('title').font='Barlow Condensed'
  get('subtitle').content='OFFICIAL SQUAD  /  2026';get('subtitle').font='Inter'
  get('footer').content='THE BEAUTIFUL GAME'
  const another=newProject(templates[1]!)
  const originalSubtitle=another.elements.find(el=>el.role==='subtitle')!.content
  p.drafts={[another.template]:captureDesign(another)}
  localizeSavedDefault(p)
  assert.equal(get('team').content,'My Club')
  assert.equal(get('title').content,defaultTemplateCopy.title)
  assert.equal(get('title').font,'Koulen')
  assert.equal(get('subtitle').content,defaultTemplateCopy.subtitle)
  assert.equal(get('subtitle').font,'Inter')
  assert.equal(get('footer').content,defaultTemplateCopy.footer)
  assert.equal(p.drafts[another.template]!.elements.find(el=>el.role==='subtitle')!.content,originalSubtitle)
})
