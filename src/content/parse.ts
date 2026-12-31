import type { Question, Role } from '../lib/schema'
export const adult: Role[] = [
  'self',
  'mom',
  'dad',
  'brother',
  'sister',
  'friend',
  'girlfriend',
  'pair',
  'other',
]
export const every: Role[] = [...adult, 'child', 'closing']
// Three digits describe depth, sensitivity and typical answer time in minutes.
export function set(roles: Role[], rows: string, fixed = false): Question[] {
  return rows
    .trim()
    .split('\n')
    .map((row) => {
      const [
        id,
        topic,
        d,
        text,
        goal,
        value,
        f1,
        f2,
        tip,
        path,
        stop,
        child = '',
        analog = '',
        f3 = '',
        f4 = '',
      ] = row.trim().split('|')
      if (!stop || !/^([1-3])([1-3])([1-9])$/.test(d)) throw new Error('Проверьте карточку ' + id)
      return {
        id,
        text,
        topic,
        goal,
        value,
        roles,
        age: roles.includes('child') ? 10 : 18,
        depth: +d[0],
        sensitive: +d[1],
        minutes: +d[2],
        follow: [f1, f2, f3, f4].filter(Boolean),
        tip,
        path,
        stop,
        fixed,
        child,
        analog,
      }
    })
}
