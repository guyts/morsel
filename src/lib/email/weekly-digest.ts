import { Resend } from 'resend'
import type { NutrientProfile, GoalType } from '@/lib/supabase/types'

const resend = new Resend(process.env.RESEND_API_KEY)

interface DigestData {
  userEmail: string
  period: 'weekly' | 'monthly'
  avgNutrients: Partial<NutrientProfile>
  goalType: GoalType
  insights: { title: string; body: string; type: string }[]
  topFoods: { food_name: string; count: number }[]
  weightChange: number | null
}

export async function sendDigest(data: DigestData) {
  const periodLabel = data.period === 'weekly' ? 'Weekly' : 'Monthly'
  const insightRows = data.insights
    .map(i => `<li><strong>${i.title}</strong><br>${i.body}</li>`)
    .join('')

  const topFoodRows = data.topFoods
    .slice(0, 5)
    .map(f => `<li>${f.food_name} (${f.count}x)</li>`)
    .join('')

  const weightLine = data.weightChange !== null
    ? `<p><strong>Weight change:</strong> ${data.weightChange > 0 ? '+' : ''}${data.weightChange.toFixed(1)} kg this ${data.period === 'weekly' ? 'week' : 'month'}</p>`
    : ''

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #1a1a1a;">
      <h1 style="color: #16a34a;">🥗 Morsel — Your ${periodLabel} Digest</h1>

      <h2>Nutrition Summary</h2>
      <table style="border-collapse: collapse; width: 100%;">
        <tr><td style="padding: 4px 8px;"><strong>Calories</strong></td><td>${Math.round(data.avgNutrients.calories ?? 0)} kcal/day avg</td></tr>
        <tr><td style="padding: 4px 8px;"><strong>Protein</strong></td><td>${Math.round(data.avgNutrients.protein_g ?? 0)}g/day avg</td></tr>
        <tr><td style="padding: 4px 8px;"><strong>Carbs</strong></td><td>${Math.round(data.avgNutrients.carbs_g ?? 0)}g/day avg</td></tr>
        <tr><td style="padding: 4px 8px;"><strong>Fat</strong></td><td>${Math.round(data.avgNutrients.fat_g ?? 0)}g/day avg</td></tr>
        <tr><td style="padding: 4px 8px;"><strong>Fiber</strong></td><td>${Math.round(data.avgNutrients.fiber_g ?? 0)}g/day avg</td></tr>
      </table>

      ${weightLine}

      ${data.insights.length > 0 ? `<h2>Insights & Flags</h2><ul>${insightRows}</ul>` : ''}

      ${data.topFoods.length > 0 ? `<h2>Top Foods This ${periodLabel === 'Weekly' ? 'Week' : 'Month'}</h2><ul>${topFoodRows}</ul>` : ''}

      <p style="color: #888; font-size: 12px; margin-top: 32px;">
        You're receiving this because you use Morsel for nutrition tracking.
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/insights">View all insights →</a>
      </p>
    </div>
  `

  await resend.emails.send({
    from: 'Morsel <digest@morsel.app>',
    to: data.userEmail,
    subject: `Your ${periodLabel} Morsel Digest`,
    html,
  })
}
