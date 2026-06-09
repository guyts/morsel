import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { detectNutrientGaps, detectCalorieAnomaly, assessGoalProgress } from '@/lib/analysis/insights'
import { analyzeGICorrelations } from '@/lib/analysis/gi-correlation'
import type { NutrientProfile } from '@/lib/supabase/types'

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const unreadOnly = searchParams.get('unread') === 'true'

    let query = supabase
      .from('insights')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50)

    if (unreadOnly) query = query.eq('is_read', false)

    const { data, error } = await query
    if (error) throw error
    return NextResponse.json({ insights: data })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

// Mark insight as read
export async function PATCH(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = await req.json()
    const { error } = await supabase
      .from('insights')
      .update({ is_read: true })
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) throw error
    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

// Trigger analysis and generate new insights
export async function POST(_req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString()

    const [profileRes, mealItemsRes, giEventsRes, weightRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('user_id', user.id).single(),
      supabase.from('meal_items').select('*, meal:meals(logged_at)').eq('user_id', user.id).gte('created_at', thirtyDaysAgo),
      supabase.from('gi_events').select('*').eq('user_id', user.id).gte('occurred_at', thirtyDaysAgo),
      supabase.from('weight_logs').select('*').eq('user_id', user.id).order('logged_at', { ascending: false }).limit(60),
    ])

    const profile = profileRes.data
    if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 404 })

    const mealItems = mealItemsRes.data ?? []
    const giEvents = giEventsRes.data ?? []
    const weightLogs = weightRes.data ?? []

    // Compute avg daily nutrients
    const dayMap = new Map<string, NutrientProfile[]>()
    for (const item of mealItems) {
      const day = (item.meal as { logged_at: string }).logged_at.slice(0, 10)
      if (!dayMap.has(day)) dayMap.set(day, [])
      dayMap.get(day)!.push(item.nutrients as NutrientProfile)
    }

    const dayCount = dayMap.size
    const avgNutrients: Partial<NutrientProfile> = {}
    if (dayCount > 0) {
      for (const [, items] of dayMap) {
        for (const n of items) {
          for (const [k, v] of Object.entries(n)) {
            avgNutrients[k as keyof NutrientProfile] = ((avgNutrients[k as keyof NutrientProfile] as number) ?? 0) + (v as number) / dayCount
          }
        }
      }
    }

    const dailyCalories = [...dayMap.values()].map(items =>
      items.reduce((sum, n) => sum + (n.calories ?? 0), 0)
    )

    const weightChange = weightLogs.length >= 2
      ? weightLogs[0].weight_kg - weightLogs[weightLogs.length - 1].weight_kg
      : null

    // Run analysis
    const drafts = [
      ...detectNutrientGaps(avgNutrients, profile.goal_type as never, dayCount),
      ...detectCalorieAnomaly(dailyCalories),
      ...assessGoalProgress(avgNutrients, profile.weight_kg, profile.target_weight_kg, profile.goal_type as never),
    ]

    // GI correlation
    if (giEvents.length >= 2) {
      const correlations = analyzeGICorrelations(
        mealItems.map(i => ({ nutrients: i.nutrients as NutrientProfile, meal: i.meal as { logged_at: string } })),
        giEvents
      )
      for (const c of correlations) {
        drafts.push({
          type: 'gi_correlation',
          title: `Possible GI trigger: ${c.label}`,
          body: `${c.label} intake is ${c.ratio}x higher in the 6 hours before your GI events compared to baseline (${c.avg_amount_before_events} vs ${c.avg_amount_baseline}). Based on ${c.event_count} events.`,
          metadata: c,
        })
      }
    }

    if (drafts.length > 0) {
      await supabase.from('insights').insert(
        drafts.map(d => ({ ...d, user_id: user.id, is_read: false }))
      )
    }

    return NextResponse.json({ generated: drafts.length, weightChange })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
