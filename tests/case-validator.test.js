import test from 'node:test'
import assert from 'node:assert/strict'
import {spec} from './helpers.js'
import {validateCases} from '../src/case-validator.js'
test('case batch and boundaries',()=>{
  for (const list of [null,[],[null],[spec,spec],[{}]]) assert.throws(()=>validateCases(list),TypeError)
  for (const [key,min,max] of [['requestPayloadBytes',1,16777216],['responsePayloadBytes',1,16777216],['repeat',1,10],['timeoutMs',100,60000]]) {
    for (const n of [min,max]) validateCases([{...spec,[key]:n}])
    for (const n of [min-1,max+1,1.5,String(min),NaN]) assert.throws(()=>validateCases([{...spec,[key]:n}]))
  }
})
test('closed schema, allowlists and injection',()=>{
  for (const patch of [{schema:1},{version:'real'},{fixture:'../echo'},{id:'../x'},
    {command:'sh'},{path:'/tmp'},{url:'https://invalid'},{id:'x;echo'},{id:'https://invalid'}])
    assert.throws(()=>validateCases([{...spec,...patch}]))
})
