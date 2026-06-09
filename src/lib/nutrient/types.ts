import type { NutrientProfile } from '@/lib/supabase/types'

export interface ParsedFoodItem {
  food_name: string
  quantity_description: string
  nutrients: NutrientProfile
}

export interface ParsedMeal {
  items: ParsedFoodItem[]
  total_nutrients: NutrientProfile
  parsing_notes: string | null
}

export interface NutrientProvider {
  parseMeal(input: string): Promise<ParsedMeal>
}
