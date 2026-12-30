// Optional cloud layer. Without VITE_FIREBASE_* values the app runs fully on this device.
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth, GoogleAuthProvider, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, type User } from 'firebase/auth'
import { addDoc, collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getFirestore, limit, onSnapshot, orderBy, query, runTransaction, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore'
import { dayKey, freshState, merge, streak, weekKey, weekXp, type State } from './engine'

const env = import.meta.env
const app = initializeApp({ apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN, projectId: env.VITE_FIREBASE_PROJECT_ID, appId: env.VITE_FIREBASE_APP_ID })
const auth = getAuth(app), db = getFirestore(app)
if (env.VITE_FIREBASE_EMULATOR) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8080) }

export type { User }
export const watchUser = (f: (u: User | null) => void) => onAuthStateChanged(auth, f)
export const google = () => signInWithPopup(auth, new GoogleAuthProvider())
export const emailIn = (e: string, p: string) => signInWithEmailAndPassword(auth, e, p)
export const emailUp = (e: string, p: string) => createUserWithEmailAndPassword(auth, e, p)
export const reset = (e: string) => sendPasswordResetEmail(auth, e)
export const leave = () => signOut(auth)

export interface Group { code: string; name: string }
export interface Score { uid: string; name: string; xp: number; streak: number }

/** Merges this device with the saved copy in one transaction, so two devices cannot overwrite each other. */
export async function sync(uid: string, local: State): Promise<{ state: State; group: string }> {
  const ref = doc(db, 'users', uid)
  const out = await runTransaction(db, async t => {
    const snap = await t.get(ref), group: string = snap.data()?.group ?? ''
    const state = snap.exists() ? merge(local, { ...freshState(), ...JSON.parse(snap.data().state) }) : local
    t.set(ref, { state: JSON.stringify(state), group, updatedAt: serverTimestamp() })
    return { state, group }
  })
  if (out.group) await postScore(uid, out.group, out.state)
  return out
}
const scoreRef = (code: string, uid: string, week = weekKey(dayKey())) => doc(db, 'groups', code, 'weeks', week, 'scores', uid)
const postScore = (uid: string, code: string, s: State) => {
  const today = dayKey()
  return setDoc(scoreRef(code, uid), { name: s.name || 'Resident', xp: weekXp(s, weekKey(today)), streak: streak(s.days, today).current, at: serverTimestamp() })
}

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export async function createGroup(uid: string, name: string, s: State): Promise<Group> {
  const code = Array.from(crypto.getRandomValues(new Uint32Array(8)), n => LETTERS[n % LETTERS.length]).join('')
  await setDoc(doc(db, 'groups', code), { name, owner: uid, createdAt: serverTimestamp() })
  return joinGroup(uid, code, s)
}
export async function joinGroup(uid: string, input: string, s: State): Promise<Group> {
  const code = input.trim().toUpperCase()
  const g = /^[A-Z0-9]{8}$/.test(code) ? await getDoc(doc(db, 'groups', code)) : null
  if (!g?.exists()) throw new Error('No league has that code. Check it with whoever sent it.')
  await setDoc(doc(db, 'users', uid), { state: JSON.stringify(s), group: code, updatedAt: serverTimestamp() })
  await postScore(uid, code, s)
  return { code, name: g.data().name }
}
export async function leaveGroup(uid: string, code: string, s: State) {
  await deleteDoc(scoreRef(code, uid))
  const b = writeBatch(db); b.set(doc(db, 'users', uid), { state: JSON.stringify(s), group: '', updatedAt: serverTimestamp() }); await b.commit()
}
export const groupName = async (code: string) => (await getDoc(doc(db, 'groups', code))).data()?.name as string | undefined
export const watchScores = (code: string, f: (s: Score[]) => void, fail: () => void) =>
  onSnapshot(query(collection(db, 'groups', code, 'weeks', weekKey(dayKey()), 'scores'), orderBy('xp', 'desc'), limit(50)), q => f(q.docs.map(d => ({ uid: d.id, ...d.data() }) as Score)), fail)
export const flag = (uid: string, key: string, note: string) => addDoc(collection(db, 'flags'), { uid, key, note, at: serverTimestamp() })
