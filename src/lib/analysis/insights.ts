import type { NutrientProfile, GoalType } from '@/lib/supabase/types'

export interface InsightDraft {
  type: 'anomaly' | 'pattern' | 'goal' | 'gi_correlation' | 'nutrient_gap'
  title: string
  body: string
  metadata: Record<string, unknown>
}

const DAILY_TARGETS: Partial<NutrientProfile> = {
  protein_g: 50,
  fiber_g: 25,
  calcium_mg: 1000,
  iron_mg: 18,
  vitamin_c_mg: 90,
  vitamin_d_ug: 15,
  vitamin_b12_ug: 2.4,
  zinc_mg: 11,
  omega3_g: 1.6,
}

const GOAL_PROTEIN_TARGETS: Record<GoalType, number> = {
  muscle_gain: 160,
  weight_loss: 120,
  balance: 80,
  monitor: 50,
}

export function detectNutrientGaps(
  avgDailyNutrients: Partial<NutrientProfile>,
  goalType: GoalType,
  dayCount: number
): InsightDraft[] {
  if (dayCount < 3) return []

  const insights: InsightDraft[] = []
  const targets = { ...DAILY_TARGETS, protein_g: GOAL_PROTEIN_TARGETS[goalType] }

  for (const [key, target] of Object.entries(targets)) {
    const actual = (avgDailyNutrients[key as keyof NutrientProfile] as number) ?? 0
    const pct = actual / target

    if (pct < 0.6) {
      const label = key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
      insights.push({
        type: 'nutrient_gap',
        title: `Low ${label}`,
        body: `Your average daily ${label} is ${Math.round(actual)} — only ${Math.round(pct * 100)}% of the recommended ${target}. Consider adding more ${suggestFoodsFor(key)}.`,
        metadata: { nutrient: key, actual, target, pct },
      })
    }
  }

  return insights
}

export function detectCalorieAnomaly(
  dailyCalories: number[],
): InsightDraft[] {
  if (dailyCalories.length < 5) return []

  const avg = dailyCalories.reduce((a, b) => a + b, 0) / dailyCalories.length
  const recent = dailyCalories[dailyCalories.length - 1]
  const pct = recent / avg

  if (pct > 1.5) {
    return [{
      type: 'anomaly',
      title: 'Unusually high calorie day',
      body: `Yesterday's intake (${Math.round(recent)} kcal) was ${Math.round(pct * 100 - 100)}% above your recent average of ${Math.round(avg)} kcal.`,
      metadata: { recent, avg, pct },
    }]
  }

  if (pct < 0.5) {
    return [{
      type: 'anomaly',
      title: 'Very low calorie day',
      body: `Yesterday's intake (${Math.round(recent)} kcal) was only ${Math.round(pct * 100)}% of your recent average. Make sure you're eating enough.`,
      metadata: { recent, avg, pct },
    }]
  }

  return []
}

export function assessGoalProgress(
  avgDailyNutrients: Partial<NutrientProfile>,
  currentWeight: number | null,
  targetWeight: number | null,
  goalType: GoalType,
): InsightDraft[] {
  const insights: InsightDraft[] = []
  const proteinTarget = GOAL_PROTEIN_TARGETS[goalType]
  const actualProtein = (avgDailyNutrients.protein_g as number) ?? 0

  if (goalType === 'muscle_gain' && actualProtein < proteinTarget * 0.8) {
    insights.push({
      type: 'goal',
      title: 'Protein intake below muscle gain target',
      body: `For muscle gain you need ~${proteinTarget}g protein/day. You're averaging ${Math.round(actualProtein)}g. Try adding more lean meat, eggs, legumes, or protein supplements.`,
      metadata: { goalType, actualProtein, proteinTarget },
    })
  }

  if ((goalType === 'weight_loss' || goalType === 'muscle_gain') && currentWeight && targetWeight) {
    const diff = currentWeight - targetWeight
    const direction = goalType === 'weight_loss' ? 'lose' : 'gain'
    insights.push({
      type: 'goal',
      title: `${Math.abs(diff).toFixed(1)}kg to go`,
      body: `You're ${Math.abs(diff).toFixed(1)}kg away from your target weight. Keep logging to track progress.`,
      metadata: { currentWeight, targetWeight, diff, direction },
    })
  }

  return insights
}

function suggestFoodsFor(nutrient: string): string {
  const map: Record<string, string> = {
    protein_g: 'lean meats, eggs, legumes, or Greek yogurt',
    fiber_g: 'vegetables, fruits, whole grains, or legumes',
    calcium_mg: 'dairy, fortified plant milks, leafy greens, or tofu',
    iron_mg: 'red meat, lentils, spinach, or fortified cereals',
    vitamin_c_mg: 'citrus fruits, bell peppers, or broccoli',
    vitamin_d_ug: 'fatty fish, fortified milk, or egg yolks',
    vitamin_b12_ug: 'meat, fish, eggs, or fortified foods',
    zinc_mg: 'shellfish, meat, pumpkin seeds, or legumes',
    omega3_g: 'salmon, mackerel, walnuts, or flaxseed',
  }
  return map[nutrient] ?? 'nutrient-rich foods'
}
