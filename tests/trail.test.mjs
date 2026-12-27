import test from 'node:test'
import assert from 'node:assert/strict'
import {restore,initial} from '../study.js'
import {freshTrail} from '../trail.js'

test('older progress remains intact and an unfinished challenge can be restored only with valid IDs',()=>{
  const s=initial()
  delete s.trail
  assert.deepEqual(restore(s).trail,freshTrail())
  s.trail=freshTrail()
  s.trail.run={chapter:1,level:1,kind:'challenge',ids:['habitat','sustain'],i:1,total:2,
    misses:['habitat'],typed:'su',answer:null,deadline:0}
  assert.deepEqual(restore(s).trail,s.trail)
  s.trail.run.ids[0]='__proto__'
  assert.throws(()=>restore(s))
})
