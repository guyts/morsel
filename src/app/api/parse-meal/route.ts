import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { nutrientProvider } from '@/lib/nutrient/service'
import { z } from 'zod'

const schema = z.object({
  input: z.string().min(1).max(2000),
  meal_type: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
  logged_at: z.string().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json()
    const { input, meal_type, logged_at } = schema.parse(body)

    const parsed = await nutrientProvider.parseMeal(input)

    const { data: meal, error: mealError } = await supabase
      .from('meals')
      .insert({ user_id: user.id, meal_type, raw_input: input, logged_at: logged_at ?? new Date().toISOString() })
      .select()
      .single()

    if (mealError || !meal) throw mealError ?? new Error('Failed to save meal')

    const { error: itemsError } = await supabase.from('meal_items').insert(
      parsed.items.map(item => ({
        meal_id: meal.id,
        user_id: user.id,
        food_name: item.food_name,
        quantity_description: item.quantity_description,
        nutrients: item.nutrients,
      }))
    )

    if (itemsError) throw itemsError

    return NextResponse.json({ meal, parsed })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
