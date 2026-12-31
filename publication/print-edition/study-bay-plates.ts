import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const hash = (s: string | Buffer) => createHash('sha256').update(s).digest('hex')
const pins = {
  'project/ias/studies/crafted-study-eye-level-day.svg': '7cbfb161cb5c6d006d2d339de26eaebf52bf9c1671f02f51402922146c3a7ec9',
  'project/ias/studies/removable-study-bay/results.json': 'df0d9ed5524fd051ecc1761ed8cb8a3e9780ace39b236ac95bc6206128e085e3',
  'project/ias/studies/removable-study-bay/request.json': 'b473995b79ce42489fba130bb158a6d3967f1967b3f1675cc4846e8785161cb6',
  'compiler/reference-house/current-design/assemblies/study-bay-trial.ts': '31964d5549e84de04eca44b44d04127001bff0117d39125714868403def8bcdb',
} as const
export const studyBaySourcePaths = Object.freeze(Object.keys(pins))
type Point = [number, number, number]
type Trial = { source: { kitBindingDigest: string; assemblyInputDigest: string; digest: string }; state: string;
  selected: { trialFaceXZMm: number[]; sizeMm: number[]; coreYMm: number; finishYMm: number }; claims: {physicalEvidence:boolean; installedAcceptance:boolean};
  request: {parameters: {drawMm:number;padFrontFromCoreMm:number;landThicknessMm:number}};
  geometry: {retainers: {centreXZMm:number[]}[]; pulls:{centreXZMm:number[]}[]; lands:{centreXMm:number;widthMm:number;topZMm:number;fromCoreYMm:number[]}[]};
  checks:{backingEndFromCoreMm:number} }
const r = (n:number) => Number(n.toFixed(3))
const xml = (s:string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const decode = (s:string) => s.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&')
function frame(name:string, body:string, metadata:unknown, height=152) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="138mm" height="${height}mm" viewBox="0 0 138 ${height}" data-scale="NTS"><title>${name}</title><desc>Unselected fixed room context and proposed guarded no-lift trial. Illustration only; explanatory colour and fixing-position symbols are not selected finishes or hardware profiles. No installed, material, capacity, handling or appearance acceptance.</desc><metadata>${xml(JSON.stringify(metadata))}</metadata><style>text{font:3.1px Arial,sans-serif;fill:#292820}line,path,rect,circle,polygon{stroke-linejoin:round} .ink{stroke:#292820;stroke-width:.22;fill:none}.dim{stroke:#77766d;stroke-width:.15;fill:none}.oak{fill:#c7a574;stroke:#292820;stroke-width:.22}.fixed{fill:#e7e5df;stroke:#292820;stroke-width:.22}</style><rect width="138" height="${height}" fill="white"/>${body}</svg>\n`
}

/** Print-only presentation. All physical positions come from the pinned trial receipt. */
export function composeStudyBayPlates(repo:string, read:(path:string)=>Buffer = path=>readFileSync(resolve(repo,path))) {
  const inputs = Object.fromEntries(Object.entries(pins).map(([path,expected]) => {
    const bytes = read(path); if(hash(bytes)!==expected) throw new Error('Study bay source requires review: '+path)
    return [path,bytes.toString()]
  }))
  const parentPath = 'project/ias/studies/crafted-study-eye-level-day.svg'
  const receiptPath = 'project/ias/studies/removable-study-bay/results.json'
  const parent = inputs[parentPath]!, data = JSON.parse(inputs[receiptPath]!), trial = data.current as Trial
  const metadataText = parent.match(/<metadata>([\s\S]*?)<\/metadata>/)?.[1]
  if(!metadataText) throw new Error('Study room camera unavailable')
  const meta = JSON.parse(decode(metadataText))
  if(trial.state!=='trial-geometry-only' || trial.claims.physicalEvidence || trial.claims.installedAcceptance ||
    trial.source.kitBindingDigest!==meta.source.bindingDigest || trial.source.assemblyInputDigest!==meta.source.assemblyInputDigest ||
    trial.geometry.retainers.length!==5 || trial.geometry.pulls.length!==2 || trial.geometry.lands.length!==2)
    throw new Error('Study room and trial evidence do not describe the same guarded proposal')
  const camera=meta.camera as {eyeMm:Point;targetMm:Point;horizontalFieldDegrees:number}
  const subtract=(a:Point,b:Point):Point=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
  const dot=(a:Point,b:Point)=>a.reduce((sum,v,i)=>sum+v*b[i]!,0)
  const cross=(a:Point,b:Point):Point=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  const unit=(a:Point):Point=>a.map(v=>v/Math.hypot(...a)) as Point
  const forward=unit(subtract(camera.targetMm,camera.eyeMm)),right=unit(cross(forward,[0,0,1])),up=cross(right,forward)
  const focal=1000/(2*Math.tan(camera.horizontalFieldDegrees*Math.PI/360))
  const project=(p:Point)=>{const v=subtract(p,camera.eyeMm),z=dot(v,forward);if(z<50)throw new Error('Trial bay outside source camera');return[r(500+focal*dot(v,right)/z),r(500-focal*dot(v,up)/z)]}
  const [x0,z0,x1,z1]=trial.selected.trialFaceXZMm as [number,number,number,number]
  const y=trial.selected.coreYMm+trial.request.parameters.padFrontFromCoreMm+trial.selected.sizeMm[2]!
  const outline=[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]].map(p=>project(p as Point))
  const groups=[...parent.matchAll(/<g\b[^>]*data-study-view="fixed"[^>]*>[\s\S]*?<\/g>/g)]
  const defs=parent.match(/<defs>[\s\S]*?<\/defs>/)?.[0]
  if(groups.length!==1||!defs) throw new Error('Fixed occupied room framing changed')
  let content=groups[0]![0].replace(/\s+transform="[^"]*"/,'')
  // Colour is explanatory ink. Preserve every polygon, position and source ID.
  content=content.replace(/<polygon\b[^>]*>/g,tag=>{
    const id=tag.match(/data-source-id="([^"]+)"/)?.[1]??''
    const fill = /glass/.test(id)?'#e1e9e8':/study-desk/.test(id)?'#8b7052':/study-chair/.test(id)?'#8b8b75':/floor|oak-composition|fixed-strip/.test(id)?'#d2bc99':/wainscot|fixed-field|fixed-shadow|fixed-dado/.test(id)?'#d9c4a3':/grille/.test(id)?'#aaa99b':'#f5f2ea'
    return tag.replace(/fill="[^"]*"/,`fill="${fill}"`).replace(/stroke="(?!none)[^"]*"/,'stroke="#49483f"').replace(/stroke-width="0\.(35|4|5|55|6|65)"/,'stroke-width="1"')
  })
  const provenance={parents:pins,trialDigest:trial.source.digest,camera,trialFaceXZMm:trial.selected.trialFaceXZMm,claims:{installed:false,handling:false,appearanceSelected:false},scope:'Trial location projected into fixed occupied room; not an adopted finish or carrying route'}
  const ax=r((outline[2]![0]+outline[3]![0])*.069), ay=r((outline[2]![1]+outline[3]![1])*.069)
  const context=frame('One lower bay in the occupied Study',`${defs}<g transform="scale(.138)">${content}<polygon points="${outline.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#7f3e26" stroke-width="5"/></g><path d="M${ax},${ay} L22.5,81.5" fill="none" stroke="#7f3e26" stroke-width=".276"/><text x="22.5" y="78" text-anchor="middle">Trial location</text>`,provenance)
  const scale=.12,left=16,top=17,w=trial.selected.sizeMm[0]! * scale,h=trial.selected.sizeMm[1]! * scale
  const point=(a:number[])=>[left+(a[0]!-x0)*scale,top+(z1-a[1]!)*scale]
  let elevation=`<text x="16" y="8">Proposed lower face</text><rect x="${left}" y="${top}" width="${r(w)}" height="${r(h)}" class="oak"/>`
  for(const ret of trial.geometry.retainers){const[x,z]=point(ret.centreXZMm);elevation+=`<circle cx="${r(x!)}" cy="${r(z!)}" r="1.05" fill="#292820"/>`}
  for(const pull of trial.geometry.pulls){const[x,z]=point(pull.centreXZMm);elevation+=`<circle cx="${r(x!)}" cy="${r(z!)}" r="1.5" fill="white" stroke="#292820" stroke-width=".35"/>`}
  for(const land of trial.geometry.lands){const x=left+(land.centreXMm-x0-land.widthMm/2)*scale;elevation+=`<rect x="${r(x)}" y="${r(top+h)}" width="${r(land.widthMm*scale)}" height="${r(trial.request.parameters.landThicknessMm*scale)}" fill="#292820"/>`}
  elevation+=`<path d="M${left},${r(top+h+7)}h${r(w)}m-${r(w)},-2v4m${r(w)},-4v4" class="dim"/><text x="${r(left+w/2)}" y="${r(top+h+13)}" text-anchor="middle">${trial.selected.sizeMm[0]} mm</text><text transform="translate(9,${r(top+h/2)}) rotate(-90)" text-anchor="middle">${trial.selected.sizeMm[1]} mm</text><text x="16" y="130">Five retainers · two pulls</text><text x="16" y="136">Two independent lower bearings</text><text x="16" y="145">Fixing and pull symbols are schematic</text>`
  const sx=77,sy=44,k=.65,p=trial.request.parameters,back=trial.checks.backingEndFromCoreMm,face=p.padFrontFromCoreMm,th=trial.selected.sizeMm[2]!,draw=p.drawMm
  // Local cropped section only: no unqualified support web, anchor or carrying path is drawn.
  const section=`<text x="76" y="8">Local section</text><rect x="${sx}" y="${sy}" width="${r(back*k)}" height="35" class="fixed"/><rect x="${r(sx+face*k)}" y="${sy}" width="${r(th*k)}" height="35" class="oak"/><rect x="${r(sx+(face+draw)*k)}" y="${sy}" width="${r(th*k)}" height="35" fill="none" stroke="#7f3e26" stroke-width=".25" stroke-dasharray="1 1"/>`
  const land=trial.geometry.lands[0]!,landX=sx+land.fromCoreYMm[0]!*k,landW=(land.fromCoreYMm[1]!-land.fromCoreYMm[0]!)*k
  const detail=section+`<rect x="${r(landX)}" y="79" width="${r(landW)}" height="${r(p.landThicknessMm*k)}" fill="#292820"/><line x1="${r(sx+face*k)}" y1="88" x2="${r(sx+(face+draw)*k)}" y2="88" stroke="#7f3e26" stroke-width=".3"/><path d="M${r(sx+(face+draw)*k-2)},86.8l2,1.2l-2,1.2" fill="none" stroke="#7f3e26" stroke-width=".3"/><text x="76" y="97">${draw} mm roomward</text><text x="76" y="103">No release lift</text><text x="76" y="117">Backing and bearings stay</text><text x="76" y="123">${th} mm timber face releases</text>`
  const renewal=frame('A guarded no-lift finish-renewal trial',elevation+detail,provenance)
  return [{name:'study-bay-context',svg:context},{name:'study-bay-renewal',svg:renewal}].map(a=>({...a,path:parentPath,sha256:hash(parent),composition:'publication/print-edition/study-bay-plates.ts',sourceSha256:hash(read('publication/print-edition/study-bay-plates.ts')),printSha256:hash(a.svg),crop:'0 0 138 152'}))
}
