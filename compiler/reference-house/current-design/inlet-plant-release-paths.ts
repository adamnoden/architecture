import {sha256SemanticFingerprint} from '../../core/identity.js'
// Potential feed paths on the authored Plant cold trunk only. This is a cut-graph,
// not a hydraulic, valve-tightness, empty-vessel or safe-to-work calculation.
type Gate = 'open'|'verified-shut-intact'|'failed-open'|'unknown'
type Energy = 'possible'|'independently-isolated-depressurised-and-drained'
export type PlantIsolationComparison = {
  lodge: Gate; indoor: Gate; store: Energy; tree: Energy
}
type Station = { id:string; role:string; kind:string; localPointMm:readonly number[]; absolutePointMm:readonly number[] }
type Source = 'incoming-branch'|'store-side'|'upper-cold-tree'
type Edge = { a:string; b:string; gate?:'lodge'|'indoor' }
const sources = ['incoming-branch','store-side','upper-cold-tree'] as const
const closed='verified-shut-intact', noEnergy='independently-isolated-depressurised-and-drained'
const ordinary:PlantIsolationComparison={lodge:'open',indoor:'open',store:'possible',tree:'possible'}
const scenarios: Record<string,PlantIsolationComparison>={
  'ordinary-service':ordinary,
  'lodge-only':{...ordinary,lodge:closed},
  'indoor-only':{...ordinary,indoor:closed},
  'both-cuts-charged-downstream':{...ordinary,lodge:closed,indoor:closed},
  'lodge-failed-open-indoor-shut':{...ordinary,lodge:'failed-open',indoor:closed},
  'both-unknown':{...ordinary,lodge:'unknown',indoor:'unknown'},
  'both-cuts-store-drained-tree-unproved':{...ordinary,lodge:closed,indoor:closed,store:noEnergy},
  'cold-maintenance-verified-boundaries':{...ordinary,lodge:closed,indoor:closed,store:noEnergy,tree:noEnergy},
}
function sourceEnabled(s:Source,c:PlantIsolationComparison){
  return s==='incoming-branch'||(s==='store-side'?c.store:c.tree)==='possible'
}
function checkState(c:PlantIsolationComparison){
  const gates:Gate[]=['open',closed,'failed-open','unknown']
  if(!c||!gates.includes(c.lodge)||!gates.includes(c.indoor)||![c.store,c.tree].every(e=>e==='possible'||e===noEnergy))
    throw Error('Unsupported Plant release-path boundary state')
}
function coordinateBasis(role:string) {
  if(role.startsWith('store-terminal/vertex-'))return {kind:'formed-tube-wall-cut-not-invented-joint',basis:'virtual-design-tangent-intersection-not-on-the-formed-bend',operation:'topological-separation-on-terminal-run-unspecified-physical-cut-location'} as const
  if(role==='store-factory-port')return {kind:'actual-factory-port-trial',basis:'unqualified-proposed-factory-port-not-measured-or-manufacturer-admitted',operation:'proposed-port-separation'} as const
  if(role==='common-outlet-tee')return {kind:'three-branch-connection',basis:'authored-tee-junction-not-surveyed-fitting',operation:'total-three-arm-separation-no-retained-fitting'} as const
  if(role==='source-outer-cut'||role==='source-inner-cut')return {kind:'joint-free-wall-spool-boundary',basis:'authored-wall-spool-boundary-not-a-fabricated-joint',operation:'modelled-spool-separation'} as const
  if(role==='cold-tree-interface')return {kind:'connected-current-cold-tree-boundary',basis:'authored-upper-cold-network-interface',operation:'modelled-interface-separation'} as const
  return {kind:'separating-interface',basis:'authored-separating-face-not-verified-as-installed',operation:'modelled-face-separation'} as const
}
export function plantIncidentReleasePaths(stations:readonly Station[],comparisonStates=scenarios){
  // The cut graph is joined to the admitted designed topology, not as-built cuts or joints.
  // The owning branch rejects any discontinuous spool/valve/tee/drop/terminal/tree.
  const byRole=new Map(stations.map(s=>[s.role,s]))
  const vertices=stations.filter(s=>/^store-terminal\/vertex-[1-9]\d*$/.test(s.role))
    .sort((a,b)=>Number(a.role.split('-').at(-1))-Number(b.role.split('-').at(-1)))
  if(vertices.some((s,k)=>s.role!=='store-terminal/vertex-'+(k+1)))throw Error('Non-contiguous Plant terminal wall-cut roles')
  const entry=['source-outer-cut','source-inner-cut','valve-lower-face','valve-upper-face','common-outlet-tee']
  const drop=['store-high-split','store-low-split',...vertices.map(s=>s.role),'store-factory-port']
  const expected=[...entry,...drop,'cold-tree-interface']
  if(stations.length!==expected.length||new Set(stations.map(s=>s.id)).size!==stations.length||expected.some(r=>!byRole.has(r))||
     stations.some(s=>!s.id||s.kind!==coordinateBasis(s.role).kind||[s.localPointMm,s.absolutePointMm].some(p=>!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))))
    throw Error('Incomplete or unsupported Plant release-path station inventory')
  const edges:Edge[]=[]
  function chain(nodes:readonly string[]){for(let n=1;n<nodes.length;n++){
    const a=nodes[n-1],b=nodes[n]
    edges.push({a,b,...(a==='incoming-branch'?{gate:'lodge' as const}:a==='valve-lower-face'?{gate:'indoor' as const}:{})})
  }}
  chain(['incoming-branch',...entry]);chain(['common-outlet-tee',...drop,'store-side'])
  chain(['common-outlet-tee','cold-tree-interface','upper-cold-tree'])
  const neighbour=(e:Edge,n:string)=>e.a===n?e.b:e.b===n?e.a:null
  const teeRole='common-outlet-tee'
  const teeStation=byRole.get(teeRole)!
  const teeSockets=edges.filter(e=>neighbour(e,teeRole)!==null)
  if(teeSockets.length!==3)throw Error('Unsupported Plant outlet tee socket topology')
  const cases=Object.entries(comparisonStates).map(([id,state])=>{
    checkState(state)
    // A separated point cannot transmit a feed from one open end to another.
    // Start at each connected arm separately. An intact shut seat stops flow
    // even when its adjacent separating flange is opened; a damaged valve body
    // is a different, unsupported fault.
    const admitting=(e:Edge)=>!e.gate||state[e.gate]!==closed
    function possibleFeeds(start:string[],blockedStation?:string,removedSocket?:Edge){
      const visited=new Set(blockedStation?[blockedStation]:[]),work=[...start]
      while(work.length){
        const node=work.pop()!
        if(visited.has(node))continue
        visited.add(node)
        for(const edge of edges){
          const next=neighbour(edge,node)
          if(edge!==removedSocket&&next!==null&&!visited.has(next)&&admitting(edge))work.push(next)
        }
      }
      return sources.filter(s=>visited.has(s)&&sourceEnabled(s,state))
    }
    const arms=expected.map(role=>edges.filter(e=>neighbour(e,role)!==null).map(incident=>
      possibleFeeds(admitting(incident)?[neighbour(incident,role)!]:[],role)))
    // Unlike complete disassembly, a single fully parted socket leaves the
    // tee body connecting the other two arms. Evaluate the two exposed ends
    // of only the removed connection; do not add a link between them.
    const singlePartedTeeSockets=teeSockets.map(socket=>{
      const detachedArm=neighbour(socket,teeRole)!
      const detachedEndPossibleFeeds=possibleFeeds([detachedArm],undefined,socket)
      const retainedTeeEndPossibleFeeds=possibleFeeds([teeRole],undefined,socket)
      return {detachedArm,retainedTeeArms:teeSockets.filter(e=>e!==socket).map(e=>neighbour(e,teeRole)!),
        detachedEndPossibleFeeds,retainedTeeEndPossibleFeeds}
    })
    return {id,assumedBoundaryState:{...state},possibleFeedsByStationArm:arms,singlePartedTeeSockets}
  })
  const stationInventory=expected.map(role=>{
    const s=byRole.get(role)!,p=coordinateBasis(role)
    return {id:s.id,role,kind:s.kind,coordinateBasis:p.basis,incidentOperation:p.operation,
      localPointMm:s.localPointMm,absolutePointMm:s.absolutePointMm,
      incidentArms:edges.flatMap(e=>{const n=neighbour(e,role);return n===null?[]:[n]})}
  })
  return {schema:'had-plant-cold-branch-cut-paths/1',stationInventoryDigest:sha256SemanticFingerprint(stationInventory),stations:stationInventory,cases,
  singlePartedTeeSocketTopology:{stationId:teeStation.id,stationRole:teeRole,coordinateBasis:'authored-tee-junction-not-individual-socket-faces',
    failureMode:'exactly-one-fully-parted-socket-two-arms-retained',physicalSocketLocationsQualified:false},
  scope:'The station-arm arrays model full separation at one station at a time; their tee row separates all three arms. The separate single-parted-socket cases retain the other two arms in the intact tee body and never join the two exposed ends. Partial/socket leaks, cracked fitting bodies, socket geometry and discharge are not modelled. Terminal bend points are virtual design tangent intersections. The factory port is an unqualified trial. An empty feed list means no modelled named feed, not zero discharge.',
  partialSocketOrRetainedTeeLeakModelled:false,formedBendCutCoordinatesQualified:false,
  unchangedObligations:['trapped-water-in-each-opened-leg','verify-zero-pressure-cooling-and-independent-electrical-isolation','verify-no-hot-return-crossfeed-expansion-or-primary-bypass','retain-relief-and-safety-paths','confirm-actual-valve-seat-and-rupture-boundary','verify-capture-drainage-receiving-and-positive-support'],
  noNonreturnOrAutomaticClosureCredited:true,unattendedFaultUsesPostEventManualClosure:false,
  actualReleaseRateLmin:null,actualDrainableLitres:null,workAuthorised:false,installedQualification:false}
}
