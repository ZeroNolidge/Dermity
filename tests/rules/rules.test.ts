import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { addDays, dayKey, weekKey } from '../../src/engine'

let env: RulesTestEnvironment
const week = weekKey(dayKey()), db = (uid?: string) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore()
const user = (group = '', state = '{}') => ({ state, group, updatedAt: serverTimestamp() })
const score = (xp: unknown = 50, name = 'Ana') => ({ name, xp, streak: 1, at: serverTimestamp() })
const at = (uid: string, me = uid, w = week, code = 'AAAA2222') => doc(db(me), 'groups', code, 'weeks', w, 'scores', uid)

beforeAll(async () => { env = await initializeTestEnvironment({ projectId: 'demo-dermity', firestore: { rules: readFileSync('firestore.rules', 'utf8') } }) })
afterAll(() => env.cleanup())
beforeEach(async () => {
  await env.clearFirestore()
  await assertSucceeds(setDoc(doc(db('ana'), 'groups/AAAA2222'), { name: 'IM', owner: 'ana', createdAt: serverTimestamp() }))
  await assertSucceeds(setDoc(doc(db('ana'), 'users/ana'), user('AAAA2222')))
})

it('progress is private to its owner', async () => {
  await assertSucceeds(getDoc(doc(db('ana'), 'users/ana')))
  await assertFails(getDoc(doc(db('bo'), 'users/ana')))
  await assertFails(getDoc(doc(db(), 'users/ana')))
  await assertFails(setDoc(doc(db('bo'), 'users/ana'), user()))
  await assertFails(setDoc(doc(db('ana'), 'users/ana'), user('', 'x'.repeat(500001))))
})
it('leagues cannot be listed, renamed or joined when missing', async () => {
  await assertFails(getDocs(collection(db('bo'), 'groups')))
  await assertFails(setDoc(doc(db('bo'), 'groups/AAAA2222'), { name: 'Mine', owner: 'bo', createdAt: serverTimestamp() }))
  await assertFails(setDoc(doc(db('bo'), 'users/bo'), user('ZZZZ9999')))
})
it('only members see scores, and only write their own', async () => {
  await assertSucceeds(setDoc(at('ana'), score()))
  await assertFails(getDoc(at('ana', 'bo')))
  await assertFails(setDoc(at('bo'), score()))
  await assertSucceeds(setDoc(doc(db('bo'), 'users/bo'), user('AAAA2222')))
  expect((await assertSucceeds(getDocs(collection(db('bo'), `groups/AAAA2222/weeks/${week}/scores`)))).size).toBe(1)
  await assertFails(setDoc(at('ana', 'bo'), score(1)))
  await assertFails(deleteDoc(at('ana', 'bo')))
  await assertSucceeds(deleteDoc(at('ana')))
})
it('rejects bad scores and other weeks', async () => {
  for (const xp of [-1, 20001, 1.5, '9']) await assertFails(setDoc(at('ana'), score(xp)))
  await assertFails(setDoc(at('ana'), score(5, 'x'.repeat(31))))
  await assertFails(setDoc(at('ana', 'ana', addDays(week, -14)), score()))
  await assertFails(setDoc(at('ana', 'ana', addDays(week, 14)), score()))
})
it('question reports are write-only', async () => {
  const f = { uid: 'ana', key: 'eczema-1:dx', note: 'Blurry', at: serverTimestamp() }
  await assertSucceeds(addDoc(collection(db('ana'), 'flags'), f))
  await assertFails(addDoc(collection(db('bo'), 'flags'), f))
  await assertFails(getDocs(collection(db('ana'), 'flags')))
})
