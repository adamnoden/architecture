import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { deriveCurrentHouse } from './current-house.mjs'
import { readOccupiedExchange } from './plant-support-transfer.mjs'
import { compareCassette } from './plant-cassette.mjs'

const project = new URL('../../', import.meta.url)
const read = p => JSON.parse(readFileSync(new URL(p, project), 'utf8'))
const finite = (value, length) => Array.isArray(value) && value.length === length && value.every(Number.isFinite)
const positive = v => Number.isFinite(v) && v > 0
const rect = a => finite(a,4) && a.slice(2).every(positive)
const gap = (a,b) => Math.hypot(Math.max(a[0]-b[0]-b[2], b[0]-a[0]-a[2], 0), Math.max(a[1]-b[1]-b[3], b[1]-a[1]-a[3], 0))
const pointGap = (p,r) => Math.hypot(Math.max(r[0]-p[0],p[0]-r[0]-r[2],0), Math.max(r[1]-p[1],p[1]-r[1]-r[3],0))
const overlap = (a,b) => a[0]<b[0]+b[2] && b[0]<a[0]+a[2] && a[1]<b[1]+b[3] && b[1]<a[1]+a[3]
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
export const readCase = () => JSON.parse(readFileSync(new URL('./external-wet-pavilion-case.json', import.meta.url),'utf8'))

export async function readBasis() {
  const occupied = deriveCurrentHouse()
  const model = structuredClone(occupied.model)
  const utilityStage=model.archOpeningRegister.GROUND.find(o=>o.id==='east-window-0').serviceHead.renewal.stage
  const live = await readOccupiedExchange({ includeDrain: true })
  const previous = compareCassette(live)
  assert.equal(model.shell, 12000)
  const door = model.archOpeningRegister.GROUND.find(o => o.id==='plant-replacement')
  assert.equal(door.wall,'outer-east')
  assert.equal(previous.operationalPermission,false)
  assert.equal(previous.actualReactions,null)
  const mat = read('mat/studies/whole-house-service-baseline.json')
  const rwt = read('rwt/studies/selected-receiving-interface.json')
  const framedBay=read('had/studies/inlet-framed-bay.json')
  const threshold=read('mat/studies/plant-threshold.json')
  const [dx0,dx1,dy0,dy1]=threshold.dock.plan
  const waterJoin=model.architecturalServices.eastWaterJoin
  assert.deepEqual(waterJoin.replacementDoor.rawY,[door.centre-door.width/2,door.centre+door.width/2])
  return {
    source: { house: occupied.id, inputs: occupied.inputs, occupiedExchange: previous.sourceDigest,
      receiver: sha(readFileSync(new URL('rwt/studies/selected-receiving-interface.json',project))),
      material: sha(readFileSync(new URL('mat/studies/whole-house-service-baseline.json',project))),
      framedBayComparison:sha(readFileSync(new URL('had/studies/inlet-framed-bay.json',project))),
      dock:sha(readFileSync(new URL('mat/studies/plant-threshold.json',project))) },
    house: [0,0,model.shell,model.shell],
    door: { rawY: [door.centre-door.width/2,door.centre+door.width/2], spring: door.spring, head: door.head,
      cargoHead: live.services.plant.cylinder.minDoor[1] },
    cylinder: { centre: live.services.plant.cylinder.centre, diameter: live.services.plant.cylinder.body[2] },
    previous: { gauge: previous.geometry.cargoMm, turnFirstLeg: previous.eastDraw, relief: previous.ports.relief,
      route: previous.route, interior: previous.interior, rest: previous.destination.restMm, statuses: previous.status,
      actualReactions: previous.actualReactions, branches: previous.basis.paths.map(({id,points,removable})=>({id,points,removable})), storedLitres: previous.basis.actualDrainableLitres },
    exclusions: { dock:[dx0,dy0,dx1-dx0,dy1-dy0], heatPump: mat.heat.outdoorStation.reservedClearSite, eastReceiver: rwt.east.receiverBounds,
      eastSpill: rwt.east.blockedOutletSpill.requiredContinuation },
    utilityStage:{alongY:utilityStage.alongMM,normal:utilityStage.outwardNormalMM,deckZ:utilityStage.deckZ,completeTopZ:utilityStage.completeTopZ,feet:utilityStage.feet},
    earlierFramedBay:{status:framedBay.status,frameY:framedBay.frame.y,structuralY:framedBay.frame.structuralEnvelopeY,weatherFaceX:framedBay.frame.wallX[1],
      pipes:framedBay.drainage.pipes.map(({id,y,bodyY,bodyZ,doglegPlanVertices})=>({id,y,bodyY,bodyZ,doglegPlanVertices})),spill:framedBay.drainage.spill},
    retainedTrunk:waterJoin.updatedFrontTrunk,
    previousHeatPath:mat.heat.outdoorStation.hydraulicPath, pipeInsulation:mat.pipeInsulation,
    furniture: Object.fromEntries(['service-emitter-plant-N','plant-controls','plant-riser'].map(id=>[id,model.groundFurniture[id]]))
  }
}

export function comparePavilion(b, c) {
  assert.equal(c.schema,'had-external-wet-pavilion/1')
  assert.equal(c.units,'mm')
  assert.deepEqual([c.house.width,c.house.depth],b.house.slice(2))
  assert.equal(c.house.id,'RH-LAYOUT-REVISION-02')
  const {pavilion:p,store:s,buffer:f,transom:t,indoorStation:i,outsideChase:h,siteEvidence:e,alternateHigh:a}=c
  assert.ok(rect(p.rect) && [p.wallReservation,p.divider,p.storeBayWidth,p.clearHeight,p.workingDepth].every(positive))
  assert.equal(p.siteGradeZ,null,'No surveyed site datum admitted')
  assert.ok(Object.values(e).every(v=>v===null),'Site/product evidence not admitted in this comparison')
  assert.ok([s,f].every(x=>[x.movingWidth,x.movingHeight,x.bodyWidth,x.settingEach,x.doorWidth,x.doorHeight].every(positive)))
  assert.ok(rect(i.rect)&&finite(i.bodyCentre,2)&&[i.bodyRadius,i.shoulderZ,i.reach,i.gripX].every(positive))
  assert.ok(finite(t.centresY,5)&&[t.centreLocalZ,t.sleeveDiameter,t.settingEach].every(positive))
  assert.deepEqual(t.services,['plant-cold','dhw-hot','dhw-return','heating-flow','heating-return'])
  assert.ok(Array.isArray(i.gripsYZ)&&i.gripsYZ.length===t.services.length&&i.gripsYZ.every(v=>finite(v,2)))
  assert.equal(new Set(i.gripsYZ.map(v=>v.join(','))).size,5)
  assert.ok(finite(h.atEastWallY,2)&&h.atEastWallY[0]<h.atEastWallY[1]&&h.localZ[0]===null&&h.localZ[1]===t.centreLocalZ&&(h.completeWallProjection===null||positive(h.completeWallProjection)))
  assert.ok(a.pathXY.length===4&&a.pathXY.every(v=>finite(v,2))&&[a.centreLocalZ,a.bandWidth,a.bandHeight,a.settingEach].every(positive))
  assert.ok(a.actualExternalBand===null&&a.supportAndDrain===null&&a.transomFanOut===null)
  assert.equal(a.pathXY[0][1],a.pathXY[1][1]);assert.equal(a.pathXY[1][0],a.pathXY[2][0]);assert.equal(a.pathXY[2][1],a.pathXY[3][1]);assert.ok(a.pathXY[3][0]>=b.house[2])
  const [x,y,w,d]=p.rect,wall=p.wallReservation
  const clear=[x+wall,y+wall,w-2*wall,d-2*wall]
  const bayWidth=clear[2]-p.divider-p.storeBayWidth
  assert.ok(positive(bayWidth)&&positive(clear[3]))
  const storeBay=[clear[0],clear[1],p.storeBayWidth,clear[3]]
  const bufferBay=[clear[0]+p.storeBayWidth+p.divider,clear[1],bayWidth,clear[3]]
  const working=[x,y-p.workingDepth,w,p.workingDepth]
  const exclusions=b.exclusions
  const externalGaps=Object.fromEntries(Object.entries(exclusions).map(([k,r])=>[k,{bodyGap:gap(p.rect,r),workingGap:gap(working,r),intersects:overlap(p.rect,r)||overlap(working,r)}]))
  const equipment=(a, bay)=>({
    clearBay:bay, sideReserve:bay[2]-a.movingWidth-a.bodyWidth-2*a.settingEach,
    doorWidthReserve:a.doorWidth-a.movingWidth-2*a.settingEach,
    doorHeightReserve:a.doorHeight-a.movingHeight-2*a.settingEach,
    clearHeightReserve:p.clearHeight-a.movingHeight-2*a.settingEach,
    clearDepthReserve:bay[3]-a.movingWidth-2*a.settingEach,
    firstRestWidthReserve:bay[2]-a.movingWidth-2*a.settingEach,
    doorCentre:bay[0]+bay[2]/2
  })
  const eq={store:equipment(s,storeBay),buffer:equipment(f,bufferBay)}
  const r=t.sleeveDiameter/2+t.settingEach
  const ys=[...t.centresY].sort((a,b)=>a-b)
  const diam=b.pipeInsulation.pipeBodiesAndInsulatedOD
  const jacketOD=[diam.cold22,diam.hot22,diam.return15,diam.heat32,diam.heat32]
  const transom={ ports:t.services.map((id,j)=>({id,centre:[b.house[2],t.centresY[j],t.centreLocalZ], sleeve:t.sleeveDiameter,
      currentInternalJacketOD:jacketOD[j],rawRadialBudget:(t.sleeveDiameter-jacketOD[j])/2,
      radialBudgetIfSettingEccentric:(t.sleeveDiameter-jacketOD[j])/2-t.settingEach})),
    exteriorPrimary50RadialOD:diam.heat32+2*(50-b.pipeInsulation.selectedInternalRadialThickness),
    exteriorPrimaryRawBoreFit:t.sleeveDiameter>=diam.heat32+2*(50-b.pipeInsulation.selectedInternalRadialThickness), actualThermalTransition:null,
    sideReserve:Math.min(ys[0]-r-b.door.rawY[0],b.door.rawY[1]-ys[4]-r),
    siblingReserve:Math.min(...ys.slice(1).map((v,j)=>v-ys[j]-2*r)),
    lowerReserve:t.centreLocalZ-r-b.door.cargoHead,upperReserve:b.door.spring-t.centreLocalZ-r,
    actualFrameSweep:null, actualSpoolSupports:null, containment:null }
  const corners=[[i.rect[0],i.rect[1]],[i.rect[0]+i.rect[2],i.rect[1]],[i.rect[0],i.rect[1]+i.rect[3]],[i.rect[0]+i.rect[2],i.rect[1]+i.rect[3]]]
  const frameReserve=b.cylinder.diameter/2-Math.max(...corners.map(v=>Math.hypot(v[0]-b.cylinder.centre[0],v[1]-b.cylinder.centre[1])))
  const stance={ frameReserve,bodyToFrame:pointGap(i.bodyCentre,i.rect)-i.bodyRadius,
    bodyToGripX:i.bodyCentre[0]-i.gripX-i.bodyRadius,
    maxReach:Math.max(...i.gripsYZ.map(([gy,gz])=>Math.hypot(i.bodyCentre[0]-i.gripX,i.bodyCentre[1]-gy,i.shoulderZ-gz))),
    retainedFurniture:Object.fromEntries(Object.entries(b.furniture).map(([id,r])=>[id,pointGap(i.bodyCentre,r)-i.bodyRadius])),
    approach:[[11570.5,4575],[i.bodyCentre[0],4575],i.bodyCentre], actualSweptRoute:null,
    cutPairs:t.services.map((id,j)=>({id,grip:[i.gripX,...i.gripsYZ[j]], independentlySupported:null, actualValveAndTool:null, drainAndProof:null})) }
  const sharedY=Math.max(0,Math.min(h.atEastWallY[1],b.utilityStage.alongY[1])-Math.max(h.atEastWallY[0],b.utilityStage.alongY[0]))
  const chase={...h, utilityRenewal:b.utilityStage, sharedStageY:sharedY,
    maximumOutwardBeforeStageContact:sharedY>0?b.utilityStage.normal[0]:null,
    priorFramedBay:b.earlierFramedBay, retainedFrontTrunk:b.retainedTrunk, previousHeatPath:b.previousHeatPath,
    wholeChaseCompatible:null, completePathProved:false}
  const hp=b.exclusions.heatPump, cornerReserve=Math.SQRT2*a.bandWidth/2+a.settingEach
  const alternateHigh={...a, basis:'bounded internal-band silhouette only; not exterior insulation or supported containment',
    southHPReserve:hp[1]-a.pathXY[0][1]-cornerReserve,
    westHPReserve:hp[0]-a.pathXY[1][0]-cornerReserve,
    stageTopReserve:a.centreLocalZ-a.bandHeight/2-a.settingEach-b.utilityStage.completeTopZ,
    lowerDoorReserve:a.centreLocalZ-a.bandHeight/2-a.settingEach-b.door.cargoHead,
    nearWallReserve:a.pathXY[3][0]-b.earlierFramedBay.weatherFaceX-cornerReserve,
    rejectedUnshortenedEndpointReserve:b.house[2]-b.earlierFramedBay.weatherFaceX-cornerReserve,
    unshortenedBandCrossesOldRingZ:a.centreLocalZ-a.bandHeight/2-a.settingEach < b.door.head+215,
    nominalFanOutMinSpan:ys[4]-ys[0]+2*r,
    verticalReachFromExistingStage:a.centreLocalZ-(b.utilityStage.deckZ+i.shoulderZ),
    raisedDeckBodyTop:a.centreLocalZ-i.reach-i.shoulderZ+2000,
    pavilionNorthShellOverlap:Math.max(0,p.rect[1]+p.rect[3]+a.bandWidth/2+a.settingEach-a.pathXY[0][1]),
    existingStageMaintenanceFits:false, upperWallPenetrationPermitted:false, completeContainmentDepth:null,
    completeRouteProved:false}
  const stoppedLegLengths=a.pathXY.slice(1).map((v,j)=>Math.hypot(v[0]-a.pathXY[j][0],v[1]-a.pathXY[j][1]))
  const stoppedApproachMm=stoppedLegLengths[1]+stoppedLegLengths[2]
  const doorApproachIncludingUnprovedFanMm=stoppedApproachMm+a.pathXY[3][0]-b.house[2]
  const depthBudget=alternateHigh.stageTopReserve-25
  alternateHigh.containmentTrial={
    stoppedApproachMm,stoppedTotalMm:stoppedLegLengths.reduce((a,v)=>a+v,0),doorApproachIncludingUnprovedFanMm,
    illustrativeExtraDepthBudget:depthBudget,
    stoppedFallAt1in100:stoppedApproachMm/100, stoppedFallAt1in40:stoppedApproachMm/40,
    completeDoorFallAt1in100:doorApproachIncludingUnprovedFanMm/100, completeDoorFallAt1in40:doorApproachIncludingUnprovedFanMm/40,
    adoptedFall:null,capacity:null
  }
  const alternateClear=Math.min(alternateHigh.southHPReserve,alternateHigh.westHPReserve,alternateHigh.stageTopReserve,alternateHigh.lowerDoorReserve,alternateHigh.nearWallReserve)>=0
  alternateHigh.boundedProfileFits=alternateClear
  const diagnostics=[]
  const bad=(condition,code)=>{if(condition)diagnostics.push(code)}
  bad(overlap(p.rect,b.house)||overlap(working,b.house)||Object.values(externalGaps).some(v=>v.intersects),'protected-plan-overlap')
  for(const [name,v] of Object.entries(eq)) bad(Object.entries(v).some(([k,n])=>k.endsWith('Reserve')&&n<0),name+'-envelope')
  bad(Math.min(transom.sideReserve,transom.siblingReserve,transom.lowerReserve,transom.upperReserve,...transom.ports.map(v=>v.rawRadialBudget))<0,'transom-clearance')
  bad(frameReserve<0||stance.bodyToFrame<0||stance.bodyToGripX<0||stance.maxReach>i.reach||Object.values(stance.retainedFurniture).some(v=>v<0),'indoor-cut-geometry')
  bad(h.atEastWallY[0]<2650||h.atEastWallY[1]>3400,'outside-chase-exclusion')
  bad(sharedY>0&&h.completeWallProjection!==null&&h.completeWallProjection>=b.utilityStage.normal[0],'utility-stage-chase-contact')
  const holds=['surveyed grade and dry receiving/access','independent stationary base and actual supported release/rest/return',
    'five complete supported insulated through-transom spools, actual fittings/parting/counterhold and continuous tool sweeps',
    'external chase shares 230mm Y with the actual Utility service stage; no admitted projection or continuous route. Earlier framed bay/drains comparison cannot coexist without requalification. Reconnect actual front trunk and retire/recompute prior HP crossing.',
    'actual local cold/hot/return/heating cuts and zero-energy confirmation; no bypass; no isolation of directly sensing relief',
    'actual joint source curve and simultaneous 20/45 L/min (65 shared), complete external length/elevation/pressure losses',
    'independent external wet receiving incl blocked/common obstruction or submerged outlet and stored max inventory/failed nonreturn',
    'frost-safe power-loss, thermal/support and moisture/weather/fire continuity; separate roof runoff without house receiver credit',
    'actual vessel useful volume, material and pressure approval; actual wet/drained mass, CG, bearing and movements',
    'withdraw old internal cold transfer and vessel/return branch once new topology passes; retain Utility direct cold and own indoor cut',
    'reconcile changed occupied services and 52-head load model; no inherited reaction or approval']
  const productComparisons=[
    {id:'Dutypoint EUHPC50045V-DR',source:'https://www.dutypoint.com/app/uploads/2025/11/EUHPC50045V-DR.pdf', nominalLitres:500, drawOffReheatBasisLitres:350, bare:[756,1690], listedMassKg:90, pressureBar:4.5, approvedAt3point5:false, usefulLitres:null},
    {id:'Adveco SSB-E500',source:'https://adveco.co/wp-content/uploads/2021/04/TR200035.r6-SSB-E-Stainless-Steel-Buffer-Electric-Data-Sheet-1.pdf', statedLitres:481,bare:[850,1785],listedMassKg:124, pressureBar:6, manufacturerSideClearEach:500, manufacturerSideReserve:storeBay[2]-850-1000,approvedAt3point5:false,usefulLitres:null}
  ].map(v=>({...v,bareGaugeReserve:[s.movingWidth-v.bare[0],s.movingHeight-v.bare[1]],selected:false}))
  return {schema:'had-external-wet-pavilion-result/1',source:b.source, designDevelopmentOnly:true,adoptedHouse:false,siteAccepted:false,
    permission:false, old: b.previous, house:b.house, pavilion:{body:p.rect,clear,working, grossM2:w*d/1e6,workingM2:w*p.workingDepth/1e6,exclusions:externalGaps,siteGradeZ:null,actualRoofReceiver:null,protectedPlan:{...b.exclusions,utilityStage:[b.house[2]+b.utilityStage.normal[0],b.utilityStage.alongY[0],b.utilityStage.normal[1]-b.utilityStage.normal[0],b.utilityStage.alongY[1]-b.utilityStage.alongY[0]]}},
    equipment:eq, transom, indoorStation:stance, chase, alternateHigh, productComparisons,
    productWidthSensitivity:{candidateOnly:true, grossWidth:w+200, storeClear:p.storeBayWidth+200, bufferClear:bayWidth, stillRequiresSiteCheck:true},
    geometryScreen:diagnostics.length===0,geometryScope:'Declared local envelopes only; unknown stage projection, lower chase/drain and actual leaf/tool clearances withhold complete geometry.',completeGeometryScreen:false,diagnostics,holds,
    actualDrainableLitres:null,actualReactions:null,operationalPermission:false,completeRouteProved:false}
}

export function drawPavilion(r,c) {
  const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;')
  const title=(x,y,v)=>'<text x="'+x+'" y="'+y+'" font-size="17" font-weight="600">'+esc(v)+'</text>'
  const text=(x,y,v)=>'<text x="'+x+'" y="'+y+'" font-size="12">'+esc(v)+'</text>'
  const rect=(x,y,w,h,stroke,fill='none',id='')=>'<rect id="'+id+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.2"/>'
  const line=(points,colour,style='')=>'<polyline points="'+points.map(v=>v.join(',')).join(' ')+'" stroke="'+colour+'" stroke-width="2" fill="none" '+style+'/>'
  const scale=.036, X=x=>38+x*scale, Y=y=>515-y*scale
  const box=(a,colour,fill,id)=>rect(X(a[0]),Y(a[1]+a[3]),a[2]*scale,a[3]*scale,colour,fill,id)
  const blue='#315b88',red='#b54b34',green='#30675b',grey='#7a8279',ochre='#977f40'
  const {heatPump:hp,utilityStage:stage,dock}=r.pavilion.protectedPlan
  const port=r.alternateHigh.pathXY[3]
  const marks=[
    title(32,35,'External wet-service pavilion — development comparison'),
    text(32,56,'Retained 12 × 12 m main house | millimetres | no site grade, fitted route or product approval'),
    box(r.house,grey,'#f6f4ed','house'),box(hp,ochre,'#f2ebd8','heat-pump'),
    box(dock,grey,'#e9eae4','retained-dock'),box(stage,red,'#f3e3dc','utility-renewal'),
    box(r.pavilion.body,green,'#dcebe3','pavilion'),box(r.pavilion.working,green,'#f1f4ee','working-strip'),
    line(r.alternateHigh.pathXY.map(q=>[X(q[0]),Y(q[1])]),blue,'stroke-dasharray="5 4"'),
    line([[X(port[0]),Y(4575)],[X(12090),Y(4575)]],red,'stroke-dasharray="3 3"'),
    box([r.house[2],r.chase.atEastWallY[0],r.chase.maximumOutwardBeforeStageContact??0,r.chase.atEastWallY[1]-r.chase.atEastWallY[0]],red,'#b54b34','held-low-chase'),
    title(60,106,'01   Site plan reservation'),text(60,129,'House outline fixed; pavilion/working field conditional'),
    text(60,473,'Main house'),text(60,492,'12000 × 12000'),
    text(529,288,'HP exclusion'),text(465,332,'Dock'),text(485,458,'Utility stage'),
    text(548,516,r.pavilion.body[2]+' × '+r.pavilion.body[3]),text(548,565,r.pavilion.working[3]+' grade working'),
    line([[X(12750),Y(4575)],[560,320],[654,320]],red),text(562,316,'STOP: fan-down held'),
    line([[X(12750),Y(2250)],[479,570],[350,570]],blue),text(350,587,'High silhouette Z3200 only'),
    text(32,609,'Lower chase shares '+r.chase.sharedStageY+' in Y with actual Utility renewal stage.'),text(32,628,'High silhouette leaves '+Math.round(Math.min(r.alternateHigh.southHPReserve,r.alternateHigh.westHPReserve))+' to HP and '+r.alternateHigh.stageTopReserve+' above stage; actual renewal, supports and wet capture held.'),
    line([[32,655],[104,655]],grey),text(32,675,'2 m plan scale'),
    title(735,88,'02   Pavilion plan — local clearance'),
    text(735,110,r.pavilion.body[2]+' × '+r.pavilion.body[3]+' gross; separate grade-accessible bays'),
  ]
  const p=r.pavilion.body,k=.107, ox=748,oy=360
  const qx=x=>ox+(x-p[0])*k,qy=y=>oy-(y-p[1])*k
  const pbox=(a,stroke,fill,id)=>rect(qx(a[0]),qy(a[1]+a[3]),a[2]*k,a[3]*k,stroke,fill,id)
  marks.push(pbox(p,green,'#edf2eb','pavilion-detail'),pbox(r.pavilion.working,green,'#f5f5ef','detail-work'),pbox(r.equipment.store.clearBay,green,'white','store-bay'),pbox(r.equipment.buffer.clearBay,green,'white','buffer-bay'))
  const bays=[['Store',r.equipment.store,c.store],['Buffer',r.equipment.buffer,c.buffer]]
  for(const [name,bay,eq] of bays){
    const cx=qx(bay.doorCentre),cy=qy(bay.clearBay[1]+bay.clearBay[3]*.58),rad=eq.movingWidth*k/2
    marks.push('<circle cx="'+cx+'" cy="'+cy+'" r="'+rad+'" fill="#dcebe3" stroke="'+green+'" stroke-dasharray="3 3"/>')
    marks.push(text(qx(bay.clearBay[0])+10,qy(bay.clearBay[1]+bay.clearBay[3])+15,name+' '+bay.clearBay[2]+' clear'),
      text(cx-29,cy+4,'Ø'+eq.movingWidth+' gauge'),
      line([[cx-eq.doorWidth*k/2,oy],[cx+eq.doorWidth*k/2,oy]],blue),
      text(cx-40,oy+20,eq.doorWidth+' door'))
  }
  marks.push(text(760,oy+134,r.pavilion.working[3]+' independent working / first-rest reservation'),
    title(735,552,'03   East arch transom — local section'),
    text(735,572,'1400 raw; 1000 × 2300 retained exit'),
    text(965,592,'5 × Ø110 sleeves'),
    text(965,610,'60 to head / spring'),
    text(965,628,'30 sibling reserve'),
    text(965,646,'Actual frame / fan-out held'),
    text(965,664,'No upper-wall penetration'))
  const sx=755,sy=820,sk=.087
  marks.push(rect(sx,sy-2550*sk,1400*sk,2550*sk,grey,'#f6f4ed','raw-arch-reservation'),rect(sx+200*sk,sy-2300*sk,1000*sk,2300*sk,green,'white','retained-door'))
  for(const v of r.transom.ports) marks.push('<circle cx="'+(sx+(v.centre[1]-3900)*sk)+'" cy="'+(sy-v.centre[2]*sk)+'" r="'+(v.sleeve/2*sk)+'" fill="'+green+'"/>')
  marks.push(text(965,702,'Store '+c.store.movingWidth+' × '+c.store.movingHeight+' complete gauge'),text(965,720,'Door settings consume nominal reserve.'),text(965,738,'Site, bearing and operation held.'))
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1220 850" width="1220" height="850" font-family="sans-serif" fill="#23362f"><title>External wet pavilion: conditional plan and transom section</title><rect width="1220" height="850" fill="#fcfaf4"/><line x1="710" y1="72" x2="710" y2="830" stroke="#ced4c9"/>'+marks.join('')+'</svg>\n'
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const c=readCase(),r=comparePavilion(await readBasis(),c)
  for(const [ext,data] of [['json',JSON.stringify(r,null,2)+'\n'],['svg',drawPavilion(r,c)]]){
    const file=new URL('./external-wet-pavilion-result.'+ext,import.meta.url)
    if(process.argv[2]==='--write') writeFileSync(file,data)
    else {assert.equal(process.argv[2],'--check');assert.equal(readFileSync(file,'utf8'),data,'stale pavilion '+ext)}
  }
  console.log(r.geometryScreen,r.diagnostics,r.holds.length)
}
