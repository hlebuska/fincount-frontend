import { type FormEvent, useEffect, useState } from 'react'
import { FolderTree, Plus } from 'lucide-react'

import { createCategory, listCategories, type Category } from '@/services/categories'

function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    async function loadCategories() {
      try {
        const data = await listCategories()
        setCategories(data)
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : 'Failed to load categories.')
      } finally {
        setIsLoading(false)
      }
    }

    void loadCategories()
  }, [])

  async function handleCreateCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!name.trim() || !slug.trim()) {
      setErrorMessage('Name and slug are required.')
      return
    }

    setIsCreating(true)
    setErrorMessage(null)

    try {
      const newCategory = await createCategory({
        name: name.trim(),
        slug: slug.trim(),
      })

      setCategories((currentCategories) =>
        [...currentCategories, newCategory].sort((a, b) => a.name.localeCompare(b.name)),
      )

      setName('')
      setSlug('')
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to create category.')
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <main className="px-6 py-10">
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <div className="rounded-xl border border-border bg-card p-8 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary">Categories</p>
              <h2 className="text-3xl font-semibold text-foreground">Category workspace</h2>
              <p className="text-sm text-muted-foreground">
                Create and manage transaction categories from the backend.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/40 px-4 py-2 text-sm text-muted-foreground">
              <FolderTree className="size-4" />
              {categories.length} categor{categories.length === 1 ? 'y' : 'ies'}
            </div>
          </div>
        </div>

        <form
          onSubmit={handleCreateCategory}
          className="grid gap-3 rounded-xl border border-border bg-card p-6 shadow-sm md:grid-cols-[1fr_1fr_auto]"
        >
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Category name"
            className="rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />

          <input
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            placeholder="category-slug"
            className="rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />

          <button
            type="submit"
            disabled={isCreating}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            <Plus className="size-4" />
            {isCreating ? 'Creating...' : 'Create'}
          </button>
        </form>

        {errorMessage ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            {errorMessage}
          </div>
        ) : null}

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading categories...</p>
          ) : categories.length === 0 ? (
            <p className="text-sm text-muted-foreground">No categories available yet.</p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {categories.map((category) => (
                <div key={category.id} className="rounded-lg border border-border bg-muted/30 p-4">
                  <p className="font-medium text-foreground">{category.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{category.slug}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}

export default CategoriesPage