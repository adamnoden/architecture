// STR Q1 private runtime and npm-effective command-boundary observation.
import {execFileSync} from 'node:child_process'
import {realpathSync,accessSync,constants,lstatSync} from 'node:fs'
import {resolve,dirname,delimiter,isAbsolute} from 'node:path'
import {createHash} from 'node:crypto'
import {strictText} from './str-contract.mjs'
const need=(x,m)=>{if(!x)throw Error(m)}
const ver=c=>execFileSync(c,['--version'],{encoding:'utf8'}).trim()
const sha=b=>createHash('sha256').update(b).digest('hex')
const scopeKeys=['PATH','PWD','INIT_CWD','HOME','TMPDIR','TMP','TEMP','LANG','LC_ALL','TZ','PYTHONPATH','PYTHONHOME','LD_LIBRARY_PATH','LD_PRELOAD','NODE_PATH','NODE_OPTIONS','NODE_TEST_CONTEXT','NODE_V8_COVERAGE','OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','PYTHONDONTWRITEBYTECODE','STR_FINITE_SOLID_PYTHON','STR_FINITE_MEMORY_TRACE','npm_lifecycle_event','npm_lifecycle_script','npm_package_json','npm_execpath','npm_node_execpath','npm_config_local_prefix','npm_config_prefix','npm_config_user_agent','npm_config_node_gyp','npm_config_script_shell','NPM_CONFIG_SCRIPT_SHELL','npm_config_loglevel','npm_command'].sort()
const environmentSHA=env=>sha(JSON.stringify(scopeKeys.map(k=>[k,env[k]??null])))
function executable(name,path){
 need(typeof path==='string'&&path.split(delimiter).every(isAbsolute),'Npm effective PATH includes empty/relative component')
 for(const part of path.split(delimiter)){const p=resolve(part,name);try{accessSync(p,constants.X_OK);const real=realpathSync(p);if(lstatSync(real).isFile())return real}catch{}}
 throw Error('Missing resolved executable '+name)
}
function parseNpmEnv(bytes){
 const text=strictText(bytes);need(text.endsWith('\0'),'Npm environment probe not NUL terminated')
 const env=Object.create(null)
 for(const row of text.slice(0,-1).split('\0')){const at=row.indexOf('='),key=row.slice(0,at);need(at>0&&/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)&&!Object.hasOwn(env,key),'Malformed/duplicate npm environment field');env[key]=row.slice(at+1)}
 return env
}
function npmPrefix(root,npmCli){const rows=[];let p=root,pp;do{rows.push(resolve(p,'node_modules/.bin'));pp=p;p=dirname(p)}while(p!==pp);
 rows.push(resolve(dirname(dirname(npmCli)),'node_modules/@npmcli/run-script/lib/node-gyp-bin'));return rows}
// npm 11.21.3 set-path deduplicates across earlier PATH-like keys only;
// duplicates within a sole PATH are retained and accumulate across scripts.
// Our supported Linux runner requires its single canonical uppercase key;
// reject other case forms rather than infer their executable semantics.
function canonicalPath(env){
 const keys=Object.keys(env).filter(k=>k.toUpperCase()==='PATH')
 need(keys.length===1&&keys[0]==='PATH'&&typeof env.PATH==='string'&&env.PATH.split(delimiter).every(isAbsolute),'Missing/ambiguous/nonabsolute canonical npm PATH')
 return env.PATH
}
function predictNpmPath(prefix,env){
 need(Array.isArray(prefix)&&prefix.length>0&&prefix.every(isAbsolute),'Invalid npm PATH prefix')
 return [...prefix,...canonicalPath(env).split(delimiter)].join(delimiter)
}
function runtime(){
 need(process.platform==='linux'&&process.version==='v24.24.0'&&ver('node')===process.version&&ver('npm')==='11.21.3','Unexpected Node/npm/OS')
 for(const k of ['NODE_OPTIONS','NODE_TEST_CONTEXT','NODE_V8_COVERAGE','npm_config_script_shell','NPM_CONFIG_SCRIPT_SHELL','STR_FINITE_MEMORY_TRACE'])need(!process.env[k],'Unexpected runtime override '+k)
 need(process.env.OPENBLAS_NUM_THREADS==='1'&&process.env.OMP_NUM_THREADS==='1'&&process.env.PYTHONDONTWRITEBYTECODE==='1','Numerical/bytecode environment differs')
 const finite=process.env.STR_FINITE_SOLID_PYTHON
 need(typeof finite==='string'&&finite.startsWith('/')&&realpathSync(finite).startsWith('/'),'Missing finite Python')
 const rows=['python','python3',finite].map(c=>{
  need(ver(c)==='Python 3.12.16','Python runtime drift')
  const r=JSON.parse(execFileSync(c,['-c','import sys,json; print(json.dumps({"p":sys.executable,"bytecode":sys.dont_write_bytecode}))'],{encoding:'utf8'}))
  need(r.bytecode===true&&typeof r.p==='string'&&r.p.startsWith('/'),'Python bytecode check failed')
  return {name:c,executable:r.p,version:ver(c)}
 })
 return {node:process.version,nodeExecutable:process.execPath,npm:ver('npm'),python:rows,openblasThreads:'1',ompThreads:'1',bytecode:'1',launcherEnvironmentSHA:environmentSHA(process.env)}
}
// Observe npm's actual built-in env for each nested lifecycle without running any
// test script. Substitute only the reviewed lifecycle event/script and restore
// the probe-only silent setting. Actual ordinary descendant environment remains
// independently required for parity; this is not an assertion of equivalence.
function prepareNpmEnvironment(root,pkg,rt){
 need(root==='/home/runner/work/architecture/architecture'&&realpathSync(root)===root,'Unreviewed selected execution workspace root')
 need(pkg.scripts&&['env','preenv','postenv','precheck','postcheck','pretest','posttest','pretest:str','posttest:str'].every(k=>!Object.hasOwn(pkg.scripts,k)),'Custom npm env/lifecycle hook')
 const launchPath=canonicalPath(process.env)
 const npm=executable('npm',launchPath),node=executable('node',launchPath)
 need(node===realpathSync(rt.nodeExecutable)&&npm.endsWith('/npm/bin/npm-cli.js'),'Unexpected exact Node/npm executables')
 const prefix=npmPrefix(root,npm)
 const config=k=>execFileSync(npm,['config','get',k],{cwd:root,encoding:'utf8',timeout:10000}).trim()
 need(config('script-shell')==='null'&&config('ignore-scripts')==='false'&&['','null','undefined'].includes(config('workspace'))&&['','null','false','undefined'].includes(config('workspaces')),'Unreviewed npm script configuration')
 let parent={...process.env}
 for(const event of ['check','test','test:str']){
  need(typeof pkg.scripts[event]==='string'&&pkg.scripts[event].length>0,'Missing reviewed lifecycle')
  const predicted=predictNpmPath(prefix,parent)
  need(executable('env',predicted)===realpathSync('/usr/bin/env'),'Npm built-in env executable shadowed')
  let raw
  try{raw=execFileSync(npm,['run','env','--silent','--','-0'],{cwd:root,env:parent,timeout:10000,maxBuffer:2*1024*1024})}catch{throw Error('Npm effective environment probe failed')}
  const env=parseNpmEnv(raw),parts=canonicalPath(env).split(delimiter)
  need(parts&&parts.every(isAbsolute)&&JSON.stringify(parts.slice(0,prefix.length))===JSON.stringify(prefix)&&env.PATH===predicted,'Unexpected npm PATH prefix/repetition')
  need(env.npm_lifecycle_event==='env'&&env.npm_lifecycle_script==='env'&&env.npm_package_json===root+'/package.json'&&realpathSync(env.npm_execpath)===npm&&realpathSync(env.npm_node_execpath)===node&&env.INIT_CWD===root,'Npm lifecycle/executable/root probe drift')
  if(Object.hasOwn(parent,'npm_config_loglevel'))env.npm_config_loglevel=parent.npm_config_loglevel;else delete env.npm_config_loglevel
  env.npm_lifecycle_event=event;env.npm_lifecycle_script=pkg.scripts[event];parent=env
 }
 const executables={node:executable('node',parent.PATH),npm:executable('npm',parent.PATH),python:executable('python',parent.PATH),python3:executable('python3',parent.PATH),finite:realpathSync(parent.STR_FINITE_SOLID_PYTHON)}
 need(executables.node===node&&executables.npm===npm&&executables.python===realpathSync(rt.python[0].executable)&&executables.python3===realpathSync(rt.python[1].executable)&&executables.finite===realpathSync(rt.python[2].executable),'Npm effective command resolution differs')
 const proof={scope:'npm-effective-scoped/1',root,lifecycleEvent:'test:str',lifecycleScriptSHA:sha(parent.npm_lifecycle_script),pathSHA:sha(parent.PATH),envSHA:environmentSHA(parent),executables}
 return {env:Object.freeze({...parent}),proof}
}
export {runtime,prepareNpmEnvironment,parseNpmEnv,npmPrefix,environmentSHA,predictNpmPath}
