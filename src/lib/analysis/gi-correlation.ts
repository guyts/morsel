import type { NutrientProfile } from '@/lib/supabase/types'

const WINDOW_HOURS = 6 // Look back 6 hours before a GI event

export interface GICorrelationResult {
  nutrient: string
  label: string
  avg_amount_before_events: number
  avg_amount_baseline: number
  ratio: number // >1.5 = likely trigger
  event_count: number
}

interface MealItemRow {
  nutrients: NutrientProfile
  meal: { logged_at: string }
}

interface GIEventRow {
  occurred_at: string
  severity: number
}

export function analyzeGICorrelations(
  mealItems: MealItemRow[],
  giEvents: GIEventRow[]
): GICorrelationResult[] {
  if (giEvents.length < 2 || mealItems.length < 3) return []

  const nutrientKeys = Object.keys(mealItems[0]?.nutrients ?? {}) as (keyof NutrientProfile)[]

  const results: GICorrelationResult[] = []

  for (const key of nutrientKeys) {
    const windowAmounts: number[] = []
    const baselineAmounts: number[] = []

    for (const event of giEvents) {
      const eventTime = new Date(event.occurred_at).getTime()
      const windowStart = eventTime - WINDOW_HOURS * 60 * 60 * 1000

      let windowTotal = 0
      let baselineTotal = 0

      for (const item of mealItems) {
        const mealTime = new Date(item.meal.logged_at).getTime()
        const val = (item.nutrients[key] as number) ?? 0

        if (mealTime >= windowStart && mealTime <= eventTime) {
          windowTotal += val
        } else {
          baselineTotal += val
        }
      }

      windowAmounts.push(windowTotal)
      baselineAmounts.push(baselineTotal / Math.max(mealItems.length - 1, 1))
    }

    const avgWindow = windowAmounts.reduce((a, b) => a + b, 0) / windowAmounts.length
    const avgBaseline = baselineAmounts.reduce((a, b) => a + b, 0) / baselineAmounts.length

    if (avgBaseline === 0 || avgWindow < 0.1) continue

    const ratio = avgWindow / avgBaseline

    if (ratio >= 1.5) {
      results.push({
        nutrient: key,
        label: formatNutrientLabel(key),
        avg_amount_before_events: Math.round(avgWindow * 10) / 10,
        avg_amount_baseline: Math.round(avgBaseline * 10) / 10,
        ratio: Math.round(ratio * 10) / 10,
        event_count: giEvents.length,
      })
    }
  }

  return results.sort((a, b) => b.ratio - a.ratio).slice(0, 5)
}

function formatNutrientLabel(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(' G', ' (g)')
    .replace(' Mg', ' (mg)')
    .replace(' Ug', ' (μg)')
}
