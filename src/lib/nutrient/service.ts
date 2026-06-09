import { ClaudeNutrientProvider } from './claude-provider'
import type { NutrientProvider } from './types'

// Swap this import to switch providers (e.g. USDANutrientProvider, NutritionixProvider)
export const nutrientProvider: NutrientProvider = new ClaudeNutrientProvider()
