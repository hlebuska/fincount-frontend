import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, BarChart3, RefreshCw, Siren, Database } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  listAnalysisSignals,
  listAnalysisStats,
  type AnalysisPeriodType,
  type AnalysisSignal,
  type AnalysisStat,
} from '@/services/analysis'

const periodTypes: Array<AnalysisPeriodType | 'ALL'> = ['ALL', 'WEEK', 'MONTH', 'ALL_TIME']

function formatDateTime(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleString()
}

function formatStatValue(stat: AnalysisStat) {
  if (stat.metric === 'TRANSACTION_COUNT') {
    return new Intl.NumberFormat('en-US').format(stat.value)
  }

  if (!stat.currency) {
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(stat.value)
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: stat.currency,
    maximumFractionDigits: 2,
  }).format(stat.value)
}

function InsightsPage() {
  const [stats, setStats] = useState<AnalysisStat[]>([])
  const [signals, setSignals] = useState<AnalysisSignal[]>([])
  const [periodType, setPeriodType] = useState<AnalysisPeriodType | 'ALL'>('ALL')
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const activePeriodType = periodType === 'ALL' ? undefined : periodType

  useEffect(() => {
    void loadInsights(activePeriodType)
  }, [activePeriodType])

  async function loadInsights(nextPeriodType?: AnalysisPeriodType) {
    setIsLoading(true)

    try {
      const [nextStats, nextSignals] = await Promise.all([
        listAnalysisStats(nextPeriodType),
        listAnalysisSignals(nextPeriodType),
      ])

      setStats(nextStats)
      setSignals(nextSignals)
      setErrorMessage(null)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load insights.')
    } finally {
      setIsLoading(false)
    }
  }

  const groupedStats = useMemo(() => {
    return stats.reduce<Record<string, AnalysisStat[]>>((groups, stat) => {
      const key = `${stat.periodType} | ${stat.dimensionType} | ${stat.dimensionLabel ?? stat.dimensionKey ?? 'Overall'} | ${stat.currency ?? 'NO_CURRENCY'}`
      groups[key] ??= []
      groups[key].push(stat)
      return groups
    }, {})
  }, [stats])

  return (
    <main className="px-6 py-10">
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <div className="rounded-xl border border-border bg-card p-8 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-3xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary">Insights</p>
              <h2 className="text-3xl font-semibold text-foreground">Analytics internals</h2>
              <p className="text-sm text-muted-foreground">
                Read-only view of Agent 2 outputs stored in the database: all financial stats and analytical signals.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/40 px-4 py-2 text-sm text-muted-foreground">
                <Database className="size-4" />
                {stats.length} stats
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/40 px-4 py-2 text-sm text-muted-foreground">
                <Siren className="size-4" />
                {signals.length} signals
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-sm md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            {periodTypes.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setPeriodType(option)}
                className={cn(
                  'rounded-full border px-4 py-2 text-sm font-medium transition-colors',
                  periodType === option
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-muted/30 text-muted-foreground hover:text-foreground',
                )}
              >
                {option}
              </button>
            ))}
          </div>

          <Button type="button" variant="outline" onClick={() => void loadInsights(activePeriodType)} disabled={isLoading}>
            <RefreshCw className={cn(isLoading ? 'animate-spin' : '')} />
            Refresh
          </Button>
        </div>

        {errorMessage ? (
          <div className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-foreground">
            <AlertCircle className="mt-0.5 size-4 text-destructive" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold text-foreground">Financial stats</h3>
                <p className="text-sm text-muted-foreground">Materialized aggregates grouped by period, dimension, and currency.</p>
              </div>
              <BarChart3 className="size-5 text-primary" />
            </div>

            {isLoading ? (
              <p className="text-sm text-muted-foreground">Loading stats...</p>
            ) : stats.length === 0 ? (
              <p className="text-sm text-muted-foreground">No stats stored yet.</p>
            ) : (
              <div className="space-y-4">
                {Object.entries(groupedStats).map(([groupKey, groupStats]) => (
                  <div key={groupKey} className="rounded-xl border border-border bg-muted/20 p-4">
                    <p className="text-sm font-medium text-foreground">{groupKey}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Period {formatDateTime(groupStats[0].periodStart)} to {formatDateTime(groupStats[0].periodEnd)}
                    </p>
                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      {groupStats.map((stat) => (
                        <div key={stat.id} className="rounded-lg border border-border bg-background p-4">
                          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{stat.metric}</p>
                          <p className="mt-2 text-xl font-semibold text-foreground">{formatStatValue(stat)}</p>
                          <p className="mt-2 text-xs text-muted-foreground">Computed {formatDateTime(stat.computedAt)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold text-foreground">Analytical signals</h3>
                <p className="text-sm text-muted-foreground">Deterministic findings currently stored by the analyst worker.</p>
              </div>
              <Siren className="size-5 text-primary" />
            </div>

            {isLoading ? (
              <p className="text-sm text-muted-foreground">Loading signals...</p>
            ) : signals.length === 0 ? (
              <p className="text-sm text-muted-foreground">No signals stored yet.</p>
            ) : (
              <div className="space-y-4">
                {signals.map((signal) => (
                  <div key={signal.id} className="rounded-xl border border-border bg-muted/20 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground">
                        {signal.type}
                      </span>
                      <span className="rounded-full border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground">
                        {signal.severity}
                      </span>
                    </div>
                    <h4 className="mt-3 text-lg font-semibold text-foreground">{signal.title}</h4>
                    <p className="mt-2 text-sm text-muted-foreground">{signal.description}</p>
                    <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                      <p>Period: {signal.periodType}</p>
                      <p>Window: {formatDateTime(signal.periodStart)} to {formatDateTime(signal.periodEnd)}</p>
                      <p>Dimension: {signal.dimensionLabel ?? signal.dimensionKey ?? 'N/A'}</p>
                      <p>Computed: {formatDateTime(signal.computedAt)}</p>
                    </div>
                    <pre className="mt-4 overflow-x-auto rounded-lg border border-border bg-background p-3 text-xs text-foreground">
                      {JSON.stringify(signal.evidenceJson, null, 2)}
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  )
}

export default InsightsPage
