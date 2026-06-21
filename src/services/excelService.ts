import * as XLSX from 'xlsx'
import type { QuestionType } from '@/types'
import type { CreateQuestionInput } from './questionService'

// ─── Public types ─────────────────────────────────────────────────────────────

export interface RawExcelRow {
  rowIndex: number
  questionText: string | null
  questionType: string | null
  topicName: string | null
  subtopicName: string | null
  correctAnswer: string | null
  optionA: string | null
  optionB: string | null
  optionC: string | null
  optionD: string | null
  difficulty: string | null
  explanation: string | null
}

export interface ParsedQuestion {
  rowIndex: number
  questionText: string
  questionType: QuestionType
  topicName: string
  subtopicName: string | null
  correctAnswer: string
  optionA: string | null
  optionB: string | null
  optionC: string | null
  optionD: string | null
  difficulty: 'easy' | 'medium' | 'hard'
  explanation: string | null
  isValid: boolean
  validationErrors: string[]
}

export interface ExcelParseResult {
  questions: ParsedQuestion[]
  totalRows: number
  validRows: number
  invalidRows: number
  errors: string[]
}

export interface ColumnMapping {
  questionText: string
  questionType: string
  topicName: string
  subtopicName: string
  correctAnswer: string
  optionA: string
  optionB: string
  optionC: string
  optionD: string
  difficulty: string
  explanation: string
}

// ─── Constants ────────────────────────────────────────────────────────────────

const QUESTION_TYPE_ALIASES: Record<string, QuestionType> = {
  'multiple choice': 'multiple_choice',
  'multiple_choice': 'multiple_choice',
  'mc': 'multiple_choice',
  'true false': 'true_false',
  'true/false': 'true_false',
  'true_false': 'true_false',
  'tf': 'true_false',
  't/f': 'true_false',
  'short answer': 'short_answer',
  'short_answer': 'short_answer',
  'short': 'short_answer',
  'fill in the blank': 'fill_blank',
  'fill blank': 'fill_blank',
  'fill_blank': 'fill_blank',
  'fill-in': 'fill_blank',
  'multiple select': 'multiple_select',
  'multiple_select': 'multiple_select',
  'multi select': 'multiple_select',
  'multi_select': 'multiple_select',
}

const DIFFICULTY_ALIASES: Record<string, 'easy' | 'medium' | 'hard'> = {
  easy: 'easy', e: 'easy', '1': 'easy', simple: 'easy',
  medium: 'medium', med: 'medium', moderate: 'medium', intermediate: 'medium', m: 'medium', '2': 'medium',
  hard: 'hard', h: 'hard', difficult: 'hard', advanced: 'hard', '3': 'hard',
}

const HEADER_ALIASES: Record<string, keyof ColumnMapping> = {
  'question': 'questionText', 'question text': 'questionText', 'question_text': 'questionText',
  'questiontext': 'questionText', 'q': 'questionText', 'prompt': 'questionText',
  'type': 'questionType', 'question type': 'questionType', 'question_type': 'questionType',
  'questiontype': 'questionType', 'qtype': 'questionType',
  'topic': 'topicName', 'topic name': 'topicName', 'topic_name': 'topicName',
  'topicname': 'topicName', 'category': 'topicName', 'subject': 'topicName',
  'subtopic': 'subtopicName', 'sub topic': 'subtopicName', 'subtopic name': 'subtopicName',
  'subtopic_name': 'subtopicName', 'subtopicname': 'subtopicName', 'chapter': 'subtopicName', 'section': 'subtopicName',
  'answer': 'correctAnswer', 'correct answer': 'correctAnswer', 'correct_answer': 'correctAnswer',
  'correctanswer': 'correctAnswer', 'correct': 'correctAnswer', 'key': 'correctAnswer',
  'option a': 'optionA', 'option_a': 'optionA', 'optiona': 'optionA', 'a': 'optionA', 'choice a': 'optionA',
  'option b': 'optionB', 'option_b': 'optionB', 'optionb': 'optionB', 'b': 'optionB', 'choice b': 'optionB',
  'option c': 'optionC', 'option_c': 'optionC', 'optionc': 'optionC', 'c': 'optionC', 'choice c': 'optionC',
  'option d': 'optionD', 'option_d': 'optionD', 'optiond': 'optionD', 'd': 'optionD', 'choice d': 'optionD',
  'difficulty': 'difficulty', 'level': 'difficulty', 'diff': 'difficulty', 'grade': 'difficulty',
  'explanation': 'explanation', 'explain': 'explanation', 'rationale': 'explanation',
  'reason': 'explanation', 'hint': 'explanation',
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function cellToString(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') return null
  return String(value).trim()
}

function detectColumnMapping(headers: string[]): ColumnMapping {
  const mapping: Partial<ColumnMapping> = {}
  for (const h of headers) {
    const key = HEADER_ALIASES[h.toLowerCase().trim().replace(/\s+/g, ' ')]
    if (key && !(key in mapping)) {
      mapping[key] = h
    }
  }
  return {
    questionText: mapping.questionText ?? '',
    questionType: mapping.questionType ?? '',
    topicName: mapping.topicName ?? '',
    subtopicName: mapping.subtopicName ?? '',
    correctAnswer: mapping.correctAnswer ?? '',
    optionA: mapping.optionA ?? '',
    optionB: mapping.optionB ?? '',
    optionC: mapping.optionC ?? '',
    optionD: mapping.optionD ?? '',
    difficulty: mapping.difficulty ?? '',
    explanation: mapping.explanation ?? '',
  }
}

function parseQuestionType(raw: string | null): QuestionType | null {
  if (!raw) return null
  return QUESTION_TYPE_ALIASES[raw.toLowerCase().trim()] ?? null
}

function parseDifficulty(raw: string | null): 'easy' | 'medium' | 'hard' | null {
  if (!raw) return null
  return DIFFICULTY_ALIASES[raw.toLowerCase().trim()] ?? null
}

function validateRow(row: RawExcelRow): { isValid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!row.questionText) errors.push('Question text is required')
  if (!row.topicName) errors.push('Topic is required')
  if (!row.questionType) {
    errors.push('Question type is required')
  } else if (!parseQuestionType(row.questionType)) {
    errors.push(`Unknown question type: "${row.questionType}"`)
  }

  const qType = parseQuestionType(row.questionType)
  if (qType === 'multiple_choice' || qType === 'multiple_select') {
    if (!row.optionA || !row.optionB) {
      errors.push('Multiple choice requires at least Options A and B')
    }
    if (!row.correctAnswer) {
      errors.push('Correct answer is required (A, B, C, or D)')
    } else if (!['A', 'B', 'C', 'D'].includes(row.correctAnswer.toUpperCase().trim())) {
      errors.push(`Correct answer must be A, B, C, or D (got "${row.correctAnswer}")`)
    }
  } else if (qType === 'true_false') {
    if (!row.correctAnswer) {
      errors.push('Correct answer is required (True or False)')
    } else if (!['true', 'false', 't', 'f', 'yes', 'no'].includes(row.correctAnswer.toLowerCase().trim())) {
      errors.push(`Correct answer must be True or False (got "${row.correctAnswer}")`)
    }
  } else {
    if (!row.correctAnswer) errors.push('Correct answer is required')
  }

  if (row.difficulty && !parseDifficulty(row.difficulty)) {
    errors.push(`Invalid difficulty: "${row.difficulty}" — use easy, medium, or hard`)
  }

  return { isValid: errors.length === 0, errors }
}

function normalizeCorrectAnswer(type: QuestionType, raw: string): string {
  if (type === 'multiple_choice' || type === 'multiple_select') return raw.toUpperCase().trim()
  if (type === 'true_false') {
    const val = raw.toLowerCase().trim()
    if (['true', 't', 'yes'].includes(val)) return 'true'
    if (['false', 'f', 'no'].includes(val)) return 'false'
  }
  return raw.trim()
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const excelService = {
  async parseFile(file: File): Promise<ExcelParseResult> {
    const buffer = await file.arrayBuffer()
    let workbook: XLSX.WorkBook

    try {
      workbook = XLSX.read(buffer, { type: 'array' })
    } catch {
      return { questions: [], totalRows: 0, validRows: 0, invalidRows: 0, errors: ['Could not read file. Make sure it is a valid .xlsx or .csv file.'] }
    }

    const sheetName = workbook.SheetNames[0]
    if (!sheetName) {
      return { questions: [], totalRows: 0, validRows: 0, invalidRows: 0, errors: ['The file has no sheets.'] }
    }

    const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[sheetName], {
      defval: null,
      raw: false,
    })

    if (jsonRows.length === 0) {
      return { questions: [], totalRows: 0, validRows: 0, invalidRows: 0, errors: ['The sheet is empty.'] }
    }

    const mapping = detectColumnMapping(Object.keys(jsonRows[0]))

    const parsed: ParsedQuestion[] = jsonRows.map((row, idx) => {
      const rawRow: RawExcelRow = {
        rowIndex: idx + 2,
        questionText: cellToString(row[mapping.questionText]),
        questionType: cellToString(row[mapping.questionType]),
        topicName: cellToString(row[mapping.topicName]),
        subtopicName: mapping.subtopicName ? cellToString(row[mapping.subtopicName]) : null,
        correctAnswer: cellToString(row[mapping.correctAnswer]),
        optionA: mapping.optionA ? cellToString(row[mapping.optionA]) : null,
        optionB: mapping.optionB ? cellToString(row[mapping.optionB]) : null,
        optionC: mapping.optionC ? cellToString(row[mapping.optionC]) : null,
        optionD: mapping.optionD ? cellToString(row[mapping.optionD]) : null,
        difficulty: mapping.difficulty ? cellToString(row[mapping.difficulty]) : null,
        explanation: mapping.explanation ? cellToString(row[mapping.explanation]) : null,
      }

      const { isValid, errors } = validateRow(rawRow)
      const qType = parseQuestionType(rawRow.questionType) ?? 'short_answer'
      const difficulty = parseDifficulty(rawRow.difficulty) ?? 'medium'
      const correctAnswer = rawRow.correctAnswer ? normalizeCorrectAnswer(qType, rawRow.correctAnswer) : ''

      return {
        rowIndex: rawRow.rowIndex,
        questionText: rawRow.questionText ?? '',
        questionType: qType,
        topicName: rawRow.topicName ?? '',
        subtopicName: rawRow.subtopicName,
        correctAnswer,
        optionA: rawRow.optionA,
        optionB: rawRow.optionB,
        optionC: rawRow.optionC,
        optionD: rawRow.optionD,
        difficulty,
        explanation: rawRow.explanation,
        isValid,
        validationErrors: errors,
      }
    })

    const validRows = parsed.filter((q) => q.isValid).length

    return {
      questions: parsed,
      totalRows: parsed.length,
      validRows,
      invalidRows: parsed.length - validRows,
      errors: [],
    }
  },

  toCreateInputs(
    questions: ParsedQuestion[],
    topicMap: Record<string, string>,
    subtopicMap: Record<string, string>,
  ): CreateQuestionInput[] {
    return questions.filter((q) => q.isValid).map((q) => {
      const topicId = topicMap[q.topicName.toLowerCase().trim()] ?? ''
      const subtopicId = q.subtopicName
        ? (subtopicMap[q.subtopicName.toLowerCase().trim()] ?? null)
        : null

      const options: { optionKey: string; optionText: string }[] = []
      if (q.optionA) options.push({ optionKey: 'A', optionText: q.optionA })
      if (q.optionB) options.push({ optionKey: 'B', optionText: q.optionB })
      if (q.optionC) options.push({ optionKey: 'C', optionText: q.optionC })
      if (q.optionD) options.push({ optionKey: 'D', optionText: q.optionD })

      return {
        topicId,
        subtopicId,
        questionText: q.questionText,
        questionType: q.questionType,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        difficulty: q.difficulty,
        options: options.length > 0 ? options : undefined,
      }
    })
  },

  downloadTemplate(): void {
    const ws = XLSX.utils.aoa_to_sheet([
      ['Question Text', 'Question Type', 'Topic', 'Subtopic', 'Option A', 'Option B', 'Option C', 'Option D', 'Correct Answer', 'Difficulty', 'Explanation'],
      ['What is the capital of France?', 'multiple_choice', 'Geography', 'European Capitals', 'London', 'Paris', 'Berlin', 'Rome', 'B', 'easy', 'Paris has been the capital of France since the 10th century.'],
      ['The Earth orbits around the Sun.', 'true_false', 'Science', 'Astronomy', '', '', '', '', 'True', 'easy', 'Earth takes approximately 365.25 days per orbit.'],
      ['What is H2O?', 'short_answer', 'Chemistry', '', '', '', '', '', 'Water', 'medium', 'H2O is the chemical formula for water.'],
    ])
    ws['!cols'] = [{ wch: 40 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 15 }, { wch: 12 }, { wch: 40 }]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Questions')
    XLSX.writeFile(wb, 'exam_questions_template.xlsx')
  },
}
