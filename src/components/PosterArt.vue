<script setup lang="ts">
import { computed } from 'vue'
import CreativeArtwork from './CreativeArtwork.vue'
import { artHeight, elementBox, memberBoxes, templateFor } from '../studio/layout'
import { fitPhoto, frameDash, framePath, memberDisplayName, photoFilter, photoTransform, posterFontFamily, rotateBox, textLines as lines, textTypography, vectors } from '../studio/art'
import { creativeCollectionStart } from '../studio/templates'
import type { DesignElement, Frame, Member, Project, Rect } from '../studio/model'

const props=defineProps<{project:Project;prefix:string;assets?:Record<string,string>;hideEmpty?:boolean;transparent?:boolean;thumbnail?:boolean;interactive?:boolean;editingId?:string}>()
const p=computed(()=>props.project)
const h=computed(()=>artHeight(p.value))
const t=computed(()=>templateFor(p.value))
const boxes=computed(()=>memberBoxes(p.value))
const layers=computed(()=>{
  const {members,elements,order,frame}=p.value
  const map=new Map<string,{member:Member;box:Rect;frame:Frame}|{element:DesignElement;box:Rect;type:ReturnType<typeof textTypography>}>([
    ...members.map(m=>[m.id,{member:m, box:boxes.value[m.id]!, frame:{...frame,...m.frame}}] as const),
    ...elements.map(e=>{
      const box=elementBox(p.value,e.role,e.box)
      return [e.id,{element:e,box,type:textTypography(e,box,t.value.header)}] as const
    }),
  ])
  return order.flatMap(id=>{ const layer=map.get(id);return layer?[layer]:[] })
})
const gradient=computed(()=>{
  const b=p.value.background, a=b.angle*Math.PI/180
  return {x1:(50-50*Math.cos(a))+'%',y1:(50-50*Math.sin(a))+'%',x2:(50+50*Math.cos(a))+'%',y2:(50+50*Math.sin(a))+'%'}
})
const stops=computed(()=>p.value.background.stops.length ? [...p.value.background.stops].sort((a,b)=>a.offset-b.offset) : [
  {color:p.value.palette.secondary,offset:0,opacity:100},{color:p.value.palette.background,offset:100,opacity:100},
])
const motif=computed(()=>p.value.background.type)
const asset=(id?:string)=>id?props.assets?.[id]:undefined
const ref=(name:string)=>'url(#'+props.prefix+'-'+name+')'
const id=(name:string)=>props.prefix+'-'+name
const ink=(e:DesignElement)=>e.color || (e.role==='subtitle' || e.role==='badge' ? p.value.palette.accent : p.value.palette.text)
const specks=Array.from({length:76},(_,j)=>({x:(j*137.92+53)%1000,y:(j*311.78+28)%1250,r:.7+j%4*.48,opacity:.12+j%5*.08}))
</script>

<template>
  <svg xmlns="http://www.w3.org/2000/svg" class="poster-art" style="font-synthesis:none" :viewBox="`0 0 1000 ${h}`" role="img" :aria-hidden="thumbnail || undefined" :aria-label="`${t.name} football poster`">
    <defs>
      <linearGradient :id="id('base')" v-bind="gradient"><stop v-for="(s,i) in stops" :key="i" :offset="s.offset+'%'" :stop-color="s.color" :stop-opacity="(s.opacity??100)/100"/></linearGradient>
      <radialGradient :id="id('radial')" :cx="50+p.background.x+'%'" :cy="42+p.background.y+'%'" :r="p.background.zoom*.72+'%'"><stop v-for="(s,i) in stops" :key="i" :offset="s.offset+'%'" :stop-color="s.color" :stop-opacity="(s.opacity??100)/100"/></radialGradient>
      <radialGradient :id="id('halo')" cx="50%" cy="30%" r="65%"><stop :stop-color="p.palette.accent" stop-opacity=".34"/><stop offset="1" :stop-color="p.palette.accent" stop-opacity="0"/></radialGradient>
      <radialGradient :id="id('vignette')" cx="50%" cy="47%" r="68%"><stop offset=".25" stop-opacity="0"/><stop offset="1" :stop-color="p.palette.shadow"/></radialGradient>
      <linearGradient :id="id('gold')" x1="0" x2="0.4" y1="0" y2="1"><stop :stop-color="p.palette.text"/><stop offset=".34" :stop-color="p.palette.accent"/><stop offset=".65" :stop-color="p.palette.text"/><stop offset="1" :stop-color="p.palette.accent"/></linearGradient>
      <linearGradient :id="id('metal')" x1="0" x2="1" y1="0" y2="1"><stop :stop-color="p.palette.accent" stop-opacity="0"/><stop offset=".45" :stop-color="p.palette.accent" stop-opacity=".65"/><stop offset="1" :stop-color="p.palette.accent" stop-opacity="0"/></linearGradient>
      <pattern :id="id('grain')" width="39" height="39" patternUnits="userSpaceOnUse"><path d="M0 1h1m4 6h1m17 8h1m-17 8h1m26 7h1m-9 -24h1m-8 28h1m-18 -4h1m5 -15h1m22 11h1" :stroke="p.palette.accent" stroke-width="1" opacity=".32"/></pattern>
      <pattern :id="id('hatch')" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(39)"><path d="M0 0v9" :stroke="p.palette.border" stroke-width="1" opacity=".2"/></pattern>
    </defs>
    <g v-if="!transparent && motif!=='Transparent'" :opacity="p.background.opacity/100" :style="{filter:photoFilter(p.background)}">
      <rect width="1000" :height="h" :fill="motif==='Solid'||motif==='Minimal'||motif==='Paper'?p.palette.background:motif==='Linear gradient'?ref('base'):ref('radial')"/>
      <image v-if="motif==='Image' && asset(p.background.asset)" :data-asset="p.background.asset" :href="asset(p.background.asset)" width="1000" :height="h" :preserveAspectRatio="fitPhoto(p.background)" :transform="photoTransform(p.background,1000,h)"/>
      <g v-if="motif==='Metallic'" :opacity="p.background.texture/65">
        <path :d="`M0 0H520L0 ${h*.41}ZM1000 0H820L1000 ${h*.16}ZM1000 ${h*.51}V${h}H455ZM0 ${h*.77}V${h}H240Z`" :fill="ref('hatch')"/>
        <path :d="`M-80 ${h*.49} 517 -30M-90 ${h*.44} 450 -30M-30 ${h*.26} 345 -25M1000 ${h*.54} 440 ${h+40}M1030 ${h*.58} 510 ${h+40}M1000 ${h*.75} 690 ${h+40}`" :stroke="ref('metal')" fill="none" stroke-width="2"/>
        <path :d="`M0 ${h*.61} 1000 ${h*.15}V${h*.29}L0 ${h*.75}ZM0 ${h*.82} 1000 ${h*.51}V${h*.55}L0 ${h*.86}Z`" :fill="ref('metal')" opacity=".13"/>
        <circle v-for="s in specks" :key="s.x" :cx="s.x" :cy="s.y*h/1250" :r="s.r" :fill="p.palette.primary" :opacity="s.opacity"/>
      </g>
      <g v-if="motif==='Pitch'" :stroke="p.palette.accent" fill="none" :opacity="p.background.texture/160" stroke-width="3">
        <rect x="31" :y="h*.286" width="938" :height="h*.646" rx="14"/>
        <path :d="`M31 ${h*.609}H969 M350 ${h*.286}v${h*.087}h300v-${h*.087} M350 ${h*.932}v-${h*.087}h300v${h*.087}`"/>
        <circle cx="500" :cy="h*.609" :r="Math.min(h*.12,133)"/>
      </g>
      <g v-if="motif==='Stadium'||motif==='Smoke'" :opacity="p.background.texture/100">
        <ellipse v-for="j in 7" :key="j" :cx="j%2?20:980" :cy="h*(.16+j*.1)" :rx="390+j*19" :ry="h*.13" :fill="ref('halo')"/>
        <g v-if="motif==='Stadium'" :fill="p.palette.accent">
          <circle v-for="j in 22" :key="j" :cx="j<12 ? 24+j*20 : 526+j*20" :cy="h*(.31-Math.abs(j-11)*.005)" r="4.4"/>
          <path :d="`M0 ${h*.37}Q500 ${h*.61} 1000 ${h*.37}v40Q500 ${h*.67} 0 ${h*.41}Z`" opacity=".12"/>
        </g>
      </g>
      <g v-if="motif==='Abstract'||motif==='Geometric'" :opacity="p.background.texture/95">
        <path :d="`M-90 ${h*.80} 330 ${h*.04} 475 ${h*.04} 0 ${h*.98}Z M680 ${h} 1000 ${h*.3} 1080 ${h*.55} 815 ${h}Z`" :fill="ref('metal')"/>
        <path v-for="j in 7" :key="j" :d="`M${-150+j*32} ${h} ${480+j*64} 0`" :stroke="p.palette.accent" stroke-width="1" opacity=".42"/>
        <path v-if="motif==='Geometric'" :d="`M500 ${h*.17} 920 ${h*.52} 500 ${h*.92} 80 ${h*.52}Z`" fill="none" :stroke="p.palette.accent" opacity=".55" stroke-width="3"/>
      </g>
      <rect v-if="motif==='Paper'||motif==='Metallic'" width="1000" :height="h" :fill="ref('grain')" :opacity="p.background.texture/60"/>
      <CreativeArtwork v-if="t.collection>=creativeCollectionStart" :template="t" :palette="p.palette" :height="h" :prefix="prefix" :intensity="p.background.texture"/>
      <rect v-if="p.background.spotlight||p.background.glow" width="1000" :height="h" :fill="ref('halo')" :opacity="(p.background.spotlight+p.background.glow)/150"/>
      <rect width="1000" :height="h" :fill="ref('vignette')" :opacity="p.background.vignette/100"/>
      <rect v-if="p.background.overlayOpacity" width="1000" :height="h" :fill="p.background.overlay" :opacity="p.background.overlayOpacity/100"/>
    </g>
    <g pointer-events="none" fill="none" :stroke="p.palette.accent">
      <rect v-if="t.index<5||t.collection===5" x="25" y="25" width="950" :height="h-50" stroke-width="1" opacity=".42"/>
      <path v-if="t.index<5" :stroke="p.palette.primary" :d="`M25 85V25h64 M911 25h64v60 M25 ${h-85}v60h64 M911 ${h-25}h64v-60`" stroke-width="3" opacity=".82"/>
      <path v-if="t.index===0" :d="`M301 ${h*.279}h75 M624 ${h*.279}h75 M160 ${h*.954}h220 M620 ${h*.954}h220`" stroke-width="1" opacity=".52"/>
      <path v-else-if="t.collection===3||t.collection===5" :d="`M55 ${h*.286}H945 M55 ${h*.936}H945`" opacity=".55"/>
      <path v-if="t.layout==='rail'||t.layout==='column'" :d="`M94 ${h*.34}v${h*.56}m32 -${h*.56}v${h*.56}`" opacity=".55" stroke-width="2"/>
    </g>
    <g v-if="t.collection>=6&&t.collection<creativeCollectionStart" pointer-events="none" :stroke="p.palette.accent" fill="none" opacity=".57">
      <template v-if="t.collection===6">
        <path :d="`M32 ${h*.29}H968 M32 ${h*.923}H968 M52 ${h*.306}h68 M880 ${h*.306}h68`" stroke-width="2"/>
        <path :d="`M40 40H145 M855 40H960 M40 ${h-40}H145 M855 ${h-40}H960`" stroke-width="4"/>
      </template>
      <template v-else-if="t.collection===7">
        <path :d="`M32 125V32h94 M874 32h94v93 M32 ${h-125}v93h94 M874 ${h-32}h94v-93`" stroke-width="3"/>
        <path :d="`M183 ${h*.31}h634 M183 ${h*.927}h634`" stroke-width="2" stroke-dasharray="3 10"/>
      </template>
      <template v-else-if="t.collection===8">
        <path :d="`M30 ${h*.315}H970 M30 ${h*.925}H970 M54 ${h*.934}h274 M672 ${h*.934}h274`" stroke-width="2"/>
        <circle cx="944" :cy="h*.084" r="21"/><path :d="`M932 ${h*.084}h24 M944 ${h*.084-12}v24`"/>
      </template>
      <template v-else>
        <path :d="`M22 ${h*.314}H971 M29 ${h*.928}H978 M25 ${h*.333}v${h*.578} M975 ${h*.333}v${h*.578}`" stroke-width="2" stroke-dasharray="18 7 3 7"/>
        <path :d="`M27 26h104l-25 15H27Z M973 ${h-26}H869l25-15h79Z`" :fill="p.palette.primary"/>
      </template>
      <path v-if="t.layout==='bracket'||t.layout==='duel'" :d="`M500 ${h*.322}V${h*.912}`" stroke-width="2" stroke-dasharray="5 9"/>
    </g>
    <template v-for="layer in layers" :key="'member' in layer?layer.member.id:layer.element.id">
      <g v-if="'member' in layer && !layer.member.hidden && (!(hideEmpty??p.hideEmpty)||layer.member.asset)" :transform="rotateBox({...layer.box,rotation:layer.box.rotation+layer.frame.rotation})" :data-layer="layer.member.id">
        <defs>
          <clipPath :id="id(layer.member.id+'-clip')"><path :d="framePath(layer.box.w,layer.box.h,layer.frame.shape,layer.frame.radius)"/></clipPath>
          <linearGradient :id="id(layer.member.id+'-border')"><stop :stop-color="layer.frame.border"/><stop offset="1" :stop-color="layer.frame.borderTo||p.palette.text"/></linearGradient>
        </defs>
        <path :d="framePath(layer.box.w,layer.box.h,layer.frame.shape,layer.frame.radius)"
          :fill="layer.frame.shape==='Frameless'?'transparent':layer.frame.fill" :fill-opacity="layer.frame.opacity/100"
          :style="{filter:`${layer.frame.shadowBlur?`drop-shadow(${layer.frame.shadowX}px ${layer.frame.shadowY}px ${layer.frame.shadowBlur}px ${layer.frame.shadow})`:''} ${layer.frame.glowSize?`drop-shadow(0 0 ${layer.frame.glowSize}px ${layer.frame.glow})`:''}`}"/>
        <g :clip-path="ref(layer.member.id+'-clip')">
          <image v-if="asset(layer.member.asset)" :data-asset="layer.member.asset" :href="asset(layer.member.asset)" :width="layer.box.w" :height="layer.box.h" :preserveAspectRatio="fitPhoto(layer.member.photo)"
            :transform="photoTransform(layer.member.photo,layer.box.w,layer.box.h)" :opacity="layer.member.photo.opacity/100" :style="{filter:photoFilter(layer.member.photo)}"/>
          <g v-else :transform="`translate(${layer.box.w/2},${layer.box.h*.42}) scale(${Math.min(layer.box.w,layer.box.h)/160})`" :fill="p.palette.accent" opacity=".28">
            <path d="M-27 30v-7q0-16 18-19l9 7 9-7q18 3 18 19v7Z"/><circle cy="-13" r="14"/>
          </g>
          <path v-if="layer.frame.inner" :d="framePath(layer.box.w,layer.box.h,layer.frame.shape,layer.frame.radius)" fill="none" :stroke="layer.frame.shadow" :stroke-width="layer.frame.inner*2" :style="{filter:`blur(${layer.frame.inner/1.8}px)`}"/>
        </g>
        <path v-if="layer.frame.shape!=='Frameless' && layer.frame.borderStyle!=='None'" :d="framePath(layer.box.w,layer.box.h,layer.frame.shape,layer.frame.radius)" fill="none"
          :stroke="layer.frame.borderStyle==='Gradient'?ref(layer.member.id+'-border'):layer.frame.border" :stroke-width="layer.member.featured?Math.max(3,layer.frame.thickness):layer.frame.thickness" :stroke-dasharray="frameDash(layer.frame)" :stroke-linecap="layer.frame.borderStyle==='Dotted'?'round':undefined" :opacity="layer.member.featured?1:.65"/>
        <g v-if="layer.member.info" :font-family="posterFontFamily('Barlow Condensed',layer.member.name+layer.member.position+layer.member.jersey)" font-weight="700" text-anchor="middle">
          <rect v-if="layer.member.asset" :x="layer.box.w*.1" :y="layer.box.h*.74" :width="layer.box.w*.8" :height="layer.box.h*.22" rx="3" :fill="p.palette.shadow" opacity=".66"/>
          <text :x="layer.box.w/2" :y="layer.box.h*.865" :font-size="Math.min(22,layer.box.h*.16,layer.box.w*.116)" :fill="p.palette.text" opacity=".87">{{layer.member.featured?'★ ':''}}{{layer.member.jersey}}{{layer.member.name ? '  /  '+memberDisplayName(layer.member.name):''}}</text>
          <text v-if="layer.member.position" :x="layer.box.w/2" :y="layer.box.h*.96" :font-size="Math.min(17,layer.box.h*.10)" :fill="p.palette.accent">{{layer.member.position}}</text>
        </g>
      </g>
      <g v-else-if="'element' in layer && !layer.element.hidden" :transform="rotateBox(layer.box)" :opacity="layer.element.opacity/100" :data-layer="layer.element.id"
        :data-text-layer="interactive&&layer.element.kind==='text'?layer.element.id:undefined"
        :data-inline-editing="editingId===layer.element.id?true:undefined">
        <defs><linearGradient :id="id(layer.element.id+'-ink')"><stop :stop-color="ink(layer.element)"/><stop offset="1" :stop-color="layer.element.colorTo"/></linearGradient></defs>
        <g v-if="layer.element.kind==='graphic'">
          <image v-if="asset(layer.element.asset)" :data-asset="layer.element.asset" :href="asset(layer.element.asset)" :width="layer.box.w" :height="layer.box.h" preserveAspectRatio="xMidYMid meet"/>
          <g v-else :transform="`scale(${layer.box.w/100} ${layer.box.h/100})`" :fill="layer.element.colorTo ? ref(layer.element.id+'-ink') : ink(layer.element)">
            <path :d="vectors[layer.element.content]||vectors.Shield" fill-rule="evenodd"/>
            <path v-if="layer.element.role==='badge' && layer.element.content==='Shield'" :d="vectors.Football" transform="translate(27 26) scale(.46)"/>
          </g>
        </g>
        <rect v-if="interactive&&layer.element.kind==='text'" :width="layer.box.w" :height="layer.box.h" fill="transparent"/>
        <text v-if="layer.element.kind==='text'" :x="layer.type.align==='left'?0:layer.type.align==='right'?layer.box.w:layer.box.w/2"
          :y="layer.type.baseline" :font-family="layer.type.family"
          :font-size="layer.type.size" :font-weight="layer.type.weight"
          :font-style="layer.type.style" :text-anchor="layer.type.align==='left'?'start':layer.type.align==='right'?'end':'middle'"
          :letter-spacing="layer.type.tracking"
          :fill="layer.element.colorTo?ref(layer.element.id+'-ink'):layer.element.role==='title'&&t.index===0&&!layer.element.color?ref('gold'):ink(layer.element)"
          :stroke="layer.element.strokeWidth?layer.element.stroke:undefined" :stroke-width="layer.element.strokeWidth || undefined" paint-order="stroke"
          :style="{filter:`${layer.element.shadowBlur?`drop-shadow(0 3px ${layer.element.shadowBlur}px ${layer.element.shadow})`:''} ${layer.element.glowSize?`drop-shadow(0 0 ${layer.element.glowSize}px ${layer.element.glow})`:''}`}">
          <tspan v-for="(line,index) in lines(layer.element)" :key="index" :x="layer.type.align==='left'?0:layer.type.align==='right'?layer.box.w:layer.box.w/2"
           :dy="index?layer.type.lineHeight:0">{{line}}</tspan>
        </text>
      </g>
    </template>
  </svg>
</template>
