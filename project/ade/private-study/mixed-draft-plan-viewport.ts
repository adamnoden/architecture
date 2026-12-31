type PaperSize = Readonly<{ widthMm:number; heightMm:number }>

/** Both current nominal scenes use symmetric paper margins around the same model envelope.
 * Keep one equal, centred display frame; raw SVG bytes and receipt identities are untouched.
 * A future edit that expands beyond the initial frame can enlarge both together.
 */
export function alignedPlanViewport(initial:PaperSize,current:PaperSize) {
  for(const p of [initial,current])for(const n of [p.widthMm,p.heightMm])
    if(!Number.isFinite(n)||n<=0)throw new TypeError('Invalid nominal plan paper dimensions.')
  const width=Math.max(initial.widthMm,current.widthMm),height=Math.max(initial.heightMm,current.heightMm)
  const frame={aspectRatio:width+'/'+height,maxWidthPx:600*width/height}
  return {
    initial:{...frame,svgWidthPercent:100*initial.widthMm/width},
    current:{...frame,svgWidthPercent:100*current.widthMm/width},
  }
}
export function displayAlignedPlan(container:HTMLElement,svg:string,frame:ReturnType<typeof alignedPlanViewport>['initial']) {
  // Style the parent only: browser evidence still sees the original SVG.
  container.classList.add('aligned-model-viewport')
  container.style.setProperty('--plan-aspect',frame.aspectRatio)
  container.style.setProperty('--plan-svg-width',frame.svgWidthPercent+'%')
  container.innerHTML=svg
}


export function sharedFrameWidthPx(maxWidthPx:number,availableWidths:readonly number[]) {
  if(!Number.isFinite(maxWidthPx)||maxWidthPx<=0||availableWidths.length!==2||availableWidths.some(w=>!Number.isFinite(w)||w<0))
    throw new TypeError('Invalid available viewport widths.')
  return Math.min(maxWidthPx,...availableWidths)
}

type PlanDisplay = Readonly<{container:HTMLElement;svg:string;paper:PaperSize}>
/** A single measured pixel scale for both parents; observe their owning
 * panel widths, not the drawing widths (which this function itself changes).
 * On a hidden panel, the pair is withheld at zero width until measurable.
 */
export function displayAlignedPlanPair(initial:PlanDisplay,current:PlanDisplay,onFailure?:()=>void) {
  const pair=[initial,current] as const
  const parents=pair.map(item=>item.container.parentElement)
  let active=true
  let observer:ResizeObserver|undefined,mutationObserver:MutationObserver|undefined
  const dispose=()=>{
    if(!active)return
    active=false
    try{observer?.disconnect()}catch{}
    try{mutationObserver?.disconnect()}catch{}
    for(const {container} of pair){
      container.replaceChildren()
      container.classList.remove('aligned-model-viewport')
      for(const name of ['--plan-aspect','--plan-svg-width','--plan-frame-width'])container.style.removeProperty(name)
    }
  }
  const fail=()=>{if(active){dispose();onFailure?.()}}
  const connected=()=>parents.every((p,i)=>p?.isConnected&&pair[i].container.isConnected&&pair[i].container.parentElement===p)
  const paddingPx=(value:string)=>{
    if(!/^\d+(?:\.\d+)?px$/.test(value))throw new TypeError('Invalid nominal drawing panel padding.')
    const n=Number.parseFloat(value)
    if(!Number.isFinite(n))throw new TypeError('Invalid nominal drawing panel padding.')
    return n
  }
  try{
    if(!connected()||initial.container===current.container||parents[0]===parents[1]||initial.container.ownerDocument!==current.container.ownerDocument)
      throw new TypeError('Missing or invalid nominal drawing panel.')
    const viewport=alignedPlanViewport(initial.paper,current.paper)
    const resize=()=>{
      if(!active)return
      try{
        if(!connected())throw new TypeError('Disconnected nominal drawing panel.')
        const available=parents.map(parent=>{
          const p=parent!,style=getComputedStyle(p)
          const w=p.clientWidth
          if(!Number.isFinite(w)||w<0)throw new TypeError('Invalid nominal drawing panel width.')
          return Math.max(0,w-paddingPx(style.paddingLeft)-paddingPx(style.paddingRight))
        })
        const width=sharedFrameWidthPx(viewport.initial.maxWidthPx,available)+'px'
        for(const item of pair)item.container.style.setProperty('--plan-frame-width',width)
      }catch{fail()}
    }
    // Both observers must work before either original SVG is inserted.
    observer=new ResizeObserver(resize)
    mutationObserver=new MutationObserver(records=>{
      if(!active)return
      if(!connected()||records.some(record=>Array.from(record.removedNodes).some(node=>
        pair.some(({container},i)=>node===container||node===parents[i]||node.contains(container)||node.contains(parents[i]!)))))
        fail()
    })
    for(const parent of parents)observer.observe(parent!)
    mutationObserver.observe(initial.container.ownerDocument,{childList:true,subtree:true})
    resize()
    if(active){
      displayAlignedPlan(initial.container,initial.svg,viewport.initial)
      displayAlignedPlan(current.container,current.svg,viewport.current)
    }
  }catch{fail()}
  return dispose
}
