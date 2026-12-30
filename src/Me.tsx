import { useState } from 'react'
import { GOALS } from './App'
import * as E from './engine'
import { SignIn } from './League'
import type { Store } from './store'
import { Bar, Icon, plural } from './ui'

function reminder(time: string) {
  const at = E.dayKey().replaceAll('-', '') + 'T' + time.replace(':', '') + '00'
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dermity//EN', 'BEGIN:VEVENT', 'UID:dermity-daily-reminder', `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${at}`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY', 'SUMMARY:Name today’s derm picture', `URL:${location.href.split('#')[0]}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Dermity', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'dermity-reminder.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export default function Me({ store, today, st }: { store: Store; today: string; st: E.Streak }) {
  const s = store.state, lv = E.level(E.totalXp(s)), days = Object.values(s.days), n = days.reduce((a, d) => a + d.n, 0), c = days.reduce((a, d) => a + d.c, 0), pics = days.reduce((a, d) => a + d.p, 0)
  const mastered = Object.values(s.cards).filter(k => k.b >= E.MASTERED).length, start = E.addDays(E.weekKey(today), -7 * 15)
  const cells = Array.from({ length: 112 }, (_, i) => E.addDays(start, i)), [time, setTime] = useState('07:15')
  const set = (p: Partial<E.State>) => store.update(x => ({ ...x, ...p, profileAt: Date.now() }))
  return (
    <main className="wrap">
      <h1>{s.name}</h1>
      <div className="lvl"><b>Level {lv.n}</b><Bar v={lv.into} max={lv.size} label="Level progress" /><span>{lv.size - lv.into} XP to level {lv.n + 1}</span></div>
      <dl className="tiles">
        <div><dt>Longest streak</dt><dd>{plural(st.best, 'day')}</dd></div><div><dt>Pictures</dt><dd>{pics.toLocaleString()}</dd></div>
        <div><dt>Accuracy</dt><dd>{n ? `${Math.round(100 * c / n)}%` : 'None yet'}</dd></div><div><dt>Mastered</dt><dd>{mastered}</dd></div>
      </dl>
      <section><h2>Last 16 weeks</h2>
        <div className="heat" role="img" aria-label={`${cells.filter(k => s.days[k]?.p).length} active days in the last 16 weeks`}>
          {cells.map(k => { const p = s.days[k]?.p ?? 0; return <i key={k} title={`${k}: ${st.frozen.includes(k) ? 'streak freeze used' : plural(p, 'picture')}`} className={k > today ? 'future' : st.frozen.includes(k) ? 'froze' : p >= 10 ? 'h3' : p >= 4 ? 'h2' : p ? 'h1' : ''} /> })}</div>
        <p className="fine">Darker means more pictures. Blue means a freeze saved your streak. You earn a freeze every 7 days in a row and can hold {E.MAX_FREEZES}.</p></section>
      <section><h2>Badges</h2><ul className="badges">{E.badges(s, today).map(b => { const got = b.have >= b.need; return <li key={b.id} className={got ? 'got' : ''}><span className="medal"><Icon n={got ? 'star' : 'lock'} s={26} /></span><b>{b.name}</b><span>{b.how}</span>{!got && <Bar v={b.have} max={b.need} label={b.name} />}</li> })}</ul></section>
      <section className="card settings"><h2>Settings</h2>
        <label htmlFor="nm">Name<input id="nm" defaultValue={s.name} key={s.name} maxLength={30} onBlur={e => { const v = e.target.value.trim(); if (v && v !== s.name) set({ name: v }) }} /></label>
        <label htmlFor="tr">Track<select id="tr" value={s.track} onChange={e => set({ track: e.target.value as E.State['track'] })}><option value="core">Primary care</option><option value="boards">Dermatology, everything open</option></select></label>
        <label htmlFor="gl">Daily goal<select id="gl" value={s.goal} onChange={e => set({ goal: Number(e.target.value) })}>{GOALS.map(([g]) => <option key={g} value={g}>{plural(g, 'picture')}</option>)}</select></label>
        <label htmlFor="ty">Typed answers<select id="ty" value={s.typing} onChange={e => set({ typing: e.target.value as E.Typing })}><option value="auto">As I improve</option><option value="always">Always</option><option value="off">Never</option></select></label>
        <label htmlFor="sd">Sound<input id="sd" type="checkbox" checked={s.sound} onChange={e => set({ sound: e.target.checked })} /></label>
        {!('claude' in window) && <div className="remind"><label htmlFor="tm">Daily reminder<input id="tm" type="time" value={time} onChange={e => setTime(e.target.value)} /></label><button className="btn line small" disabled={!time} onClick={() => reminder(time)}>Add to calendar</button></div>}
      </section>
      {store.cloud && (store.user ? <section className="card"><h2>Account</h2><p>{store.user.email}</p><p role="status">{{ off: '', saving: 'Saving', saved: 'Progress saved to your account.', offline: 'Not synced yet. It will retry when you are back online.' }[store.sync]}</p><button className="link" onClick={() => void store.cloud!.leave()}>Sign out</button></section> : <SignIn store={store} />)}
      <p className="fine">For education only. Not medical advice. Clinical text was drafted with AI. <a href="#review">See every question and answer</a>.</p>
    </main>
  )
}
