import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type ComponentProps,
  type ChangeEvent,
} from 'react'
import {
  ArrowRight,
  Plus,
  Minus,
  X,
  ChevronRight,
  Check as Done,
  AlertCircle,
  ImagePlus,
  Trash2,
  ArrowUpRight,
  Copy,
} from 'lucide-react'
import { edit, useBook } from '../lib/store'
import { clearUnreferenced } from '../lib/model'
import type { Book, Choice } from '../lib/schema'
import { readPicture } from '../lib/backup'
import { uid } from '../lib/format'
export type Child = { children: ReactNode }
export type Opt = string | [string, string]
export const choiceNames: Record<Choice, string> = {
  todo: 'Без отметки',
  done: 'Готово',
  declined: 'Отказ',
  later: 'Перенос',
}
export const choices = Object.entries(choiceNames)
export function Label({ children }: Child) {
  return <div className="eyebrow">{children}</div>
}
export function Button({
  variant = '',
  className = '',
  type = 'button',
  ...props
}: ComponentProps<'button'> & { variant?: string }) {
  return <button type={type} className={['btn', variant, className].join(' ')} {...props} />
}
export function IconButton({
  label,
  children,
  className = '',
  ...rest
}: ComponentProps<'button'> & { label: string }) {
  return (
    <button type="button" className={'iconbtn ' + className} title={label} aria-label={label} {...rest}>
      {children}
    </button>
  )
}
export function LinkButton({
  to,
  children,
  variant = '',
  arrow = false,
  className = '',
}: Child & { to: string; variant?: string; arrow?: boolean; className?: string }) {
  return (
    <a href={'#' + to} className={'btn ' + variant + ' ' + className}>
      {children}
      {arrow && <ArrowRight />}
    </a>
  )
}
export function NextLink({ to, children, className = '' }: Child & { to: string; className?: string }) {
  return (
    <a href={'#' + to} className={'text-link ' + className}>
      {children}
      <ArrowRight />
    </a>
  )
}
export function Group({ children, className = '' }: Child & { className?: string }) {
  return <div className={'actions ' + className}>{children}</div>
}
export function Head({
  title,
  over,
  lede,
  children,
  back,
}: {
  title: string
  over?: string
  lede?: ReactNode
  children?: ReactNode
  back?: Opt
}) {
  return (
    <header className="page-head">
      {back && (
        <a href={'#' + (typeof back === 'string' ? back : back[0])} className="back">
          <ChevronRight />
          {typeof back === 'string' ? 'Назад' : back[1]}
        </a>
      )}
      {over && <Label>{over}</Label>}
      <div className="split">
        <h1>{title}</h1>
        {children && <Group>{children}</Group>}
      </div>
      {lede && <p className="lead">{lede}</p>}
    </header>
  )
}
export function Tabs({
  items,
  active,
  label = 'В разделе',
}: {
  items: [string, string][]
  active: string
  label?: string
}) {
  const ref = useRef<HTMLElement>(null)
  const [open, set] = useState(false)
  const [extra, more] = useState(false)
  useEffect(() => {
    const list = ref.current
    if (!list) return
    function measure() {
      const a = list!.querySelector<HTMLElement>('[aria-current]')
      const overflow = list!.scrollWidth > list!.clientWidth + 2
      more(overflow)
      if (!a) return
      if (
        a.offsetLeft < list!.scrollLeft + 4 ||
        a.offsetLeft + a.offsetWidth > list!.scrollLeft + list!.clientWidth - 8
      )
        list!.scrollLeft = a.offsetLeft
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(list)
    for (const a of list.children) observer.observe(a)
    return () => observer.disconnect()
  }, [active])
  const links = items.map(([path, text]) => (
    <a
      href={'#' + path}
      key={path}
      onClick={() => set(false)}
      aria-current={path === active ? 'page' : undefined}
    >
      {text}
    </a>
  ))
  return (
    <div className={'tabstrip ' + (extra ? 'more-tabs' : '')}>
      <nav className="tabs" ref={ref} aria-label={label}>
        {links}
      </nav>
      {extra && (
        <IconButton label="Все вкладки раздела" onClick={() => set(true)}>
          <ChevronRight />
        </IconButton>
      )}
      {open && (
        <Modal title="В этом разделе" onClose={() => set(false)}>
          <nav className="tab-index" aria-label="Список вкладок">
            {links}
          </nav>
        </Modal>
      )}
    </div>
  )
}
export function Segments({
  options,
  value,
  onChange,
  label,
}: {
  options: Opt[]
  value: string
  onChange: (v: string) => void
  label: string
}) {
  return (
    <div className="segments" role="group" aria-label={label}>
      {options.map((option) => {
        const [key, name] = typeof option === 'string' ? [option, option] : option
        return (
          <button type="button" key={key} aria-pressed={key === value} onClick={() => onChange(key)}>
            {name}
          </button>
        )
      })}
    </div>
  )
}
export function SubHead({
  title,
  children,
  over,
}: {
  title: ReactNode
  children?: ReactNode
  over?: string
}) {
  return (
    <div className="subhead">
      <div>
        {over && <Label>{over}</Label>}
        <h2>{title}</h2>
      </div>
      {children}
    </div>
  )
}
export function Modal({
  title,
  subtitle,
  children,
  onClose,
  wide = false,
  theme = '',
}: Child & { title: string; subtitle?: string; onClose: () => void; wide?: boolean; theme?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => {
      el.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className={(wide ? 'wide ' : '') + theme}
    >
      <div className="modal-wrap">
        <div className="modal-head">
          <div>
            {subtitle && <Label>{subtitle}</Label>}
            <h2 id={id}>{title}</h2>
          </div>
          <IconButton label="Закрыть" onClick={onClose}>
            <X />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Notice({ children, variant = '' }: Child & { variant?: string }) {
  return (
    <div className={'notice ' + variant} role={variant === 'danger' ? 'alert' : undefined}>
      {variant === 'danger' && <AlertCircle />}
      <div>{children}</div>
    </div>
  )
}
export function Empty({
  title,
  children,
  action,
}: {
  title: string
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <section className="empty">
      <h3>{title}</h3>
      <div>{children}</div>
      {action && <Group>{action}</Group>}
    </section>
  )
}
export function Field({
  label,
  value,
  onChange,
  hint,
  ...props
}: { label: string; value: string | number; onChange: (value: string) => void; hint?: string } & Omit<
  ComponentProps<'input'>,
  'value' | 'onChange'
>) {
  const hintId = useId()
  return (
    <label className="field">
      <span>{label}</span>
      <input
        aria-label={label}
        aria-describedby={hint ? hintId : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
        {...props}
      />
      {hint && <small id={hintId}>{hint}</small>}
    </label>
  )
}
export function Area({
  label,
  value,
  onChange,
  rows = 3,
  ...props
}: { label: string; value?: string; onChange: (value: string) => void } & Omit<
  ComponentProps<'textarea'>,
  'value' | 'onChange'
>) {
  return (
    <label className="field">
      <span>{label}</span>
      <textarea
        aria-label={label}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        autoComplete="off"
        {...props}
      />
    </label>
  )
}
export function Select({
  label,
  options,
  value,
  onChange,
  ...props
}: { label: string; options: Opt[]; value: string | number; onChange: (value: string) => void } & Omit<
  ComponentProps<'select'>,
  'value' | 'onChange'
>) {
  return (
    <label className="field select">
      <span>{label}</span>
      <select aria-label={label} {...props} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((v) => {
          const [id, name] = typeof v === 'string' ? [v, v] : v
          return (
            <option value={id} key={id}>
              {name}
            </option>
          )
        })}
      </select>
    </label>
  )
}
export function Check({
  checked,
  label,
  onChange,
  disabled = false,
}: {
  checked?: boolean
  label: ReactNode
  onChange: (v: boolean) => void
  disabled?: boolean
}) {
  return (
    <label className={'check ' + (disabled ? 'disabled' : '')}>
      <input
        disabled={disabled}
        type="checkbox"
        checked={!!checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        <CheckIcon />
      </span>
      <div>{label}</div>
    </label>
  )
}
function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}
export function Fold({
  title,
  children,
  pre,
  side,
  initial = false,
  className = '',
}: Child & {
  title: ReactNode
  pre?: ReactNode
  side?: ReactNode
  initial?: boolean
  className?: string
}) {
  const [open, set] = useState(initial)
  return (
    <details className={'fold ' + className} open={open} onToggle={(e) => set(e.currentTarget.open)}>
      <summary>
        {pre && <span className="pre">{pre}</span>}
        <span className="foldtitle">{title}</span>
        {side && <span className="side">{side}</span>}
        <Plus className="plus" />
        <Minus className="minus" />
      </summary>
      <div className="inside">{children}</div>
    </details>
  )
}
export function Photo({
  image,
  label,
  onChange,
}: {
  image?: string
  label: string
  onChange: (book: Book, key: string) => void
}) {
  const b = useBook(),
    [error, set] = useState(''),
    [busy, wait] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  function save(source?: string) {
    edit((d) => {
      const k = source ? uid() : ''
      if (source) d.attachments[k] = source
      onChange(d, k)
      clearUnreferenced(d)
    })
  }
  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    wait(true)
    set('')
    try {
      save(await readPicture(file))
    } catch (e) {
      set((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <div className="photo-field">
      <input
        hidden
        type="file"
        ref={input}
        accept="image/jpeg,image/png,image/webp"
        onChange={upload}
        aria-label={label}
      />
      {image && b.attachments[image] && (
        <a href={b.attachments[image]} download="photo.jpg">
          <img src={b.attachments[image]} alt={label} />
        </a>
      )}
      <Group>
        <Button variant="outline small" onClick={() => input.current?.click()} disabled={busy}>
          <ImagePlus />
          {busy ? 'Обработка…' : label}
        </Button>
        {image && (
          <IconButton
            label={'Убрать фото · ' + label}
            onClick={() => {
              if (window.confirm('Убрать это фото из архива?')) save()
            }}
          >
            <Trash2 />
          </IconButton>
        )}
      </Group>
      {error && <Notice variant="danger">{error}</Notice>}
    </div>
  )
}
export function CopyText({ value }: { value: string }) {
  const [done, set] = useState(false),
    [fallback, show] = useState(false)
  return (
    <>
      <Button
        variant="outline small"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value)
            set(true)
            setTimeout(() => set(false), 2300)
          } catch {
            show(true)
          }
        }}
      >
        {done ? (
          <>
            <Done />
            Скопировано
          </>
        ) : (
          <>
            <Copy />
            Скопировать
          </>
        )}
      </Button>
      {fallback && (
        <textarea
          readOnly
          aria-label="Текст для копирования"
          value={value}
          onFocus={(e) => e.target.select()}
        />
      )}
    </>
  )
}
export function External({ url, children }: Child & { url: string }) {
  return (
    <a
      href={url}
      rel="noreferrer noopener"
      referrerPolicy="no-referrer"
      target="_blank"
      className="external"
    >
      {children}
      <ArrowUpRight />
    </a>
  )
}
export function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  return <progress aria-label={label} value={value} max={max || 1} />
}
