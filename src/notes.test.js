import { describe, expect, it } from 'vitest'
import {
  createDiagram,
  extractDates,
  extractTitle,
  getKeywords,
  splitNotes,
  starterNotes,
} from './notes.js'

describe('splitNotes', () => {
  it('splits on new lines and sentence ends', () => {
    expect(splitNotes('Cells divide. They grow!\nThen repeat?')).toEqual([
      'Cells divide.',
      'They grow!',
      'Then repeat?',
    ])
  })

  it('drops bullets and list numbers', () => {
    expect(splitNotes('- Alpha\n* Beta\n• Gamma\n2. Delta')).toEqual(['Alpha', 'Beta', 'Gamma', 'Delta'])
  })

  it('drops list numbers written with a closing bracket', () => {
    expect(splitNotes('1) Mix\n2) Heat')).toEqual(['Mix', 'Heat'])
  })

  it('keeps a year at the start of a line', () => {
    expect(splitNotes('1914: War begins\n- 1945 - War ends')).toEqual([
      '1914: War begins',
      '1945 - War ends',
    ])
  })

  it('ignores blank lines', () => {
    expect(splitNotes('\n\n  \nOnly line\n\n')).toEqual(['Only line'])
  })
})

describe('getKeywords', () => {
  it('ranks words by how often they appear, title-cased', () => {
    const lines = ['Mitosis splits cells', 'Mitosis copies chromosomes', 'Mitosis then cytokinesis']
    expect(getKeywords(lines)[0]).toBe('Mitosis')
  })

  it('skips stop words and words of three letters or fewer', () => {
    const words = getKeywords(['the cat with about which enzyme'])
    expect(words).toEqual(['Enzyme'])
  })

  it('returns at most nine keywords', () => {
    const lines = ['alpha bravo charlie delta echoes foxtrot golfer hotel india juliet kilos limas']
    expect(getKeywords(lines)).toHaveLength(9)
  })
})

describe('extractTitle', () => {
  it('uses a short first line as the title', () => {
    expect(extractTitle(['Photosynthesis basics', 'More'], ['Light'])).toBe('Photosynthesis basics')
  })

  it('falls back to the top keyword when the first line is long', () => {
    const long = 'x'.repeat(80)
    expect(extractTitle([long], ['Osmosis'])).toBe('Osmosis Overview')
  })

  it('has a default for empty notes', () => {
    expect(extractTitle([], [])).toBe('Study Diagram')
  })
})

describe('extractDates', () => {
  it('finds month-and-year dates and strips them from the text', () => {
    expect(extractDates(['March 1971 - Independence declared'])).toEqual([
      { date: 'March 1971', text: 'Independence declared' },
    ])
  })

  it('finds full dates', () => {
    expect(extractDates(['Signed on June 28, 1919 at Versailles'])[0].date).toBe('June 28, 1919')
  })

  it('skips lines without a date', () => {
    expect(extractDates(['No dates here'])).toEqual([])
  })
})

describe('createDiagram', () => {
  it('builds every section the renderers need', () => {
    const d = createDiagram(starterNotes, 'mindmap')
    expect(d.type).toBe('mindmap')
    expect(d.title).toBe('Photosynthesis converts light energy into chemical energy.')
    expect(d.keywords.length).toBeGreaterThan(0)
    expect(d.process.length).toBeGreaterThan(0)
    expect(d.timeline.length).toBeGreaterThan(0)
    expect(d.tableRows.length).toBeGreaterThan(0)
    expect(d.branches.length).toBeGreaterThan(0)
    expect(d.examTips.length).toBeGreaterThan(0)
  })

  it('caps the flowchart at seven steps and the timeline at seven items', () => {
    const notes = Array.from({ length: 12 }, (_, i) => `Step number ${i + 1} happens here`).join('\n')
    const d = createDiagram(notes, 'flowchart')
    expect(d.process).toHaveLength(7)
    expect(d.timeline.length).toBeLessThanOrEqual(7)
  })

  it('builds the timeline from years at the start of each line', () => {
    const notes = '1914: World War I begins\n1918: The Armistice ends the war\n1939: World War II begins'
    const d = createDiagram(notes, 'timeline')
    expect(d.timeline).toEqual([
      { date: '1914', text: 'World War I begins' },
      { date: '1918', text: 'The Armistice ends the war' },
      { date: '1939', text: 'World War II begins' },
    ])
  })

  it('labels timeline items as steps when the notes have no dates', () => {
    const d = createDiagram('Mix the reagents\nHeat the flask\nRecord the result', 'timeline')
    expect(d.timeline.map((t) => t.date)).toEqual(['Step 1', 'Step 2', 'Step 3'])
  })

  it('falls back to the sample notes when given nothing', () => {
    const d = createDiagram('   ', 'flowchart')
    expect(d.process.length).toBeGreaterThan(0)
    expect(d.title).toBe('Study Diagram')
  })

  it('adds the first line that reads like a tip to the exam tips', () => {
    const d = createDiagram('Enzymes speed up reactions.\nRemember: enzymes are not used up.', 'poster')
    expect(d.examTips).toContain('Remember: enzymes are not used up.')
  })
})
