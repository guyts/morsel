export type GoalType = 'muscle_gain' | 'weight_loss' | 'balance' | 'monitor'

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export type GISeverity = 1 | 2 | 3 | 4 | 5

export interface NutrientProfile {
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
  fiber_g: number
  sugar_g: number
  sodium_mg: number
  potassium_mg: number
  calcium_mg: number
  iron_mg: number
  magnesium_mg: number
  vitamin_c_mg: number
  vitamin_d_ug: number
  vitamin_b12_ug: number
  zinc_mg: number
  omega3_g: number
  [key: string]: number
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          user_id: string
          goal_type: GoalType
          weight_kg: number | null
          target_weight_kg: number | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
      }
      meals: {
        Row: {
          id: string
          user_id: string
          meal_type: MealType
          raw_input: string
          logged_at: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['meals']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['meals']['Insert']>
      }
      meal_items: {
        Row: {
          id: string
          meal_id: string
          user_id: string
          food_name: string
          quantity_description: string
          nutrients: NutrientProfile
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['meal_items']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['meal_items']['Insert']>
      }
      supplements: {
        Row: {
          id: string
          user_id: string
          name: string
          dose_description: string
          timing: string | null
          nutrients: Partial<NutrientProfile> | null
          logged_at: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['supplements']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['supplements']['Insert']>
      }
      gi_events: {
        Row: {
          id: string
          user_id: string
          severity: GISeverity
          symptoms: string[]
          description: string | null
          occurred_at: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['gi_events']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['gi_events']['Insert']>
      }
      weight_logs: {
        Row: {
          id: string
          user_id: string
          weight_kg: number
          logged_at: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['weight_logs']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['weight_logs']['Insert']>
      }
      insights: {
        Row: {
          id: string
          user_id: string
          type: 'anomaly' | 'pattern' | 'goal' | 'gi_correlation' | 'nutrient_gap'
          title: string
          body: string
          metadata: Record<string, unknown>
          is_read: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['insights']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['insights']['Insert']>
      }
    }
  }
}
