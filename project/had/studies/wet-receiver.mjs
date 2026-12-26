import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {bindWetReceiverProvenance} from './wet-receiver-provenance.mjs'
import {compareWetReceiverGeometry} from './wet-receiver-geometry.mjs'
import {compareWetReceiverRetention} from './wet-receiver-retention.mjs'
const here=name=>new URL(name,import.meta.url)
const files=['wet-receiver.mjs','wet-receiver-geometry.mjs','wet-receiver-retention.mjs','wet-receiver-provenance.mjs','wet-receiver-geometry.test.mjs','wet-receiver-retention.test.mjs','wet-receiver-provenance.test.mjs']
const hash=data=>createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex')
export function deriveWetReceiver(){
 const bound=bindWetReceiverProvenance(),geometry=compareWetReceiverGeometry(bound),retention=compareWetReceiverRetention(bound.sourceReceipt,undefined,bound.geometry)
 return {schema:'had-wet-receiver-result/1',scope:'Bounded diagnostic; no selected-source change or actual clearance/load/supply acceptance.',source:bound.upstream,methods:Object.fromEntries(files.map(f=>[f,hash(readFileSync(here(f)))])),geometry,retention,sourceTopology:bound.sourceReceipt.constraints,completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false,adoptedHouse:false}
}
const fm=v=>Number(v.toFixed(2))
export function drawWetReceiver(d){
 const g=d.geometry, f=g.fixed, w=g.shortened.candidate.mast,b=g.east.B, a=g.pinned.mast
 const S=.31, X=11950,Y=5200, text=(x,y,t,sz=14,fill='#233346',weight='normal')=>`<text x="${x}" y="${y}" font-size="${sz}" fill="${fill}" font-weight="${weight}">${t}</text>`
 const panel=(ox,oy,candidate)=>{
  const point=(x,y)=>[ox+(x-X)*S,oy+(y-Y)*S], rect=(r,fill,stroke='#526273',opacity=1,dash='')=>{const [x,y]=point(...r);return `<rect x="${x}" y="${y}" width="${r[2]*S}" height="${r[3]*S}" fill="${fill}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="1.6" ${dash?'stroke-dasharray="5 4"':''}/>`}
  const label=(x,y,t,sz=11,fill='#233346')=>text(...point(x,y),t,sz,fill), mark=(p,t)=>{const [x,y]=point(...p);return `<circle cx="${x}" cy="${y}" r="${77*S}" fill="#266da3" fill-opacity=".14" stroke="#266da3" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="3" fill="#266da3"/>${text(x+7,y-7,t,11,'#174a78','bold')}`}
  const clip=`p${candidate?'2':'1'}`, rb=candidate?g.east.shiftedHp:f.heatPump
  const drawing=[rect(f.platform,'#efd9d8','#9b4242',.65),rect(f.dock,'#d9dcdc','#6c777e',.8),rect(f.D2,'#d6e8ed','#44798a',.55),rect(rb,'#e0e0d6','#737660',.68),rect(f.gallery,'#d0e3ed','#387aa2',.8),rect(f.foul,'#ad9a89','#795b45',.8),rect(f.cartridge,'#e9b49b','#ae5d38',.8),
   ...g.loads.map((p,i)=>mark(p,['H','R','F','HR'][i])),rect(candidate?w:a,candidate?'#ffd49c':'#d74e48','#a62627',.8),candidate?rect(b,'#ffd49c','#a62627',.8):'',
   ...(candidate?[`<polygon points="${g.east.hull10.polygon.map(p=>point(...p).join(',')).join(' ')}" fill="none" stroke="#a06a00" stroke-width="2" stroke-dasharray="5 4"/>`]:[]),
   label(12010,5295,'Dock to Y5350'),label(12012,5505,'Foul'),label(12490,5370,'Wet gallery'),label(candidate?13230:13060,5270,candidate?'HP +213':'HP retained'),label(12600,6225,'D2 receiving'),label(12016,6050,'Platform'),label(12245,6680,'RWT cartridge'),label(...(candidate?[12175,6180]:[12142,6205]),candidate?'A′':'A',12,'#9c2424'),candidate?label(12995,5570,'B',12,'#9c2424'):''].join('')
  return `<clipPath id="${clip}"><rect x="${ox}" y="${oy}" width="${1750*S}" height="${1800*S}"/></clipPath><g clip-path="url(#${clip})">${drawing}</g><rect x="${ox}" y="${oy}" width="${1750*S}" height="${1800*S}" fill="none" stroke="#9aa7ad"/>`
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1480 1070" width="1480" height="1070" font-family="Arial,sans-serif"><rect width="1480" height="1070" fill="#fff"/>${text(38,46,'North wet terminal · independent receiver reservation',30,'#172c41','bold')}${text(38,75,'Exact main 53d7ddd6 · millimetres · independent geometric comparison only, NOT adopted',15)}${text(38,116,'A  Current reservation: reject',20,'#a62627','bold')}${text(736,116,'B  Opposed footprint comparison: reject',20,'#a62627','bold')}${panel(40,134,false)}${panel(738,134,true)}${text(40,715,`A: ${a.join(' / ')} · cartridge overlap ${g.pinned.cartridgeOverlapArea} mm²`,15,'#a62627','bold')}${text(40,740,`Fan radial setting +${fm(Math.min(...Object.values(g.pinned.routeRadialSettingMargins)))}; independent XY +${fm(Math.min(...Object.values(g.pinned.routeMargins)))}`,14)}${text(738,715,`A′: ${w.join(' / ')} · B: ${b.join(' / ')}`,15,'#a62627','bold')}${text(738,740,`Optimistic inset10 hull +${fm(g.east.hull10.minimum)}; inset20 ${fm(g.east.hull20.minimum)}`,14)}<line x1="38" y1="763" x2="1440" y2="763" stroke="#8997a4"/>${text(38,798,'Controlling longitudinal cut | West foot, not a structural section',19,'#172c41','bold')}${text(40,830,'Y5965 max end',13)}${text(220,830,'Y5983 min start',13)}${text(390,830,'Y6000 platform',13)}<line x1="40" y1="862" x2="390" y2="862" stroke="#a62627" stroke-width="2"/><line x1="40" y1="844" x2="40" y2="880" stroke="#387aa2" stroke-width="3"/><line x1="220" y1="844" x2="220" y2="880" stroke="#a06a00" stroke-width="3"/><rect x="390" y="844" width="210" height="36" fill="#efd9d8"/>${text(105,855,'18 mm',12,'#a62627','bold')}${text(275,855,'17 mm',12)}${text(40,902,`Negative west length ${g.platform.westMaxLength} mm · east lane ${g.platform.eastMaxLength} mm max vs 650`,17,'#a62627','bold')}${text(38,932,'Section: no bearing may be assigned to an unknown-Z platform, walkway or gallery.',14)}${text(38,957,'Retained stage / full 620 sweeps clear the mast plans; capture attachment, load and actual fitting/tool remain unproved.',14)}${text(38,987,`Shift HP +${g.east.shift} mm only solves the local east footprint; dry stance upper-bound ${fm(g.dry.shiftedPocketUpperBound)} mm.`,14)}${text(38,1018,'Plans equal scale; Y increases downward (north). Cut magnified 10 drawing units/mm.  |   All outlines are reservations; no excavation or site-grade claim.',13,'#526273')}</svg>\n`
}
const d=deriveWetReceiver(), outputs={'wet-receiver-result.json':JSON.stringify(d,null,2)+'\n','wet-receiver-plan.svg':drawWetReceiver(d)}
if(process.argv.includes('--write'))for(const [f,v] of Object.entries(outputs))writeFileSync(here(f),v)
else if(process.argv.includes('--check'))for(const [f,v] of Object.entries(outputs))assert.equal(readFileSync(here(f),'utf8'),v,`stale ${f}`)
else throw Error('Use --write or --check')
