import { useState, useCallback, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FileSpreadsheet, Upload, CheckCircle2, AlertCircle, Download,
  ChevronRight, Loader2, X, FileText, RotateCcw,
} from 'lucide-react'
import { excelService, type ParsedQuestion, type ExcelParseResult } from '@/services/excelService'
import { questionService } from '@/services/questionService'
import { topicService } from '@/services/topicService'
import { subtopicService } from '@/services/subtopicService'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Progress } from '@/components/ui/Progress'
import { Card } from '@/components/ui/Card'
import { QUESTION_TYPE_LABELS } from '@/constants/questionTypes'

// ─── Step definitions ─────────────────────────────────────────────────────────

type Step = 'upload' | 'review' | 'import' | 'done'

const STEPS: { id: Step; label: string; description: string }[] = [
  { id: 'upload', label: 'Upload', description: 'Select your Excel file' },
  { id: 'review', label: 'Review', description: 'Check parsed questions' },
  { id: 'import', label: 'Import', description: 'Confirm and save' },
  { id: 'done', label: 'Done', description: 'Import complete' },
]

function stepIndex(s: Step) {
  return STEPS.findIndex((x) => x.id === s)
}

// ─── Step indicator ────────────────────────────────────────────────────────────

function StepIndicator({ current }: { current: Step }) {
  const currentIdx = stepIndex(current)
  return (
    <div className="flex items-center gap-0">
      {STEPS.map((step, idx) => (
        <div key={step.id} className="flex items-center">
          <div className="flex flex-col items-center gap-1">
            <div
              className={[
                'flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-colors',
                idx < currentIdx ? 'bg-(--color-primary) text-primary-foreground' :
                idx === currentIdx ? 'bg-(--color-primary) text-primary-foreground ring-2 ring-(--color-primary) ring-offset-2' :
                'bg-muted text-muted-foreground',
              ].join(' ')}
            >
              {idx < currentIdx ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
            </div>
            <span className={[
              'text-xs font-medium',
              idx <= currentIdx ? 'text-(--color-foreground)' : 'text-muted-foreground',
            ].join(' ')}>
              {step.label}
            </span>
          </div>
          {idx < STEPS.length - 1 && (
            <div className={[
              'mx-2 mb-4 h-0.5 w-16 transition-colors',
              idx < currentIdx ? 'bg-(--color-primary)' : 'bg-(--color-border)',
            ].join(' ')} />
          )}
        </div>
      ))}
    </div>
  )
}

// ─── Upload step ──────────────────────────────────────────────────────────────

function UploadStep({ onFileParsed }: { onFileParsed: (result: ExcelParseResult, file: File) => void }) {
  const [isDragging, setIsDragging] = useState(false)
  const [isParsing, setIsParsing] = useState(false)
  const [parseError, setParseError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const processFile = useCallback(async (file: File) => {
    if (!file.name.match(/\.(xlsx|xls|csv)$/i)) {
      setParseError('Please upload an Excel (.xlsx, .xls) or CSV file.')
      return
    }
    setIsParsing(true)
    setParseError(null)
    try {
      const result = await excelService.parseFile(file)
      if (result.errors.length > 0) {
        setParseError(result.errors[0])
      } else {
        onFileParsed(result, file)
      }
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Failed to parse file.')
    } finally {
      setIsParsing(false)
    }
  }, [onFileParsed])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) void processFile(file)
  }, [processFile])

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) void processFile(file)
  }, [processFile])

  return (
    <div className="space-y-6">
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => !isParsing && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && !isParsing && inputRef.current?.click()}
        aria-label="Upload Excel file"
        className={[
          'flex cursor-pointer flex-col items-center gap-4 rounded-2xl border-2 border-dashed p-12 text-center transition-colors',
          isDragging
            ? 'border-(--color-primary) bg-primary-50'
            : 'border-(--color-border) hover:border-(--color-primary) hover:bg-primary-50',
          isParsing ? 'cursor-not-allowed opacity-60' : '',
        ].join(' ')}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="sr-only"
          onChange={handleFileChange}
          disabled={isParsing}
        />
        {isParsing ? (
          <>
            <Loader2 className="h-10 w-10 animate-spin text-(--color-primary)" />
            <p className="text-base font-medium text-(--color-foreground)">Parsing your file…</p>
          </>
        ) : (
          <>
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50">
              <Upload className="h-8 w-8 text-(--color-primary)" />
            </div>
            <div>
              <p className="text-base font-medium text-(--color-foreground)">
                Drop your file here, or <span className="text-(--color-primary)">browse</span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">Supports .xlsx, .xls, and .csv</p>
            </div>
          </>
        )}
      </div>

      {parseError && (
        <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{parseError}</span>
        </div>
      )}

      <div className="flex items-center justify-between rounded-xl border border-(--color-border) bg-(--color-card) p-4">
        <div className="flex items-center gap-3">
          <FileText className="h-5 w-5 text-muted-foreground" />
          <div>
            <p className="text-sm font-medium text-(--color-foreground)">Need a template?</p>
            <p className="text-xs text-muted-foreground">Download the sample file to see the expected format</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); excelService.downloadTemplate() }}>
          <Download className="h-4 w-4" />
          Template
        </Button>
      </div>
    </div>
  )
}

// ─── Question row (review table) ──────────────────────────────────────────────

function QuestionRow({ q }: { q: ParsedQuestion }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className={[
      'rounded-lg border transition-colors',
      q.isValid ? 'border-(--color-border)' : 'border-destructive/40 bg-destructive/5',
    ].join(' ')}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-start gap-3 p-3 text-left"
        aria-expanded={expanded}
      >
        <div className="mt-0.5 shrink-0">
          {q.isValid
            ? <CheckCircle2 className="h-4 w-4 text-success" />
            : <AlertCircle className="h-4 w-4 text-destructive" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-(--color-foreground) truncate">{q.questionText || '(empty)'}</span>
            <Badge variant="secondary" className="shrink-0 text-xs">{QUESTION_TYPE_LABELS[q.questionType]}</Badge>
            <Badge variant="secondary" className="shrink-0 text-xs">{q.difficulty}</Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">Row {q.rowIndex} · Topic: {q.topicName || '—'}</p>
        </div>
        <span className="text-xs text-muted-foreground shrink-0">Row {q.rowIndex}</span>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-(--color-border) px-3 pb-3 pt-2 space-y-2">
              {!q.isValid && q.validationErrors.length > 0 && (
                <div className="space-y-1">
                  {q.validationErrors.map((err, i) => (
                    <p key={i} className="text-xs text-destructive flex items-start gap-1">
                      <X className="h-3 w-3 mt-0.5 shrink-0" /> {err}
                    </p>
                  ))}
                </div>
              )}
              {q.correctAnswer && (
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium text-(--color-foreground)">Correct answer:</span> {q.correctAnswer}
                </p>
              )}
              {q.explanation && (
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium text-(--color-foreground)">Explanation:</span> {q.explanation}
                </p>
              )}
              {(q.optionA || q.optionB) && (
                <div className="grid grid-cols-2 gap-1">
                  {[['A', q.optionA], ['B', q.optionB], ['C', q.optionC], ['D', q.optionD]].filter(([, v]) => v).map(([k, v]) => (
                    <p key={k} className="text-xs text-muted-foreground">
                      <span className="font-medium">{k}:</span> {v}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── Review step ──────────────────────────────────────────────────────────────

function ReviewStep({
  result,
  fileName,
  onBack,
  onProceed,
}: {
  result: ExcelParseResult
  fileName: string
  onBack: () => void
  onProceed: () => void
}) {
  const [filter, setFilter] = useState<'all' | 'valid' | 'invalid'>('all')

  const shown = result.questions.filter((q) => {
    if (filter === 'valid') return q.isValid
    if (filter === 'invalid') return !q.isValid
    return true
  })

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-(--color-border) bg-(--color-card) p-4 text-center">
          <p className="text-2xl font-bold text-(--color-foreground)">{result.totalRows}</p>
          <p className="text-xs text-muted-foreground mt-0.5">Total rows</p>
        </div>
        <div className="rounded-xl border border-success/30 bg-success/5 p-4 text-center">
          <p className="text-2xl font-bold text-success">{result.validRows}</p>
          <p className="text-xs text-muted-foreground mt-0.5">Ready to import</p>
        </div>
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-center">
          <p className="text-2xl font-bold text-destructive">{result.invalidRows}</p>
          <p className="text-xs text-muted-foreground mt-0.5">Have errors</p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground truncate max-w-48">{fileName}</span>
        </div>
        <div className="flex gap-1">
          {(['all', 'valid', 'invalid'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={[
                'rounded-lg px-3 py-1 text-xs font-medium transition-colors capitalize',
                filter === f
                  ? 'bg-(--color-primary) text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted',
              ].join(' ')}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
        {shown.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No questions match this filter.</p>
        ) : (
          shown.map((q) => <QuestionRow key={q.rowIndex} q={q} />)
        )}
      </div>

      <div className="flex items-center justify-between pt-2">
        <Button variant="ghost" onClick={onBack}>
          <RotateCcw className="h-4 w-4" />
          Upload different file
        </Button>
        <Button
          onClick={onProceed}
          disabled={result.validRows === 0}
        >
          Continue with {result.validRows} question{result.validRows !== 1 ? 's' : ''}
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

// ─── Import step ──────────────────────────────────────────────────────────────

interface ImportResult {
  created: number
  errors: string[]
}

function ImportStep({
  result,
  onBack,
  onDone,
}: {
  result: ExcelParseResult
  onBack: () => void
  onDone: (importResult: ImportResult) => void
}) {
  const { profile } = useAuth()
  const toast = useToast()
  const [isImporting, setIsImporting] = useState(false)
  const [progress, setProgress] = useState(0)

  const { data: topics = [] } = useQuery({ queryKey: ['topics'], queryFn: () => topicService.getAll() })
  const { data: subtopics = [] } = useQuery({ queryKey: ['subtopics'], queryFn: () => subtopicService.getAll() })

  const topicMap: Record<string, string> = {}
  for (const t of topics) topicMap[t.name.toLowerCase().trim()] = t.id

  const subtopicMap: Record<string, string> = {}
  for (const s of subtopics) subtopicMap[s.name.toLowerCase().trim()] = s.id

  const valid = result.questions.filter((q) => q.isValid)
  const createInputs = excelService.toCreateInputs(valid, topicMap, subtopicMap)
  const unmappedTopics = [...new Set(valid.filter((q) => !topicMap[q.topicName.toLowerCase().trim()]).map((q) => q.topicName))]

  const runImport = async () => {
    if (!profile?.userId) return
    setIsImporting(true)
    setProgress(0)

    let created = 0
    const errors: string[] = []
    const total = createInputs.filter((q) => q.topicId).length

    for (let i = 0; i < createInputs.length; i++) {
      const input = createInputs[i]
      if (!input.topicId) {
        errors.push(`Row: "${input.questionText.slice(0, 40)}…" — topic not found in database`)
        continue
      }
      try {
        await questionService.create(input, profile.userId)
        created++
      } catch (err) {
        errors.push(err instanceof Error ? err.message : 'Unknown error')
      }
      setProgress(Math.round(((i + 1) / createInputs.length) * 100))
    }

    setIsImporting(false)
    if (created > 0) {
      toast.success(`Imported ${created} of ${total} questions successfully`)
    }
    onDone({ created, errors })
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-(--color-border) bg-(--color-card) p-5 space-y-3">
        <h3 className="font-semibold text-(--color-foreground)">Import summary</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Questions to import</span>
            <span className="font-medium text-(--color-foreground)">{valid.length}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Topics referenced</span>
            <span className="font-medium text-(--color-foreground)">{[...new Set(valid.map((q) => q.topicName))].length}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Skipped (invalid)</span>
            <span className="font-medium text-destructive">{result.invalidRows}</span>
          </div>
        </div>
      </div>

      {unmappedTopics.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <div>
            <p className="font-medium text-(--color-foreground)">
              {unmappedTopics.length} topic{unmappedTopics.length !== 1 ? 's' : ''} not found in database
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {unmappedTopics.join(', ')} — questions for these topics will be skipped. Create the topics first, then re-import.
            </p>
          </div>
        </div>
      )}

      {isImporting && (
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Importing…</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} size="md" color="primary" />
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        <Button variant="ghost" onClick={onBack} disabled={isImporting}>
          Back to review
        </Button>
        <Button onClick={runImport} isLoading={isImporting} disabled={createInputs.filter((q) => q.topicId).length === 0}>
          Import {createInputs.filter((q) => q.topicId).length} question{createInputs.filter((q) => q.topicId).length !== 1 ? 's' : ''}
        </Button>
      </div>
    </div>
  )
}

// ─── Done step ────────────────────────────────────────────────────────────────

function DoneStep({ importResult, onReset }: { importResult: ImportResult; onReset: () => void }) {
  return (
    <div className="flex flex-col items-center gap-6 py-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
        <CheckCircle2 className="h-8 w-8 text-success" />
      </div>
      <div>
        <h3 className="text-xl font-bold text-(--color-foreground)">Import complete!</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Successfully imported <strong>{importResult.created}</strong> question{importResult.created !== 1 ? 's' : ''} into the question bank.
        </p>
      </div>

      {importResult.errors.length > 0 && (
        <div className="w-full rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-left">
          <p className="text-sm font-medium text-destructive mb-2">{importResult.errors.length} error{importResult.errors.length !== 1 ? 's' : ''}</p>
          <div className="max-h-32 overflow-y-auto space-y-1">
            {importResult.errors.map((err, i) => (
              <p key={i} className="text-xs text-destructive">{err}</p>
            ))}
          </div>
        </div>
      )}

      <Button onClick={onReset}>
        Import another file
      </Button>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function AdminImportPage() {
  const [step, setStep] = useState<Step>('upload')
  const [parseResult, setParseResult] = useState<ExcelParseResult | null>(null)
  const [fileName, setFileName] = useState('')
  const [importResult, setImportResult] = useState<ImportResult | null>(null)

  const handleFileParsed = (result: ExcelParseResult, file: File) => {
    setParseResult(result)
    setFileName(file.name)
    setStep('review')
  }

  const handleReset = () => {
    setStep('upload')
    setParseResult(null)
    setFileName('')
    setImportResult(null)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-(--color-foreground)">Excel Import</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Bulk-import questions from Excel or CSV files into the question bank.
        </p>
      </div>

      <Card className="overflow-visible p-6 space-y-8">
        <StepIndicator current={step} />

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.2 }}
          >
            {step === 'upload' && (
              <UploadStep onFileParsed={handleFileParsed} />
            )}
            {step === 'review' && parseResult && (
              <ReviewStep
                result={parseResult}
                fileName={fileName}
                onBack={handleReset}
                onProceed={() => setStep('import')}
              />
            )}
            {step === 'import' && parseResult && (
              <ImportStep
                result={parseResult}
                onBack={() => setStep('review')}
                onDone={(res) => { setImportResult(res); setStep('done') }}
              />
            )}
            {step === 'done' && importResult && (
              <DoneStep importResult={importResult} onReset={handleReset} />
            )}
          </motion.div>
        </AnimatePresence>
      </Card>
    </motion.div>
  )
}

export { AdminImportPage }
