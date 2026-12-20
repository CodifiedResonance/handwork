import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
export function setup(){
 const sql=new DatabaseSync(':memory:');
 return {prepare(query){return {query,args:[],bind(...args){return {query,args}}}},async batch(cmds){
  sql.exec('BEGIN');
  try{
   const out=cmds.map(({query,args})=>({results:sql.prepare(query).all(...args)}));
   sql.exec('COMMIT');return out
  }catch(e){sql.exec('ROLLBACK');throw e}
 }}
}
