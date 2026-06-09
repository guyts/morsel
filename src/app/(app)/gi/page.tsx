'use client'

import { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'

const SYMPTOMS = ['bloating', 'cramping', 'nausea', 'diarrhea', 'constipation', 'reflux', 'gas', 'pain']

interface GIEvent {
  id: string
  severity: number
  symptoms: string[]
  description: string | null
  occurred_at: string
}

export default function GIPage() {
  const [severity, setSeverity] = useState(2)
  const [symptoms, setSymptoms] = useState<string[]>([])
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [events, setEvents] = useState<GIEvent[]>([])

  useEffect(() => {
    fetch('/api/gi-events')
      .then(r => r.json())
      .then(d => setEvents(d.events ?? []))
  }, [saved])

  const toggleSymptom = (s: string) => {
    setSymptoms(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s])
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    await fetch('/api/gi-events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ severity, symptoms, description: description || undefined }),
    })
    setSeverity(2)
    setSymptoms([])
    setDescription('')
    setSaved(s => !s)
    setLoading(false)
  }

  const severityLabel = ['', 'Very mild', 'Mild', 'Moderate', 'Severe', 'Very severe'][severity]
  const severityColor = ['', 'text-green-600', 'text-yellow-600', 'text-orange-500', 'text-red-500', 'text-red-700'][severity]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">GI Log</h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2">Severity</label>
          <input
            type="range"
            min={1} max={5}
            value={severity}
            onChange={e => setSeverity(Number(e.target.value))}
            className="w-full accent-green-600"
          />
          <p className={`text-sm font-medium mt-1 ${severityColor}`}>{severityLabel}</p>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Symptoms</label>
          <div className="flex flex-wrap gap-2">
            {SYMPTOMS.map(s => (
              <button
                key={s}
                type="button"
                onClick={() => toggleSymptom(s)}
                className={`px-3 py-1 rounded-full text-sm transition-colors ${
                  symptoms.includes(s)
                    ? 'bg-rose-100 text-rose-700 border border-rose-300'
                    : 'bg-stone-100 text-stone-600 border border-stone-200'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Notes (optional)</label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            rows={2}
            placeholder="Any additional details…"
            className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading || symptoms.length === 0}
          className="w-full bg-rose-600 text-white rounded-lg py-2.5 font-medium text-sm hover:bg-rose-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 size={15} className="animate-spin" /> : null}
          Log GI event
        </button>
      </form>

      {events.length > 0 && (
        <div>
          <h2 className="font-semibold text-stone-700 mb-2">Recent events</h2>
          <div className="space-y-2">
            {events.map(event => (
              <div key={event.id} className="bg-white border border-stone-200 rounded-xl p-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-stone-400">{new Date(event.occurred_at).toLocaleString()}</span>
                  <span className={`text-xs font-medium ${['', 'text-green-600', 'text-yellow-600', 'text-orange-500', 'text-red-500', 'text-red-700'][event.severity]}`}>
                    Severity {event.severity}/5
                  </span>
                </div>
                <div className="flex flex-wrap gap-1 mt-1">
                  {event.symptoms.map(s => (
                    <span key={s} className="bg-rose-50 text-rose-600 text-xs px-2 py-0.5 rounded-full">{s}</span>
                  ))}
                </div>
                {event.description && <p className="text-xs text-stone-500 mt-1">{event.description}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
