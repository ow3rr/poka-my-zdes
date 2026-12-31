import type { Book, Line, Question, Role, Script } from '../lib/schema'
import { roles } from '../lib/schema'
import { forChild } from './childGuidance'
import { core } from './core'
import { personality } from './personality'
import { relationships, withMe } from './relationships'
import { timeQuestions } from './time'
import { parents, peers, closePeople } from './family'
import { kids, selfQuestions, closing } from './special'
import { now, uid } from '../lib/format'

export const questions: Question[] = [
  ...core,
  ...peers,
  ...personality,
  ...relationships,
  ...withMe,
  ...timeQuestions,
  ...parents,
  ...closePeople,
  ...kids,
  ...selfQuestions,
  ...closing,
]
export const baseQuestion = (id: string) => questions.find((q) => q.id === id)
export const protectedText = (id: string) => id.startsWith('core-') || id === 'peers'
export const atEnd = (id: string) => id === 'core-10' || id === 'core-11'
export function catalogue(b: Pick<Book, 'custom'>) {
  return [
    ...questions.map((q) => {
      const c = b.custom.find((k) => k.id === q.id)
      return c ? (protectedText(q.id) ? { ...c, text: q.text, fixed: true } : c) : q
    }),
    ...b.custom.filter((c) => !baseQuestion(c.id)),
  ]
}

export const intros: Record<Role, string> = {
  self: 'Сначала запиши свой голос. Оставь сегодняшние ожидания в отдельной записи, прежде чем услышишь чужие ответы.',
  mom: 'Начни с её собственного мира. Дай время вспомнить друзей, первые планы и себя задолго до материнства.',
  dad: 'Пройди с ним по знакомой улице юности. От его собственных дел и выборов перейди к вашему общему времени.',
  brother:
    'Вернитесь в один дом двумя разными маршрутами. Оставь место и для его отдельной взрослой жизни.',
  sister:
    'Попроси провести тебя по местам её детства. Дай ей самой определить, с каких событий начинается её рассказ.',
  friend:
    'От общего случая перейдите к тому, чем вы заняты порознь. Спроси, на чём дружба держится сегодня.',
  girlfriend:
    'Вспомните первое впечатление, поговорите о том, как меняется доверие, и придумайте одну будущую встречу.',
  child:
    'Ребёнок выбирает игру и может закончить в любой момент. Согласуйте запись с ним и родителем отдельно. Через несколько минут предложи подвигаться.',
  pair: 'Два рассказчика, две версии. Чередуй, кто начинает. Каждый может взять паузу и запретить показ. Спроси разрешение обоих.',
  closing:
    'Открой первую запись и заметки после встреч. Сними реакцию отдельным дублем. Если мнение осталось прежним, так и скажи.',
  other:
    'От простого сегодняшнего дня перейдите к одной близкой истории и тому, что хочется передать в будущее.',
}
// In each treatment, the first four personal scenes form a compact route.
// Later scenes expand it for longer interviews. Recurring scenes retain their identity.
const routes: Record<Role, string[]> = {
  self: [
    'selfStart expect career selfBlind',
    'freedom risk alone ready selfParents selfFriends selfThirty selfMid',
    'body mirror changeFear delayed approval loveWord selfFamily childrenIdea futureFear selfForty',
  ],
  mom: [
    'look parentsAge parentJoy peers newChapter',
    'parentsHome youngPlans meeting myBirth firstLove parentChoice youth legacy',
    'parentsVoice homeStart parentWorry compromise table changeMe tellMe dreamLeft futureUs',
  ],
  dad: [
    'youth parentsAge myBirth peers youngPlans',
    'parentsHome firstLove meeting parentChoice parentWorry parentJoy compromise legacy',
    'newChapter parentsVoice career homeStart usDay hardMe wishMe futureUs brave',
  ],
  brother: [
    'broOwn broHome siblings broAdult',
    'kidInside usDay familyNew changeMe hardMe futureUs friendStart career',
    'loveMe grownChild care parentsNow askHelp kidInside principle freedom dreamStep wishMe',
  ],
  sister: [
    'sisWorld sisRoots familyNew sisUs',
    'energy rememberMe childhoodHome ready care principle curiosity futureUs',
    'language workDay friendStart changeMe loveMe alone freedom dreamCame hope',
  ],
  friend: [
    'laugh usStranger usHelp usFuture',
    'workDay usDay risk usDistance hardMe friendStart futureUs ready',
    'energy career dreamStep changeMe tellMe boundary parentsNow loveWord wishMe',
  ],
  girlfriend: [
    'ordinary rememberMe usDistance futureUs',
    'usStranger usHelp changeMe own career alone futureFear usFuture',
    'language friendFar choose askHelp hardMe loveMe principle dreamCame wishMe',
  ],
  pair: [
    'everydayPair meeting bothVersions eachOther',
    'parentsHome youth homeStart couple myBirth parentJoy familyNew futureUs',
    'table look youngPlans parentsAge familyPast changeMe wishMe legacy newChapter',
  ],
  child: [
    'kidShow kidDay kidAdult kidPredict',
    'kidLearn kidMoney kidTeen kidWorld',
    'kidGame kidFuture kidSound kidFree',
  ],
  closing: [
    'reactFirst reactSurprise reactParents reactQuote',
    'reactMiss reactStable reactCall reactDo',
  ],
  other: [
    'morning move talent tomorrow',
    'ordinary dreamKid earned curiosity adult principle familyMeans technology',
    'taste language workDay askHelp privateWin brave choose enough hope',
  ],
}
const warm = [
  'morning',
  'ordinary',
  'look',
  'youth',
  'laugh',
  'energy',
  'everydayPair',
  'broOwn',
  'sisWorld',
  'selfStart',
  'reactFirst',
  'kidShow',
  'language',
  'taste',
  'workDay',
  'holiday',
  'kidGame',
]
const memory = [
  'parentsHome',
  'parentsVoice',
  'parentsAge',
  'youngPlans',
  'firstLove',
  'meeting',
  'parentChoice',
  'myBirth',
  'parentJoy',
  'homeStart',
  'childhoodHome',
  'parentsNow',
  'siblings',
  'usStranger',
  'rememberMe',
  'broHome',
  'sisRoots',
  'kidInside',
  'move',
  'usDay',
  'couple',
  'kidDay',
  'bothVersions',
  'dreamKid',
  'earned',
  'expect',
  'reactSurprise',
  'reactParents',
]
const future = [
  'dreamStep',
  'dreamCame',
  'dreamLeft',
  'youngPlans',
  'newChapter',
  'wishMe',
  'futureUs',
  'usFuture',
  'hope',
  'legacy',
  'tomorrow',
  'kidTeen',
  'kidPredict',
  'kidWorld',
  'kidFuture',
  'selfThirty',
  'selfMid',
  'selfForty',
  'selfBlind',
  'reactCall',
  'reactDo',
]
export const blocks = [
  'Здесь и сейчас',
  'Истории',
  'Близость и ценности',
  'Сложное и важное',
  'Мечты',
  'Послание',
  'Финал',
]
export function blockFor(id: string) {
  if (warm.includes(id) || id === 'core-1') return blocks[0]
  if (memory.includes(id) || id === 'core-6') return blocks[1]
  if (
    [
      'core-3',
      'core-7',
      'core-8',
      'risk',
      'changeFear',
      'alone',
      'parentWorry',
      'hardMe',
      'futureFear',
      'delayed',
      'approval',
      'brave',
      'compromise',
      'tellMe',
      'reactMiss',
      'reactStable',
    ].includes(id)
  )
    return blocks[3]
  if (future.includes(id) || ['core-2', 'core-9'].includes(id)) return blocks[4]
  if (id === 'core-10') return blocks[5]
  if (id === 'core-11') return blocks[6]
  return blocks[2]
}
export const asLine = (q: Question, priority = false, fixed = q.fixed): Line => ({
  question: q,
  block: blockFor(q.id),
  fixed,
  priority,
})
export function treatment(
  role: Role,
  duration: number,
  b: Pick<Book, 'custom' | 'priority'>,
  repeats: string[] = [],
): Script {
  const all = catalogue(b)
  const route = routes[role].join(' ').split(' ')
  const n =
    role === 'child'
      ? duration === 15
        ? 6
        : 8
      : role === 'closing'
        ? 8
        : duration <= 30
          ? 4
          : duration === 60
            ? 5
            : duration === 90
              ? 12
              : role === 'self'
                ? 22
                : 20
  const picked = [...new Set(route)].slice(0, n)
  // Both parent scripts always include the peers scene, even in a short conversation.
  const repeatsFirst = new Set([
    ...repeats,
    ...(role === 'closing' ? ['reactFirst', 'reactStable', 'reactDo'] : []),
  ])
  const constantCount = Math.round((11 + picked.length) * 0.73) - 11
  if (['mom', 'dad'].includes(role)) repeatsFirst.add('peers')
  for (const code of picked) {
    if (picked.filter((k) => repeatsFirst.has(k)).length >= constantCount) break
    repeatsFirst.add(code)
  }
  const lookup = (id: string) => {
    const q = all.find((q) => q.id === id)!
    return role === 'child' && q ? forChild(q) : q
  }
  const extras = [...new Set([...picked, ...repeats])].filter(
    (id) =>
      !id.startsWith('core-') && lookup(id) && (role !== 'child' || lookup(id).roles.includes('child')),
  )
  const ordered = [...extras, ...core.map((q) => q.id)]
  if (role === 'child' && !ordered.includes('kidTeen')) ordered.unshift('kidTeen')
  const lines = ordered
    .map((id) => asLine(lookup(id), b.priority.includes(id), lookup(id).fixed || repeatsFirst.has(id)))
    .sort((a, b) => blocks.indexOf(a.block) - blocks.indexOf(b.block))
  // Separate personal material with quieter, concrete scenes. Keep the two closing lines fixed.
  for (let i = 1; i < lines.length - 3; i++) {
    if (lines[i].question.sensitive < 3 || lines[i - 1].question.sensitive < 3) continue
    const gap = lines.findIndex(
      (l, j) => j > i && l.question.sensitive < 3 && !atEnd(l.question.id) && l.question.id !== 'core-9',
    )
    if (gap > 0) {
      const scene = lines.splice(gap, 1)[0]
      scene.block = lines[i].block
      lines.splice(i, 0, scene)
    }
  }
  const split = role === 'child' ? (duration === 15 ? 5 : 9) : 0
  return {
    id: uid(),
    name: roles[role] + ' · ' + duration + ' мин',
    role,
    lines,
    updated: now(),
    duration,
    version: 1,
    split,
  }
}
export function lineText(q: Question, age?: string) {
  if (q.id === 'parentsAge' && age && q.text === baseQuestion(q.id)?.text)
    return q.text.replace(
      'столько же, сколько мне сейчас',
      age +
        ' ' +
        (+age % 10 === 1 && +age % 100 !== 11
          ? 'год'
          : +age % 10 >= 2 && +age % 10 <= 4 && (+age % 100 < 12 || +age % 100 > 14)
            ? 'года'
            : 'лет'),
    )
  return q.text
}
export function reorder(lines: Line[], from: number, to: number) {
  const result = [...lines]
  if (from < 0 || !result[from] || atEnd(result[from].question.id)) return result
  const movable = lines.filter((x) => !atEnd(x.question.id)).length
  const [item] = result.splice(from, 1)
  result.splice(Math.max(0, Math.min(movable - 1, to)), 0, item)
  return result
}
export function addQuestion(lines: Line[], entry: Line) {
  if (lines.some((l) => l.question.id === entry.question.id)) return lines
  const pos = lines.findIndex(
    (l) => blocks.indexOf(l.block) > blocks.indexOf(entry.block) || atEnd(l.question.id),
  )
  const copy = [...lines]
  copy.splice(pos >= 0 ? pos : copy.length, 0, entry)
  return copy
}
export function budget(script: Script) {
  const { duration, lines, role } = script
  const lean = duration <= 30 && role !== 'child'
  const buffer = duration <= 30 ? 3 : duration >= 90 ? 12 : 7
  const minutes = lines.map((l) =>
    lean
      ? Math.min(l.question.minutes, 2) * 0.75
      : role === 'child'
        ? Math.min(l.question.minutes, 2) * 0.85
        : l.question.minutes,
  )
  const total = Math.ceil(minutes.reduce((x, y) => x + y, 0) * (lean ? 1.18 : 1.24) + buffer)
  return { total, buffer, lean }
}
