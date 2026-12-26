import {relative,resolve,sep} from 'node:path'
const root=process.cwd()
const local=file=>{
  if(typeof file!=='string')throw Error('Native event missing source file')
  const p=relative(root,resolve(root,file)).split(sep).join('/')
  if(!p||p==='..'||p.startsWith('../')||p.startsWith('/'))throw Error('Native source outside checkout')
  return p
}
const counts=c=>({tests:c.tests,pass:c.passed,fail:c.failed,cancelled:c.cancelled,skipped:c.skipped,todo:c.todo})
export default async function* reporter(events){
  for await(const event of events){
    const {type,data:d}=event
    let row=null
    if(type==='test:interrupted')row={kind:'interrupted'}
    else if(type==='test:summary')row={kind:'summary',file:d.file===undefined?null:local(d.file),success:d.success,durationMs:d.duration_ms,counts:counts(d.counts),nativeSuiteCounts:{suites:d.counts.suites,topLevel:d.counts.topLevel}}
    else if(type==='test:pass'||type==='test:fail'){
      if(d.details?.attempt!==undefined||d.details?.passed_on_attempt!==undefined)throw Error('Unexpected test rerun')
      const skip=d.skip===true||typeof d.skip==='string'
      const todo=d.todo===true||typeof d.todo==='string'
      if(skip&&todo)throw Error('Ambiguous native skip/todo')
      if(skip||todo){
        const suite=d.details?.type==='suite'
        row={kind:'marker',entryFile:local(d.entryFile),definitionFile:local(d.file),
          testId:d.testId,name:d.name,line:d.line,column:d.column,nesting:d.nesting,
          outcome:suite?(skip?'suite-skip':'suite-todo'):(skip?'skip':'todo'),reason:skip?d.skip:d.todo}
      }
    }
    if(row)yield JSON.stringify(row)+'\n'
  }
}
