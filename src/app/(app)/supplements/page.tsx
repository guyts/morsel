'use client'

import { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'

interface Supplement {
  id: string
  name: string
  dose_description: string
  timing: string | null
  logged_at: string
}

export default function SupplementsPage() {
  const [name, setName] = useState('')
  const [dose, setDose] = useState('')
  const [timing, setTiming] = useState('')
  const [loading, setLoading] = useState(false)
  const [supplements, setSupplements] = useState<Supplement[]>([])
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    fetch('/api/supplements')
      .then(r => r.json())
      .then(d => setSupplements(d.supplements ?? []))
  }, [saved])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    await fetch('/api/supplements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, dose_description: dose, timing: timing || undefined }),
    })
    setName('')
    setDose('')
    setTiming('')
    setSaved(s => !s)
    setLoading(false)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Supplements</h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium mb-1">Supplement</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              required
              placeholder="e.g. Vitamin D3"
              className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Dose</label>
            <input
              value={dose}
              onChange={e => setDose(e.target.value)}
              required
              placeholder="e.g. 2000 IU"
              className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Timing (optional)</label>
          <input
            value={timing}
            onChange={e => setTiming(e.target.value)}
            placeholder="e.g. With breakfast, Before bed"
            className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !name || !dose}
          className="w-full bg-green-600 text-white rounded-lg py-2.5 font-medium text-sm hover:bg-green-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 size={15} className="animate-spin" /> : null}
          Log supplement
        </button>
      </form>

      {supplements.length > 0 && (
        <div>
          <h2 className="font-semibold text-stone-700 mb-2">Recent</h2>
          <div className="space-y-2">
            {supplements.map(s => (
              <div key={s.id} className="bg-white border border-stone-200 rounded-xl px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm">{s.name}</p>
                  <p className="text-xs text-stone-400">{s.dose_description}{s.timing ? ` · ${s.timing}` : ''}</p>
                </div>
                <span className="text-xs text-stone-400">
                  {new Date(s.logged_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
