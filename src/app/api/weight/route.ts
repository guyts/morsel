import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const schema = z.object({
  weight_kg: z.number().positive().max(500),
  logged_at: z.string().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = schema.parse(await req.json())
    const { data, error } = await supabase
      .from('weight_logs')
      .insert({ user_id: user.id, ...body, logged_at: body.logged_at ?? new Date().toISOString() })
      .select()
      .single()

    if (error) throw error

    // Keep profile weight in sync
    await supabase.from('profiles').update({ weight_kg: body.weight_kg }).eq('user_id', user.id)

    return NextResponse.json({ log: data })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 400 })
  }
}

export async function GET(_req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data, error } = await supabase
      .from('weight_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('logged_at', { ascending: false })
      .limit(90)

    if (error) throw error
    return NextResponse.json({ logs: data })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
