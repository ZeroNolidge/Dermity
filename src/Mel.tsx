// Mel the melanocyte: a dendritic cell with opinions about your streak.
export type Mood = 'happy' | 'cheer' | 'think' | 'oops' | 'sleepy'
export default function Mel({ mood = 'happy', size = 120 }: { mood?: Mood; size?: number }) {
  const up = mood === 'cheer', ink = '#2c1a4a'
  return (
    <svg className={`mel mel-${mood}`} width={size} height={size} viewBox="0 0 140 140" role="img" aria-label="Mel the melanocyte">
      <g fill="none" stroke="#7b3f98" strokeWidth="11" strokeLinecap="round">
        <path d={up ? 'M38 74 Q18 58 16 30 M27 54 L10 50' : 'M36 80 Q16 78 11 60 M19 74 L7 82'} />
        <path d={up ? 'M102 74 Q122 58 124 30 M113 54 L130 50' : 'M104 80 Q124 78 129 60 M121 74 L133 82'} />
        <path d="M54 38 Q48 22 34 17 M86 38 Q92 22 106 17 M70 32 L70 12" />
        <path d="M54 112 L49 130 M86 112 L91 130" />
      </g>
      <path d="M70 28 C102 26 114 52 110 80 C107 106 92 118 70 118 C48 118 33 106 30 80 C26 52 38 26 70 28Z" fill="#8f4fb0" />
      <path d="M70 28 C102 26 114 52 110 80 C109 88 107 94 104 99 C108 60 92 40 44 36 C51 30 60 28 70 28Z" fill="#a86ac6" />
      <g fill="#4a2466"><circle cx="42" cy="66" r="3.5" /><circle cx="98" cy="62" r="3" /><circle cx="52" cy="106" r="3.5" /><circle cx="90" cy="105" r="3" /><circle cx="101" cy="78" r="2.5" /></g>
      <ellipse cx="70" cy="76" rx="29" ry="27" fill="#fff3ea" />
      {mood === 'sleepy'
        ? <path d="M53 74 q6 5 12 0 M75 74 q6 5 12 0" stroke={ink} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        : up ? <path d="M53 75 q6 -9 12 0 M75 75 q6 -9 12 0" stroke={ink} strokeWidth="4" fill="none" strokeLinecap="round" />
        : <g fill={ink}><circle cx="59" cy="72" r="5.5" /><circle cx="81" cy="72" r="5.5" /><g fill="#fff"><circle cx={mood === 'think' ? 60 : 57.5} cy="70" r="1.9" /><circle cx={mood === 'think' ? 82 : 79.5} cy="70" r="1.9" /></g></g>}
      {mood === 'oops' && <path d="M51 63 l10 -3 M89 63 l-10 -3" stroke={ink} strokeWidth="3" strokeLinecap="round" />}
      <g fill="#f0588c" opacity=".55"><circle cx="49" cy="83" r="4.5" /><circle cx="91" cy="83" r="4.5" /></g>
      {mood === 'oops' ? <path d="M62 91 q8 -6 16 0" stroke={ink} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        : mood === 'think' ? <path d="M64 89 h10" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />
        : mood === 'sleepy' ? <circle cx="70" cy="89" r="3.5" fill={ink} />
        : <path d={up ? 'M58 84 q12 16 24 0z' : 'M61 85 q9 9 18 0'} stroke={ink} strokeWidth="3.5" fill={up ? '#f0588c' : 'none'} strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  )
}
