'use client'

import { useState } from 'react'
import { Mic, Loader2, ChevronDown } from 'lucide-react'
import type { NutrientProfile } from '@/lib/supabase/types'
import type { ParsedMeal } from '@/lib/nutrient/types'

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const

const NUTRIENT_LABELS: Partial<Record<keyof NutrientProfile, string>> = {
  calories: 'Calories (kcal)',
  protein_g: 'Protein (g)',
  carbs_g: 'Carbs (g)',
  fat_g: 'Fat (g)',
  fiber_g: 'Fiber (g)',
  sugar_g: 'Sugar (g)',
  sodium_mg: 'Sodium (mg)',
  potassium_mg: 'Potassium (mg)',
  calcium_mg: 'Calcium (mg)',
  iron_mg: 'Iron (mg)',
  vitamin_c_mg: 'Vitamin C (mg)',
  vitamin_d_ug: 'Vitamin D (μg)',
  vitamin_b12_ug: 'Vitamin B12 (μg)',
  zinc_mg: 'Zinc (mg)',
  omega3_g: 'Omega-3 (g)',
}

export default function LogPage() {
  const [input, setInput] = useState('')
  const [mealType, setMealType] = useState<typeof MEAL_TYPES[number]>('lunch')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ parsed: ParsedMeal } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim()) return
    setLoading(true)
    setError(null)
    setResult(null)
    setSaved(false)

    try {
      const res = await fetch('/api/parse-meal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, meal_type: mealType }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setResult(data)
      setSaved(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setInput('')
    setResult(null)
    setError(null)
    setSaved(false)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Log a meal</h1>

      {!saved ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex gap-2">
            {MEAL_TYPES.map(type => (
              <button
                key={type}
                type="button"
                onClick={() => setMealType(type)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  mealType === type
                    ? 'bg-green-600 text-white'
                    : 'bg-white border border-stone-200 text-stone-600 hover:border-stone-400'
                }`}
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </button>
            ))}
          </div>

          <div className="relative">
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Describe what you ate… e.g. '2 scrambled eggs with toast, a glass of OJ and a coffee with oat milk'"
              rows={4}
              className="w-full rounded-xl border border-stone-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none bg-white"
            />
            <div className="absolute bottom-3 right-3 text-stone-300">
              <Mic size={16} />
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">{error}</div>
          )}

          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="w-full bg-green-600 text-white rounded-xl py-3 font-medium hover:bg-green-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
          >
            {loading ? <><Loader2 size={16} className="animate-spin" /> Analysing…</> : 'Analyse & save'}
          </button>
        </form>
      ) : result ? (
        <div className="space-y-4">
          <div className="bg-green-50 border border-green-200 rounded-xl p-4">
            <p className="text-green-800 font-medium text-sm">✓ Meal saved</p>
            {result.parsed.parsing_notes && (
              <p className="text-green-600 text-xs mt-1">{result.parsed.parsing_notes}</p>
            )}
          </div>

          {/* Totals */}
          <div className="bg-white rounded-xl border border-stone-200 p-4">
            <h2 className="font-semibold mb-3">Meal total</h2>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(NUTRIENT_LABELS) as (keyof NutrientProfile)[]).map(key => {
                const val = result.parsed.total_nutrients[key]
                if (!val || val < 0.1) return null
                return (
                  <div key={key} className="flex justify-between text-sm">
                    <span className="text-stone-500">{NUTRIENT_LABELS[key]}</span>
                    <span className="font-medium">{Math.round(val * 10) / 10}</span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Per item */}
          <div>
            <h2 className="font-semibold mb-2">Breakdown by item</h2>
            <div className="space-y-2">
              {result.parsed.items.map((item, i) => (
                <details key={i} className="bg-white rounded-xl border border-stone-200">
                  <summary className="p-4 cursor-pointer flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">{item.food_name}</p>
                      <p className="text-xs text-stone-400">{item.quantity_description}</p>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-stone-500">
                      <span>{Math.round(item.nutrients.calories)} kcal</span>
                      <ChevronDown size={14} />
                    </div>
                  </summary>
                  <div className="px-4 pb-4 grid grid-cols-2 gap-1.5">
                    {(Object.keys(NUTRIENT_LABELS) as (keyof NutrientProfile)[]).map(key => {
                      const val = item.nutrients[key]
                      if (!val || val < 0.1) return null
                      return (
                        <div key={key} className="flex justify-between text-xs">
                          <span className="text-stone-400">{NUTRIENT_LABELS[key]}</span>
                          <span>{Math.round(val * 10) / 10}</span>
                        </div>
                      )
                    })}
                  </div>
                </details>
              ))}
            </div>
          </div>

          <button
            onClick={handleReset}
            className="w-full border border-stone-200 rounded-xl py-3 text-sm font-medium text-stone-600 hover:bg-stone-100 transition-colors"
          >
            Log another
          </button>
        </div>
      ) : null}
    </div>
  )
}
