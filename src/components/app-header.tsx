import { BarChart3, FolderTree, Landmark, ReceiptText } from 'lucide-react'
import { NavLink } from 'react-router-dom'

import { cn } from '@/lib/utils'

const navigationItems = [
  {
    to: '/file-upload',
    label: 'File Upload',
    icon: Landmark,
  },
  {
    to: '/transactions',
    label: 'Transactions',
    icon: ReceiptText,
  },
  {
    to: '/categories',
    label: 'Categories',
    icon: FolderTree,
  },
  {
    to: '/insights',
    label: 'Insights',
    icon: BarChart3,
  },
]

function AppHeader() {
  return (
    <header className="border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-6 sm:flex-row sm:items-stretch sm:justify-between">
        <div className="py-2.5">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary">Fincount</p>
          <h1 className="text-lg font-semibold text-foreground">Navigation</h1>
        </div>

        <nav aria-label="Primary" className="flex flex-wrap sm:self-stretch">
          {navigationItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'inline-flex items-center gap-2 border-b-0 border-t-0 px-5 py-3 text-sm font-medium transition-colors sm:self-stretch sm:py-0',
                  isActive
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
                )
              }
            >
              <Icon className="size-4" />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}

export default AppHeader
