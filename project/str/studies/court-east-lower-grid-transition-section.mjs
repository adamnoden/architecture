import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
// Reject stale or hand-edited geometry before rendering: the exact study
// replay revalidates its selected cage/source identities and all controls.
execFileSync(process.execPath,['--import','tsx',fileURLToPath(new URL('court-east-lower-grid-transition.mjs',import.meta.url)),'--check'],{cwd:fileURLToPath(new URL('../../../',import.meta.url)),stdio:'pipe'})
const study=read('court-east-lower-grid-transition-replay.json'),s=study.selected,c=s.candidate,a=read('court-east-anchor-cage-layout.json').anchor,haunch=study.proposedLocalRearForm.comparison.localRearFormComparison
const grid=read('current-house-grid.json'),restraint=read('court-east-restraint-replay.json'),p30=grid.heads.find(h=>h.id==='P30'),p37=grid.heads.find(h=>h.id==='P37'),receiver=restraint.candidate.receiver.headCentreXYMm
if(c.id!=='joined-P37-H20-grid-elevation-transition'||(c.yEast??c.y)!==c.y||p30.capZ.join()!==p37.capZ.join()||![a.upperDuctBoxXYZXYZMm,a.lowerDuctBoxXYZXYZMm,a.plateBoxXYZXYZMm].every(b=>b[1]<=c.y&&c.y<=b[4]))throw Error('Selected section plane or cap stock no longer matches renderer')
const capZ=p30.capZ,westX=s.commonCapsXY[0][0],eastX=s.commonCapsXY[1][2],plate=a.plateBoxXYZXYZMm
const chord=(xy,d)=>Math.sqrt((d/2)**2-(c.y-xy[1])**2),shaft30=chord(p30.xy,p30.shaftDiameter),shaft37=chord(receiver,p37.shaftDiameter)
if(!Number.isFinite(shaft30)||!Number.isFinite(shaft37))throw Error('Selected section no longer cuts actual shaft stock')
const sign=n=>(n<0?'−':'+')+Math.abs(n).toFixed(3),zLabel=n=>n<0?'−'+Math.abs(n):String(n)

const sc=.37,X=x=>70+(x-6350)*sc,Y=z=>97-z*sc,F=n=>Number(n.toFixed(3))
const xz=p=>[F(X(p[0])),F(Y(p[2]))].join(' ')
const line=(x1,y1,x2,y2,attrs='')=>`<line x1="${F(x1)}" y1="${F(y1)}" x2="${F(x2)}" y2="${F(y2)}" ${attrs}/>`
const rect=(x0,z0,x1,z1,attrs='')=>`<rect x="${F(X(x0))}" y="${F(Y(z1))}" width="${F((x1-x0)*sc)}" height="${F((z1-z0)*sc)}" ${attrs}/>`
const text=(x,y,t,attrs='')=>`<text x="${F(x)}" y="${F(y)}" ${attrs}>${t}</text>`
const dim=(a,b,y,label)=>{
 const x1=X(a),x2=X(b)
 return line(x1,y-12,x1,y+7,'stroke="#64748b"')+line(x2,y-12,x2,y+7,'stroke="#64748b"')+line(x1,y,x2,y,'stroke="#334155" marker-start="url(#arrow)" marker-end="url(#arrow)"')+text((x1+x2)/2,y-5,label,'text-anchor="middle" font-size="13"')
}
const label=(x,z,px,py,t)=>line(X(x),Y(z),px,py-4,'stroke="#475569"')+text(px+3,py,t,'font-size="13"')
const p=s.route.segments, path='M '+xz(p[0].a)+p.map(v=>v.kind==='line'?' L '+xz(v.b):` A ${c.bendRadius*sc} ${c.bendRadius*sc} 0 0 ${v.normal[1]>0?1:0} ${xz(v.b)}`).join('')
let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1240" height="620" viewBox="0 0 1240 620">
<defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="4" refY="3" orient="auto-start-reverse"><path d="M0 0 L6 3 L0 6" fill="none" stroke="#334155"/></marker><pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V9" stroke="#c4cdd4"/></pattern></defs><rect width="1240" height="620" fill="white"/><g font-family="Arial, Helvetica, sans-serif" fill="#152631" stroke-width="1">
${text(36,33,'COURT EAST   |   LOWER GRID — CONTINUOUS H'+c.diameterMm+' RESERVATION','font-size="21" font-weight="bold"')}
${text(36,56,'Section at Y'+c.y+' mm · source coordinates / ground FFL datum · equal X–Z scale','font-size="14"')}
${rect(c.startX,s.westLowTie.z[0],s.westLowTie.b[0],s.westLowTie.z[1],'fill="#e8edf0" stroke="#64748b"')}
${rect(s.eastRearArm.a[0],s.eastRearArm.z[0],haunch[3]+80,s.eastRearArm.z[1],'fill="#e8edf0" stroke="#64748b"')}
${rect(westX,capZ[0],eastX,capZ[1],'fill="#e8edf0" stroke="#334155"')}
${rect(westX,capZ[0],eastX,capZ[1],'fill="url(#hatch)" stroke="none"')}
${line(X(s.commonCapsXY[1][0]),Y(capZ[1]),X(s.commonCapsXY[1][0]),Y(capZ[0]),'stroke="#60717d" stroke-dasharray="4 4"')}
${line(X(s.commonCapsXY[0][2]),Y(capZ[1]),X(s.commonCapsXY[0][2]),Y(capZ[0]),'stroke="#60717d" stroke-dasharray="4 4"')}
${rect(haunch[0],haunch[2],haunch[3],haunch[5],'fill="none" stroke="#0f766e" stroke-dasharray="5 4" stroke-width="1.5"')}
${rect(p30.xy[0]-shaft30,capZ[0]-150,p30.xy[0]+shaft30,capZ[0],'fill="#e8edf0" stroke="#64748b"')}
${rect(receiver[0]-shaft37,capZ[0]-150,receiver[0]+shaft37,capZ[0],'fill="#e8edf0" stroke="#64748b"')}
${rect(a.upperDuctBoxXYZXYZMm[0],a.upperDuctBoxXYZXYZMm[2],a.upperDuctBoxXYZXYZMm[3],a.upperDuctBoxXYZXYZMm[5],'fill="white" stroke="#64748b" stroke-dasharray="4 3"')}
${rect(a.lowerDuctBoxXYZXYZMm[0],a.lowerDuctBoxXYZXYZMm[2],a.lowerDuctBoxXYZXYZMm[3],a.lowerDuctBoxXYZXYZMm[5],'fill="white" stroke="#64748b"')}
${rect(a.plateBoxXYZXYZMm[0],a.plateBoxXYZXYZMm[2],a.plateBoxXYZXYZMm[3],a.plateBoxXYZXYZMm[5],'fill="#233646" stroke="#233646"')}
<path d="${path}" fill="none" stroke="#a22c17" stroke-width="${c.diameterMm*sc}" stroke-linecap="butt" stroke-linejoin="round"/>
${text(X(6570),Y(-588),'West low tie, retained','font-size="13"')}
${text(X(8700),Y(-220),'Actual rear-E arm','font-size="13"')}
${text(X(7230),Y(-220),'P30 + relocated P37 common cap','font-size="13"')}
${label((plate[0]+plate[3])/2,(plate[2]+plate[5])/2,X(8010),Y(-460),(plate[3]-plate[0])+' × '+(plate[4]-plate[1])+' plate (section)')}
${label(c.rampStartX,c.zWest,X(7590),Y(-690),'R'+c.bendRadius+' transition')}
${label(c.rampEndX,c.zEast,X(8420),Y(-520),'R'+c.bendRadius+' transition')}
${line(X(haunch[3]),Y(haunch[2]),X(haunch[3]),Y(-770)-7,'stroke="#0f766e"')}
${text(X(haunch[3])-3,Y(-770),'Local haunch trial (not adopted)','font-size="13" text-anchor="end"')}
${text(X(6490),Y(-680),'H'+c.diameterMm+' at Z'+zLabel(c.zWest),'font-size="13" font-weight="bold" fill="#a22c17"')}
${text(X(8540),Y(-607),'Z'+zLabel(c.zEast),'font-size="13" font-weight="bold" fill="#a22c17"')}
${line(X(c.rampStartX),Y(c.zWest)-9,X(c.rampStartX),448,'stroke="#a22c17" stroke-dasharray="3 3"')}
${line(X(c.rampEndX),Y(c.zEast)-9,X(c.rampEndX),448,'stroke="#a22c17" stroke-dasharray="3 3"')}
${dim(c.rampStartX,c.rampEndX,448,(c.rampEndX-c.rampStartX)+' rise '+s.route.verticalRiseMm)}
${dim(c.startX,westX,478,(westX-c.startX)+' space')}
${dim(westX,eastX,478,(eastX-westX)+' common cap X')}
${dim(eastX,c.endX,478,(c.endX-eastX)+' space')}
${[c.startX,westX,eastX,c.endX].map(x=>text(X(x),498,'X'+x,'font-size="12" text-anchor="middle"')).join('')}
${text(36,526,'Common-jig P37 crossings: min '+sign(s.minimum.residualMm)+' mm (relative XYZ '+s.minimum.requiredRelativeSetoutXYZMm.join('/')+'); independent gives '+sign(study.adverse.independentSamePath.minimum.residualMm)+' mm.','font-size="14"')}
${text(36,547,'Independent anchor / historical P30 cube '+s.independentCrossingReserve.find(v=>v.id==='rod-stub').requiredRelativeSetoutXYZMm.join('/')+' checked. Rear-E cover '+sign(s.coverReserveMm.east)+' mm only with relative form/bar '+study.requiredControl.relativeFormAndBarToleranceMm+'.','font-size="14"')}
${text(36,568,'Independent forms fail '+sign(study.adverse.independentForms.coverReserveMm.east)+' mm; proposed local haunch '+sign(study.proposedLocalRearForm.comparison.coverReserveMm.east)+' mm. X'+haunch[0]+'–'+haunch[3]+', Y'+haunch[1]+'–'+haunch[4]+', Z'+zLabel(haunch[2])+'…'+zLabel(haunch[5])+'.','font-size="14"')}
${text(36,591,'Single continuous bar geometry only — complete reinforcement, assembly closure, bond, capacity and soil held.','font-size="14" font-weight="bold"')}
</g></svg>\n`
const out=new URL('court-east-lower-grid-transition-section.svg',import.meta.url)
if(process.argv.includes('--check')){if(readFileSync(out,'utf8')!==svg)throw Error('Stale dimensioned grid transition section')}
else writeFileSync(out,svg)
