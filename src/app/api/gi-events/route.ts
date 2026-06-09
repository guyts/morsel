import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const schema = z.object({
  severity: z.number().int().min(1).max(5),
  symptoms: z.array(z.string()),
  description: z.string().optional(),
  occurred_at: z.string().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = schema.parse(await req.json())
    const { data, error } = await supabase
      .from('gi_events')
      .insert({ user_id: user.id, ...body, occurred_at: body.occurred_at ?? new Date().toISOString() })
      .select()
      .single()

    if (error) throw error
    return NextResponse.json({ event: data })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 400 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const from = searchParams.get('from') ?? new Date(Date.now() - 30 * 86400000).toISOString()

    const { data, error } = await supabase
      .from('gi_events')
      .select('*')
      .eq('user_id', user.id)
      .gte('occurred_at', from)
      .order('occurred_at', { ascending: false })

    if (error) throw error
    return NextResponse.json({ events: data })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
