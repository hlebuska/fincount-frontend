export type IngestionIssue = {
  id: string
  severity: 'INFO' | 'WARNING' | 'ERROR'
  type: string
  message: string
  details: unknown
  createdAt: string
}

export type IngestionProcessingEvent = {
  id: string
  stage: string
  message: string
  metadata: unknown
  createdAt: string
}

export type IngestionFile = {
  id: string
  originalName: string
  mimeType: string
  extension: string | null
  sizeBytes: number
  sha256Hash: string
  status: string
  currentStage: string
  currentStageMessage: string | null
  progressPercent: number
  totalRows: number
  processedRows: number
  currentRowIndex: number | null
  errorMessage: string | null
  uploadedAt: string
  processingFinishedAt: string | null
  issues: IngestionIssue[]
  processingEvents: IngestionProcessingEvent[]
}

export type UploadFileResult = {
  fileId: string
  status: string
  queueJobId?: string
  duplicateOfFileId?: string
  originalName?: string
  sizeBytes?: number
  sha256Hash?: string
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? 'http://localhost:3000'

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.ok) {
    return (await response.json()) as T
  }

  let message = 'Request failed.'

  try {
    const errorBody = (await response.json()) as { message?: string | string[] }

    if (Array.isArray(errorBody.message)) {
      message = errorBody.message.join(', ')
    } else if (typeof errorBody.message === 'string') {
      message = errorBody.message
    }
  } catch {
    message = response.statusText || message
  }

  throw new Error(message)
}

export async function listFiles(): Promise<IngestionFile[]> {
  const response = await fetch(`${apiBaseUrl}/ingestion-files`)

  return parseResponse<IngestionFile[]>(response)
}

export async function uploadFile(file: File): Promise<UploadFileResult> {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch(`${apiBaseUrl}/ingestion-files/upload`, {
    method: 'POST',
    body: formData,
  })

  return parseResponse<UploadFileResult>(response)
}
