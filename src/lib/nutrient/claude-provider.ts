import Anthropic from '@anthropic-ai/sdk'
import type { NutrientProvider, ParsedMeal } from './types'
import type { NutrientProfile } from '@/lib/supabase/types'

const client = new Anthropic()

const SYSTEM_PROMPT = `You are a precise nutritionist and food analyst. When given a description of food or a meal, extract each food item and estimate its nutritional content based on the quantity described. Use standard nutritional databases as reference.

Return ONLY valid JSON in this exact shape:
{
  "items": [
    {
      "food_name": "string",
      "quantity_description": "string (e.g. '2 large eggs', '200g chicken breast')",
      "nutrients": {
        "calories": number,
        "protein_g": number,
        "carbs_g": number,
        "fat_g": number,
        "fiber_g": number,
        "sugar_g": number,
        "sodium_mg": number,
        "potassium_mg": number,
        "calcium_mg": number,
        "iron_mg": number,
        "magnesium_mg": number,
        "vitamin_c_mg": number,
        "vitamin_d_ug": number,
        "vitamin_b12_ug": number,
        "zinc_mg": number,
        "omega3_g": number
      }
    }
  ],
  "parsing_notes": "string or null — note ambiguities, missing quantities, assumptions made"
}

Be precise. If quantity is ambiguous, use a reasonable default and note it. All numeric values must be numbers, not strings.`

const ZERO_NUTRIENTS: NutrientProfile = {
  calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0,
  sugar_g: 0, sodium_mg: 0, potassium_mg: 0, calcium_mg: 0,
  iron_mg: 0, magnesium_mg: 0, vitamin_c_mg: 0, vitamin_d_ug: 0,
  vitamin_b12_ug: 0, zinc_mg: 0, omega3_g: 0,
}

function sumNutrients(items: NutrientProfile[]): NutrientProfile {
  return items.reduce((acc, n) => {
    const result = { ...acc }
    for (const key of Object.keys(ZERO_NUTRIENTS)) {
      result[key] = (acc[key] ?? 0) + (n[key] ?? 0)
    }
    return result
  }, { ...ZERO_NUTRIENTS })
}

export class ClaudeNutrientProvider implements NutrientProvider {
  async parseMeal(input: string): Promise<ParsedMeal> {
    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: input }],
    })

    const text = message.content[0].type === 'text' ? message.content[0].text : ''
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('Failed to parse nutrient response from Claude')

    const parsed = JSON.parse(jsonMatch[0])
    const total_nutrients = sumNutrients(parsed.items.map((i: { nutrients: NutrientProfile }) => i.nutrients))

    return {
      items: parsed.items,
      total_nutrients,
      parsing_notes: parsed.parsing_notes ?? null,
    }
  }
}
