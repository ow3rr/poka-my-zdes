import { Ban, ShieldCheck } from 'lucide-react'
import { patchSession } from '../lib/store'
import { mayStart, permit, pauseAll, allowed, canShareFull } from '../lib/model'
import { now, pretty } from '../lib/format'
import { type Session, type Consent } from '../lib/schema'
import { Area, Button, Check, Fold, Group, Label, NextLink, Notice, SubHead } from './UI'

const items = [
  [
    'record',
    'Запись изображения и голоса',
    'Включая обычную жизнь до беседы и портрет, если человек согласен на эти кадры.',
  ],
  [
    'store',
    'Хранение в личном архиве',
    'Согласуйте записи, расшифровки, фотографии, резервные копии и срок хранения.',
  ],
  ['family', 'Семейный просмотр', 'Уточните, кому именно можно показывать.'],
  [
    'clips',
    'Публикация выбранных фрагментов',
    'Каждая цитата или отрывок потребуют отдельного подтверждения после просмотра.',
  ],
  [
    'full',
    'Публикация полной беседы',
    'Проверьте финальный вариант вместе. Любой запрет на фрагмент закрывает полный выпуск.',
  ],
] as const
const historyText = (c: Consent) =>
  [
    ...items.filter(([k]) => c[k]).map(([, title]) => title),
    c.minor ? 'Родитель ' + (c.guardian ? 'да' : 'нет') + ' · ребёнок ' + (c.child ? 'да' : 'нет') : '',
    c.limits ? 'Ограничения · ' + c.limits : '',
  ]
    .filter(Boolean)
    .join(' / ') || 'Разрешений нет'
export function updateConsent(s: Session, pid: string, fields: Partial<Consent>, log = true) {
  const c = s.consents[pid]
  Object.assign(c, fields)
  c.changed = now()
  if (log) c.log.push(c.changed + '　' + (c.revoked ? 'Отзыв согласия' : historyText(c)))
  if (c.revoked || !c.clips || !permit(c) || c.limits.trim()) {
    for (const person of s.people) for (const a of Object.values(s.answers[person])) a.approved = false
    for (const m of s.marks) m.approved = false
    s.clipApproved = false
  }
  if (!mayStart(s) && s.status === 'live') {
    pauseAll(s)
    s.status = 'done'
    s.ended = now()
    s.events.push('Отсчёт завершён после изменения согласия. Проверьте оригиналы.')
  }
}
export function revoke(s: Session, pid: string) {
  updateConsent(s, pid, {
    revoked: true,
    record: false,
    store: false,
    family: false,
    clips: false,
    full: false,
    child: false,
    guardian: false,
  })
}
export function ConsentStatus({ s }: { s: Session }) {
  return (
    <div className="flow tight">
      <Label>Разрешения на эту запись</Label>
      {[
        [mayStart(s), 'Запись и хранение'],
        [allowed(s, 'family'), 'Семейный показ'],
        [allowed(s, 'clips'), 'Согласование отрывков'],
        [canShareFull(s), 'Полная публикация'],
      ].map(([ok, label]) => (
        <div className="split" key={String(label)}>
          <span className="text-sm">{label}</span>
          <span className={'badge ' + (ok ? 'good' : '')}>{ok ? 'Да' : 'Закрыто'}</span>
        </div>
      ))}
    </div>
  )
}
export function Consents({ s }: { s: Session }) {
  return (
    <div className="flow">
      <SubHead title="Согласия и границы" />
      <p>
        Обсудите каждый пункт до записи и ещё раз после. Отмечайте только явное согласие. Пустое поле
        означает отсутствие разрешения. Здесь сохраняется ваша заметка о разговоре.
      </p>
      {s.people.map((pid) => {
        const c = s.consents[pid]
        const minor = s.script.role === 'child' || (!!s.ages[pid] && +s.ages[pid] < 18)
        const set = (v: Partial<Consent>, log = true) =>
          patchSession(s.id, (d) => updateConsent(d, pid, v, log))
        return (
          <section className="consent" key={pid}>
            <div className="split">
              <h3>{s.names[pid]}</h3>
              <span className={'badge ' + (permit(c) ? 'good' : 'red')}>
                {c.revoked ? 'Согласие отозвано' : permit(c) ? 'Запись разрешена' : 'Без разрешения'}
              </span>
            </div>
            {c.revoked ? (
              <div className="flow mt-4">
                <Notice variant="danger">
                  Остановите камеры, уберите материал из показа и свяжитесь с участником. Его фрагменты
                  исключены из подборок. Отзыв сам по себе не стирает файлы, старые копии и публикации.
                  Удалите их отдельно по договорённости.
                </Notice>
                <Button
                  variant="outline small"
                  onClick={() => {
                    if (
                      confirm(
                        'Начать новое согласование с пустыми отметками? История отзыва сохранится.',
                      )
                    )
                      set({ revoked: false })
                  }}
                >
                  Согласовать заново
                </Button>
              </div>
            ) : (
              <>
                <div className="check-list">
                  <Check
                    label="Участник несовершеннолетний"
                    checked={c.minor}
                    disabled={minor}
                    onChange={(minor) => set({ minor, child: false, guardian: false })}
                  />
                  {c.minor && (
                    <>
                      <Check
                        label="Родитель или законный представитель согласен"
                        checked={c.guardian}
                        onChange={(guardian) => set({ guardian })}
                      />
                      <Check
                        label="Ребёнок сам хочет участвовать и знает, как остановить запись"
                        checked={c.child}
                        onChange={(child) => set({ child })}
                      />
                    </>
                  )}
                  {items.map(([id, title, detail]) => (
                    <Check
                      key={id}
                      checked={c[id]}
                      label={
                        <>
                          {title}
                          <small>{detail}</small>
                        </>
                      }
                      onChange={(v) => set({ [id]: v })}
                    />
                  ))}
                </div>
                <Area
                  label="Ограничения, срок и пожелания"
                  value={c.limits}
                  onChange={(limits) => set({ limits }, false)}
                  onBlur={() => {
                    if (c.limits || c.log.at(-1)?.includes('Ограничения')) set({})
                  }}
                  placeholder="Например, не показывать до следующей встречи"
                />
                {c.limits.trim() && (
                  <Notice>
                    Пока есть текстовые ограничения, материал закрыт для монтажных подборок и общего
                    показа. Согласуйте точные границы с человеком.
                  </Notice>
                )}
                <Group>
                  <Button
                    variant="plain small"
                    onClick={() => {
                      if (
                        confirm(
                          'Отозвать все разрешения для этой встречи? Монтажные подборки будут пересчитаны.',
                        )
                      )
                        patchSession(s.id, (d) => revoke(d, pid))
                    }}
                  >
                    <Ban />
                    Отозвать согласие
                  </Button>
                  {c.changed && <small>Изменено {pretty(c.changed)}</small>}
                </Group>
              </>
            )}
            {c.log.length > 0 && (
              <Fold title="История согласий" side={c.log.length}>
                <div className="flow tight">
                  {c.log
                    .slice()
                    .reverse()
                    .map((entry, i) => (
                      <p key={i} className="text-sm">
                        {new Date(entry.slice(0, 24)).toLocaleString('ru-RU')} · {entry.slice(25)}
                      </p>
                    ))}
                </div>
              </Fold>
            )}
          </section>
        )
      })}
      <Notice>
        <ShieldCheck className="inline mr-2" /> Публикация сайта не затрагивает записи. Никакие
        разрешения здесь не отправляют файлы наружу. При сомнениях оставьте показ закрытым.
      </Notice>
      <NextLink to="learn/listen">Как объяснить границы перед съёмкой</NextLink>
    </div>
  )
}
