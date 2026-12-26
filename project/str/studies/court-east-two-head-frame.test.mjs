import test from 'node:test'
import assert from 'node:assert/strict'
import {buildAxialReceiver,rectangularTube,coupleAdapter,steppedLinkBound} from './court-east-two-head-frame.mjs'

const close=(a,b,tol=1e-7)=>assert(Math.abs(a-b)<tol,`${a} != ${b}`)
const tube=rectangularTube(80,80,6)
const nodes=[{id:'S0',yMm:0,zMm:0},{id:'N0',yMm:1000,zMm:0},{id:'S1',yMm:0,zMm:1000},{id:'N1',yMm:1000,zMm:1000},{id:'S2',yMm:0,zMm:1200},{id:'N2',yMm:1000,zMm:1200}]
const members=[['S0','N0'],['S0','S1'],['N0','N1'],['S1','N1'],['S0','N1'],['S1','S2'],['N1','N2'],['S2','N2'],['N1','S2']].map(([a,b])=>({id:a+b,a,b,...tube}))
const input={nodes,members,supports:[{node:'S0',lateralKnPerMm:null,axialKnPerMm:null},{node:'N0',lateralKnPerMm:null,axialKnPerMm:null}],guideNodeIds:['N1','N2'],steelEMpa:210000,steelComparisonMpa:275}
test('same two signed row forces recover opposite head tension/compression and joint/whole-frame balance',()=>{
  const f=buildAxialReceiver(input),p=f.response([16,-19],{selfWeight:false}),s=f.response([-16,19],{selfWeight:false})
  close(p.headReactions[0].fyKn+p.headReactions[1].fyKn,3)
  close(p.headReactions[0].fzKn+p.headReactions[1].fzKn,0)
  close(p.headReactions[1].fzKn,(16*1000-19*1200)/1000)
  for(const i of [0,1])close(p.headReactions[i].fzKn,-s.headReactions[i].fzKn)
  for(const [i,v] of p.memberActions.entries())close(v.axialKn,-s.memberActions[i].axialKn)
  p.forceMomentResidual.forEach(x=>close(x,0))
  assert(!p.actualResistanceAccepted&&!f.actualStructuralAcceptance)
})
test('selfweight included once, finite support changes reciprocal C and no physical pass inferred',()=>{
  const rigid=buildAxialReceiver(input),f=buildAxialReceiver({...input,supports:input.supports.map(s=>({...s,lateralKnPerMm:20,axialKnPerMm:50}))})
  const r=f.response([0,0])
  close(r.headReactions[0].fzKn+r.headReactions[1].fzKn,f.selfWeightKn)
  close(f.receiverComplianceMmPerKn[0][1],f.receiverComplianceMmPerKn[1][0])
  assert(f.receiverComplianceMmPerKn[1][1]>rigid.receiverComplianceMmPerKn[1][1])
  assert(r.headReactions.every(x=>!x.headResistanceAccepted))
})
test('missing upper triangulation is a mechanism, one head/zero stiffness and duplicate joint reject',()=>{
  assert.throws(()=>buildAxialReceiver({...input,members:members.slice(0,-1)}),/mechanism/)
  assert.throws(()=>buildAxialReceiver({...input,supports:[input.supports[0],{...input.supports[1],axialKnPerMm:0}]}),/stiffness/)
  assert.throws(()=>buildAxialReceiver({...input,supports:[input.supports[0],input.supports[0]]}),/separated/)
  assert.throws(()=>buildAxialReceiver({...input,nodes:[...nodes,{...nodes[0],id:'duplicate'}]}),/Coincident/)
})
test('offset adapter carries both signed force and same moment; virtual work and reciprocity',()=>{
  const a=coupleAdapter([6680,6840],[6585,6725]),q=[16,-19],p=a.transfer(q),u=[.2,-.4]
  close(p[0]+p[1],q[0]+q[1])
  close(p[0]*6585+p[1]*6725,q[0]*6680+q[1]*6840,1e-6)
  const v=a.back(u)
  close(p[0]*u[0]+p[1]*u[1],q[0]*v[0]+q[1]*v[1])
  const C=a.compliance([[.1,.07],[.07,.2]])
  close(C[0][1],C[1][0])
  assert(a.A[0][1]<0&&!a.actualMomentConnectionAccepted)
})
test('stepped link adds bending energy and signed end moment, wider link improves but does not qualify',()=>{
  const p=[[4414.3,8082.5,6840],[4415,7820,6840],[4415,7550,6725],[4415,7510,6725]]
  const small=steppedLinkBound(p,rectangularTube(40,40,4),210000),wide=steppedLinkBound(p,rectangularTube(80,40,6),210000)
  close(small.rootMomentXKnmPerKn,-.115)
  assert(small.bendingXComplianceMmPerKn>0&&wide.optimisticComplianceMmPerKn<small.optimisticComplianceMmPerKn)
  assert(!wide.actualMomentConnectionAccepted&&!wide.actualResistanceAccepted)
  const straight=steppedLinkBound([[4415,8082.5,6840],[4415,7510,6840]],rectangularTube(40,40,4),210000)
  close(straight.bendingXComplianceMmPerKn,0)
  assert(small.optimisticComplianceMmPerKn>straight.optimisticComplianceMmPerKn)
})
