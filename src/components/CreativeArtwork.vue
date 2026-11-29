<script setup lang="ts">
import { computed } from 'vue'
import type { Palette, PosterTemplate } from '../studio/templates'

const props=defineProps<{template:PosterTemplate;palette:Palette;height:number;prefix:string;intensity:number}>()
const layout=computed(()=>props.template.layout)
const filigree=computed(()=>props.prefix+'-creative-fill')
const texture=computed(()=>props.prefix+'-creative-dots')
const index=computed(()=>props.template.index%5)
</script>

<template>
  <svg x="0" y="0" width="1000" :height="height" viewBox="0 0 1000 1250" preserveAspectRatio="none"
    :data-creative-artwork="template.id" pointer-events="none" :opacity=".45+intensity*.005">
    <defs>
      <linearGradient :id="filigree" x2="1" y2="1">
        <stop :stop-color="palette.accent" stop-opacity=".28"/>
        <stop offset="1" :stop-color="palette.primary" stop-opacity="0"/>
      </linearGradient>
      <pattern :id="texture" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
        <circle cx="3" cy="3" :fill="palette.accent" r="1.3"/>
      </pattern>
    </defs>

    <g v-if="template.collection===10" fill="none" :stroke="palette.accent">
      <template v-if="layout==='temple'||layout==='ribbon'">
        <path v-for="n in 3" :key="n"
          :d="`M${46+n*12} 374H${216-n*12}V${326-n*15}H${323-n*17}V${277-n*17}H${428-n*17}L500 ${152-n*14} ${572+n*17} ${277-n*17}H${677+n*17}V${326-n*15}H${784+n*12}V374H${954-n*12}`"
          opacity=".44" stroke-width="1.7"/>
        <path d="M36 63 63 36h874l27 27v1124l-27 27H63l-27-27Z" opacity=".72" stroke-width="2"/>
      </template>
      <template v-else-if="layout==='wave'">
        <path v-for="n in 7" :key="n"
          :d="`M-20 ${740+n*26}Q285 ${372+n*26} 514 ${648+n*26}T1020 ${535+n*26}`" stroke-width="1.8" opacity=".35"/>
      </template>
      <template v-else>
        <path d="M38 35h924v1180H38Z" stroke-width="2" opacity=".58"/>
        <path d="M63 74l20-20 20 20-20 20ZM897 1176l20-20 20 20-20 20Z" :fill="palette.primary" stroke="none"/>
      </template>
      <path d="M140 1172h232m256 0h232" stroke-width="2"/>
    </g>

    <g v-else-if="template.collection===11" fill="none" :stroke="palette.accent">
      <path d="M40 363h920M40 1119h920" stroke-width="2" opacity=".72"/>
      <template v-if="layout==='ticket'">
        <rect x="27" y="27" width="946" height="1196" rx="30" stroke-width="2.5" opacity=".7"/>
        <path d="M179 373v755M40 1129h920" stroke-width="3" stroke-dasharray="6 11"/>
        <path v-for="n in 12" :key="n" :d="`M${74+n*6} 858v${48+n%3*10}`" :stroke-width="n%3+1"/>
      </template>
      <template v-else>
        <path d="M78 340v-59h72m772 59v-59h-72M78 1138v24h72m772-24v24h-72" stroke-width="3"/>
        <path d="M12 844 336 430h64L74 844ZM956 1068 1000 985v213h-96Z" :fill="`url(#${filigree})`" stroke="none"/>
        <path v-if="layout==='bracket'" d="M87 437h22v180H87m826-180h-22v180h22M500 408v722" stroke-dasharray="5 10" stroke-width="2.5"/>
        <path v-if="layout==='duo-feature'" d="M500 418v191m-23-24 23 24 23-24" stroke-width="3"/>
      </template>
    </g>

    <g v-else-if="template.collection===12" :stroke="palette.accent" fill="none">
      <ellipse :cx="layout==='feature-right'?720:layout==='feature-left'?235:500" cy="724" rx="422" ry="413"
        :fill="`url(#${filigree})`" stroke="none"/>
      <path d="M26 417h67M26 417v75m948 460v75h-67" stroke-width="4"/>
      <path v-for="n in 5" :key="n" :d="`M${19+n*29} 1104 965 ${354+n*17}`" opacity=".24" stroke-width="1.8"/>
      <path v-if="layout==='filmstrip'" :d="`M95 416H905M95 1123H905`" stroke-width="9" stroke-dasharray="12 21"/>
      <path v-else d="M415 1167h70m30 0h70" stroke-width="2" stroke-dasharray="8 4"/>
    </g>

    <g v-else-if="template.collection===13" :stroke="palette.accent" fill="none">
      <path d="M29 390h942v70H29Z" :fill="palette.accent" fill-opacity=".16" stroke-width="1.5"/>
      <path d="M29 425h68m806 0h68M29 1132h942M29 1140h942" stroke-width="2"/>
      <circle cx="65" cy="425" r="8" :fill="palette.primary" stroke="none"/>
      <path d="M115 425h111m560 0h111" stroke-width="2" stroke-dasharray="4 8"/>
      <path v-for="n in 5" :key="n" :d="`M${54+n*185} 411v630`" stroke-width="1" opacity=".34"/>
      <rect v-if="layout==='dashboard'" x="43" y="419" width="914" height="700" rx="16" opacity=".5"/>
      <path v-if="layout==='filmstrip'" d="M30 447h8v631h-8m940-631h-8v631h8" stroke-width="4" stroke-dasharray="9 12"/>
    </g>

    <g v-else-if="template.collection===14" :stroke="palette.accent" fill="none">
      <rect x="32" y="31" width="936" height="1188" stroke-width="2"/>
      <path d="M54 52h892v1146H54Z M54 383h892M54 398h892M54 1134h892" stroke-width="1.4" opacity=".7"/>
      <rect :x="index%2?645:55" y="420" width="300" height="703" :fill="`url(#${texture})`" opacity=".39" stroke="none"/>
      <path v-if="layout==='newsprint'" d="M500 407v716M86 1180h318m192 0h318" stroke-width="1.5"/>
      <path v-else d="M54 1138h892" stroke-width="2.4" stroke-dasharray="7 5"/>
    </g>

    <g v-else fill="none" :stroke="palette.accent">
      <template v-if="layout==='orbit'">
        <ellipse cx="500" cy="771" rx="426" ry="343" stroke-width="2" stroke-dasharray="12 11" opacity=".68"/>
        <ellipse cx="500" cy="771" rx="361" ry="287" stroke-width="1.5" opacity=".46"/>
        <circle cx="887" cy="629" r="9" :fill="palette.primary" stroke="none"/>
        <circle cx="113" cy="906" r="6" :fill="palette.primary" stroke="none"/>
      </template>
      <template v-else>
        <path v-for="n in 10" :key="n" :d="`M${-110+n*24} 1190 841 ${398+n*29}H1000`" opacity=".26" stroke-width="2"/>
        <path d="M30 458v-60l31-30h178m731 720v60l-31 30H761" stroke-width="3.5"/>
      </template>
      <path d="M74 68h116m620 0h116M36 1197h928" stroke-width="2" stroke-dasharray="17 8 2 8"/>
    </g>
  </svg>
</template>
