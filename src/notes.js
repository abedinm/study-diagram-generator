// Turns pasted study notes into the structured data every diagram renders
// from. Kept free of React and the DOM so it can be unit-tested.

export const starterNotes = `Photosynthesis converts light energy into chemical energy.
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

export function splitNotes(notes) {
  return notes
    .split(/\n|(?<=[.!?])\s+/)
    // Drop a leading bullet and a short list number ("1." / "2)"), but keep a
    // number that is part of the text, such as a year starting a timeline
    // line ("1914: War begins").
    .map((line) => line.replace(/^\s*(?:[-*•]\s*)?(?:\d{1,3}[.)](?=\s|$)\s*)?/, '').trim())
    .filter(Boolean)
}

export function getKeywords(lines) {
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

export function extractTitle(lines, keywords) {
  const first = lines[0] || 'Study Diagram'
  const shortFirst = first.length < 72 ? first : ''
  return shortFirst || `${keywords[0] || 'Study'} Overview`
}

export function extractDates(lines) {
  return lines
    .map((line) => {
      const match = line.match(/\b(\d{3,4}|[A-Z][a-z]+ \d{1,2},? \d{4}|[A-Z][a-z]+ \d{4})\b/)
      return match ? { date: match[0], text: line.replace(match[0], '').replace(/^[-:,\s]+/, '') } : null
    })
    .filter(Boolean)
}

export function createDiagram(notes, type) {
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
