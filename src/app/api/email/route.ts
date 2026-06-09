import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendDigest } from '@/lib/email/weekly-digest'
import type { NutrientProfile } from '@/lib/supabase/types'

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { period = 'weekly' } = await req.json()
    const days = period === 'monthly' ? 30 : 7
    const from = new Date(Date.now() - days * 86400000).toISOString()

    const [profileRes, mealItemsRes, insightsRes, weightRes, supplementsRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('user_id', user.id).single(),
      supabase.from('meal_items').select('nutrients, food_name').eq('user_id', user.id).gte('created_at', from),
      supabase.from('insights').select('title, body, type').eq('user_id', user.id).eq('is_read', false).gte('created_at', from),
      supabase.from('weight_logs').select('weight_kg').eq('user_id', user.id).gte('logged_at', from).order('logged_at'),
    ])

    const mealItems = mealItemsRes.data ?? []
    const insights = insightsRes.data ?? []
    const weightLogs = weightRes.data ?? []
    const profile = profileRes.data

    // Average nutrients
    const avgNutrients: Partial<NutrientProfile> = {}
    if (mealItems.length > 0) {
      for (const item of mealItems) {
        for (const [k, v] of Object.entries(item.nutrients as NutrientProfile)) {
          avgNutrients[k as keyof NutrientProfile] = ((avgNutrients[k as keyof NutrientProfile] as number) ?? 0) + (v as number) / days
        }
      }
    }

    // Top foods
    const foodCount = new Map<string, number>()
    for (const item of mealItems) {
      foodCount.set(item.food_name, (foodCount.get(item.food_name) ?? 0) + 1)
    }
    const topFoods = [...foodCount.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([food_name, count]) => ({ food_name, count }))

    const weightChange = weightLogs.length >= 2
      ? weightLogs[weightLogs.length - 1].weight_kg - weightLogs[0].weight_kg
      : null

    await sendDigest({
      userEmail: user.email,
      period,
      avgNutrients,
      goalType: profile?.goal_type ?? 'monitor',
      insights,
      topFoods,
      weightChange,
    })

    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
