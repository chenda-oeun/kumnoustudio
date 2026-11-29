export const collections = ['Championship', 'Formation', 'Dynamic', 'Minimalist', 'Cinematic', 'Retro', 'Matchday', 'Cup Nights', 'Academy', 'Street & Futsal', 'Khmer', 'Knockout', 'Spotlight', 'Scoreboards', 'Print', 'Future'] as const
export const collectionNames = ['Premium Championship', 'Football Formation', 'Bold & Dynamic Sports', 'Modern Minimalist', 'Cinematic Stadium', 'Retro & Creative Editorial', 'Matchday & Fixtures', 'Cups & Tournaments', 'Academy & Community', 'Street Football & Futsal', 'Khmer Football', 'Knockout & Cups', 'Player Spotlights', 'Scoreboard Stories', 'Vintage Print', 'Future Football']
export const creativeCollectionStart = 10
export const shapes = ['Rectangle', 'Rounded rectangle', 'Circle', 'Oval', 'Shield', 'Hexagon', 'Angled', 'Frameless'] as const
export type Shape = typeof shapes[number]
export type Palette = { primary: string; secondary: string; accent: string; background: string; frame: string; border: string; text: string; shadow: string; glow: string }
export const backgrounds = ['Solid', 'Linear gradient', 'Radial gradient', 'Image', 'Transparent', 'Stadium', 'Pitch', 'Smoke', 'Metallic', 'Abstract', 'Geometric', 'Paper', 'Minimal'] as const
export type BackgroundType = typeof backgrounds[number]
export interface PosterTemplate {
  id: string; name: string; collection: number; layout: string; motif: BackgroundType; shape: Shape; title: string;
  font: string; palette: Palette; header: string; columns: number; index: number; caption?:string; badge?:string; score?:string
}
export const defaultTemplateCopy = {
  team:'KSA',
  title:'ក្រុមបាល់ទាត់ឃុំកន្សោមអក',
  subtitle:'បញ្ជីកីឡាករផ្លូវការ  /  ២០២៦',
  footer:'កីឡាដ៏ស្រស់ស្អាត',
} as const
const g = 'Barlow Condensed', b = 'Bebas Neue', e = 'Playfair Display', i = 'Inter'
type Entry = [name:string, layout:string, motif:BackgroundType, shape:Shape, title:string, font:string, background:string, secondary:string, accent:string, text:string, header:string, columns:number, caption?:string, badge?:string, score?:string]
const entries: Entry[] = [
  ['Obsidian Gold','grid','Metallic','Rounded rectangle',defaultTemplateCopy.title,'Koulen','#110e10','#38291e','#e9b866','#fff0d0','center',4],
  ['Golden Legacy','hero','Metallic','Shield','GOLDEN LEGACY',e,'#211409','#763e17','#f4c979','#fff4cf','left',5],
  ['Royal Champions','crown','Geometric','Hexagon','THE CHAMPIONS',e,'#170e32','#4c246d','#f5c479','#fff1d6','center',5],
  ['Silver Elite','column','Metallic','Rectangle','SILVER ELITE',b,'#121720','#394652','#a7c4db','#f3f8ff','left',4],
  ['Victory Edition','split','Abstract','Angled','VICTORY',g,'#201315','#7d3036','#fcd36c','#fff3e3','right',5],
  ['Tactical Pitch','tactical','Pitch','Circle','STARTING XI',b,'#071d14','#145035','#84e9a8','#efffea','center',4],
  ['Starting Squad','bands','Pitch','Rounded rectangle','STARTING SQUAD',g,'#10212a','#214b50','#9bddc2','#ecfff5','left',4],
  ['Formation Elite','diamond','Pitch','Hexagon','FORMATION',b,'#0d2337','#1a5674','#7df1e6','#fffefa','center',5],
  ['United Squad','split','Pitch','Oval','UNITED SQUAD',g,'#202811','#556227','#e9f585','#fbffe8','right',6],
  ['Team Lineup','rail','Pitch','Shield','TEAM LINEUP',b,'#16132f','#443763','#e1bcf7','#fdf2ff','left',4],
  ['Red Battlefield','stagger','Abstract','Angled','BATTLEFIELD',g,'#280810','#a11d29','#ff7663','#fff3ed','left',4],
  ['Electric Velocity','diagonal','Geometric','Hexagon','VELOCITY',b,'#121539','#2f45a7','#81eaff','#f0f4ff','right',5],
  ['Power Strikers','hero','Abstract','Rectangle','POWER STRIKERS',g,'#220e04','#82341a','#ffa14f','#fff1df','center',6],
  ['Urban Football','rail','Paper','Rectangle','URBAN FOOTBALL',b,'#262422','#49443b','#d5fb67','#fff9e9','left',4],
  ['Unstoppable','stack','Abstract','Frameless','UNSTOPPABLE',g,'#260a2a','#8a235a','#ff9ec8','#fff1fb','right',6],
  ['Clean Squad','grid','Minimal','Rounded rectangle','THE SQUAD',i,'#e6e9e5','#b2c3ba','#216551','#123d32','left',4],
  ['Swiss Sports','split','Geometric','Rectangle','SWISS SPORTS',i,'#ece9e2','#e3c2b4','#b62323','#301717','left',5],
  ['Modern Editorial','editorial','Paper','Rectangle','The Match Edit',e,'#efe4d5','#cab8a2','#963a29','#32231d','center',4],
  ['Pure Contrast','bands','Minimal','Circle','PURE CONTRAST',b,'#f4f1ed','#c5c5c4','#28282a','#101012','right',6],
  ['Minimal Legends','column','Solid','Oval','Minimal Legends',e,'#e3ddd0','#c5aa98','#67422e','#36291e','center',4],
  ['Midnight Arena','panorama','Stadium','Rectangle','MIDNIGHT ARENA',g,'#0b1125','#2d497e','#a5cfff','#f2f4ff','center',5],
  ['Stadium Lights','crown','Stadium','Rounded rectangle','STADIUM LIGHTS',b,'#262024','#6a4840','#ffe0a8','#fff6e7','right',4],
  ['Neon Football','diamond','Smoke','Hexagon','NEON FOOTBALL',g,'#190f2c','#5b1e7c','#f895ff','#fff1ff','center',5],
  ['Rise Together','stack','Smoke','Oval','RISE TOGETHER',e,'#14282d','#33656c','#a3efe0','#f5ffff','left',5],
  ['Ultimate Arena','panorama','Stadium','Shield','ULTIMATE ARENA',b,'#242112','#6d571e','#f6d979','#fffae9','right',6],
  ['Football Heritage','editorial','Paper','Shield','Football Heritage',e,'#eee0bb','#c9ab7a','#8f4532','#43291e','center',4],
  ['Vintage Legends','stagger','Paper','Oval','Vintage Legends',e,'#e4c99d','#bf855f','#734030','#412524','left',5],
  ['Newspaper Edition','rail','Paper','Rectangle','The Football Post',e,'#e8e2d5','#b7a99c','#81251e','#292621','center',4],
  ['Retro Champions','diagonal','Geometric','Circle','RETRO CHAMPIONS',b,'#302d42','#505c70','#ffd27e','#fff3db','right',5],
  ['Creative Mosaic','mosaic','Abstract','Angled','CREATIVE MOSAIC',i,'#211b30','#503d71','#f8ac85','#fff4ec','left',4],
  ['Derby Day','duel','Geometric','Angled','DERBY DAY',g,'#240d21','#822d55','#ffb15e','#fff4dd','center',6],
  ['Home Fixture','banner','Pitch','Rounded rectangle','HOME FIXTURE',b,'#102622','#285b46','#e1f691','#f9ffe2','left',5],
  ['Away Days','postcard','Paper','Rectangle','Away Days',e,'#ece4cf','#c6ac87','#8b4132','#39261e','left',4],
  ['Kickoff Broadcast','broadcast','Stadium','Rounded rectangle','KICKOFF',g,'#12152a','#341f69','#a0f5ff','#f3f4ff','right',5],
  ['Weekend Programme','editorial','Minimal','Rectangle','Weekend Programme',e,'#e9edf0','#a9b6c7','#304b81','#172747','center',4],
  ['Road to the Final','bracket','Stadium','Shield','ROAD TO THE FINAL',b,'#121c37','#294171','#eacf87','#f8f2de','center',4],
  ['Continental Cup','duel','Metallic','Hexagon','CONTINENTAL CUP',g,'#201b43','#53427c','#f7c6f2','#fff3fc','left',6],
  ['Final Whistle','hero','Smoke','Frameless','FINAL WHISTLE',g,'#161012','#8d4332','#fcc47c','#fff1e4','right',5],
  ['Cup Draw','bracket','Minimal','Rounded rectangle','THE CUP DRAW',i,'#e5e9f1','#a1b3cf','#2b48a4','#1b2c54','left',4],
  ['The Winners Circle','carousel','Geometric','Circle','WINNERS CIRCLE',e,'#242017','#584b2c','#f7d87b','#fff5d7','center',5],
  ['Next Generation','banner','Geometric','Rounded rectangle','NEXT GENERATION',g,'#142041','#314b84','#85efaa','#f2fff6','left',4],
  ['Academy Trials','broadcast','Pitch','Angled','ACADEMY TRIALS',b,'#1c2229','#535050','#ffd459','#fff6d8','right',5],
  ['Future Captains','carousel','Minimal','Circle','Future Captains',e,'#ece5fa','#c0afe9','#533eaa','#2f2453','center',5],
  ['Grassroots Club','postcard','Paper','Shield','Grassroots Club',e,'#e5ecd6','#a9be9a','#315e43','#213c2d','left',4],
  ['Community Cup','mosaic','Abstract','Rounded rectangle','COMMUNITY CUP',i,'#231933','#61477e','#ffae9d','#fff3f7','center',5],
  ['Concrete Court','broadcast','Paper','Rectangle','CONCRETE COURT',b,'#24262a','#534d4e','#f7ff68','#f5f5df','left',5],
  ['Five a Side','duel','Pitch','Circle','FIVE A SIDE',g,'#18202c','#3d5366','#ff9885','#ffeddc','center',5],
  ['Night Court','carousel','Smoke','Hexagon','NIGHT COURT',b,'#131a27','#145568','#63f1e2','#e7fffb','right',5],
  ['Street League','banner','Abstract','Angled','STREET LEAGUE',g,'#2a1222','#7c2a4a','#a8f266','#f5ffe8','left',6],
  ['Futsal Finals','bracket','Geometric','Oval','FUTSAL FINALS',i,'#142a33','#296476','#fcb47b','#fff2de','center',5],
  ['Angkor Matchday','temple','Geometric','Shield','ថ្ងៃប្រកួត','Moul','#27180f','#71462b','#efbe78','#fff1d7','center',4,'ក្រុមបាល់ទាត់  /  ថ្ងៃប្រកួត'],
  ['Phnom Penh Lights','filmstrip','Stadium','Hexagon','បាល់ទាត់ភ្នំពេញ','Koulen','#16132d','#34336f','#f7a5b9','#fff0f2','right',5,'MATCH NIGHT  /  PHNOM PENH'],
  ['Mekong United','wave','Smoke','Oval','MEKONG UNITED','Kantumruy Pro','#0c2428','#1a6263','#94ecd1','#f2fcdf','left',5,'HOME FIXTURE  /  MATCHDAY','Football'],
  ['Khmer Golden Cup','ribbon','Metallic','Shield','ពានមាសខ្មែរ','Angkor','#211620','#653345','#eec679','#fff5e1','center',4,'ការប្រកួតបាល់ទាត់  /  វគ្គផ្តាច់ព្រ័ត្រ','Trophy'],
  ['Siem Reap Rovers','postcard','Paper','Rounded rectangle','SIEM REAP ROVERS','Battambang','#f3e3c4','#dec39e','#923427','#3c271c','left',4,'SQUAD PROFILE  /  SIEM REAP'],
  ['Quarterfinal Grid','bracket','Geometric','Hexagon','QUARTERFINALS',b,'#111c33','#2b4872','#7ff2ea','#eefbfa','center',4,'KNOCKOUT STAGE  /  LAST EIGHT','Trophy'],
  ['Penalty Shootout','score-stack','Pitch','Circle','SHOOTOUT',g,'#162315','#385332','#f7da72','#f5f8d9','right',6,'FULL TIME  /  SPOT KICKS','Football'],
  ['Cup Night Ticket','ticket','Paper','Rounded rectangle','CUP NIGHT',b,'#f1d7ac','#c69a70','#a53a38','#392223','left',4,'ADMIT ONE  /  CUP FIXTURE'],
  ['The Semifinal','duo-feature','Stadium','Rectangle','THE SEMIFINAL',g,'#16192f','#454171','#d4b8ff','#f7efff','center',4,'KNOCKOUT STAGE  /  SEMIFINAL','Trophy'],
  ['Glory Awaits','feature-right','Metallic','Shield','GLORY AWAITS',e,'#241b18','#68503b','#edc383','#fff1d5','left',3,'THE FINAL  /  TOURNAMENT EDITION','Star'],
  ['Captain Focus','feature-left','Smoke','Rectangle','CAPTAIN FOCUS',g,'#10202a','#225966','#85e9ec','#e9fbff','left',3,'CAPTAIN PROFILE  /  SQUAD FEATURE','Star'],
  ['Player of the Match','ribbon','Abstract','Angled','PLAYER OF THE MATCH',b,'#2a1428','#7b376e','#ffb846','#fff3db','center',4,'MATCH AWARD  /  PLAYER PROFILE','Star'],
  ['Rising Star','gallery','Geometric','Circle','RISING STAR',i,'#1e2341','#374595','#b9fc9b','#f5ffe5','right',5,'BREAKTHROUGH PLAYER  /  PROFILE','Star'],
  ['Golden Boot','feature-right','Metallic','Angled','GOLDEN BOOT',b,'#271a13','#72502f','#ffc566','#fff2cf','left',3,'TOP SCORER  /  SEASON AWARD','Trophy'],
  ['Wall of Hands','filmstrip','Stadium','Rounded rectangle','WALL OF HANDS',g,'#111e2d','#354569','#ff927b','#ffece5','center',4,'GOALKEEPER PROFILE  /  MATCHDAY'],
  ['Full Time Signal','score-stack','Abstract','Rounded rectangle','FULL TIME',b,'#131d31','#2e4b85','#87f3ed','#f4ffff','center',5,'FINAL RESULT  /  MATCH REPORT',undefined,'03 – 01'],
  ['Halftime Report','dashboard','Minimal','Rectangle','HALFTIME',i,'#eef5ef','#c2d6cc','#286746','#1c3229','left',5,'INTERVAL REPORT  /  FIRST HALF',undefined,'01 – 01'],
  ['Lineup Live','filmstrip','Stadium','Angled','LINEUP LIVE',g,'#1c1330','#47387c','#f48faa','#fff0fd','right',5,'TEAM SHEET  /  STARTING SQUAD',undefined,'STARTING XI'],
  ['Score Alert','stack','Geometric','Hexagon','SCORE ALERT',b,'#251026','#77395e','#ffbf86','#fff0de','left',5,'MATCH UPDATE  /  LIVE SCORE','Lightning','02 – 01'],
  ['Clean Sheet Report','dashboard','Pitch','Circle','CLEAN SHEET',g,'#162623','#2f6059','#9de7ab','#f1fff2','center',5,'MATCH STATS  /  DEFENSIVE RECORD',undefined,'02 – 00'],
  ['Sunday Edition','newsprint','Paper','Rectangle','Sunday Edition',e,'#eee2cb','#c1aa94','#8b3e32','#322921','center',4,'THE FOOTBALL EDITION  /  MATCH REPORT'],
  ['Terrace Postcard','postcard','Paper','Oval','From the Terrace',e,'#efdfc2','#caaf85','#864632','#372921','left',4,'MATCHDAY MEMORIES  /  CLUB ARCHIVE'],
  ['Risograph Rovers','newsprint','Paper','Angled','RISOGRAPH ROVERS',b,'#f0deb5','#c69f93','#943e6c','#352441','right',5,'PRINT SERIES  /  SQUAD EDITION'],
  ['Club Scrapbook','gallery','Paper','Rounded rectangle','Club Scrapbook',e,'#f3e5d7','#dcc1ae','#864c5c','#3d2633','left',4,'CLUB ARCHIVE  /  SEASON MEMORIES'],
  ['Letterpress XI','ticket','Paper','Shield','LETTERPRESS XI',g,'#eee5d1','#c1ad8e','#4c5d44','#272e24','center',4,'THE SQUAD  /  LETTERPRESS SERIES'],
  ['Cyber Pitch','orbit','Geometric','Hexagon','CYBER PITCH',b,'#12132c','#412b8a','#a6ff7f','#f1ffe8','center',5,'NEXT MATCH  /  DIGITAL LINEUP','Lightning'],
  ['Hologram XI','scanline','Smoke','Angled','HOLOGRAM XI',g,'#121e33','#2e587e','#a1f6fd','#f1fbff','right',6,'SQUAD PROFILE  /  SIGNAL ACTIVE'],
  ['Zero Gravity','orbit','Stadium','Circle','ZERO GRAVITY',i,'#150f2e','#4c3284','#e0acff','#fff3fe','left',5,'PLAYER ROSTER  /  FUTURE SERIES','Star'],
  ['Laser Derby','duo-feature','Abstract','Frameless','LASER DERBY',b,'#291032','#74276a','#ff78c3','#fff0fb','center',4,'DERBY NIGHT  /  MATCH PREVIEW','Lightning'],
  ['Quantum League','scanline','Geometric','Rounded rectangle','QUANTUM LEAGUE',g,'#0d2632','#205c69','#77f0ee','#effffb','left',6,'LEAGUE NIGHT  /  DIGITAL EDITION','Diamond'],
]
export const templates: PosterTemplate[] = entries.map(([name,layout,motif,shape,title,font,background,secondary,accent,text,header,columns,caption,badge,score], index) => ({
  id: name.toLowerCase().replaceAll(' ', '-'), name, collection: Math.floor(index / 5), layout, motif, shape, title, font, header, columns, index, caption, badge, score,
  palette: { primary: accent, secondary, accent, background, frame: secondary, border: accent, text, shadow: '#09070c', glow: accent },
}))
export const presets = [
  ['Instagram Portrait',1080,1350], ['Instagram Square',1080,1080], ['Instagram Story',1080,1920], ['Facebook Cover',1640,624],
  ['HD Landscape',1920,1080], ['4K Landscape',3840,2160], ['A4 Portrait',2480,3508], ['A3 Portrait',3508,4961],
] as const
const latinFonts = [g,b,i,e,'Georgia','Impact','Arial','Courier New']
export const khmerFonts = ['Noto Sans Khmer','Kantumruy Pro','Battambang','Hanuman','Koulen','Moul','Bayon','Siemreap','Angkor'] as const
export const fontGroups = [{label:'Latin',options:latinFonts},{label:'Khmer (ខ្មែរ)',options:khmerFonts}]
export const fonts = [...latinFonts,...khmerFonts]
export const graphics = ['Star', 'Shield', 'Football', 'Trophy', 'Line', 'Diamond', 'Circle', 'Lightning', 'Image'] as const
