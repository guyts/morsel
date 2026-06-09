import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const schema = z.object({
  name: z.string().min(1),
  dose_description: z.string().min(1),
  timing: z.string().optional(),
  logged_at: z.string().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = schema.parse(await req.json())
    const { data, error } = await supabase
      .from('supplements')
      .insert({ user_id: user.id, ...body, logged_at: body.logged_at ?? new Date().toISOString() })
      .select()
      .single()

    if (error) throw error
    return NextResponse.json({ supplement: data })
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
    const from = searchParams.get('from') ?? new Date(Date.now() - 7 * 86400000).toISOString()

    const { data, error } = await supabase
      .from('supplements')
      .select('*')
      .eq('user_id', user.id)
      .gte('logged_at', from)
      .order('logged_at', { ascending: false })

    if (error) throw error
    return NextResponse.json({ supplements: data })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
