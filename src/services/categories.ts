export type Category = {
  id: string
  slug: string
  name: string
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

export async function listCategories(): Promise<Category[]> {
  const response = await fetch(`${apiBaseUrl}/categories`)

  return parseResponse<Category[]>(response)
}


export type CreateCategoryInput = {
  slug: string
  name: string
}

export async function createCategory(input: CreateCategoryInput): Promise<Category> {
  const response = await fetch(`${apiBaseUrl}/categories`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  })

  return parseResponse<Category>(response)
}