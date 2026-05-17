import { useMemo, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { jsPDF } from 'jspdf'
import {
  ArrowRight,
  BookOpenText,
  Brain,
  CalendarDays,
  Download,
  FileDown,
  GitBranch,
  Grid3X3,
  Lightbulb,
  Loader2,
  Network,
  Pencil,
  RefreshCcw,
  Sparkles,
} from 'lucide-react'
import './App.css'

const diagramTypes = [
  { id: 'flowchart', label: 'Flowchart', icon: GitBranch },
  { id: 'comparison', label: 'Comparison Table', icon: Grid3X3 },
  { id: 'timeline', label: 'Timeline', icon: CalendarDays },
  { id: 'mindmap', label: 'Mind Map', icon: Network },
  { id: 'poster', label: 'Exam Poster', icon: BookOpenText },
]

const starterNotes = `Photosynthesis converts light energy into chemical energy.
Plants use sunlight, carbon dioxide, and water to make glucose and oxygen.
Main stages:
1. Light-dependent reactions happen in the thylakoid membranes.
2. Chlorophyll absorbs sunlight and splits water.
3. Oxygen is released as a byproduct.
4. The Calvin cycle happens in the stroma.
5. Carbon dioxide is fixed into glucose.
Key comparison: light reactions need sunlight; Calvin cycle does not directly need light.
Exam tip: remember CO2 + H2O + light -> glucose + O2.`

const stopWords = new Set([
  'about',
  'after',
  'also',
  'because',
  'before',
  'being',
  'between',
  'could',
  'during',
  'every',
  'from',
  'have',
  'into',
  'main',
  'more',
  'most',
  'need',
  'notes',
  'only',
  'other',
  'than',
  'that',
  'their',
  'then',
  'there',
  'these',
  'this',
  'through',
  'uses',
  'when',
  'where',
  'which',
  'while',
  'with',
])

function titleCase(value) {
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function splitNotes(notes) {
  return notes
    .split(/\n|(?<=[.!?])\s+/)
    .map((line) => line.replace(/^\s*[-*•]?\s*\d*\.?\s*/, '').trim())
    .filter(Boolean)
}

function getKeywords(lines) {
  const counts = new Map()
  lines
    .join(' ')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 3 && !stopWords.has(word))
    .forEach((word) => counts.set(word, (counts.get(word) || 0) + 1))

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 9)
    .map(([word]) => titleCase(word))
}

function extractTitle(lines, keywords) {
  const first = lines[0] || 'Study Diagram'
  const shortFirst = first.length < 72 ? first : ''
  return shortFirst || `${keywords[0] || 'Study'} Overview`
}

function extractDates(lines) {
  return lines
    .map((line) => {
      const match = line.match(/\b(\d{3,4}|[A-Z][a-z]+ \d{1,2},? \d{4}|[A-Z][a-z]+ \d{4})\b/)
      return match ? { date: match[0], text: line.replace(match[0], '').replace(/^[-:,\s]+/, '') } : null
    })
    .filter(Boolean)
}

function createDiagram(notes, type) {
  const lines = splitNotes(notes)
  const keywords = getKeywords(lines)
  const title = extractTitle(lines, keywords)
  const summary = lines.slice(0, 2).join(' ')
  const bodyLines = lines.length ? lines : splitNotes(starterNotes)
  const process = bodyLines.slice(0, 7).map((text, index) => ({
    id: index + 1,
    title: text.split(/:|;|,/)[0].slice(0, 56),
    detail: text,
  }))
  const dates = extractDates(bodyLines)
  const timeline = (dates.length ? dates : bodyLines.slice(0, 6).map((text, index) => ({
    date: `Step ${index + 1}`,
    text,
  }))).slice(0, 7)
  const tableRows = keywords.slice(0, 5).map((keyword, index) => ({
    concept: keyword,
    meaning: bodyLines[index % bodyLines.length],
    examCue: `Connect to ${keywords[(index + 1) % Math.max(1, keywords.length)] || 'the main idea'}`,
  }))
  const branches = keywords.slice(0, 6).map((keyword, index) => ({
    label: keyword,
    points: bodyLines.slice(index, index + 2).map((point) => point.slice(0, 80)),
  }))

  return {
    type,
    title,
    subtitle: summary || 'Paste notes, choose a diagram type, and generate a study-ready visual.',
    keywords,
    process,
    timeline,
    tableRows,
    branches,
    examTips: [
      `Core idea: ${title}`,
      `Remember: ${keywords.slice(0, 4).join(', ') || 'define the key terms'}`,
      bodyLines.find((line) => /exam|tip|remember|key/i.test(line)) || bodyLines[0],
    ].filter(Boolean),
  }
}

function App() {
  const [notes, setNotes] = useState(starterNotes)
  const [type, setType] = useState('flowchart')
  const [diagram, setDiagram] = useState(() => createDiagram(starterNotes, 'flowchart'))
  const [isGenerating, setIsGenerating] = useState(false)
  const [status, setStatus] = useState('Ready')
  const canvasRef = useRef(null)

  const activeType = useMemo(() => diagramTypes.find((item) => item.id === type), [type])

  const generate = () => {
    setIsGenerating(true)
    setStatus('AI is structuring your notes...')
    window.setTimeout(() => {
      setDiagram(createDiagram(notes, type))
      setStatus(`Generated ${activeType.label.toLowerCase()}`)
      setIsGenerating(false)
    }, 420)
  }

  const downloadPng = async () => {
    if (!canvasRef.current) return
    setStatus('Preparing PNG...')
    const dataUrl = await toPng(canvasRef.current, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: '#fffdf7',
    })
    const link = document.createElement('a')
    link.download = `${diagram.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'diagram'}.png`
    link.href = dataUrl
    link.click()
    setStatus('PNG downloaded')
  }

  const downloadPdf = async () => {
    if (!canvasRef.current) return
    setStatus('Preparing PDF...')
    const dataUrl = await toPng(canvasRef.current, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: '#fffdf7',
    })
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'px', format: [1280, 860] })
    pdf.addImage(dataUrl, 'PNG', 40, 40, 1200, 780)
    pdf.save(`${diagram.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'diagram'}.pdf`)
    setStatus('PDF downloaded')
  }

  return (
    <main className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon"><Brain size={22} /></span>
          <div>
            <strong>Study Diagram Generator</strong>
            <small>Turn notes into study visuals</small>
          </div>
        </div>
        <div className="status">
          {isGenerating ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
          {status}
        </div>
      </header>

      <section className="hero">
        <div>
          <span className="eyebrow"><Lightbulb size={16} /> Student-focused AI tool</span>
          <h1>Paste notes. Pick a diagram. Get a study-ready visual.</h1>
          <p>
            Generate flowcharts, comparison tables, timelines, mind maps, and exam posters from
            classroom notes, then export them as PNG or PDF for revision.
          </p>
        </div>
        <div className="hero-card">
          <strong>Best for</strong>
          <span>Biology chapters</span>
          <span>History timelines</span>
          <span>Exam summaries</span>
          <span>Concept comparisons</span>
        </div>
      </section>

      <section className="workspace">
        <aside className="controls">
          <div className="panel">
            <div className="panel-head">
              <h2><Pencil size={19} /> Notes</h2>
              <button className="mini" onClick={() => setNotes(starterNotes)}>
                <RefreshCcw size={15} /> Sample
              </button>
            </div>
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Paste your study notes here..."
            />
          </div>

          <div className="panel">
            <h2>Diagram type</h2>
            <div className="type-grid">
              {diagramTypes.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    className={`type-btn ${type === item.id ? 'active' : ''}`}
                    key={item.id}
                    onClick={() => setType(item.id)}
                  >
                    <Icon size={18} />
                    {item.label}
                  </button>
                )
              })}
            </div>
            <button className="generate" onClick={generate} disabled={isGenerating || !notes.trim()}>
              {isGenerating ? <Loader2 size={18} className="spin" /> : <Sparkles size={18} />}
              Generate diagram
              <ArrowRight size={18} />
            </button>
          </div>

          <div className="panel export-panel">
            <h2><Download size={19} /> Download</h2>
            <button onClick={downloadPng}><Download size={18} /> PNG</button>
            <button onClick={downloadPdf}><FileDown size={18} /> PDF</button>
          </div>
        </aside>

        <section className="preview-shell">
          <div className="preview-toolbar">
            <div>
              <span>Preview</span>
              <strong>{activeType.label}</strong>
            </div>
            <div className="keyword-row">
              {diagram.keywords.slice(0, 4).map((keyword) => <span key={keyword}>{keyword}</span>)}
            </div>
          </div>
          <div ref={canvasRef} className={`diagram-canvas ${diagram.type}`}>
            <DiagramRenderer diagram={diagram} />
          </div>
        </section>
      </section>
    </main>
  )
}

function DiagramRenderer({ diagram }) {
  if (diagram.type === 'comparison') return <ComparisonTable diagram={diagram} />
  if (diagram.type === 'timeline') return <Timeline diagram={diagram} />
  if (diagram.type === 'mindmap') return <MindMap diagram={diagram} />
  if (diagram.type === 'poster') return <ExamPoster diagram={diagram} />
  return <Flowchart diagram={diagram} />
}

function DiagramHeader({ diagram, kicker }) {
  return (
    <div className="diagram-header">
      <span>{kicker}</span>
      <h2>{diagram.title}</h2>
      <p>{diagram.subtitle}</p>
    </div>
  )
}

function Flowchart({ diagram }) {
  return (
    <>
      <DiagramHeader diagram={diagram} kicker="Flowchart" />
      <div className="flow-grid">
        {diagram.process.map((step, index) => (
          <div className="flow-step" key={step.id}>
            <span>{index + 1}</span>
            <strong>{step.title}</strong>
            <p>{step.detail}</p>
          </div>
        ))}
      </div>
    </>
  )
}

function ComparisonTable({ diagram }) {
  return (
    <>
      <DiagramHeader diagram={diagram} kicker="Comparison table" />
      <table className="compare-table">
        <thead>
          <tr>
            <th>Concept</th>
            <th>Meaning from notes</th>
            <th>Exam cue</th>
          </tr>
        </thead>
        <tbody>
          {diagram.tableRows.map((row) => (
            <tr key={row.concept}>
              <td>{row.concept}</td>
              <td>{row.meaning}</td>
              <td>{row.examCue}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function Timeline({ diagram }) {
  return (
    <>
      <DiagramHeader diagram={diagram} kicker="Timeline" />
      <div className="timeline-list">
        {diagram.timeline.map((item, index) => (
          <div className="timeline-item" key={`${item.date}-${index}`}>
            <span>{item.date}</span>
            <p>{item.text}</p>
          </div>
        ))}
      </div>
    </>
  )
}

function MindMap({ diagram }) {
  return (
    <>
      <DiagramHeader diagram={diagram} kicker="Mind map" />
      <div className="mindmap-grid">
        <div className="mindmap-center">
          <Brain size={34} />
          <strong>{diagram.keywords[0] || diagram.title}</strong>
        </div>
        {diagram.branches.map((branch, index) => (
          <div className={`branch branch-${index}`} key={branch.label}>
            <strong>{branch.label}</strong>
            {branch.points.map((point) => <p key={point}>{point}</p>)}
          </div>
        ))}
      </div>
    </>
  )
}

function ExamPoster({ diagram }) {
  return (
    <>
      <DiagramHeader diagram={diagram} kicker="Exam poster" />
      <div className="poster-layout">
        <section>
          <h3>Must Know</h3>
          {diagram.keywords.slice(0, 6).map((keyword) => <span key={keyword}>{keyword}</span>)}
        </section>
        <section>
          <h3>Rapid Review</h3>
          {diagram.examTips.map((tip) => <p key={tip}>{tip}</p>)}
        </section>
        <section>
          <h3>Practice Prompt</h3>
          <p>Explain {diagram.keywords.slice(0, 2).join(' and ') || 'the main concept'} in three steps, then compare it with a related idea.</p>
        </section>
      </div>
    </>
  )
}

export default App
