import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { buildCues, formatTimestamp, serializeSrt, validateCues, type Settings, type Word } from './srt.ts'

const baseSettings: Settings = {
  maxWords: 3,
  maxDuration: null,
  maxChars: null,
  sentenceAware: false,
  preservePauses: true,
}

const sampleWords: Word[] = [
  { id: 'w1', text: 'Hello', start: 0.1, end: 0.4 },
  { id: 'w2', text: ',', start: 0.4, end: 0.45 },
  { id: 'w3', text: 'world!', start: 0.45, end: 0.9 },
  { id: 'w4', text: 'Next', start: 1.6, end: 1.9 },
  { id: 'w5', text: 'line.', start: 1.9, end: 2.3 },
]

describe('buildCues', () => {
  it('groups words with punctuation joining and preserves pauses >= 0.6s', () => {
    const cues = buildCues(sampleWords, baseSettings)
    assert.equal(cues.length, 2)
    assert.equal(cues[0].text, 'Hello, world!')
    assert.equal(cues[0].startWordId, 'w1')
    assert.equal(cues[0].endWordId, 'w3')
    assert.equal(cues[1].text, 'Next line.')
    assert.equal(cues[1].startWordId, 'w4')
    assert.equal(cues[1].endWordId, 'w5')
  })

  it('tracks exact startWordId and endWordId even when timestamps repeat', () => {
    const duplicateTimeWords: Word[] = [
      { id: 'a', text: 'one', start: 1.0, end: 1.0 },
      { id: 'b', text: 'two', start: 1.0, end: 1.5 },
      { id: 'c', text: 'three', start: 1.5, end: 2.0 },
    ]
    const cues = buildCues(duplicateTimeWords, { ...baseSettings, maxWords: 1 })
    assert.equal(cues[0].startWordId, 'a')
    assert.equal(cues[0].endWordId, 'a')
    assert.equal(cues[1].startWordId, 'b')
    assert.equal(cues[1].endWordId, 'b')
    assert.equal(cues[2].startWordId, 'c')
    assert.equal(cues[2].endWordId, 'c')
  })

  it('breaks on sentenceAware even when word text has trailing spaces', () => {
    const words: Word[] = [
      { id: '1', text: 'Done.  ', start: 0, end: 0.4 },
      { id: '2', text: 'Again', start: 0.45, end: 0.8 },
    ]
    const cues = buildCues(words, { ...baseSettings, maxWords: 5, sentenceAware: true })
    assert.equal(cues.length, 2)
    assert.equal(cues[0].text, 'Done.')
    assert.equal(cues[1].text, 'Again')
  })

  it('respects maxDuration and maxChars limits', () => {
    const words: Word[] = [
      { id: '1', text: 'superlongword', start: 0, end: 1.0 },
      { id: '2', text: 'second', start: 1.0, end: 2.2 },
    ]
    const byDuration = buildCues(words, { ...baseSettings, maxWords: 10, maxDuration: 1.5 })
    assert.equal(byDuration.length, 2)

    const byChars = buildCues(words, { ...baseSettings, maxWords: 10, maxChars: 12 })
    assert.equal(byChars.length, 2)
  })
})

describe('formatTimestamp', () => {
  it('formats standard, zero, negative, and hour-long timestamps', () => {
    assert.equal(formatTimestamp(0), '00:00:00,000')
    assert.equal(formatTimestamp(-1.5), '00:00:00,000')
    assert.equal(formatTimestamp(3661.2346), '01:01:01,235')
  })
})

describe('serializeSrt', () => {
  it('serializes empty list to empty string and cues to valid SRT blocks', () => {
    assert.equal(serializeSrt([]), '')
    const cues = buildCues(sampleWords, baseSettings)
    const srt = serializeSrt(cues)
    assert.equal(
      srt,
      '1\n00:00:00,100 --> 00:00:00,900\nHello, world!\n\n2\n00:00:01,600 --> 00:00:02,300\nNext line.\n',
    )
  })
})

describe('validateCues', () => {
  it('reports no issues for valid sequential cues', () => {
    const cues = buildCues(sampleWords, baseSettings)
    assert.deepEqual(validateCues(cues, baseSettings), [])
  })

  it('flags empty text, invalid timing, out-of-order, overlap, and long single word', () => {
    const issues = validateCues(
      [
        { index: 1, start: 2.0, end: 3.0, text: '   ', startWordId: '1', endWordId: '1' },
        { index: 2, start: 2.5, end: 2.5, text: 'zero', startWordId: '2', endWordId: '2' },
        { index: 3, start: 1.0, end: 2.2, text: 'backwards', startWordId: '3', endWordId: '3' },
        { index: 4, start: 2.8, end: 3.5, text: 'supercalifragilistic', startWordId: '4', endWordId: '4' },
      ],
      { ...baseSettings, maxChars: 10 },
    )
    assert.ok(issues.some((i) => i.cueIndex === 1 && i.severity === 'error'))
    assert.ok(issues.some((i) => i.cueIndex === 2 && i.severity === 'error'))
    assert.ok(issues.some((i) => i.cueIndex === 3 && i.severity === 'error'))
    assert.ok(issues.some((i) => i.cueIndex === 4 && i.severity === 'warning' && i.message.includes('overlaps')))
    assert.ok(issues.some((i) => i.cueIndex === 4 && i.severity === 'warning' && i.message.includes('single word')))
  })
})
