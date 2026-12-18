import {existsSync,mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'
export function storage(dir,guild){
 mkdirSync(dir,{recursive:true})
 const file=join(dir,guild+'.json')
 const data=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{}
 function commit(key,r){
  const body=JSON.stringify({...data,[key]:r})
  writeFileSync(file+'.tmp',body,{mode:0o600,flush:true})
  renameSync(file+'.tmp',file)
  data[key]=r
 }
 return {data,commit}
}
export function safeReaders(role,members){
 return !!role && members.every(m=>m.bot||!m.visible||m.member)
}
export function chunks(s){
 const parts=[]
 while(s.length>1900){
 let i=s.lastIndexOf('\n',1900);if(i<1)i=1900
 parts.push(s.slice(0,i));s=s.slice(i).trimStart()
 }
 if(s)parts.push(s)
 return parts
}
