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

/** Known endpoint/interface context only: the catch receiver has no authored location. */
export function receivingKnownGroundInterfaceDrawing(known) {
  const scale=25, basin=known.basin, [bx,by,bw,bh]=basin.boundsXYWHMm;
  const inlet=known.interfaces.find(row=>row.id===known.catchDrain.inletId);
  const outlet=known.interfaces.find(row=>row.id===known.catchDrain.outletId);
  const lip=known.interfaces.find(row=>row.kind==='lip');
  const profile=known.chuteProfile;
  const xmin=Math.min(inlet.pointXYZMm[0],...profile.bedXZMm.map(p=>p[0]))-100;
  const xmax=bx+bw+100;
  const top=Math.max(...profile.bedXZMm.map(p=>p[1]),inlet.pointXYZMm[2],outlet.pointXYZMm[2])+150;
  const bottom=basin.bedZMm-100;
  const p=(x,z)=>({x:18+(x-xmin)/scale,y:36+(top-z)/scale});
  const primitives=[];
  const t=(id,x,y,value,role='note')=>primitives.push({kind:'text',id,x,y,value,role});
  const line=(id,a,b,dash='none',role='primary')=>primitives.push({kind:'line',id,a,b,dash,role});
  const physical=(id,a,b,dash='none',role='primary')=>line(id,p(...a),p(...b),dash,role);
  const marker=(id,point)=>{const a=p(point[0],point[2]);line(id+'-cross-a',{x:a.x-1,y:a.y-1},{x:a.x+1,y:a.y+1});line(id+'-cross-b',{x:a.x-1,y:a.y+1},{x:a.x+1,y:a.y-1});};
  const leader=(id,anchor,x,y,value)=>{line(id+'-leader',anchor,{x:x-3,y:y-1},'none','secondary');t(id+'-label',x,y,value);};
  t('title',10,9,`Known ground interfaces: section Y${known.sectionYMm}`,'label');
  t('scope',10,16,'1:25 · mm · occupied ground finished floor Z0 · endpoint context, not a complete receiving detail');
  t('unknown-connectivity',10,23,'Catch outlet overlaps main basin in plan; hydraulic connection and its distinct receiver remain UNKNOWN.');
  physical('main-basin-bed',[bx,basin.bedZMm],[bx+bw,basin.bedZMm]);
  physical('native-high-crest-tick',[known.basin.highCrest.planeX-40,known.basin.highCrest.crestZMm],[known.basin.highCrest.planeX+40,known.basin.highCrest.crestZMm]);
  for(let i=1;i<profile.bedXZMm.length;i++)physical('main-chute-bed-'+i,profile.bedXZMm[i-1],profile.bedXZMm[i]);
  physical('catch-endpoint-connector',[inlet.pointXYZMm[0],inlet.pointXYZMm[2]],[outlet.pointXYZMm[0],outlet.pointXYZMm[2]],'provisional','secondary');
  const envelope=known.catchEnvelope;
  if(envelope)for(const [name,points]of [['outer-bottom',envelope.outerBottomLineXYZMm],['outer-crown',envelope.outerCrownLineXYZMm],['inner-bottom',envelope.innerBottomLineXYZMm],['inner-crown',envelope.innerCrownLineXYZMm]])for(let i=1;i<points.length;i++)physical('catch-envelope-'+name+'-'+i,[points[i-1][0],points[i-1][2]],[points[i][0],points[i][2]],'none','secondary');
  for(const [i,row]of (known.pipeChuteConflict?.wallIntervals??[]).entries())physical('uncut-wall-contact-'+i,[row.fromXYZMm[0],row.fromXYZMm[2]],[row.toXYZMm[0],row.toXYZMm[2]],'none','cut');
  marker('catch-inlet',inlet.pointXYZMm);marker('catch-outlet',outlet.pointXYZMm);marker('main-chute-lip',lip.pointXYZMm);
  const labelX=p(xmax,0).x+12;
  leader('inlet',p(inlet.pointXYZMm[0],inlet.pointXYZMm[2]),18,31,'C1 catch inlet');
  leader('lip',p(lip.pointXYZMm[0],lip.pointXYZMm[2]),labelX,42,'L main chute lip');
  leader('outlet',p(outlet.pointXYZMm[0],outlet.pointXYZMm[2]),labelX,52,'C2 catch outlet invert');
  leader('crest',p(known.basin.highCrest.planeX,known.basin.highCrest.crestZMm),labelX,62,'H native high crest');
  leader('bed',p(bx+bw/2,basin.bedZMm),labelX,76,'B main basin bed');
  const rims=basin.nonSpillBoundaries;
  for(const [i,rim]of rims.entries())if(rim.crestZMm!==null){const x0=rim.fromXY[0],x1=rim.toXY[0];physical('rim-level-'+i,[x0===x1?x0-30:x0,rim.crestZMm],[x0===x1?x1+30:x1,rim.crestZMm],'provisional','secondary');}
  for(const [i,row]of known.ifSharedPool.comparisons.entries())physical('main-basin-water-'+i,[bx,row.waterZMm],[bx+bw,row.waterZMm],'none','secondary');
  const sectionBottom=36+(top-bottom)/scale;
  t('connector-key',10,sectionBottom+8,envelope?'C1–C2 uses the authored MAT/HAD straight-run vertical envelope; hollow bore remains open; no penetration/joint is authored.':'C1–C2 dotted connector = source endpoints ONLY; intervening pipe/receiver arrangement is schematic.');
  t('rim-projection-key',10,sectionBottom+15,'Rim levels are stage settings: north/south rims PROJECTED into Y6900; west crest is a cut-level mark.');
  t('water-key',10,sectionBottom+22,'Lines are native/declared demand levels, not proved retained pools; a low rim can spill earlier. See exact levels below.');
  const insetY=sectionBottom+35,insetX=18,insetMinX=Math.min(bx,profile.bedXZMm[0][0])-100;
  const q=(x,y)=>({x:insetX+(x-insetMinX)/scale,y:insetY+(by+bh-y)/scale});
  const a=q(bx,by+bh);
  primitives.push({kind:'rect',id:'main-basin-plan',x:a.x,y:a.y,width:bw/scale,height:bh/scale,fill:'none',stroke:'primary'});
  line('section-cut-inset',q(insetMinX,known.sectionYMm),q(bx+bw,known.sectionYMm),'datum','secondary');
  for(const [i,rim]of rims.entries())line('rim-plan-'+i,q(...rim.fromXY),q(...rim.toXY),'provisional','secondary');
  line('native-high-crest-plan',q(basin.highCrest.planeX,basin.highCrest.clearYMm[0]),q(basin.highCrest.planeX,basin.highCrest.clearYMm[1]),'none','cut');
  for(let i=1;i<profile.bedXZMm.length;i++)line('chute-axis-plan-'+i,q(profile.bedXZMm[i-1][0],profile.centreYMm),q(profile.bedXZMm[i][0],profile.centreYMm));
  for(const [id,row,label]of [['lip',lip,'L'],['outlet',outlet,'C2']]){const v=q(row.pointXYZMm[0],row.pointXYZMm[1]);line(id+'-plan-cross-a',{x:v.x-1,y:v.y-1},{x:v.x+1,y:v.y+1});line(id+'-plan-cross-b',{x:v.x-1,y:v.y+1},{x:v.x+1,y:v.y-1});leader(id+'-plan',v,insetX+bw/scale+45,insetY+(id==='lip'?20:32),label);}
  t('inset-title',10,insetY-5,'Basin plan inset: actual point positions; NO catch-receiver footprint or partition is drawn.','label');
  const insetBottom=insetY+bh/scale;
  t('inset-coordinate-key',10,insetBottom+7,`Main basin X${bx}–${bx+bw}; Y${by}–${by+bh}; H clear Y${basin.highCrest.clearYMm.join('–')}`);
  const panelX=insetX+bw/scale+70;
  t('catch-requirement-title',panelX,insetY+3,'DISTINCT CATCH RECEIVER: UNLOCATED','label');
  t('catch-requirement-level',panelX,insetY+11,`Required maximum water Z${known.catchReceivingRequirement.maximumWaterZMm}`);
  t('catch-requirement-shape',panelX,insetY+18,'No footprint, partition, connection or construction tolerance is authored.');
  t('catch-pipe-size',panelX,insetY+25,`Catch pipe OD${known.catchDrain.pipeODMm}, wall ${known.catchDrain.pipeWallMm}; no new pipe route is adopted.`);
  const declared=known.ifSharedPool.comparisons.find(row=>row.waterZMm===basin.declaredFaultWaterZMm);
  if(declared)t('conditional-conflict',panelX,insetY+35,`IF SHARED at declared fault Z${declared.waterZMm}: ${declared.nominalMarginMm<0?'catch maximum exceeded by '+Math.abs(declared.nominalMarginMm):'catch requirement margin '+declared.nominalMarginMm} mm.`);
  t('connection-hold',panelX,insetY+43,'This is a conditional conflict; plan overlap does not prove a shared pool.');
  t('harm-hold',panelX,insetY+51,'Actual first harmful fabric / threshold and all interface tolerances remain UNKNOWN.');
  let detailEndY=insetBottom+11;
  const conflict=known.pipeChuteConflict;
  if(envelope&&conflict?.contacts?.length){
    const detailScale=2,detailX=18,detailY=insetBottom+22;
    const cx0=Math.min(...conflict.contacts.map(row=>row.pointXYZMm[0]))-40,cx1=Math.max(...conflict.contacts.map(row=>row.pointXYZMm[0]))+40;
    const cz0=Math.min(...conflict.contacts.map(row=>row.pointXYZMm[2]))-40,cz1=Math.max(...conflict.contacts.map(row=>row.pointXYZMm[2]))+40;
    const dp=(x,z)=>({x:detailX+(x-cx0)/detailScale,y:detailY+(cz1-z)/detailScale});
    // Viewport clipping only; architectural intersections are supplied by the compiler.
    const clipped=points=>points.slice(1).flatMap((b,i)=>{const a=points[i],lo=Math.max(cx0,Math.min(a[0],b[0])),hi=Math.min(cx1,Math.max(a[0],b[0]));if(lo>hi||a[0]===b[0])return[];const z=x=>a[2]+(x-a[0])*(b[2]-a[2])/(b[0]-a[0]);return[[[lo,z(lo)],[hi,z(hi)]]];});
    t('detail-title',10,detailY-6,'UNCUT / DIRECT-RUN clash detail · 1:2 · same source coordinates','label');
    for(const [name,points]of [['outer-bottom',envelope.outerBottomLineXYZMm],['outer-crown',envelope.outerCrownLineXYZMm],['inner-bottom',envelope.innerBottomLineXYZMm],['inner-crown',envelope.innerCrownLineXYZMm]])for(const [i,seg]of clipped(points).entries())line('detail-pipe-'+name+'-'+i,dp(...seg[0]),dp(...seg[1]),'none','secondary');
    for(const [i,seg]of clipped(profile.bedXZMm.map(a=>[a[0],profile.centreYMm,a[1]])).entries())line('detail-chute-'+i,dp(...seg[0]),dp(...seg[1]));
    for(const [i,row]of conflict.wallIntervals.entries()){line('detail-wall-intersection-'+i,dp(row.fromXYZMm[0],row.fromXYZMm[2]),dp(row.toXYZMm[0],row.toXYZMm[2]),'none','cut');leader('detail-wall-'+i,dp(row.fromXYZMm[0],row.fromXYZMm[2]),145,detailY+12+i*10,`J${i+1} ${row.wall} wall / chute bed`);}
    const detailHeight=(cz1-cz0)/detailScale;
    detailEndY=detailY+detailHeight+8;
    t('detail-hollow-bore',145,detailY+35,'Bore is hollow; the broad OD overlap is NOT solid wall.');
    t('detail-rejection',145,detailY+43,`Conditional result: ${conflict.status}`,'label');
    t('detail-joint-hold',145,detailY+51,'Reject simultaneous uncut chute and direct straight pipe; no joint or reroute is designed.');
    for(const [i,row]of conflict.wallIntervals.entries())t('detail-interval-key-'+i,10,detailEndY+i*6,`J${i+1} ${row.wall} wall: (${row.fromXYZMm.map(v=>v.toFixed(3)).join(', ')}) to (${row.toXYZMm.map(v=>v.toFixed(3)).join(', ')})`);
    detailEndY+=conflict.wallIntervals.length*6+6;
    for(const [i,row]of (known.rimCrossings??[]).entries()){t('rim-run-key-'+i,10,detailEndY,`Direct-run ${row.boundaryId} crossing: invert (${row.pointXYZMm.map(v=>v.toFixed(3)).join(', ')}); barrel reserve ${row.nominalBarrelBottomReserveMm?.toFixed(3)??'UNKNOWN'}; support reserve ${row.nominalSupportReserveMm?.toFixed(3)??'UNKNOWN'} mm.`);detailEndY+=6;}
    t('rim-continuity-hold',10,detailEndY,'No retaining join, local support presence, construction tolerance or installed continuity is established.');detailEndY+=8;
  }
  let y=detailEndY+7;
  for(const [code,row]of [['C1',inlet],['C2',outlet],['L',lip]]){t('interface-key-'+code,10,y,`${code}: ${row.id} = (${row.pointXYZMm.join(', ')}); tolerance unknown`);y+=6;}
  t('basin-level-key',10,y,`B bed Z${basin.bedZMm}; H native high crest X${basin.highCrest.planeX}, Z${basin.highCrest.crestZMm}, clear Y${basin.highCrest.clearYMm.join('–')}`);y+=6;
  t('chute-profile-key',10,y,`Chute bed axis X/Z: ${profile.bedXZMm.map(a=>'('+a.map(v=>v.toFixed(3)).join(', ')+')').join(' > ')} at Y${profile.centreYMm}`);y+=6;
  for(const [i,rim]of rims.entries()){t('rim-key-'+i,10,y,`R${i+1}: ${rim.id}, Z${rim.crestZMm??'UNKNOWN'}${rim.fromXY[1]===rim.toXY[1]?' (PROJECTED)':' (section crest level)'}`);y+=6;}
  t('event-table-heading',10,y+2,'MAIN-BASIN EVENT / LEVEL / IF SHARED MARGIN TO DISTINCT CATCH REQUIREMENT','label');y+=10;
  for(const [i,row]of known.ifSharedPool.comparisons.entries()){t('event-row-'+i,10,y,`${row.id}${row.flowLps!=null?' / '+row.flowLps+' L/s':''}: Z${row.waterZMm.toFixed(3)}; margin ${row.nominalMarginMm.toFixed(3)} mm (conditional only)`);y+=6;}
  t('order-title',10,y+3,'NOMINAL ESCALATION ONLY — NOT QUALIFIED HARMFUL ORDER','label');y+=11;
  for(const [i,row]of known.escalation.orderedGroups.entries()){t('order-row-'+i,10,y,`Z${row.zMm}: ${row.interfaceIds.join(', ')}`);y+=6;}
  t('order-hold',10,y+2,'This table orders nominal intentional wet interfaces and stage crests; it does not establish harmful-wetting order.');
  t('next-evidence',10,y+9,conflict?.status==='rejected-uncut-direct-run'?'Next decision: author pipe/chute separation or a designed crossing joint; then locate the distinct catch receiver and retaining join.':'Next decision: dimension the actual distinct catch receiver/partition and continuity, or author a revised shared receiving requirement.');
  y+=19;
  for(const [key,source]of Object.entries(known.sources??{})){t('source-key-'+key,10,y,`${key}: ${source.path} @ ${source.gitBlob}`);y+=6;}
  return {widthMm:Math.max(340,p(xmax,0).x+92),heightMm:y+19,viewId:'rwt-known-ground-interfaces-y6900',title:'Known ground receiving interfaces at Y6900',description:'Source-bound 1:25 interface context and basin plan, with an explicitly enlarged 1:2 uncut/direct-run clash detail; separate catch receiver unlocated and harmful order unqualified.',scaleDenominator:scale,sourceId:'RWT-EAST-GROUND-KNOWN-INTERFACES',primitives};
}
