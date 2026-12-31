import pdf from 'pdfmake/build/pdfmake'
import regular from 'pdfmake/fonts/Roboto/Roboto-Regular.ttf?url'
import medium from 'pdfmake/fonts/Roboto/Roboto-Medium.ttf?url'
import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces'
import type { Script } from './schema'
import { budget, intros, lineText } from '../content/scripts'
import { totals } from './model'
import { pad, today } from './format'
async function localFont(url: string) {
  const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' })
  if (!response.ok) throw new Error('Шрифт не загружен')
  const data = new Uint8Array(await response.arrayBuffer())
  let binary = ''
  for (let i = 0; i < data.length; i += 16384)
    binary += String.fromCharCode(...data.subarray(i, i + 16384))
  return btoa(binary)
}
let loaded = false
pdf.setUrlAccessPolicy(() => false)
export async function makePdf(script: Script, age?: string) {
  if (!loaded) {
    const [normal, bold] = await Promise.all([localFont(regular), localFont(medium)])
    pdf.addVirtualFileSystem({ 'Roboto-Regular.ttf': normal, 'Roboto-Medium.ttf': bold })
    loaded = true
  }
  const t = totals(script.lines, script.duration)
  const { total } = budget(script)
  const content: Content[] = [
    { text: 'ПОКА МЫ ЗДЕСЬ     /     РЕЖИССЁРСКАЯ КНИГА', style: 'label' },
    { text: script.name, style: 'title' },
    {
      text:
        'План ' +
        script.duration +
        ' мин   •   С паузами ≈ ' +
        total +
        ' мин   •   ' +
        t.n +
        ' вопр.   •   Постоянные ' +
        t.percent +
        '%',
      margin: [0, 0, 0, 14],
    },
    { text: intros[script.role], margin: [0, 0, 0, 8] },
    {
      text: 'Сначала согласие на запись и хранение. Минута обычной жизни отдельным кадром. Тест звука в наушниках, запуск камер, хлопок. Можно пропустить любой вопрос или остановиться.',
      style: 'aside',
    },
  ]
  for (const [i, l] of script.lines.entries()) {
    const q = l.question
    const group: Content[] = []
    if (i === script.split && i > 0)
      group.push({ text: 'ПЕРЕРЫВ   /   ПРОДОЛЖЕНИЕ НА СЛЕДУЮЩЕЙ ВСТРЕЧЕ', style: 'label' })
    group.push(
      {
        text:
          pad(i + 1) +
          '    ' +
          l.block.toUpperCase() +
          (l.fixed ? '   •   ПОСТОЯННЫЙ' : '') +
          (l.priority ? '   •   ПРИОРИТЕТ' : '') +
          '   /   ' +
          q.minutes +
          ' мин',
        style: 'label',
      },
      { text: lineText(q, age), style: 'question' },
    )
    if (script.role === 'child' && q.child) group.push({ text: q.child, style: 'aside' })
    if (q.id !== 'core-11') group.push({ ul: q.follow.filter(Boolean), margin: [0, 2, 0, 6] })
    group.push(
      { text: q.tip, style: 'aside' },
      { text: 'Пауза  /  ' + q.stop, style: 'aside' },
      { text: 'Время ____________     Заметки ______________________________________', style: 'note' },
    )
    content.push({ stack: group, unbreakable: JSON.stringify(group).length < 2000 })
  }
  content.push(
    { text: 'ВЫХОД ИЗ ИНТЕРВЬЮ', style: 'label' },
    {
      text: 'Выдержи паузу, поблагодари и предложи 15 секунд посмотреть в объектив. Сохрани стоп-кадр. После остановки обсуди, какие фрагменты оставить. Проверь файлы и копии, открой дневник.',
    },
  )
  const doc: TDocumentDefinitions = {
    info: { title: 'Пока мы здесь • Сценарий' },
    pageSize: 'A4',
    pageMargins: [48, 43, 48, 54],
    defaultStyle: { font: 'Roboto', fontSize: 10.25, lineHeight: 1.26, color: '#29251f' },
    styles: {
      label: { bold: true, fontSize: 9, color: '#8b382b', margin: [0, 16, 0, 7] },
      title: { fontSize: 26, bold: true, margin: [0, 6, 0, 10] },
      question: { fontSize: 14, bold: true, margin: [0, 0, 0, 5] },
      aside: { fontSize: 9.6, color: '#52483e', margin: [0, 2, 0, 3] },
      note: { margin: [0, 6, 0, 1], color: '#746b60', fontSize: 9 },
    },
    footer: (n, total) => ({
      text: 'Пока мы здесь     /     ' + pad(n) + ' из ' + pad(total),
      fontSize: 9,
      alignment: 'right',
      margin: [40, 13, 48, 0],
    }),
    content,
  }
  await pdf.createPdf(doc).download('interview-' + today() + '.pdf')
}
