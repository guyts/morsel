import { createClient } from '@/lib/supabase/server'
import { Zap } from 'lucide-react'
import Link from 'next/link'
import type { NutrientProfile } from '@/lib/supabase/types'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const today = new Date().toISOString().slice(0, 10)
  const todayStart = `${today}T00:00:00.000Z`
  const todayEnd = `${today}T23:59:59.999Z`

  const [mealsRes, insightsRes, profileRes, weightRes] = await Promise.all([
    supabase.from('meals').select('*, meal_items(nutrients)').eq('user_id', user!.id).gte('logged_at', todayStart).lte('logged_at', todayEnd).order('logged_at', { ascending: false }),
    supabase.from('insights').select('*').eq('user_id', user!.id).eq('is_read', false).order('created_at', { ascending: false }).limit(5),
    supabase.from('profiles').select('*').eq('user_id', user!.id).single(),
    supabase.from('weight_logs').select('weight_kg, logged_at').eq('user_id', user!.id).order('logged_at', { ascending: false }).limit(1).single(),
  ])

  const meals = mealsRes.data ?? []
  const insights = insightsRes.data ?? []
  const profile = profileRes.data
  const latestWeight = weightRes.data

  // Sum today's nutrients
  const todayNutrients: Partial<NutrientProfile> = {}
  for (const meal of meals) {
    for (const item of (meal.meal_items ?? []) as { nutrients: NutrientProfile }[]) {
      for (const [k, v] of Object.entries(item.nutrients)) {
        todayNutrients[k as keyof NutrientProfile] = ((todayNutrients[k as keyof NutrientProfile] as number) ?? 0) + (v as number)
      }
    }
  }

  const macros = [
    { label: 'Calories', value: Math.round(todayNutrients.calories ?? 0), unit: 'kcal', color: 'bg-amber-100 text-amber-800' },
    { label: 'Protein', value: Math.round(todayNutrients.protein_g ?? 0), unit: 'g', color: 'bg-blue-100 text-blue-800' },
    { label: 'Carbs', value: Math.round(todayNutrients.carbs_g ?? 0), unit: 'g', color: 'bg-green-100 text-green-800' },
    { label: 'Fat', value: Math.round(todayNutrients.fat_g ?? 0), unit: 'g', color: 'bg-rose-100 text-rose-800' },
    { label: 'Fiber', value: Math.round(todayNutrients.fiber_g ?? 0), unit: 'g', color: 'bg-purple-100 text-purple-800' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Today</h1>
          <p className="text-stone-500 text-sm">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        </div>
        <Link href="/log" className="bg-green-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-green-700 transition-colors">
          + Log meal
        </Link>
      </div>

      {/* Macros */}
      <div className="grid grid-cols-5 gap-2">
        {macros.map(m => (
          <div key={m.label} className={`${m.color} rounded-xl p-3 text-center`}>
            <div className="text-xl font-bold">{m.value}</div>
            <div className="text-xs font-medium">{m.unit}</div>
            <div className="text-xs opacity-70 mt-0.5">{m.label}</div>
          </div>
        ))}
      </div>

      {/* Weight + Goal */}
      {(profile || latestWeight) && (
        <div className="bg-white rounded-xl border border-stone-200 p-4 flex items-center justify-between">
          <div>
            <p className="text-sm text-stone-500">Goal</p>
            <p className="font-medium capitalize">{profile?.goal_type?.replace('_', ' ') ?? '—'}</p>
          </div>
          {latestWeight && (
            <div className="text-right">
              <p className="text-sm text-stone-500">Weight</p>
              <p className="font-medium">{latestWeight.weight_kg} kg</p>
            </div>
          )}
        </div>
      )}

      {/* Insights */}
      {insights.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-semibold text-stone-700 flex items-center gap-1.5"><Zap size={15} /> Insights</h2>
            <Link href="/insights" className="text-xs text-green-600 hover:underline">See all</Link>
          </div>
          <div className="space-y-2">
            {insights.slice(0, 3).map(insight => (
              <div key={insight.id} className="bg-white border border-stone-200 rounded-xl p-4">
                <p className="text-sm font-medium">{insight.title}</p>
                <p className="text-xs text-stone-500 mt-1 line-clamp-2">{insight.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Today's meals */}
      {meals.length > 0 && (
        <div>
          <h2 className="font-semibold text-stone-700 mb-2">Meals logged today</h2>
          <div className="space-y-2">
            {meals.map(meal => (
              <div key={meal.id} className="bg-white border border-stone-200 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wide text-stone-400">{meal.meal_type}</span>
                  <span className="text-xs text-stone-400">{new Date(meal.logged_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <p className="text-sm mt-1 text-stone-700 line-clamp-2">{meal.raw_input}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {meals.length === 0 && (
        <div className="text-center py-12 text-stone-400">
          <p className="text-4xl mb-3">🥗</p>
          <p className="font-medium">Nothing logged yet today</p>
          <p className="text-sm mt-1">Tell morsel what you had</p>
        </div>
      )}
    </div>
  )
}
