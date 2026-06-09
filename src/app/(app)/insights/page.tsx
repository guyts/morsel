'use client'

import { useState, useEffect } from 'react'
import { Loader2, Zap, TrendingUp, AlertTriangle, Activity } from 'lucide-react'

interface Insight {
  id: string
  type: 'anomaly' | 'pattern' | 'goal' | 'gi_correlation' | 'nutrient_gap'
  title: string
  body: string
  is_read: boolean
  created_at: string
}

const TYPE_CONFIG = {
  anomaly: { icon: AlertTriangle, color: 'text-amber-600 bg-amber-50 border-amber-200', label: 'Anomaly' },
  pattern: { icon: TrendingUp, color: 'text-blue-600 bg-blue-50 border-blue-200', label: 'Pattern' },
  goal: { icon: Zap, color: 'text-green-600 bg-green-50 border-green-200', label: 'Goal' },
  gi_correlation: { icon: Activity, color: 'text-rose-600 bg-rose-50 border-rose-200', label: 'GI Trigger' },
  nutrient_gap: { icon: AlertTriangle, color: 'text-purple-600 bg-purple-50 border-purple-200', label: 'Nutrient Gap' },
}

export default function InsightsPage() {
  const [insights, setInsights] = useState<Insight[]>([])
  const [loading, setLoading] = useState(true)
  const [analyzing, setAnalyzing] = useState(false)

  const fetchInsights = async () => {
    const res = await fetch('/api/insights')
    const data = await res.json()
    setInsights(data.insights ?? [])
    setLoading(false)
  }

  useEffect(() => { fetchInsights() }, [])

  const markRead = async (id: string) => {
    await fetch('/api/insights', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    setInsights(prev => prev.map(i => i.id === id ? { ...i, is_read: true } : i))
  }

  const runAnalysis = async () => {
    setAnalyzing(true)
    await fetch('/api/insights', { method: 'POST' })
    await fetchInsights()
    setAnalyzing(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Insights</h1>
        <button
          onClick={runAnalysis}
          disabled={analyzing}
          className="flex items-center gap-2 bg-stone-900 text-white text-sm px-4 py-2 rounded-lg hover:bg-stone-700 disabled:opacity-50 transition-colors"
        >
          {analyzing ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
          Analyse now
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="animate-spin text-stone-400" /></div>
      ) : insights.length === 0 ? (
        <div className="text-center py-12 text-stone-400">
          <p className="text-4xl mb-3">🔍</p>
          <p className="font-medium">No insights yet</p>
          <p className="text-sm mt-1">Log a few meals and hit "Analyse now"</p>
        </div>
      ) : (
        <div className="space-y-3">
          {insights.map(insight => {
            const config = TYPE_CONFIG[insight.type]
            const Icon = config.icon
            return (
              <div
                key={insight.id}
                className={`border rounded-xl p-4 ${config.color} ${insight.is_read ? 'opacity-60' : ''}`}
                onClick={() => !insight.is_read && markRead(insight.id)}
              >
                <div className="flex items-start gap-3">
                  <Icon size={16} className="mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-sm">{insight.title}</p>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-white/60">{config.label}</span>
                      {!insight.is_read && <span className="text-xs px-2 py-0.5 rounded-full bg-white/60 font-medium">New</span>}
                    </div>
                    <p className="text-sm mt-1 opacity-90">{insight.body}</p>
                    <p className="text-xs opacity-50 mt-2">{new Date(insight.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
