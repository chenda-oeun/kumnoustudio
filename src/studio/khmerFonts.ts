import NotoSansKhmerKhmerWght from '@fontsource-variable/noto-sans-khmer/files/noto-sans-khmer-khmer-wght-normal.woff2?url'
import NotoSansKhmerLatinWght from '@fontsource-variable/noto-sans-khmer/files/noto-sans-khmer-latin-wght-normal.woff2?url'
import KantumruyProKhmerWght from '@fontsource-variable/kantumruy-pro/files/kantumruy-pro-khmer-wght-normal.woff2?url'
import KantumruyProLatinWght from '@fontsource-variable/kantumruy-pro/files/kantumruy-pro-latin-wght-normal.woff2?url'
import KantumruyProKhmerWghtItalic from '@fontsource-variable/kantumruy-pro/files/kantumruy-pro-khmer-wght-italic.woff2?url'
import KantumruyProLatinWghtItalic from '@fontsource-variable/kantumruy-pro/files/kantumruy-pro-latin-wght-italic.woff2?url'
import BattambangKhmer400 from '@fontsource/battambang/files/battambang-khmer-400-normal.woff2?url'
import BattambangLatin400 from '@fontsource/battambang/files/battambang-latin-400-normal.woff2?url'
import BattambangKhmer700 from '@fontsource/battambang/files/battambang-khmer-700-normal.woff2?url'
import BattambangLatin700 from '@fontsource/battambang/files/battambang-latin-700-normal.woff2?url'
import BattambangKhmer900 from '@fontsource/battambang/files/battambang-khmer-900-normal.woff2?url'
import BattambangLatin900 from '@fontsource/battambang/files/battambang-latin-900-normal.woff2?url'
import HanumanKhmer400 from '@fontsource/hanuman/files/hanuman-khmer-400-normal.woff2?url'
import HanumanLatin400 from '@fontsource/hanuman/files/hanuman-latin-400-normal.woff2?url'
import HanumanKhmer700 from '@fontsource/hanuman/files/hanuman-khmer-700-normal.woff2?url'
import HanumanLatin700 from '@fontsource/hanuman/files/hanuman-latin-700-normal.woff2?url'
import KoulenKhmer400 from '@fontsource/koulen/files/koulen-khmer-400-normal.woff2?url'
import KoulenLatin400 from '@fontsource/koulen/files/koulen-latin-400-normal.woff2?url'
import MoulKhmer400 from '@fontsource/moul/files/moul-khmer-400-normal.woff2?url'
import MoulLatin400 from '@fontsource/moul/files/moul-latin-400-normal.woff2?url'
import BayonKhmer400 from '@fontsource/bayon/files/bayon-khmer-400-normal.woff2?url'
import BayonLatin400 from '@fontsource/bayon/files/bayon-latin-400-normal.woff2?url'
import SiemreapKhmer400 from '@fontsource/siemreap/files/siemreap-khmer-400-normal.woff2?url'
import AngkorKhmer400 from '@fontsource/angkor/files/angkor-khmer-400-normal.woff2?url'
import AngkorLatin400 from '@fontsource/angkor/files/angkor-latin-400-normal.woff2?url'

export interface FontFaceAsset { family:string; weight:string; style:string; url:string; range?:string }

const khmerRange='U+1780-17FF,U+19E0-19FF,U+200C-200D,U+25CC'
const latinRange='U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
const variants:{family:string;weight:string;style:string;khmer:string;latin?:string}[] = [
  {family:'Noto Sans Khmer',weight:'100 900',style:'normal',khmer:NotoSansKhmerKhmerWght,latin:NotoSansKhmerLatinWght},
  {family:'Kantumruy Pro',weight:'100 700',style:'normal',khmer:KantumruyProKhmerWght,latin:KantumruyProLatinWght},
  {family:'Kantumruy Pro',weight:'100 700',style:'italic',khmer:KantumruyProKhmerWghtItalic,latin:KantumruyProLatinWghtItalic},
  {family:'Battambang',weight:'400',style:'normal',khmer:BattambangKhmer400,latin:BattambangLatin400},
  {family:'Battambang',weight:'700',style:'normal',khmer:BattambangKhmer700,latin:BattambangLatin700},
  {family:'Battambang',weight:'900',style:'normal',khmer:BattambangKhmer900,latin:BattambangLatin900},
  {family:'Hanuman',weight:'400',style:'normal',khmer:HanumanKhmer400,latin:HanumanLatin400},
  {family:'Hanuman',weight:'700',style:'normal',khmer:HanumanKhmer700,latin:HanumanLatin700},
  {family:'Koulen',weight:'400',style:'normal',khmer:KoulenKhmer400,latin:KoulenLatin400},
  {family:'Moul',weight:'400',style:'normal',khmer:MoulKhmer400,latin:MoulLatin400},
  {family:'Bayon',weight:'400',style:'normal',khmer:BayonKhmer400,latin:BayonLatin400},
  {family:'Siemreap',weight:'400',style:'normal',khmer:SiemreapKhmer400},
  {family:'Angkor',weight:'400',style:'normal',khmer:AngkorKhmer400,latin:AngkorLatin400},
]

export const khmerFontFaces:FontFaceAsset[]=variants.flatMap(({khmer,latin,...face})=>[
  {...face,url:khmer,range:khmerRange},
  ...(latin?[{...face,url:latin,range:latinRange}]:[]),
])
