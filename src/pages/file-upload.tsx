import { useEffect, useState } from 'react'
import { AlertCircle, FileText, FileUp, LoaderCircle, RefreshCw, Upload } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { listFiles, uploadFile, type IngestionFile } from '@/services/files'

const activeFileStatuses = new Set(['UPLOADED', 'QUEUED', 'PROCESSING'])
const invalidFileTypeMessage = 'Only PDF files are supported.'

function isPdfFile(file: File) {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
}

function FileUploadPage() {
  const [isDragging, setIsDragging] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [files, setFiles] = useState<IngestionFile[]>([])
  const [isLoadingFiles, setIsLoadingFiles] = useState(true)
  const [isUploading, setIsUploading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [uploadMessage, setUploadMessage] = useState<string | null>(null)

  function handleFile(file: File | null) {
    if (!file) {
      return
    }

    if (!isPdfFile(file)) {
      setSelectedFile(null)
      setUploadMessage(null)
      setErrorMessage(invalidFileTypeMessage)
      return
    }

    setErrorMessage(null)
    setUploadMessage(null)
    setSelectedFile(file)
  }

  async function loadFiles(options?: { showSpinner?: boolean }) {
    if (options?.showSpinner ?? true) {
      setIsLoadingFiles(true)
    }

    try {
      const nextFiles = await listFiles()
      setFiles(nextFiles)
      setErrorMessage(null)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load files.')
    } finally {
      if (options?.showSpinner ?? true) {
        setIsLoadingFiles(false)
      }
    }
  }

  async function handleUpload() {
    if (!selectedFile) {
      setErrorMessage('Choose a file before uploading.')
      return
    }

    setIsUploading(true)

    try {
      const result = await uploadFile(selectedFile)
      setSelectedFile(null)
      setUploadMessage(
        result.duplicateOfFileId
          ? `File already exists as ${result.duplicateOfFileId}.`
          : `Uploaded ${selectedFile.name}.`,
      )
      setErrorMessage(null)
      await loadFiles()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to upload file.')
    } finally {
      setIsUploading(false)
    }
  }

  useEffect(() => {
    void loadFiles()
  }, [])

  useEffect(() => {
    const hasActiveFiles = files.some((file) => activeFileStatuses.has(file.status))

    if (!isUploading && !hasActiveFiles) {
      return
    }

    const intervalId = window.setInterval(() => {
      void loadFiles({ showSpinner: false })
    }, 2000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [files, isUploading])

  function formatFileSize(sizeBytes: number) {
    if (sizeBytes < 1024) {
      return `${sizeBytes} B`
    }

    if (sizeBytes < 1024 * 1024) {
      return `${(sizeBytes / 1024).toFixed(1)} KB`
    }

    return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`
  }

  function formatStatus(status: string) {
    return status.toLowerCase().replaceAll('_', ' ')
  }

  function formatStage(stage: string) {
    return stage.toLowerCase().replaceAll('_', ' ')
  }

  return (
    <main className="px-6 py-10">
      <section className="mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="rounded-xl border border-border bg-card p-8 shadow-sm">
          <div className="mb-6 space-y-2">
            <h1 className="text-2xl font-semibold text-foreground">Upload banking files</h1>
            <p className="text-sm text-muted-foreground">
              Add a statement file, then track what has already been uploaded and processed.
            </p>
          </div>

          <div
            className={cn(
              'flex w-full flex-col items-center justify-center gap-4 rounded-lg border border-dashed px-6 py-14 text-center transition-colors',
              isDragging
                ? 'border-primary bg-primary/5'
                : 'border-border bg-muted/30 hover:border-primary/50 hover:bg-muted/50',
            )}
            onDragEnter={(event) => {
              event.preventDefault()
              setIsDragging(true)
            }}
            onDragOver={(event) => {
              event.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={(event) => {
              event.preventDefault()
              setIsDragging(false)
            }}
            onDrop={(event) => {
              event.preventDefault()
              setIsDragging(false)
              handleFile(event.dataTransfer.files?.[0] ?? null)
            }}
          >
            <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <FileUp className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-medium text-foreground">Drag and drop a file here</p>
              <p className="text-sm text-muted-foreground">
                You can also browse and upload supported statement files manually.
              </p>
            </div>
            <Input
              type="file"
              accept=".pdf,application/pdf"
              className="max-w-sm bg-background"
              onChange={(event) => handleFile(event.target.files?.[0] ?? null)}
            />
          </div>

          {selectedFile ? (
            <div className="mt-4 flex items-center gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-foreground">
              <FileText className="size-4 text-primary" />
              <span className="min-w-0 flex-1 truncate">{selectedFile.name}</span>
              <span className="text-muted-foreground">{formatFileSize(selectedFile.size)}</span>
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-3">
            <Button onClick={handleUpload} disabled={!selectedFile || isUploading}>
              {isUploading ? <LoaderCircle className="animate-spin" /> : <Upload />}
              Upload file
            </Button>
            <Button type="button" variant="outline" onClick={() => void loadFiles()} disabled={isLoadingFiles}>
              <RefreshCw className={cn(isLoadingFiles ? 'animate-spin' : '')} />
              Refresh list
            </Button>
          </div>

          {uploadMessage ? (
            <div className="mt-4 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-foreground">
              {uploadMessage}
            </div>
          ) : null}

          {isUploading ? (
            <div className="mt-4 rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm text-foreground">
              Uploading file and creating the processing job...
            </div>
          ) : null}

          {errorMessage ? (
            <div className="mt-4 flex items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-foreground">
              <AlertCircle className="mt-0.5 size-4 text-destructive" />
              <span>{errorMessage}</span>
            </div>
          ) : null}
        </div>

        <div className="rounded-xl border border-border bg-card p-8 shadow-sm">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Uploaded files</h2>
              <p className="text-sm text-muted-foreground">Latest uploads and their processing state.</p>
            </div>
            <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              {files.length} file{files.length === 1 ? '' : 's'}
            </div>
          </div>

          {isLoadingFiles ? (
            <div className="flex min-h-48 items-center justify-center text-sm text-muted-foreground">
              <LoaderCircle className="mr-2 size-4 animate-spin" />
              Loading files...
            </div>
          ) : files.length === 0 ? (
            <div className="flex min-h-48 items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-6 text-center text-sm text-muted-foreground">
              No files uploaded yet.
            </div>
          ) : (
            <div className="space-y-3">
              {files.map((file) => (
                <article key={file.id} className="rounded-lg border border-border bg-muted/20 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <FileText className="size-4 text-primary" />
                        <p className="truncate font-medium text-foreground">{file.originalName}</p>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {formatFileSize(file.sizeBytes)}
                        {' · '}
                        Uploaded {new Date(file.uploadedAt).toLocaleString()}
                      </p>
                      {file.errorMessage ? (
                        <p className="text-sm text-destructive">{file.errorMessage}</p>
                      ) : null}
                    </div>
                    <div className="rounded-full bg-background px-3 py-1 text-xs font-medium capitalize text-foreground">
                      {formatStatus(file.status)}
                    </div>
                  </div>

                  <div className="mt-3 space-y-2 rounded-md border border-border bg-background px-3 py-3">
                    <div className="flex items-center justify-between gap-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      <span>{formatStage(file.currentStage)}</span>
                      <span>{file.progressPercent}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted/60">
                      <div
                        className="h-full rounded-full bg-primary transition-[width]"
                        style={{ width: `${file.progressPercent}%` }}
                      />
                    </div>
                    <p className="text-sm text-foreground">
                      {file.currentStageMessage ?? 'Waiting for processing update.'}
                    </p>
                    {file.totalRows > 0 ? (
                      <p className="text-xs text-muted-foreground">
                        {file.processedRows} of {file.totalRows} rows processed
                        {file.currentRowIndex ? ` · current row ${file.currentRowIndex}` : ''}
                      </p>
                    ) : null}
                  </div>

                  {file.issues.length > 0 ? (
                    <div className="mt-3 rounded-md border border-border bg-background px-3 py-2">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Issues</p>
                      <div className="mt-2 space-y-1 text-sm text-foreground">
                        {file.issues.map((issue) => (
                          <p key={issue.id}>
                            {issue.severity.toLowerCase()}: {issue.message}
                          </p>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {file.processingEvents.length > 0 ? (
                    <div className="mt-3 rounded-md border border-border bg-background px-3 py-2">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Recent activity</p>
                      <div className="mt-2 space-y-2 text-sm text-foreground">
                        {file.processingEvents.map((event) => (
                          <div key={event.id}>
                            <p>{event.message}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatStage(event.stage)} · {new Date(event.createdAt).toLocaleTimeString()}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}

export default FileUploadPage
