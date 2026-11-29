import type { DesignElement, Frame } from './model'

export const palettePresets = [
  {name:'Obsidian',colors:['#e9b866','#38291e','#e9b866','#110e10','#fff0d0']},
  {name:'Floodlights',colors:['#a5cfff','#2d497e','#7ab8ff','#0b1125','#f2f4ff']},
  {name:'Club Green',colors:['#abffc5','#145038','#8aedb1','#071b16','#efffea']},
  {name:'Touchline Red',colors:['#ff7663','#a11d29','#fac56c','#280810','#fff3ed']},
  {name:'Ultraviolet',colors:['#cfb6ff','#462985','#f9a7ff','#1e1238','#fbf2ff']},
  {name:'Nordic Ice',colors:['#32628d','#c2dbe8','#2c6c94','#edf8f9','#173754']},
  {name:'Stadium Sunset',colors:['#ffaf8a','#9a3e54','#ffd487','#301125','#fff5e2']},
  {name:'Champagne Silver',colors:['#d2e0eb','#445365','#ecd2ad','#121b27','#f3f8ff']},
  {name:'Vintage Paper',colors:['#986248','#c8aa8c','#8f4129','#efe3c9','#35251d']},
  {name:'Electric Lime',colors:['#e8fa62','#394728','#bffc81','#192220','#f5ffe2']},
  {name:'Marine Blue',colors:['#72f2dd','#194451','#75dafb','#08232e','#edfffb']},
  {name:'Racing Orange',colors:['#ff743f','#672d24','#ffc987','#250e10','#fff0df']},
  {name:'Rose Quartz',colors:['#984a71','#c093a9','#9c4675','#fae9ee','#4a2540']},
  {name:'Black & White',colors:['#fafafa','#343434','#dddddd','#111111','#ffffff']},
]
export const framePresets: { name:string; settings:Partial<Frame> }[] = [
  {name:'Match Ticket',settings:{shape:'Rectangle',borderStyle:'Dashed',thickness:2.8,opacity:28}},
  {name:'Club Crest',settings:{shape:'Shield',borderStyle:'Gradient',thickness:3.5,opacity:58}},
  {name:'Floodlight Ring',settings:{shape:'Circle',borderStyle:'Solid',thickness:2.5,glowSize:12,opacity:46}},
  {name:'Press Portrait',settings:{shape:'Rectangle',borderStyle:'Solid',thickness:4,shadowBlur:10,opacity:65}},
  {name:'Speed Cut',settings:{shape:'Angled',borderStyle:'Solid',thickness:2,rotation:-3,opacity:35}},
  {name:'Modern Club',settings:{shape:'Rounded rectangle',borderStyle:'Solid',thickness:1.8,radius:22,opacity:34}},
  {name:'Retro Oval',settings:{shape:'Oval',borderStyle:'Dotted',thickness:3,inner:6,opacity:48}},
  {name:'Clean Cutout',settings:{shape:'Frameless',borderStyle:'None',thickness:0,opacity:0}},
]
type TypePreset = Pick<DesignElement,'font'|'weight'|'italic'|'tracking'|'case'|'strokeWidth'|'shadowBlur'>
export const typographyPresets: { name:string; sample:string; settings:TypePreset }[] = [
  {name:'Stadium Display',sample:'MATCHDAY',settings:{font:'Barlow Condensed',weight:900,italic:false,tracking:3,case:'Uppercase',strokeWidth:0,shadowBlur:0}},
  {name:'Fast Break',sample:'FULL TIME',settings:{font:'Barlow Condensed',weight:900,italic:true,tracking:-1,case:'Uppercase',strokeWidth:0,shadowBlur:6}},
  {name:'Club Editorial',sample:'The Match Edit',settings:{font:'Playfair Display',weight:700,italic:true,tracking:1,case:'Original',strokeWidth:0,shadowBlur:0}},
  {name:'Stadium Signage',sample:'KICKOFF',settings:{font:'Bebas Neue',weight:400,italic:false,tracking:6,case:'Uppercase',strokeWidth:1.2,shadowBlur:2}},
  {name:'Modern Fixture',sample:'Match details',settings:{font:'Inter',weight:700,italic:false,tracking:2,case:'Original',strokeWidth:0,shadowBlur:0}},
  {name:'Scoreboard',sample:'HOME 02:01',settings:{font:'Courier New',weight:700,italic:false,tracking:3,case:'Uppercase',strokeWidth:0,shadowBlur:0}},
]
