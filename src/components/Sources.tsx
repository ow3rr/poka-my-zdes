import { External, Label, NextLink } from './UI'
import { sources, type Source } from '../content/sources'
export function Sources({ ids }: { ids?: Source[] }) {
  return (
    <section className="references">
      <Label>{ids ? 'Источники к разделу' : 'Первоисточники и руководства'}</Label>
      {(ids || (Object.keys(sources) as Source[])).map((id) => {
        const [who, what, url] = sources[id]
        return (
          <div key={id}>
            <External url={url}>{who}</External>
            <span>{what}</span>
          </div>
        )
      })}
      {ids && <NextLink to="learn/sources">Весь список источников</NextLink>}
    </section>
  )
}
