/** Occupied review plate. A held interface is not drawn as invented hardware. */
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {readEngineeringEditDocument} from '../../../compiler/reference-house/current-design/engineering-edit.js'
import {resolveCurrentDesign} from '../../../compiler/reference-house/current-design/resolve.js'
import {compileStudyRoomKit} from '../../../compiler/reference-house/current-design/assemblies/study-room-kit.js'
import {readStudyStructuralGeometry} from '../../../compiler/reference-house/current-design/assemblies/study-structural-context.js'
import {lightingBasis,readLightingComponents,deriveStudyLighting} from '../../../compiler/reference-house/current-design/assemblies/study-lighting.js'
import {admitFirstLightingLiningChoice} from '../../../compiler/reference-house/current-design/assemblies/first-lighting-lining-choice.js'
import {checkStudyLightingOccupiedBay} from '../../../compiler/reference-house/test-support/study-lighting-occupied-bay.js'

const read=(p:string)=>JSON.parse(readFileSync(p,'utf8'))
const esc=(s:unknown)=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const n=(v:number)=>Number(v.toFixed(3))

export function drawStudyLightingOccupiedSection(
 result:ReturnType<typeof checkStudyLightingOccupiedBay>,
 basis:ReturnType<typeof lightingBasis>,
 circuit:ReturnType<typeof deriveStudyLighting>['circuit'],
) {
 const s=result.section,[ax,az]=s.axisXZMm,[sx,sz]=s.socketAxisXZMm
 const wall=basis.room.walls.find(w=>w.id==='north-door')
 const face=wall?.pieces.find(p=>p.box[0]!<=ax&&p.box[2]!>=ax&&p.box[1]!<=az&&p.box[3]!>=az)
 if(!face||!wall)throw Error('IAS_OCCUPIED_PLATE_RETAINED_FACE_REQUIRED')
 const [studyY,hallY]=s.finishedFacesYMm,[coreS,coreN]=s.coreFacesYMm
 const [x0,z0,x1,z1]=face.box
 const releaseYMm=result.candidate.proposedReleaseYMm
 const scale=.42, yMin=Math.min(releaseYMm,studyY)-50
 const py=(y:number)=>164+(y-yMin)*scale
 const texts:string[]=[]
 const text=(x:number,y:number,content:unknown,cls='body')=>texts.push(`<text x="${n(x)}" y="${n(y)}" class="${cls}">${esc(content)}</text>`)
 const line=(x:number,y:number,a:number,b:number,cls='line')=>texts.push(`<line x1="${n(x)}" y1="${n(y)}" x2="${n(a)}" y2="${n(b)}" class="${cls}"/>`)
 const rect=(x:number,y:number,w:number,h:number,cls:string)=>texts.push(`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" class="${cls}"/>`)
 text(13,14,'OVID’S HOUSE / IAS–HAD','kicker')
 text(13,27,'One occupied bay; the release remains held','title')
 text(13,37,`Lighting X${ax} / Z${az} · adjacent socket feeder X${sx} / Z${sz} · mm`)
 text(319,14,'DEVELOPMENT REVIEW','alert')
 line(13,43,406,43)
 text(13,55,'Closed north face','heading')
 text(13,62,'Retained timber · no access door')
 const ex=(x:number)=>21+(x-x0!)*.18,ez=(z:number)=>119-(z-z0!)*.18
 rect(ex(x0!),ez(z1!),(x1!-x0!)*.18,(z1!-z0!)*.18,'timber')
 const cross=(x:number,z:number,cls:string)=>{line(ex(x)-2,ez(z),ex(x)+2,ez(z),cls);line(ex(x),ez(z)-2,ex(x),ez(z)+2,cls)}
 cross(ax,az,'cableAxis');cross(sx,sz,'socketAxis')
 text(13,132,`Face X${x0}–${x1}`)
 text(13,138,`Z${z0}–${z1}; Y${studyY}`)
 text(13,146,`Axis to top: ${n(z1!-az)} mm`)
 text(13,155,'A  lighting, behind fixed finish','alert')
 text(13,162,'B  socket feeder, adjacent cut','muted')
 text(13,175,'Service state: HELD','heading')
 text(13,183,'No fitted high enclosure is authored.')
 text(13,190,'No timber face is shown open.')
 text(13,197,'G1 remains separate and fixed.')
 text(13,207,'No tool, temporary capture or rest')
 text(13,214,'is given a fictional zero envelope.')
 line(145,49,145,220,'faint')
 const drawCut=(centre:number,x:number,z:number,way:string,letter:string)=>{
  text(158,centre-31,`${letter} / plan cut at X${x}, Z${z}`,'heading')
  text(158,centre-24,'Study room ←                                      → Hall','muted')
  rect(py(studyY),centre-18,(coreS-studyY)*scale,36,'lining')
  rect(py(coreS),centre-18,(coreN-coreS)*scale,36,'core')
  rect(py(coreN),centre-18,(hallY-coreN)*scale,36,'lining')
  if(letter==='A'){
  const bore=s.coreBoreDiameterMm*scale,inner=s.sleeveClearMm*scale,mouth=s.straightMouthClearMm*scale
  rect(py(studyY),centre-bore/2,(hallY-studyY)*scale,bore,'bore')
  line(py(studyY),centre-inner/2,py(hallY),centre-inner/2,'sleeve')
  line(py(studyY),centre+inner/2,py(hallY),centre+inner/2,'sleeve')
  for(const y of [studyY,hallY]){line(py(y),centre-inner/2,py(y),centre-mouth/2,'sleeve');line(py(y),centre+inner/2,py(y),centre+mouth/2,'sleeve')}
  }
  const f=circuit.feeders.find(f=>f.way===way)
  if(!f)throw Error('IAS_OCCUPIED_PLATE_FEED_REQUIRED')
  const path=f.pathMm.filter(p=>Math.abs(p[2]!-z)<1e-6)
  // Project the source method’s rounded path, retaining each distinct X/Z cut.
  texts.push(`<polyline clip-path="url(#cut${letter})" points="${path.map(p=>`${n(py(p[1]!))},${n(centre+(p[0]!-x)*scale)}`).join(' ')}" class="${letter==='A'?'cable':'socketCable'}" style="stroke-width:${n(f.cable.diameterMm*scale)}"/>`)
  for(const y of [studyY,coreS,coreN,hallY])line(py(y),centre-20,py(y),centre+24,'datum')
  text(py(studyY)-2,centre+29,studyY,'small')
  text(py(coreS)-2,centre+35,coreS,'small')
  text(py(coreN)-2,centre+35,coreN,'small')
  text(py(hallY)-2,centre+29,hallY,'small')
  if(letter==='A'){
   line(py(releaseYMm),centre-18,py(releaseYMm),centre+18,'proposal')
   text(158,centre+39,`Y${releaseYMm} = proposed release plane only; no adopted interface`,'alert')
  }else{
   text(158,centre+39,'Socket sleeve / fitted enclosure / backshell: UNKNOWN; path only','alert')
  }
 }
 drawCut(96,ax,az,circuit.feeders.find(f=>f.wallCrossings.some(w=>w.centreMm[0]===ax&&w.centreMm[2]===az))!.way,'A')
 drawCut(177,sx,sz,circuit.feeders.find(f=>f.wallCrossings.some(w=>w.centreMm[0]===sx&&w.centreMm[2]===sz))!.way,'B')
 line(13,225,406,225)
 text(13,236,'Replacement sequence · all five states withheld','heading')
 const names=['Release','Withdraw','Receive','Replace','Reinstate']
 const limits=['Capture + tool absent','Finished object absent','First rest absent','Reverse support absent','Closure access absent']
 names.forEach((name,i)=>{const x=13+i*79;rect(x,242,75,25,'state');text(x+3,249,name,'heading');text(x+3,257,limits[i],'small');text(x+3,263,'HELD','alert')})
 text(13,276,'Solid: retained source geometry. Dashed rust: proposed plane. Neither line nor empty space is a hardware/support proof.','small')
 text(13,282,`Source-bound occupied result ${result.designDigest}`,'tiny')
 text(13,288,`Ø${s.straightMouthClearMm} mouth and ≤Ø${result.bounds.maximumWholeMovingDiameterMm} whole-object screen are necessary bounds; no finished hardware selected.`,'small')
 return `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" role="img" aria-labelledby="title desc"><title id="title">Occupied Study lighting bay — held release</title><desc id="desc">Closed fixed timber, separate lighting and socket-feeder cuts from the live model. Missing fitted enclosure, tool, moving assembly and support geometry withhold every replacement state.</desc><defs><clipPath id="cutA"><rect x="158" y="77" width="248" height="38"/></clipPath><clipPath id="cutB"><rect x="158" y="158" width="248" height="38"/></clipPath><pattern id="hatch" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M-1 1L1-1M0 3L3 0M2 4L4 2" stroke="#adb2aa" stroke-width=".25"/></pattern></defs><style>text{font-family:'Liberation Sans',Arial,sans-serif;fill:#25332d}.title,.heading{font-family:'Liberation Serif',Georgia,serif}.title{font-size:10px}.heading{font-size:4.5px}.body{font-size:3px}.small{font-size:2.6px}.tiny{font-size:2.2px}.kicker{font-size:2.8px;letter-spacing:.4px}.alert{font-size:2.8px;fill:#913b2b}.muted{font-size:2.8px;fill:#58625a}.line{stroke:#5e6b61;stroke-width:.3}.faint{stroke:#aaa;stroke-width:.2}.timber{fill:#ddc39b;stroke:#816d50;stroke-width:.4}.lining{fill:#e2d7bf;stroke:#816d50;stroke-width:.3}.core{fill:url(#hatch);stroke:#727d73;stroke-width:.3}.bore{fill:#faf7ef}.sleeve{stroke:#4f675b;stroke-width:.5}.datum{stroke:#7b8177;stroke-width:.2;stroke-dasharray:1 1}.proposal{stroke:#913b2b;stroke-width:.5;stroke-dasharray:2 1}.cable,.socketCable{fill:none;stroke:#9f4735;stroke-linecap:round;stroke-linejoin:round}.socketCable{stroke:#4f675b}.cableAxis{stroke:#9f4735;stroke-width:.4}.socketAxis{stroke:#4f675b;stroke-width:.4}.state{fill:#efeee5}</style><rect width="420" height="297" fill="#faf7ef"/>${texts.join('\n')}</svg>\n`
}

export function readStudyLightingSection() {
 const d=readEngineeringEditDocument(read('project/ccr/studies/working-house-comparison.json'))
 const resolved=resolveCurrentDesign(d.design)
 if(!d.stages.studyRoomKit||!d.stages.distributedFloor||!d.stages.studyLighting)throw Error('IAS_OCCUPIED_PLATE_SAVED_STAGES_REQUIRED')
 const kit=compileStudyRoomKit(resolved,{schema:'ias-study-room-kit-case/1',units:'mm',...d.stages.studyRoomKit},readStudyStructuralGeometry(resolved,d.stages.distributedFloor))
 // lightingBasis consumes semantic room data; it does not use rendered projections.
 const basis=lightingBasis(resolved,kit as Parameters<typeof lightingBasis>[1]),components=readLightingComponents()
 const lighting=deriveStudyLighting({schema:'ias-study-lighting-case/1',units:'mm',...d.stages.studyLighting},basis,components)
 const bellmouth=admitFirstLightingLiningChoice(read('project/ias/studies/first-lighting-lining-inputs.json'))
 if(!bellmouth)throw Error('IAS_OCCUPIED_PLATE_LINING_REQUIRED')
 return {basis,circuit:lighting.circuit,components,bellmouth,assembly:kit.roomAssembly,lighting}
}
export function produceStudyLightingOccupiedSection() {
 const {basis,circuit,components,bellmouth}=readStudyLightingSection()
 const candidate=read('project/ias/studies/study-lighting-occupied-bay.json')
 const result=checkStudyLightingOccupiedBay(circuit,components.circuitDesign,bellmouth,candidate)
 return drawStudyLightingOccupiedSection(result,basis,circuit)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const path='project/ias/studies/study-lighting-occupied-section.svg',bytes=produceStudyLightingOccupiedSection()
 if(process.argv.includes('--write'))writeFileSync(path,bytes)
 else if(process.argv.includes('--check')){if(readFileSync(path,'utf8')!==bytes)throw Error('IAS_OCCUPIED_PLATE_STALE')}
 else process.stdout.write(bytes)
}
