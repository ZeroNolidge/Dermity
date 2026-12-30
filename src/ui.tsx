import type { ReactNode } from 'react'
const P: Record<string, ReactNode> = {
  flame: <path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z" />,
  snow: <path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10M9 3.5l3 3 3-3M9 20.5l3-3 3 3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />,
  bolt: <path d="M13 2 4 14h6l-1 8 10-13h-7z" />,
  star: <path d="m12 2 3 6.6 7 .8-5.200 4.800 1.400 7L12 17.700 5.800 21.200l1.400-7L2 9.400l7-.8z" />,
  lock: <path d="M7 10V8a5 5 0 0 1 10 0v2h1.500v11h-13V10zm2.500 0h5V8a2.500 2.500 0 0 0-5 0z" />,
  flag: <path d="M5 2v20h2.500v-7H20l-3-5 3-5H7.500V2z" />,
  check: <path d="m4 12.500 5.500 5.500L20 7" fill="none" stroke="currentColor" strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round" />,
  close: <path d="m5 5 14 14M19 5 5 19" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />,
  zoom: <path d="M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zm5 11.500L21 21M10.500 7.500v6M7.500 10.500h6" fill="none" stroke="currentColor" strokeWidth="2.300" strokeLinecap="round" />,
  path: <path d="M3 5c4-2.500 5 2.500 9 0s5 2.500 9 0M3 12c4-2.500 5 2.500 9 0s5 2.500 9 0M3 19c4-2.500 5 2.500 9 0s5 2.500 9 0" fill="none" stroke="currentColor" strokeWidth="2.800" strokeLinecap="round" />,
  atlas: <path d="M3 4h8v7H3zm10 0h8v7h-8zM3 13h8v7H3zm10 0h8v7h-8z" />,
  league: <path d="M7 3h10v2h4c0 5-1.500 7-4.500 7.500A5 5 0 0 1 13.500 15v3H17v3H7v-3h3.500v-3a5 5 0 0 1-3-2.500C4.500 12 3 10 3 5h4zm0 4.500H5.500C5.700 9 6.200 9.800 7 10zm10 0V10c.8-.2 1.300-1 1.500-2.500z" />,
  me: <path d="M12 3a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9zM3.500 21c0-5 3.500-7.500 8.500-7.500s8.500 2.500 8.500 7.500z" />,
  review: <path d="M20 11a8 8 0 1 0-1.500 5.500M20 4v7h-7" fill="none" stroke="currentColor" strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round" />,
}
export const Icon = ({ n, s = 22 }: { n: string; s?: number }) => <svg className="icon" width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{P[n]}</svg>
export const Bar = ({ v, max, label }: { v: number; max: number; label: string }) =>
  <div className="bar" role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={max}><i style={{ width: `${Math.min(100, 100 * v / Math.max(1, max))}%` }} /></div>
export const plural = (n: number, one: string, many = one + 's') => `${n.toLocaleString()} ${n === 1 ? one : many}`

let ctx: AudioContext | undefined
export function sound(kind: 'right' | 'wrong' | 'win', on: boolean) {
  if (!on) return
  try {
    ctx ??= new AudioContext(); const a = ctx, notes = { right: [660, 880], wrong: [300, 240], win: [523, 659, 784, 1047] }[kind]
    notes.forEach((f, i) => {
      const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * 0.1
      o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.24)
    })
  } catch { /* no audio */ }
}
