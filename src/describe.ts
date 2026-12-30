// How each clinical picture would be described, and how typed answers are graded.
// AI-drafted from the pictures: have faculty review it (open the app at #review).

type Cat = 'lesion' | 'surface' | 'shape' | 'color' | 'site'
interface Term { cat: Cat; label: string; re: RegExp; pl?: string; adj?: string; group?: string; soft?: boolean }
const t = (cat: Cat, label: string, re: RegExp, o: Partial<Term> = {}): Term => ({ cat, label, re, ...o })

/** `group`: terms close enough to argue about, so never offered as wrong choices next to each other. `soft`: too subjective for a tick box. */
export const TERMS: Record<string, Term> = {
  macule: t('lesion', 'macule', /macul/, { pl: 'macules', group: 'solid' }), patch: t('lesion', 'patch', /\bpatch/, { pl: 'patches', group: 'solid' }),
  papule: t('lesion', 'papule', /papul|\bbumps?\b/, { pl: 'papules', group: 'solid' }), plaque: t('lesion', 'plaque', /plaque/, { pl: 'plaques', group: 'solid' }),
  nodule: t('lesion', 'nodule', /nodul|\btumou?rs?\b|\bmass\b/, { pl: 'nodules', group: 'solid' }),
  vesicle: t('lesion', 'vesicle', /vesic|small blister|\bblisters?\b/, { pl: 'vesicles', group: 'fluid' }), bulla: t('lesion', 'bulla', /bulla|bullous|\bblisters?\b/, { pl: 'bullae', group: 'fluid' }),
  pustule: t('lesion', 'pustule', /pustul/, { pl: 'pustules', group: 'fluid' }), wheal: t('lesion', 'wheal', /wheal|hives?\b|urticarial|\bwelts?\b/, { pl: 'wheals', group: 'wheal' }),
  erosion: t('lesion', 'erosion', /erosion|eroded|denuded/, { pl: 'erosions', group: 'broken' }), ulcer: t('lesion', 'ulcer', /ulcer/, { pl: 'ulcers', group: 'broken' }),
  purpura: t('lesion', 'purpura', /purpur|petechi|ecchymo|non.?blanch/, { pl: 'purpura', group: 'purpura' }), burrow: t('lesion', 'winding track', /track|burrow|tunnel/, { pl: 'winding tracks', group: 'burrow' }),
  erythema: t('lesion', 'diffuse redness', /erythem|redness|\bflush|diffuse(ly)? red/, { pl: 'diffuse redness', group: 'solid' }), hairloss: t('lesion', 'patch of hair loss', /alopeci|hair.?loss|bald|loss of hair/, { pl: 'patches of hair loss', group: 'hairloss' }),
  telang: t('lesion', 'telangiectasia', /telang|spider vein/, { pl: 'telangiectasias', group: 'telang' }),

  scale: t('surface', 'scale', /scal(e|y|ing)|flak/, { group: 'scale' }), crust: t('surface', 'crust', /crust|scab(?!ies)/, { group: 'broken' }), keratin: t('surface', 'thick keratin', /kerat|horn/, { group: 'scale' }),
  smooth: t('surface', 'smooth surface', /smooth|(no|without|non.?) ?scal|shiny|glisten/, { adj: 'smooth', soft: true }), eschar: t('surface', 'black eschar', /eschar|necro/, { group: 'broken' }),
  excor: t('surface', 'scratch marks (excoriation)', /excori|scratch/, { group: 'broken' }), lichen: t('surface', 'thickened skin lines (lichenification)', /lichenif|skin lines|thicken/, { group: 'scale' }),
  atrophy: t('surface', 'thinned skin (atrophy)', /atroph|thinn/, { group: 'scar' }), scar: t('surface', 'scarring', /scar/, { group: 'scar' }), umbil: t('surface', 'central dimple (umbilication)', /umbilic|dimple|central (dell|depress)/, { group: 'umbil' }),
  velvety: t('surface', 'velvety thickening', /velvet/, { group: 'scale' }), warty: t('surface', 'warty surface', /wart|verruc|stuck.?on|waxy/, { group: 'scale' }), peel: t('surface', 'peeling', /peel|desquam|slough/, { group: 'scale' }),
  edema: t('surface', 'swelling', /swell|swollen|o?edema/, { soft: true }), tense: t('surface', 'tense roof', /tense/, { adj: 'tense', soft: true }), undermined: t('surface', 'undermined edge', /undermin|overhang/, { group: 'broken' }),
  sinus: t('surface', 'draining tunnels', /sinus|tunnel|tract|drain/, { group: 'scar' }), hair: t('surface', 'coarse hair', /hair/, { group: 'hairloss' }),

  annular: t('shape', 'ring-shaped (annular)', /annular|\bring|circular|circinate|central clear/, { adj: 'annular', group: 'ring' }), target: t('shape', 'target-like', /target|bull.?s.?eye|concentric/, { adj: 'target-like', group: 'ring' }),
  linear: t('shape', 'in a line (linear)', /linear|\blines?\b|streak|sporotrichoid/, { adj: 'linear', group: 'line' }), serpig: t('shape', 'winding (serpiginous)', /serpig|winding|snake|wavy/, { adj: 'serpiginous', group: 'line' }),
  grouped: t('shape', 'grouped', /group|cluster|herpetiform/, { adj: 'grouped', group: 'grouped' }), follicular: t('shape', 'centered on hair follicles', /follic/, { adj: 'follicular', group: 'grouped' }),
  scattered: t('shape', 'scattered', /scatter|multiple|many|numerous|discrete|disseminat|widespread|generali/, { adj: 'scattered', soft: true, group: 'grouped' }), confluent: t('shape', 'merging (confluent)', /conflu|coalesc|merg/, { adj: 'confluent', soft: true, group: 'grouped' }),
  solitary: t('shape', 'single', /solitary|single|isolated|\bone\b/, { adj: 'solitary', soft: true }), oval: t('shape', 'oval or round', /\boval|\bround/, { adj: 'oval', soft: true, group: 'ring' }),
  sharp: t('shape', 'sharp border', /demarcat|sharp|well.?defined|circumscribed|discrete/, { adj: 'well-demarcated', soft: true }), irregular: t('shape', 'irregular border', /irregular|asymmet|jagged/, { adj: 'irregular', soft: true }),
  symmetric: t('shape', 'symmetric', /(?<!a)symmet|bilateral|both sides/, { adj: 'symmetric', soft: true }),

  red: t('color', 'red', /\bred|pink|erythem|salmon/), violet: t('color', 'violet', /violac|violet|purpl|dusky/), brown: t('color', 'brown', /brown|hyperpigment|\bdark/), tan: t('color', 'tan', /\btan\b|light brown|fawn|beige/),
  black: t('color', 'black', /black|necro|eschar/), white: t('color', 'pale', /white|\bpale|hypopig|depig|light/), yellow: t('color', 'yellow', /yellow|honey|xanth|amber/), orange: t('color', 'orange', /orange|salmon/),
  gray: t('color', 'gray', /gr[ae]y|silver/), blue: t('color', 'blue', /blue/), skin: t('color', 'skin-colored', /(skin|flesh).?colou?r/),

  face: t('site', 'face', /face|facial|cheek|chin|nose|nasal|forehead|perioral|mouth|\blips?\b/), neck: t('site', 'neck', /neck|necklace/), scalp: t('site', 'scalp', /scalp|head\b/), mouth: t('site', 'mouth', /mouth|oral|mucos|buccal/),
  trunk: t('site', 'trunk', /trunk|torso|chest|abdom|belly|\bback\b|flank|stern|side\b|buttock/), arm: t('site', 'arm', /\barms?\b|forearm|elbow|antecub|upper extrem|wrist/), hand: t('site', 'hand', /hand|palm|finger|knuckle|acral|wrist|digit/),
  leg: t('site', 'leg', /\blegs?\b|thigh|shin|calf|knee|lower extrem|poplit|ankle/), foot: t('site', 'foot', /foot|feet|sole|toe|heel|plantar|ankle|acral/), fold: t('site', 'skin fold', /fold|flexur|axill|armpit|groin|antecub|intertrig|elbow/),
}

// Each word is one feature. After a slash: other terms that are also fair for this picture.
export const DESC: Record<string, string> = {
  'eczema-1': 'patch/plaque/macule lichen/scale red/violet/brown arm/fold', 'eczema-2': 'patch/plaque/papule red arm/fold', 'eczema-3': 'plaque/patch/papule red arm/leg',
  'contact-1': 'plaque/patch/erythema scale red neck/trunk', 'contact-2': 'papule linear red leg', 'psoriasis-1': 'plaque/papule scale sharp/scattered red arm/trunk', 'psoriasis-2': 'plaque scale sharp red/violet arm',
  'prosea-1': 'patch/plaque/macule oval red arm/trunk', 'prosea-2': 'patch/papule/plaque/macule scale scattered red trunk', 'urticaria-1': 'wheal/plaque smooth red trunk', 'urticaria-2': 'wheal/plaque smooth red/skin leg/arm/trunk', 'urticaria-3': 'wheal/papule/plaque smooth skin/red/white arm/leg',
  'rosacea-1': 'erythema/patch/telang red face', 'rosacea-2': 'papule/pustule erythema red face', 'rosacea-3': 'erythema/patch/telang red face', 'acne-1': 'papule/nodule/pustule scar scattered red/brown face', 'acne-2': 'papule/pustule/nodule scattered red face',
  'stasis-1': 'erythema/patch/plaque red leg', 'stasis-2': 'erythema/patch/plaque red leg/arm',
  'tinea-1': 'plaque/patch annular/serpig scale red leg/trunk', 'tinea-2': 'plaque/patch annular red trunk/neck', 'tinea-3': 'plaque/patch/papule annular red leg/trunk', 'versicolor-1': 'patch/macule scale brown trunk', 'versicolor-2': 'patch/macule scattered/confluent tan/brown trunk',
  'zoster-1': 'vesicle/papule grouped/linear red trunk', 'zoster-2': 'vesicle/papule/pustule/erosion grouped/linear crust violet/red', 'zoster-3': 'vesicle/papule/plaque grouped/linear/confluent red trunk',
  'impetigo-1': 'bulla/vesicle/erosion peel/scale/crust red', 'impetigo-2': 'erosion/ulcer/plaque crust solitary red arm/leg', 'molluscum-2': 'papule grouped/scattered smooth/umbil skin/white/red arm',
  'scabies-1': 'plaque/patch crust/scale/keratin gray/white trunk', 'scabies-2': 'plaque/patch crust/scale/keratin gray/white trunk', 'hfmd-1': 'macule/papule/vesicle scattered red hand', 'hfmd-2': 'macule/papule/vesicle/purpura scattered/grouped red/violet hand', 'hfmd-3': 'macule/papule/vesicle/purpura scattered red/brown/violet foot',
  'lyme-1': 'patch/plaque/macule annular/target red trunk', 'lyme-2': 'patch/plaque/macule solitary/oval red', 'larva-1': 'burrow/plaque/papule serpig/annular red trunk', 'larva-2': 'papule/wheal/burrow scattered red trunk',
  'cellulitis-1': 'erythema/patch/plaque edema red arm', 'fde-1': 'patch/plaque/macule solitary/oval/sharp brown/violet/gray trunk', 'fde-2': 'patch/plaque/macule scattered violet/gray/brown trunk',
  'sjs-1': 'macule/patch/purpura bulla/vesicle confluent violet trunk', 'sjs-2': 'erosion/bulla erythema/macule/papule peel red trunk', 'dress-1': 'patch/plaque/erythema/papule scale gray/brown/red trunk', 'dress-2': 'macule/papule/patch confluent/scattered red trunk',
  'necfasc-1': 'purpura/patch/plaque/bulla violet/black leg', 'necfasc-2': 'ulcer/erosion/purpura/bulla eschar violet/black/red', 'purpfulm-1': 'purpura/patch/plaque confluent/sharp violet/black leg', 'purpfulm-2': 'purpura/patch/erythema edema violet/black/brown hand', 'purpfulm-3': 'purpura/patch/erythema violet/black/red/brown hand/arm',
  'eczherp-1': 'vesicle/pustule/papule umbil scattered trunk', 'eczherp-2': 'erosion/ulcer/vesicle confluent red', 'ssss-1': 'erosion/bulla/erythema peel red hand/foot', 'calciphylaxis-1': 'ulcer/plaque/purpura eschar black leg/arm', 'calciphylaxis-2': 'ulcer/plaque/purpura eschar sharp/irregular black trunk/leg',
  'vasculitis-1': 'purpura/papule/plaque confluent/scattered violet/red leg', 'vasculitis-2': 'purpura/papule/macule scattered violet/red leg', 'vasculitis-3': 'purpura/papule/macule/patch confluent violet/red leg', 'agep-1': 'pustule scattered white/yellow/red face/neck', 'agep-2': 'pustule/papule/vesicle scattered red/yellow trunk',
  'enodosum-1': 'nodule/plaque/patch smooth/scattered red leg', 'enodosum-2': 'nodule/plaque/patch smooth/scattered red/violet/brown leg', 'dm-1': 'papule/plaque/erythema/patch red/violet hand', 'dm-2': 'papule/plaque/patch brown/violet/gray hand', 'acanthosis-1': 'plaque/patch velvety/lichen/warty brown/violet/gray fold',
  'syphilis-1': 'macule/patch/papule/plaque scattered brown/violet/black foot', 'syphilis-2': 'macule/papule/plaque scattered red/brown/violet hand', 'syphilis-3': 'macule/papule/plaque scattered red/brown/violet hand',
  'pg-1': 'ulcer undermined red/violet leg', 'pg-2': 'ulcer/plaque crust/eschar scattered violet/red/black trunk', 'necrobiosis-1': 'plaque/patch atrophy/smooth sharp yellow/brown/red/orange leg', 'necrobiosis-2': 'plaque/ulcer crust/scale sharp red/brown',
  'xanthoma-1': 'papule/plaque grouped/scattered yellow/red/orange', 'xanthoma-2': 'papule scattered smooth yellow/skin/red', 'xanthoma-3': 'papule/nodule/plaque scattered/grouped yellow/red', 'dle-1': 'plaque scale scar/atrophy gray/brown/violet/black', 'dle-2': 'plaque/papule/patch scale/crust/keratin scattered violet/gray/brown/black face', 'dle-3': 'plaque crust/scale red face',
  'areata-1': 'hairloss smooth oval/sharp scalp', 'hs-1': 'nodule/papule scar/sinus scattered/grouped violet/brown/red', 'hs-2': 'nodule/plaque/papule scar/sinus/crust fold', 'vitiligo-1': 'patch/macule sharp/irregular/smooth white arm', 'vitiligo-2': 'patch/macule sharp/irregular/symmetric white leg', 'vitiligo-3': 'patch/macule sharp/irregular/smooth white foot/leg', 'melasma-1': 'patch/macule irregular/symmetric/confluent brown/tan face',
  'em-1': 'macule/papule/plaque/patch scattered/confluent red trunk', 'em-2': 'macule/patch/papule/plaque target/annular/solitary red/violet', 'bp-1': 'bulla/vesicle tense/smooth scattered/grouped yellow/red arm', 'bp-2': 'bulla tense/smooth solitary yellow foot', 'bp-3': 'bulla/vesicle erosion tense/crust grouped yellow/red trunk',
  'pv-1': 'erosion/ulcer irregular red/white mouth', 'pv-2': 'erosion/ulcer/plaque crust red', 'dh-1': 'papule/plaque/erosion/vesicle crust/excor grouped/linear red arm', 'dh-2': 'papule/vesicle/erosion crust/excor grouped/scattered/symmetric red trunk', 'lineariga-1': 'vesicle/bulla/plaque annular crust violet/brown/red arm', 'lineariga-2': 'bulla/vesicle tense scattered yellow',
  'pct-1': 'erosion/bulla/ulcer crust red/violet hand', 'pct-2': 'erosion/bulla/ulcer crust red/brown hand', 'pct-3': 'erosion/bulla/ulcer crust scattered red hand/arm', 'lp-1': 'papule/plaque confluent/grouped/scattered violet/brown arm/hand', 'lp-2': 'plaque/papule scattered gray/brown/violet/black',
  'prp-1': 'erythema/plaque/patch scale confluent red/orange trunk', 'prp-2': 'plaque/papule/patch confluent/scattered red/orange arm/hand', 'ga-1': 'plaque/papule/patch annular smooth red/violet trunk', 'ga-2': 'plaque/papule annular smooth skin/brown/red hand', 'sarcoid-1': 'plaque/nodule/patch solitary/sharp red/violet',
  'sarcoid-2': 'plaque/papule/nodule/patch scar/smooth/atrophy red/skin/white neck',
  'darier-1': 'papule/plaque crust/scale/keratin/warty grouped/confluent/scattered red/brown/violet trunk', 'darier-2': 'plaque/papule crust/keratin/warty/velvety confluent black/brown/gray fold/arm', 'porok-1': 'plaque/patch/papule annular scale/keratin/atrophy red/violet',
  'kaposi-1': 'plaque/patch/nodule solitary violet/red/brown neck/face/scalp', 'kaposi-2': 'plaque/papule/nodule scattered/confluent/linear violet/brown/red arm', 'merkel-1': 'nodule smooth solitary red/violet trunk', 'ka-1': 'nodule/papule/plaque keratin/crust/scale solitary red/violet', 'ka-2': 'nodule/papule/plaque keratin/crust/scale solitary red/violet/gray', 'jxg-1': 'papule/nodule smooth solitary/oval orange/yellow/brown', 'congen-1': 'plaque/patch/papule hair solitary/sharp brown',
  'leish-1': 'ulcer/plaque crust/eschar solitary red/violet/black', 'leish-2': 'plaque/ulcer/nodule/papule crust/scale/warty/keratin scattered gray/white/yellow', 'sporo-1': 'plaque/ulcer/papule/nodule scattered/linear/grouped red arm', 'sporo-2': 'nodule/papule linear red/violet arm', 'mpox-1': 'pustule/papule/vesicle umbil scattered red/white/yellow', 'mpox-2': 'pustule/papule/vesicle umbil/crust solitary red/yellow/white',
  'tsc-1': 'papule/nodule smooth scattered red/skin foot', 'tsc-2': 'macule/patch solitary/smooth white', 'nf1-1': 'macule/patch solitary/oval/sharp brown/tan trunk', 'nf1-2': 'nodule/papule smooth scattered trunk', 'mf-1': 'plaque/patch scale sharp/scattered/irregular red/violet/brown trunk', 'mf-2': 'plaque/patch/papule sharp/scattered/annular red/violet trunk', 'leprosy-1': 'patch/plaque/macule solitary/oval/sharp white', 'leprosy-2': 'patch/plaque/macule annular white/skin/tan/red arm',
  'acralmel-1': 'patch/macule/plaque irregular black foot', 'acralmel-2': 'plaque/nodule/patch solitary/irregular black foot', 'sk-1': 'plaque/papule/nodule warty/scale/keratin/crust solitary/sharp yellow/brown/tan', 'sk-2': 'plaque/papule/macule warty solitary/oval/sharp brown/tan',
  'scc-1': 'papule/nodule/plaque keratin/crust/scale solitary red', 'scc-2': 'papule/nodule/plaque keratin/crust/scale solitary red', 'ak-2': 'papule/plaque/patch/macule keratin/scale/crust white/red/gray', 'cherry-1': 'papule/nodule smooth solitary/oval red', 'df-1': 'papule/nodule/macule/plaque solitary brown/violet/red', 'pyogenic-1': 'papule/nodule solitary/smooth red/black/violet', 'pyogenic-2': 'papule/nodule smooth/scale/crust solitary red hand',
  'bowen-1': 'plaque/patch/erosion solitary/irregular red', 'blue-1': 'papule/macule/nodule solitary/smooth/sharp black/gray/blue', 'angiok-2': 'papule/nodule/plaque solitary/smooth black/violet',
  'sebderm-1': 'patch/plaque/papule scattered/annular/irregular red trunk', 'perioral-1': 'papule/pustule grouped/scattered red face', 'perioral-2': 'papule/plaque/patch grouped/scattered red face', 'kp-1': 'papule follicular/scattered skin/brown arm/leg', 'lsc-1': 'plaque/patch lichen/scale excor/crust red/violet/brown leg',
  'hsv-1': 'vesicle/pustule/papule grouped red', 'hsv-2': 'vesicle/pustule/papule grouped red', 'hsv-3': 'vesicle/pustule/papule grouped red/violet', 'folliculitis-1': 'papule/pustule follicular/scattered/grouped red', 'folliculitis-2': 'papule/pustule follicular/scattered/linear red', 'scabiesc-1': 'papule/pustule/macule/vesicle scattered red hand',
  'tcapitis-1': 'plaque/patch/hairloss scale/crust solitary gray/white/yellow scalp', 'tcapitis-2': 'hairloss/patch/plaque solitary/scattered red scalp',
}

export const features = (img: string) => (DESC[img] ?? '').split(' ').filter(Boolean).map(f => { const ids = f.split('/'); return { ids, cat: TERMS[ids[0]].cat } })
const of = (img: string, cat: Cat) => features(img).filter(f => f.cat === cat).map(f => TERMS[f.ids[0]])
const join = (a: string[]) => a.length < 2 ? a[0] ?? '' : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`

/** A model description, built from the features: "Grouped red vesicles with crust, on the trunk". */
export function sentence(img: string, site = true) {
  const surf = of(img, 'surface'), shape = of(img, 'shape'), one = shape.some(s => s === TERMS.solitary), places = of(img, 'site')
  const adj = [...shape, ...surf].flatMap(x => x.adj ?? []), nouns = surf.filter(x => !x.adj).map(x => x.label)
  // "Red diffuse redness" and "black ulcer with black eschar" say the color twice.
  const twice = of(img, 'lesion').every(l => l === TERMS.erythema) || surf.includes(TERMS.eschar)
  const text = [adj.join(', '), twice ? '' : of(img, 'color').map(c => c.label).join('-'), join(of(img, 'lesion').map(l => one ? l.label : l.pl!)), nouns.length ? `with ${join(nouns)}` : ''].filter(Boolean).join(' ')
  return text[0].toUpperCase() + text.slice(1) + (site && places.length ? places[0] === TERMS.fold ? ', in a skin fold' : places[0] === TERMS.mouth ? ', in the mouth' : `, on the ${places[0].label}` : '')
}
/** Stock wrong descriptions, for pictures that few others are clearly unlike. Each names the group it belongs to. */
const STOCK = [['wheal', 'Smooth, raised wheals'], ['burrow', 'Winding, raised track'], ['hairloss', 'Round patch of smooth hair loss'], ['purpura', 'Confluent violet purpura'], ['broken', 'Ulcer with black eschar'], ['fluid', 'Tense, clear bullae'], ['solid', 'Well-demarcated plaque with silvery scale']]
export const stock = (img: string) => { const g = groups(img); return STOCK.filter(([k]) => !g.has(k) && !(k === 'purpura' && features(img).some(f => f.ids.includes('violet')))).map(([, s]) => s) }
const groups = (img: string) => new Set(features(img).flatMap(f => f.ids).flatMap(id => [TERMS[id].group ?? id]))
/** True when two pictures have no lesion type in common, so one's description is clearly wrong for the other. */
export const unlike = (a: string, b: string) => { const g = new Set(features(a).filter(f => f.cat === 'lesion').flatMap(f => f.ids.map(i => TERMS[i].group))); return !features(b).some(f => f.cat === 'lesion' && f.ids.some(i => g.has(TERMS[i].group))) }
/** Often true of the skin around a lesion, so never offered as a wrong choice. */
const ARGUABLE = new Set(['macule', 'patch', 'plaque', 'papule', 'erythema', 'telang'])
/** Tick-box question: which terms are right here, and which are clearly wrong. */
export function ticks(img: string) {
  const right = features(img).filter(f => f.cat !== 'color' && f.cat !== 'site' && !TERMS[f.ids[0]].soft).map(f => TERMS[f.ids[0]].label), g = groups(img)
  const one = features(img).some(f => f.ids.includes('solitary')), violet = features(img).some(f => f.ids.includes('violet'))
  const wrong = Object.entries(TERMS).filter(([id, x]) => x.cat !== 'color' && x.cat !== 'site' && !x.soft && !g.has(x.group!) && !ARGUABLE.has(id)
    && !(x.group === 'purpura' && violet) && !(id === 'crust' && g.has('scale')) && !(x.group === 'ring' && !one)).map(([, x]) => x)
  return { right: right.slice(0, 4), wrong }
}

const NAMES: Record<Cat, string> = { lesion: 'Lesion type', surface: 'Surface', shape: 'Shape or arrangement', color: 'Color', site: 'Location' }
export interface Mark { name: string; want: string; hit: boolean }
/** Grades a typed description. It must name the lesion, and at least 60% of the parts overall. */
export function gradeText(img: string, input: string): { ok: boolean; marks: Mark[] } {
  const raw = ` ${input.toLowerCase().replace(/[’']/g, '')} `
  // "no scale" must not count as scale; "smooth" still sees the original words.
  const said = raw.replace(/\b(no|not|without|lacks?|lacking|absent|denies|non)[\s-]+(?!blanch)(any\s+)?[a-z]+((\s+or\s+|\s*,\s*(or\s+)?|\s+nor\s+)[a-z]+)*/g, ' ')
  const marks = (Object.keys(NAMES) as Cat[]).flatMap(cat => {
    const fs = features(img).filter(f => f.cat === cat); if (!fs.length) return []
    const hit = fs.some(f => f.ids.some(id => TERMS[id].re.test(id === 'smooth' || id === 'purpura' ? raw : said)))
    return [{ name: NAMES[cat], want: fs.map(f => TERMS[f.ids[0]].label).join(' + '), hit }]
  })
  return { ok: marks[0].hit && marks.filter(m => m.hit).length >= Math.ceil(marks.length * 0.6), marks }
}

// ---------- Typed diagnoses: other names that count
export const ALIAS: Record<string, string> = {
  eczema: 'eczema|atopic dermatitis|atopic eczema|dermatitis', contact: 'contact dermatitis|acd|allergic dermatitis|poison ivy', psoriasis: 'psoriasis|psoriasis vulgaris', prosea: 'pityriasis', urticaria: 'hives', rosacea: 'acne rosacea', acne: 'acne', stasis: 'venous stasis|venous stasis dermatitis|venous eczema|stasis eczema',
  sebderm: 'seb derm|seborrhoeic dermatitis|seborrhea|dandruff', perioral: 'periorificial dermatitis', kp: 'kp', lsc: 'lsc|neurodermatitis|lichen simplex', tinea: 'ringworm|tinea|dermatophytosis', versicolor: 'pityriasis versicolor', zoster: 'zoster|shingles|vzv', impetigo: 'bullous impetigo', molluscum: 'molluscum', wart: 'wart|verruca|verruca vulgaris|verruca plantaris|plantar wart|common wart|warts',
  scabies: 'norwegian scabies|scabies', hfmd: 'hfmd|hand foot and mouth|hand foot mouth disease|hand foot mouth|coxsackie', lyme: 'erythema migrans|lyme|lyme disease|erythema chronicum migrans', larva: 'larva migrans|clm|creeping eruption|hookworm', cellulitis: 'erysipelas', mpox: 'monkeypox', hsv: 'hsv|herpes|herpes simplex virus|cold sore', folliculitis: 'follicultis', scabiesc: 'scabies|scabies infestation', tcapitis: 'scalp ringworm|kerion',
  sk: 'sk|seb k', melanoma: 'malignant melanoma|mm', bcc: 'bcc|basal cell', scc: 'scc|squamous cell|cutaneous squamous cell carcinoma', ak: 'ak|solar keratosis', cherry: 'cherry hemangioma|hemangioma|cherry haemangioma|angioma', df: 'df', pyogenic: 'pg|lobular capillary hemangioma',
  sjs: 'sjs|ten|stevens johnson|stevens johnson syndrome|toxic epidermal necrolysis|sjs ten|sjs/ten', dress: 'dress syndrome|drug reaction with eosinophilia and systemic symptoms|drug hypersensitivity syndrome', necfasc: 'nec fasc|nf|necrotising fasciitis|necrotizing soft tissue infection', purpfulm: 'purpura fulminans|dic', eczherp: 'kaposi varicelliform eruption', ssss: 'ssss|scalded skin syndrome|staph scalded skin|staph scalded skin syndrome', calciphylaxis: 'calcific uremic arteriolopathy',
  vasculitis: 'vasculitis|small vessel vasculitis|leukocytoclastic vasculitis|lcv|palpable purpura|iga vasculitis|hsp|cutaneous vasculitis', kawasaki: 'kawasaki', agep: 'agep|acute generalized exanthematous pustulosis', enodosum: 'e nodosum|en', dm: 'dm|gottron papules', acanthosis: 'acanthosis|an', syphilis: 'syphilis', pg: 'pg|pyoderma', necrobiosis: 'nld|necrobiosis', xanthoma: 'xanthoma|xanthomas|eruptive xanthoma', dle: 'dle|discoid lupus erythematosus|cutaneous lupus|lupus', areata: 'alopecia', hs: 'hs|hidradenitis|acne inversa', vitiligo: 'vitilligo', melasma: 'chloasma',
  bp: 'bp|pemphigoid', pv: 'pv|pemphigus', dh: 'dh', lineariga: 'linear iga|linear iga disease|linear iga dermatosis|lad|labd', pct: 'pct|porphyria', em: 'em|erythema multiforme minor|erythema multiforme major', fde: 'fde|fixed drug', lp: 'lp', prp: 'prp|pityriasis rubra', ga: 'ga', sarcoid: 'sarcoidosis|sarcoid|cutaneous sarcoid', darier: 'dariers disease|keratosis follicularis|darier', porok: 'dsap|disseminated superficial actinic porokeratosis',
  bccp: 'bcc|basal cell carcinoma|superficial bcc|pigmented bcc|superficial basal cell carcinoma|pigmented basal cell carcinoma|basal cell', bowen: 'bowens disease|bowens|squamous cell carcinoma in situ|scc in situ|sccis|bowen disease', blue: 'blue naevus|blue mole', reed: 'reed nevus|spitz nevus|pigmented spindle cell nevus|reed', angiok: 'angiokeratomas', cca: 'cca|degos acanthoma', acralnev: 'acral melanocytic nevus|benign acral nevus|acral mole', ink: 'ink spot|lentigo|reticulated black solar lentigo', lm: 'lentigo maligna|melanoma in situ|lm|lentigo maligna melanoma|lmm', acralmel: 'acral melanoma|alm|melanoma|acral lentiginous',
  kaposi: 'kaposis sarcoma|ks|kaposi', merkel: 'mcc|merkel cell|merkel', ka: 'ka', jxg: 'jxg|xanthogranuloma', congen: 'congenital nevus|cmn|congenital mole|giant congenital nevus', leish: 'leishmaniasis|leishmania', sporo: 'rose gardeners disease|sporothrix', tsc: 'tuberous sclerosis|tsc', nf1: 'nf1|nf 1|neurofibromatosis|nf|von recklinghausen disease|neurofibromatosis 1', mf: 'mf|cutaneous t cell lymphoma|ctcl', leprosy: 'leprosy|hansen disease|hansens disease|hansens',
}
const clean = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’'.]/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/^ ?(its|this is|likely|probable|an?|the) /, '').trim()
export function distance(a: string, b: string) {
  // Counts two swapped letters as one typo.
  let row = Array.from({ length: b.length + 1 }, (_, i) => i), last = row
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? last[j - 2] + 1 : Infinity); last = row; row = next }
  return row[b.length]
}
const names = (id: string, name: string) => [name, name.replace(/\s*[(/].*$/, ''), ...(/\((.+)\)/.exec(name)?.slice(1) ?? []), ...(ALIAS[id] ?? '').split('|')].map(clean).filter(Boolean)
/** Accepts other names and small typos, but not a typo that lands closer to a different diagnosis. */
export function gradeName(id: string, input: string, all: { id: string; name: string }[]) {
  const x = clean(input); if (!x) return false
  const near = (c: { id: string; name: string }) => Math.min(...names(c.id, c.name).map(n => distance(x, n) / (n.length < 6 ? 0.01 : n.length))), mine = near(all.find(c => c.id === id)!)
  return mine === 0 || (mine <= 0.18 && all.every(c => c.id === id || near(c) > mine))
}
