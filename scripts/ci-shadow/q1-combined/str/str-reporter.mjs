import {relative,resolve,sep} from 'node:path'
const root=process.cwd()
const local=v=>{if(typeof v!=='string')throw Error('Missing native source');const p=relative(root,resolve(root,v)).split(sep).join('/');if(!p||p.startsWith('../')||p==='..'||p.startsWith('/'))throw Error('Native source outside checkout');return p}
const counts=c=>({tests:c.tests,pass:c.passed,fail:c.failed,cancelled:c.cancelled,skipped:c.skipped,todo:c.todo,suites:c.suites,topLevel:c.topLevel})
export default async function* report(events){
 for await(const {type,data:d} of events){
  let row
  if(type==='test:interrupted')throw Error('Native test interrupted')
  if(type==='test:summary')row={kind:'summary',file:d.file===undefined?null:local(d.file),success:d.success,counts:counts(d.counts)}
  if(type==='test:pass'||type==='test:fail'){
   if(type!=='test:pass'||d.skip||d.todo||d.details?.type==='suite'||d.details?.attempt!==undefined||d.details?.passed_on_attempt!==undefined)throw Error('Unexpected suite, rerun, skip, todo or failure')
   row={kind:'leaf',entryFile:local(d.entryFile),definitionFile:local(d.file),testId:d.testId,name:d.name,line:d.line,column:d.column,nesting:d.nesting,outcome:'pass'}
  }
  if(row)yield JSON.stringify(row)+'\n'
 }
}
