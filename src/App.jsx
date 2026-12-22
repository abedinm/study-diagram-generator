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
import { createDiagram, starterNotes } from './notes.js'
import './App.css'

const diagramTypes = [
  { id: 'flowchart', label: 'Flowchart', icon: GitBranch },
  { id: 'comparison', label: 'Comparison Table', icon: Grid3X3 },
  { id: 'timeline', label: 'Timeline', icon: CalendarDays },
  { id: 'mindmap', label: 'Mind Map', icon: Network },
  { id: 'poster', label: 'Exam Poster', icon: BookOpenText },
]

function App() {
  const [notes, setNotes] = useState(starterNotes)
  const [type, setType] = useState('flowchart')
  const [diagram, setDiagram] = useState(() => createDiagram(starterNotes, 'flowchart'))
  const [isGenerating, setIsGenerating] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [status, setStatus] = useState('Ready')
  const canvasRef = useRef(null)

  const activeType = useMemo(() => diagramTypes.find((item) => item.id === type), [type])
  // The type chosen on the left only takes effect on Generate; the preview
  // (and any PNG/PDF download) still shows the last generated diagram.
  const shownType = diagramTypes.find((item) => item.id === diagram.type) || activeType

  const generate = () => {
    setIsGenerating(true)
    setStatus('AI is structuring your notes...')
    window.setTimeout(() => {
      setDiagram(createDiagram(notes, type))
      setStatus(`Generated ${activeType.label.toLowerCase()}`)
      setIsGenerating(false)
    }, 420)
  }

  const fileName = (extension) => {
    const slug = diagram.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    return `${slug || 'diagram'}.${extension}`
  }

  const renderPng = () =>
    toPng(canvasRef.current, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: '#fffdf7',
    })

  const downloadPng = async () => {
    if (!canvasRef.current || isExporting) return
    setIsExporting(true)
    setStatus('Preparing PNG...')
    try {
      const dataUrl = await renderPng()
      const link = document.createElement('a')
      link.download = fileName('png')
      link.href = dataUrl
      link.click()
      setStatus('PNG downloaded')
    } catch {
      setStatus('PNG export failed. Please try again.')
    } finally {
      setIsExporting(false)
    }
  }

  const downloadPdf = async () => {
    if (!canvasRef.current || isExporting) return
    setIsExporting(true)
    setStatus('Preparing PDF...')
    try {
      // Size the page to the diagram (plus a 40px margin) so tall diagrams
      // such as mind maps and timelines are not squashed into a fixed box.
      const { offsetWidth: width, offsetHeight: height } = canvasRef.current
      const dataUrl = await renderPng()
      const margin = 40
      const pdf = new jsPDF({
        orientation: width >= height ? 'landscape' : 'portrait',
        unit: 'px',
        format: [width + margin * 2, height + margin * 2],
      })
      pdf.addImage(dataUrl, 'PNG', margin, margin, width, height)
      pdf.save(fileName('pdf'))
      setStatus('PDF downloaded')
    } catch {
      setStatus('PDF export failed. Please try again.')
    } finally {
      setIsExporting(false)
    }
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
            <button onClick={downloadPng} disabled={isExporting}><Download size={18} /> PNG</button>
            <button onClick={downloadPdf} disabled={isExporting}><FileDown size={18} /> PDF</button>
          </div>
        </aside>

        <section className="preview-shell">
          <div className="preview-toolbar">
            <div>
              <span>Preview</span>
              <strong>{shownType.label}</strong>
              {shownType.id !== type && (
                <small className="preview-hint">Press Generate to switch to {activeType.label}</small>
              )}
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
