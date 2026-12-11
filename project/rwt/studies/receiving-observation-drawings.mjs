/** Presentation only. All physical coordinates arrive in the native/compiler result. */
export function currentReceivingSection(native, upperDeck) {
  const {wet, crew} = native;
  const scale = 25, left = 6000, top = 1200;
  const point = (y,z) => ({x:18+(y-left)/scale,y:25+(top-z)/scale});
  const primitives = [];
  const text = (id,x,y,value,role='note') => primitives.push({kind:'text',id,x,y,value,role});
  const line = (id,a,b,dash='none') => primitives.push({kind:'line',id,a:point(...a),b:point(...b),role:'primary',dash});
  const rect = (id,y0,z0,y1,z1,fill='context') => {const a=point(y0,z1),b=point(y1,z0);primitives.push({kind:'rect',id,x:a.x,y:a.y,width:b.x-a.x,height:b.y-a.y,fill,stroke:'primary'});};
  text('title',10,9,`Existing receiving reservation: transverse cut X${crew.deckEnd+600}`, 'label');
  text('scope',10,15,'1:25 · mm · Z0 = occupied ground finished floor');
  text('source',10,21,'Source: current occupied HAD / native RWT east-ground-outfall');
  rect('upper-landing',crew.upperLandingY[0],upperDeck.bottomZ,crew.upperLandingY[1],upperDeck.topZ);
  line('datum',[left,0],[crew.upperLandingY[1],0],'datum');
  line('high-lane-projection',[wet.high[0],-700],[wet.high[1],-700],'provisional');
  line('low-lane-projection',[wet.low[0],-950],[wet.low[1],-950],'provisional');
  text('high-lane-dimension',20,83,`${wet.high[1]-wet.high[0]} high lane: Y${wet.high.join('–')} (exposed in plan)`);
  text('low-lane-dimension',20,96,`${wet.low[1]-wet.low[0]} low lane: Y${wet.low.join('–')}`);
  text('landing-dimension',20,109,`Landing Y${crew.upperLandingY.join('–')}, top ${upperDeck.topZ}, underside ${upperDeck.bottomZ}`);
  text('unknown-level',10,124,'Dashed lines locate lanes in plan ONLY; no bed or water level at this cut is authored.');
  text('mouth-level',10,131,`X${wet.end} mouth bed ${wet.endBed} and water bound ${wet.tail} are NOT copied here.`);
  text('overlap',10,138,`Landing overlaps ${Math.max(0,Math.min(wet.low[1],crew.upperLandingY[1])-Math.max(wet.low[0],crew.upperLandingY[0]))}/${wet.low[1]-wet.low[0]} of low lane; high lane remains outside it.`);
  text('unknown-guard',10,145,'Guard, support, dry observation point, sightline and first harmful opening remain unresolved.');
  return {widthMm:225,heightMm:155,viewId:'rwt-existing-x16800-reservation',title:'Existing receiving reservation',description:'Lane positions and landing section only; downstream grade and water level unknown.',scaleDenominator:scale,sourceId:'RWT-06-EAST-GROUND-OUTFALL',primitives};
}

/** Produce a dimensioned transverse section and plan from the SAME derived result. */
export function receivingObservationDrawings(result) {
  const g=result.geometry, scale=25;
  if(!g.targetXYZMm || !g.observerFeetXYZMm || !g.observerEyeXYZMm) {
    const withheld={widthMm:225,heightMm:50,viewId:'rwt-observation-withheld',title:'Current observation withheld',description:'Missing current target, observer or guarded sightline prevents an observation drawing.',scaleDenominator:scale,sourceId:'RWT-EAST-GROUND-OBSERVATION',primitives:[
      {kind:'text',id:'title',x:10,y:10,value:'Current observation: withheld',role:'label'},
      {kind:'text',id:'missing',x:10,y:20,value:'No authored local target level, observation point or complete guarded sightline.',role:'note'},
      {kind:'text',id:'harm',x:10,y:30,value:'No warning before harm is established; see the source-only X16800 reservation section.',role:'note'}]};
    return {section:withheld,plan:{...withheld,viewId:'rwt-observation-plan-withheld'}};
  }
  const xs=[...g.approachPathXYZMm.map(p=>p[0]),g.targetXYZMm[0],g.observerFeetXYZMm[0]];
  const ys=[...g.approachPathXYZMm.map(p=>p[1]),g.targetXYZMm[1],g.observerFeetXYZMm[1]];
  for(const row of [...g.wetTerritories,...g.serviceTerritories,...g.supportTerritories]) {
    const [x,y,w,h]=row.boxXYSizeMm;xs.push(x,x+w);ys.push(y,y+h);
  }
  const minY=Math.min(...ys)-200,maxY=Math.max(...ys)+200;
  const minX=Math.min(...xs)-200,maxX=Math.max(...xs)+200;
  const top=Math.max(g.observerEyeXYZMm[2]+200,...g.solids.map(s=>s.boxXYZSizeMm[2]+s.boxXYZSizeMm[5]));
  const bottom=Math.min(g.targetXYZMm[2]-200,...g.solids.map(s=>s.boxXYZSizeMm[2]));
  const p=(y,z)=>({x:18+(y-minY)/scale,y:35+(top-z)/scale});
  const q=(x,y)=>({x:18+(x-minX)/scale,y:35+(maxY-y)/scale});
  const section=[],plan=[];
  const t=(a,id,x,y,value,role='note')=>a.push({kind:'text',id,x,y,value,role});
  const l=(a,id,start,end,dash='none',role='primary')=>a.push({kind:'line',id,a:start,b:end,role,dash});
  const r=(a,id,start,w,h,fill='context',dash='none')=>a.push({kind:'rect',id,x:start.x,y:start.y,width:w,height:h,fill,stroke:'secondary',dash});
  const shortName=id=>id.includes('GUARD-top')?'Guard rail':id.includes('GUARD-toe')?'Guard toe':id.includes('GUARD')?'Guard infill':id.includes('LANDING')?'Upper landing':id.includes('DECK')?'Closed deck':id.includes('beam')?'Beam reservation':id.includes('pier')?'Pier reservation':id.includes('wall')?'Channel wall':'Channel edge';
  const leader=(a,id,anchor,labelX,labelY,label)=>{l(a,id+'-leader',anchor,{x:labelX-3,y:labelY-1},'none','secondary');t(a,id+'-label',labelX,labelY,label);};
  t(section,'title',10,9,`Observation section X${g.sectionXMm}`, 'label');
  t(section,'scope',10,16,'1:25 · mm · Z0 occupied floor; solids cut at X, finite sight fan projected');
  t(section,'status',10,23,`${result.optical?.status ?? 'comparison only'}; first harmful wetting unknown`);
  const cuts=g.solids.filter(s=>s.boxXYZSizeMm[0]<=g.sectionXMm&&g.sectionXMm<=s.boxXYZSizeMm[0]+s.boxXYZSizeMm[3]);
  const sectionRight=Math.max(p(g.observerFeetXYZMm[1],0).x,p(g.targetXYZMm[1],0).x,...cuts.map(s=>p(s.boxXYZSizeMm[1]+s.boxXYZSizeMm[4],0).x));
  const sectionLabelX=sectionRight+12;
  const sectionLabels=cuts.map((s,i)=>{const[,y,z,,d,h]=s.boxXYZSizeMm;const below=z+h<=0;r(section,s.id,p(y,z+h),d/scale,h/scale,below?'none':'context',below?'provisional':'none');return{id:'S'+(i+1),sourceId:s.id,anchor:p(y+d/2,z+h/2),label:shortName(s.id)};});
  let sectionLabelY=36;
  for(const row of sectionLabels.sort((a,b)=>a.anchor.y-b.anchor.y)){sectionLabelY=Math.max(sectionLabelY+9,row.anchor.y);leader(section,'callout-'+row.id,row.anchor,sectionLabelX,sectionLabelY,`${row.id}  ${row.label}`);}
  l(section,'sightline',p(g.observerEyeXYZMm[1],g.observerEyeXYZMm[2]),p(g.targetXYZMm[1],g.targetXYZMm[2]),'provisional');
  for(const ray of result.optical?.rays ?? [])l(section,`sight-envelope-${ray.targetIndex??0}-${ray.index}`,p(ray.eyeXYZMm[1],ray.eyeXYZMm[2]),p(ray.targetXYZMm[1],ray.targetXYZMm[2]),'provisional','secondary');
  l(section,'observer',p(g.observerFeetXYZMm[1],g.observerFeetXYZMm[2]),p(g.observerEyeXYZMm[1],g.observerEyeXYZMm[2]));
  const foot=p(g.observerFeetXYZMm[1],g.observerFeetXYZMm[2]);leader(section,'observer',foot,sectionLabelX,Math.max(sectionLabelY+10,foot.y+12),'O  Observer feet');
  const target=p(g.targetXYZMm[1],g.targetXYZMm[2]);l(section,'target-mark',{x:target.x-2,y:target.y},{x:target.x+2,y:target.y});leader(section,'target',target,sectionLabelX,target.y,'T  Observation lip');
  if(g.targetSegmentXYZMm){const[a,b]=g.targetSegmentXYZMm;l(section,'entire-observation-lip',p(a[1],a[2]),p(b[1],b[2]),'none','cut');}
  if(g.highApronClearYMm)l(section,'authored-apron-bed',p(g.highApronClearYMm[0],g.targetXYZMm[2]),p(g.highApronClearYMm[1],g.targetXYZMm[2]));
  t(section,'eye-label',10,30,`Eye Z${result.optical?.minimumEyeHeightMm ?? g.observerEyeXYZMm[2]}–${g.observerEyeXYZMm[2]+(g.eyeHeightToleranceMm??0)}; XY +/-${g.eyePlanToleranceMm??0}; solid tolerance ${g.toleranceMm}`);
  const sectionKeyY=35+(top-bottom)/scale+10;
  t(section,'observer-coordinate-key',10,sectionKeyY,`O feet (${g.observerFeetXYZMm.join(', ')}); nominal eye (${g.observerEyeXYZMm.join(', ')})`);
  t(section,'target-coordinate-key',10,sectionKeyY+7,g.targetSegmentXYZMm?`T lip (${g.targetSegmentXYZMm[0].join(', ')}) to (${g.targetSegmentXYZMm[1].join(', ')}); ${Math.abs(g.targetSegmentXYZMm[1][1]-g.targetSegmentXYZMm[0][1])} clear`:`T target (${g.targetXYZMm.join(', ')})`);
  sectionLabels.forEach((row,i)=>t(section,'section-id-key-'+i,10,sectionKeyY+14+i*6,`${row.id}: ${row.sourceId}`));
  const notesY=sectionKeyY+20+sectionLabels.length*6;
  t(section,'first-harm-hold',10,notesY,'HOLD: no located, qualified first harmful opening on this ground event.');
  t(section,'hydraulic-hold',10,notesY+7,'Target level is authored observation geometry, not a computed local water surface.');
  t(section,'physical-hold',10,notesY+14,'Guard/support/route checks are digital comparisons; installed hydraulic and access proof withheld.');
  const normal=result.warning?.declaredLocalNormalWaterComparison;
  if(normal)t(section,'normal-target-budget',10,notesY+21,`Declared local normal water ${normal.maximumWaterZMm}; residual ${normal.reserveMm} mm. This level remains a requirement.`);
  if(result.warning?.hypotheticalThreshold)t(section,'hypothetical-harm',10,notesY+28,`Hypothetical threshold Z${result.warning.hypotheticalThreshold.zMm}: ${result.warning.hypotheticalThreshold.status}`);
  t(plan,'title',10,9,'Dry approach and wet target', 'label');t(plan,'scope',10,16,'1:25 · mm · house X/Y · north upwards');
  const planLabels=[];
  const planLabelX=36+(maxX-minX)/scale;
  for(const [family,fill,name] of [[g.wetTerritories,'faint','Wet corridor'],[g.serviceTerritories,'faint','Service exclusion']])for(const row of family){const[x,y,w,h]=row.boxXYSizeMm;r(plan,'territory-'+row.id,q(x,y+h),w/scale,h/scale,fill);planLabels.push({id:'P'+(planLabels.length+1),sourceId:row.id,anchor:q(x+w,y+h/2),label:row.id.includes('GOODS')?'Goods lift exclusion':row.id.includes('CARTRIDGE')?'Cartridge exclusion':row.id.includes('HOIST')?'Hoist exclusion':name});}
  for(const s of g.solids){const[x,y,z,w,d,h]=s.boxXYZSizeMm;r(plan,s.id,q(x,y+d),w/scale,d/scale,'none',z+h<=0?'provisional':'none');}
  if(g.supportTerritories.length){const support=g.supportTerritories[0],x=support.boxXYSizeMm[0]+support.boxXYSizeMm[2],y=support.boxXYSizeMm[1]+support.boxXYSizeMm[3];planLabels.push({id:'B',sourceId:g.supportTerritories.map(s=>s.id).join(', '),anchor:q(x,y),label:'Supports below deck'});}
  for(let i=1;i<g.approachPathXYZMm.length;i++)l(plan,`route-${i}`,q(...g.approachPathXYZMm[i-1]),q(...g.approachPathXYZMm[i]));
  l(plan,'sightline-plan',q(...g.observerFeetXYZMm),q(...g.targetXYZMm),'provisional');
  if(g.targetSegmentXYZMm){const[a,b]=g.targetSegmentXYZMm;l(plan,'entire-observation-lip-plan',q(...a),q(...b),'none','cut');}
  for(const ray of result.optical?.rays ?? [])l(plan,`sight-envelope-plan-${ray.targetIndex??0}-${ray.index}`,q(...ray.eyeXYZMm),q(...ray.targetXYZMm),'provisional','secondary');
  const width=g.clearWidthMm+2*g.toleranceMm;
  const body=q(g.observerFeetXYZMm[0]-width/2,g.observerFeetXYZMm[1]+width/2);r(plan,'standing-clearance',body,width/scale,width/scale,'none');
  planLabels.push({id:'O',sourceId:`feet (${g.observerFeetXYZMm.join(', ')})`,anchor:q(...g.observerFeetXYZMm),label:'Observer / dry standing box'});
  planLabels.push({id:'T',sourceId:g.targetSegmentXYZMm?`lip (${g.targetSegmentXYZMm[0].join(', ')}) to (${g.targetSegmentXYZMm[1].join(', ')})`:`target (${g.targetXYZMm.join(', ')})`,anchor:q(...g.targetXYZMm),label:'Observation lip'});
  let planLabelY=30;
  for(const row of [...planLabels].sort((a,b)=>a.anchor.y-b.anchor.y)){planLabelY=Math.max(planLabelY+10,row.anchor.y);leader(plan,'callout-'+row.id,row.anchor,planLabelX,planLabelY,`${row.id}  ${row.label}`);}
  const planNotes=35+(maxY-minY)/scale+10;
  t(plan,'plan-legend-title',10,planNotes,'Key: dashed outlines = below-deck supports/floors; pale zones = wet or service reservations; dotted rays = sight envelope.');
  planLabels.forEach((row,i)=>t(plan,'plan-id-key-'+i,10,planNotes+7+i*6,`${row.id}: ${row.sourceId}`));
  const routeKeyY=planNotes+14+planLabels.length*6;
  t(plan,'route-coordinate-key',10,routeKeyY,`R approach XYZ: ${g.approachPathXYZMm.map(a=>'('+a.join(', ')+')').join(' > ')}`);
  const landing=g.solids.find(s=>s.id.includes('LANDING'));
  if(landing){const[x,y,z,w,d,h]=landing.boxXYZSizeMm;t(plan,'landing-coordinate-key',10,routeKeyY+7,`Landing: X${x}–${x+w}; Y${y}–${y+d}; Z${z}–${z+h}`);}
  t(plan,'approach-label',10,routeKeyY+14,`Body width ${width} incl. tolerance; height ${g.bodyHeightMm}; upper deck and wet territory overlap in projection only.`);
  t(plan,'route-hold',10,routeKeyY+21,'Observe only with service movement stopped and route/landing dry and clear.');
  const common={scaleDenominator:scale,sourceId:'RWT-EAST-GROUND-OBSERVATION'};
  return {section:{...common,widthMm:Math.max(225,sectionLabelX+65),heightMm:notesY+38,viewId:'rwt-observation-section',title:'Ground outlet observation section',description:'Same derived geometry as the observation diagnostics; target water and first harm remain unqualified.',primitives:section},plan:{...common,widthMm:planLabelX+80,heightMm:routeKeyY+31,viewId:'rwt-observation-plan',title:'Ground outlet observation plan',description:'Dry approach, wet territories and service conflicts in one datum.',primitives:plan}};
}

/** Basin head is deliberately clipped to the basin, never carried over the falling apron. */
export function receivingFailureLongitudinalDrawing(observation, schedule, continuationProfile) {
  if(!observation.geometry.targetXYZMm)return {...receivingObservationDrawings(observation).section,viewId:'rwt-observation-longitudinal-withheld'};
  const g=observation.geometry, scale=25;
  const [basinX,,basinWidth]=schedule.basin;
  const profile=continuationProfile;
  const xStart=basinX-100,xEnd=profile.xZEnd[0]+100,top=-1000,bottom=profile.xZEnd[1]-100;
  const p=(x,z)=>({x:18+(x-xStart)/scale,y:28+(top-z)/scale});
  const primitives=[];
  const t=(id,x,y,value,role='note')=>primitives.push({kind:'text',id,x,y,value,role});
  const l=(id,a,b,dash='none',role='primary')=>primitives.push({kind:'line',id,a:p(...a),b:p(...b),dash,role});
  t('title',10,9,`Failure longitudinal section: high lane Y${g.targetXYZMm[1]}`,'label');
  t('scope',10,16,'1:25 · mm · Z0 occupied floor · basin head and downstream boundary are separate');
  l('basin-bed',[basinX,schedule.bed],[basinX+basinWidth,schedule.bed]);
  l('high-crest-face',[schedule.start,schedule.bed],[schedule.start,schedule.crest]);
  l('crest-control',[schedule.start-60,schedule.crest],[schedule.start+60,schedule.crest]);
  l('existing-developed-apron',[schedule.start,schedule.bed],[schedule.end,schedule.endBed],'provisional','secondary');
  const profilePoints=profile.xZPoints??[profile.xZMouth,profile.xZEnd];
  for(let i=1;i<profilePoints.length;i++)l(`new-high-channel-${i}`,profilePoints[i-1],profilePoints[i]);
  if(profile.xZPoints)l('new-high-channel-drop',[schedule.start,schedule.crest],profilePoints[0]);
  // The high-lane nappe/impact is outside the native settled-reach model.
  l('mouth-boundary',[schedule.end,bottom],[schedule.end,top],'datum');
  l('mouth-water-only',[schedule.end-80,schedule.tail],[schedule.end+80,schedule.tail],'datum');
  if(g.settledBoundary){const b=g.settledBoundary;l('new-settled-boundary',[b.planeX,bottom],[b.planeX,top],'datum','secondary');l('new-settled-water-only',[b.planeX-80,b.maximumWaterZ],[b.planeX+80,b.maximumWaterZ],'datum');}
  for(let i=0;i<schedule.flows.length;i++){
    const flow=schedule.flows[i],z=flow.faultWater;
    l(`blocked-${i}`,[basinX+150,z],[schedule.start,z],i?'provisional':'none');
    l(`ordinary-full-${i}`,[basinX+150,flow.low[0].requiredHead],[basinX+basinWidth/2,flow.low[0].requiredHead],i?'provisional':'none','secondary');
    l(`ordinary-half-${i}`,[basinX+basinWidth/2+50,flow.low[1].requiredHead],[schedule.start,flow.low[1].requiredHead],i?'provisional':'none','secondary');
    t(`blocked-${i}-label`,20,77+i*7,`${flow.flowLps} L/s: SOURCE low blocked, half high crest; basin Z${z.toFixed(2)} only`);
    t(`normal-${i}-label`,20,96+i*7,`${flow.flowLps} L/s: ordinary low full/half basin Z${flow.low[0].requiredHead.toFixed(2)} / ${flow.low[1].requiredHead.toFixed(2)}`);
  }
  const target=g.targetXYZMm;l('wet-witness',[target[0]-70,target[2]],[target[0]+70,target[2]],'none','cut');
  t('crest-label',10,116,`Basin bed ${schedule.bed}; high crest ${schedule.crest}; only ${schedule.high[1]-schedule.high[0]} wide (${(schedule.high[1]-schedule.high[0])/2} adverse)`);
  t('mouth-label',10,123,`X${schedule.end}: bed ${schedule.endBed}; boundary water <= ${schedule.tail}. No mouth water copied to X${g.sectionXMm}.`);
  t('profile-label',10,130,`NEW profile ${profilePoints.map(p=>`(${p.join(', ')})`).join(' > ')}; target Z${target[2]}`);
  t('target-stage-unknown',10,137,'Local blocked water stage and first visible wet depth at target: UNKNOWN.');
  if(g.targetSegmentXYZMm){const[a,b]=g.targetSegmentXYZMm;t('target-strip-label',10,181,`Whole target lip (${a.join(', ')}) to (${b.join(', ')}); wet flow position and visual detection remain unqualified.`);}
  t('harm-unknown',10,144,'Lowest vulnerable opening on this ground event: UNKNOWN ID / XYZ / tolerance.');
  t('physical-hold',10,151,'Source heads do not qualify NEW high channel; nappe, jump, splash, loss and local water remain held.');
  if(g.settledBoundary)t('new-boundary-label',10,158,`NEW separate settled boundary X${g.settledBoundary.planeX}: bed ${g.settledBoundary.bedZ}, water <= ${g.settledBoundary.maximumWaterZ}.`);
  const energyRows=observation.endpointEnergy?.rows??[];
  for(const [i,row]of energyRows.entries())t(`new-endpoint-screen-${i}`,10,166+i*7,`ARITHMETIC SCREEN ${row.flowLps} L/s, ${row.clearWidthMm} clear: head ${row.requiredHead.toFixed(2)}, margin ${row.endpointScreenHeadMarginMm.toFixed(2)}; profile NOT qualified.`);
  const stripNoteY=174+energyRows.length*7;
  if(g.targetSegmentXYZMm){const note=primitives.find(p=>p.id==='target-strip-label');if(note)note.y=stripNoteY;}
  const y=61;
  t('profile-key',10,69,'Dashed lower bed: SOURCE apron. Solid upper bed: NEW raised high channel; local water uncomputed.');
  for(const [id,x,label]of [['basin',basinX,`X${basinX}`],['crest',schedule.start,`X${schedule.start}`],['mouth',schedule.end,`X${schedule.end}`],['target',target[0],`X${target[0]}`],['end',profile.xZEnd[0],`X${profile.xZEnd[0]}`]])t(id+'-x',p(x,bottom).x,y,label);
  return {widthMm:Math.max(240,36+(xEnd-xStart)/scale),heightMm:stripNoteY+10,viewId:'rwt-observation-failure-longitudinal',title:'East ground blocked-outlet failure section',description:'Source basin heads, actual high-crest control, existing mouth boundary and explicitly new exposed continuation. Local target water and first harmful opening remain unknown.',scaleDenominator:scale,sourceId:'RWT-EAST-GROUND-OBSERVATION',primitives};
}
