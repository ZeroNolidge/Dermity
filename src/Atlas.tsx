import { useEffect, useRef, useState } from 'react'
import { CONDITIONS, MORPH, UNITS } from './content'
import { ALIAS, DESC, features, sentence, TERMS, ticks } from './describe'
import * as E from './engine'
import { Credit, type Run } from './Session'
import { Bar, Icon, plural } from './ui'

export default function Atlas({ state, today, start }: { state: E.State; today: string; start: (r: Run) => void }) {
  const [open, setOpen] = useState<string | null>(null), dlg = useRef<HTMLDialogElement>(null)
  const got = CONDITIONS.filter(c => state.cards[c.id]).length, due = E.dueCards(state, today), c = open ? E.COND[open] : null, card = open ? state.cards[open] : null
  useEffect(() => { if (open) { dlg.current?.showModal(); dlg.current?.scrollTo(0, 0) } }, [open])
  return (
    <main className="wrap">
      <h1>Your atlas</h1>
      <p className="lead">{got ? `${got} of ${CONDITIONS.length} diagnoses collected. Answer one and it moves in here.` : 'Empty for now. Every diagnosis you answer moves in here with its pictures and pearls.'}</p>
      {due.length > 0 && <button className="btn" onClick={() => start({ title: 'your review', questions: E.buildSession(due.slice(0, 10), Math.random, false, state) })}><Icon n="review" s={20} />Review {plural(Math.min(10, due.length), 'picture')}</button>}
      {UNITS.map(u => {
        const all = CONDITIONS.filter(x => x.unit === u.id), mine = all.filter(x => state.cards[x.id])
        return <section key={u.id} className="shelf"><h2>{u.name}<small>{mine.length} of {all.length}</small></h2>
          <ul>{all.map(x => {
            const k = state.cards[x.id]
            return <li key={x.id}>{k ? <button onClick={() => setOpen(x.id)}><img loading="lazy" src={`./img/${E.imagesOf(x.id)[0].id}.webp`} alt="" /><span>{x.name}</span><Bar v={k.b} max={E.MASTERED} label={`${x.name} mastery`} /></button>
              : <div className="unseen"><Icon n="lock" s={26} /><span>Not seen yet</span></div>}</li>
          })}</ul></section>
      })}
      <dialog ref={dlg} className="sheet" onClose={() => setOpen(null)} aria-label={c?.name}>
        {c && card && <>
          <button className="ghost x" aria-label="Close" onClick={() => dlg.current?.close()}><Icon n="close" /></button>
          <h2>{c.name}</h2>
          <p className="tag" data-u={c.urgency}>{E.URGENCY[c.urgency]}</p>
          <div className="pics">{E.imagesOf(c.id).map(i => <figure key={i.id}><img src={`./img/${i.id}.webp`} alt={c.name} width={i.w} height={i.h} loading="lazy" /><figcaption><Credit img={i} /></figcaption></figure>)}</div>
          <h3>What you see</h3><p>{c.clue}</p><h3>Pearl</h3><p>{c.pearl}</p><h3>Looks like</h3><p>{c.ddx.join(', ')}</p><h3>What to do</h3><p><b>{c.next.a}.</b> {c.next.why}</p>
          <p className="fine">Answered {plural(card.s, 'time')}, {card.c} right. {card.b >= E.MASTERED ? 'Mastered.' : ''} Next review {new Date(card.due + 'T12:00').toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}.</p>
        </>}
      </dialog>
    </main>
  )
}

/** Every question, answer and picture on one page, for faculty checking. */
export function Review() {
  return (
    <main className="wrap review">
      <a className="link" href="#learn">Back to the app</a>
      <h1>Faculty review</h1>
      <p className="lead">All {CONDITIONS.length} diagnoses and {E.IMAGES.length} pictures in the quiz. The clinical text was drafted with AI and needs a physician to check it before residents rely on it. To fix something, edit <code>src/content.ts</code>, or <code>src/describe.ts</code> for descriptions. In a “typed answer needs” line, “or” means any of those terms counts.</p>
      {CONDITIONS.map(c => <article key={c.id}>
        <h2>{c.name}</h2><p className="tag" data-u={c.urgency}>{E.URGENCY[c.urgency]}</p>
        <div className="pics">{E.imagesOf(c.id).map(i => <figure key={i.id}><img loading="lazy" src={`./img/${i.id}.webp`} alt={c.name} width={i.w} height={i.h} />
          <figcaption>{i.title}{MORPH[i.id] && <><br /><b>Describe:</b> {MORPH[i.id][0]}. <i>Wrong: {MORPH[i.id].slice(1).join('; ')}</i></>}
            {DESC[i.id] && <><br /><b>Full description:</b> {sentence(i.id)}. <b>Typed answer needs:</b> {features(i.id).map(f => f.ids.map(t => TERMS[t].label).join(' or ')).join('; ')}. {E.describeKinds(i.id).includes('parts') && <><b>Tick-box wrong choices come from:</b> <i>{ticks(i.id).wrong.map(t => t.label).join('; ')}</i></>}</>}<Credit img={i} /></figcaption></figure>)}</div>
        <p><b>Clue:</b> {c.clue}</p><p><b>Pearl:</b> {c.pearl}</p><p><b>Wrong choices for the diagnosis:</b> {c.ddx.join('; ')}</p><p><b>Also accepted when typed:</b> {(ALIAS[c.id] ?? '').split('|').join('; ')}</p>
        <p><b>Next step:</b> {c.next.q}</p><p><b>Answer:</b> {c.next.a}. {c.next.why}</p><p><b>Wrong choices:</b> {c.next.w.join('; ')}</p>
      </article>)}
    </main>
  )
}
