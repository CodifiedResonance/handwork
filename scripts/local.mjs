import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
export function setup(){
 const sql=new DatabaseSync(':memory:');
 const statement=(query,args)=>({query,args,
  async first(){return sql.prepare(query).get(...args)??null},
  async run(){sql.prepare(query).run(...args);return {success:true}},
  async all(){return {results:sql.prepare(query).all(...args)}}});
 return {prepare(query){return {...statement(query,[]),bind(...args){return statement(query,args)}}},async batch(cmds){
  sql.exec('BEGIN');
  try{
   const out=cmds.map(({query,args})=>({results:sql.prepare(query).all(...args)}));
   sql.exec('COMMIT');return out
  }catch(e){sql.exec('ROLLBACK');throw e}
 }}
}
