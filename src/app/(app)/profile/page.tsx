'use client'

import { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type GoalType = 'muscle_gain' | 'weight_loss' | 'balance' | 'monitor'

const GOAL_LABELS: Record<GoalType, string> = {
  muscle_gain: 'Muscle gain',
  weight_loss: 'Weight loss',
  balance: 'Balance & health',
  monitor: 'Just monitor',
}

export default function ProfilePage() {
  const [goalType, setGoalType] = useState<GoalType>('monitor')
  const [weight, setWeight] = useState('')
  const [targetWeight, setTargetWeight] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [email, setEmail] = useState('')
  const [sendingDigest, setSendingDigest] = useState(false)
  const [digestSent, setDigestSent] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ''))

    fetch('/api/profile')
      .then(r => r.json())
      .then(d => {
        if (d.profile) {
          setGoalType(d.profile.goal_type ?? 'monitor')
          setWeight(d.profile.weight_kg?.toString() ?? '')
          setTargetWeight(d.profile.target_weight_kg?.toString() ?? '')
          setNotes(d.profile.notes ?? '')
        }
      })
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setSaved(false)

    const promises = [
      fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal_type: goalType,
          weight_kg: weight ? parseFloat(weight) : undefined,
          target_weight_kg: targetWeight ? parseFloat(targetWeight) : undefined,
          notes: notes || undefined,
        }),
      }),
    ]

    if (weight) {
      promises.push(
        fetch('/api/weight', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ weight_kg: parseFloat(weight) }),
        })
      )
    }

    await Promise.all(promises)
    setSaved(true)
    setLoading(false)
  }

  const sendDigest = async (period: 'weekly' | 'monthly') => {
    setSendingDigest(true)
    await fetch('/api/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ period }),
    })
    setDigestSent(true)
    setSendingDigest(false)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Profile</h1>
      {email && <p className="text-stone-500 text-sm">{email}</p>}

      <form onSubmit={handleSave} className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2">Goal</label>
          <div className="grid grid-cols-2 gap-2">
            {(Object.entries(GOAL_LABELS) as [GoalType, string][]).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setGoalType(value)}
                className={`px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-colors ${
                  goalType === value
                    ? 'bg-green-600 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium mb-1">Current weight (kg)</label>
            <input
              type="number"
              step="0.1"
              value={weight}
              onChange={e => setWeight(e.target.value)}
              placeholder="e.g. 74.5"
              className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Target weight (kg)</label>
            <input
              type="number"
              step="0.1"
              value={targetWeight}
              onChange={e => setTargetWeight(e.target.value)}
              placeholder="e.g. 70"
              className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Notes / dietary context</label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={3}
            placeholder="e.g. lactose intolerant, vegetarian, IBD, etc."
            className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
          />
        </div>

        {saved && <p className="text-green-600 text-sm">✓ Profile saved</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-green-600 text-white rounded-lg py-2.5 font-medium text-sm hover:bg-green-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 size={15} className="animate-spin" /> : null}
          Save profile
        </button>
      </form>

      {/* Email digest */}
      <div className="bg-white rounded-xl border border-stone-200 p-5">
        <h2 className="font-semibold mb-1">Email digest</h2>
        <p className="text-sm text-stone-500 mb-3">Send yourself a nutrition summary</p>
        <div className="flex gap-2">
          <button
            onClick={() => sendDigest('weekly')}
            disabled={sendingDigest}
            className="flex-1 border border-stone-200 rounded-lg py-2 text-sm font-medium hover:bg-stone-50 disabled:opacity-50 transition-colors"
          >
            Weekly summary
          </button>
          <button
            onClick={() => sendDigest('monthly')}
            disabled={sendingDigest}
            className="flex-1 border border-stone-200 rounded-lg py-2 text-sm font-medium hover:bg-stone-50 disabled:opacity-50 transition-colors"
          >
            Monthly summary
          </button>
        </div>
        {digestSent && <p className="text-green-600 text-sm mt-2">✓ Digest sent to {email}</p>}
      </div>
    </div>
  )
}
