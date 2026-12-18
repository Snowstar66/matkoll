
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "ai_cap": {
                  Row: {
                    "daily_cap_sek": number,"id": boolean,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "daily_cap_sek"?: number,"id"?: boolean,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "daily_cap_sek"?: number,"id"?: boolean,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"ai_job": {
                  Row: {
                    "client_key": string,"context": NonNullable<Json>,"created_at": string,"error_code": string | null,"expires_at": string,"finished_at": string | null,"household_id": string,"id": string,"kind": string,"result": Json | null,"seen_at": string | null,"started_at": string | null,"status": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "client_key": string,"context"?: NonNullable<Json>,"created_at"?: string,"error_code"?: string | null,"expires_at": string,"finished_at"?: string | null,"household_id"?: string,"id"?: string,"kind": string,"result"?: Json | null,"seen_at"?: string | null,"started_at"?: string | null,"status"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "client_key"?: string,"context"?: NonNullable<Json>,"created_at"?: string,"error_code"?: string | null,"expires_at"?: string,"finished_at"?: string | null,"household_id"?: string,"id"?: string,"kind"?: string,"result"?: Json | null,"seen_at"?: string | null,"started_at"?: string | null,"status"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_job_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_setting": {
                  Row: {
                    "created_at": string,"effort": string,"household_id": string,"id": string,"model": string,"provider": string,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"effort"?: string,"household_id"?: string,"id"?: string,"model": string,"provider": string,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"effort"?: string,"household_id"?: string,"id"?: string,"model"?: string,"provider"?: string,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_setting_household_id_fkey"
      columns: ["household_id"]
isOneToOne: true
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_usage": {
                  Row: {
                    "created_at": string,"household_id": string,"id": string,"input_tokens": number,"model": string,"output_tokens": number,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"input_tokens"?: number,"model": string,"output_tokens"?: number,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"input_tokens"?: number,"model"?: string,"output_tokens"?: number,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_usage_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_usage_reservation": {
                  Row: {
                    "created_at": string,"reservation_id": string,"usage_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"reservation_id": string,"usage_id": string
                  }
                  Update: {
                    "created_at"?: string,"reservation_id"?: string,"usage_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_usage_reservation_usage_id_fkey"
      columns: ["usage_id"]
isOneToOne: true
      referencedRelation: "ai_usage"
      referencedColumns: ["id"]
    }
                  ]
                },"api_key": {
                  Row: {
                    "created_at": string,"day_count": number,"day_start": string | null,"id": string,"key_hash": string,"label": string,"last_used_at": string | null,"revoked_at": string | null,"user_id": string,"window_count": number,"window_start": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"day_count"?: number,"day_start"?: string | null,"id"?: string,"key_hash": string,"label"?: string,"last_used_at"?: string | null,"revoked_at"?: string | null,"user_id"?: string,"window_count"?: number,"window_start"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"day_count"?: number,"day_start"?: string | null,"id"?: string,"key_hash"?: string,"label"?: string,"last_used_at"?: string | null,"revoked_at"?: string | null,"user_id"?: string,"window_count"?: number,"window_start"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"app_invite": {
                  Row: {
                    "code_hash": string,"created_at": string,"created_by": string | null,"email": string,"expires_at": string,"id": string,"used_at": string | null,"used_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code_hash": string,"created_at"?: string,"created_by"?: string | null,"email": string,"expires_at": string,"id"?: string,"used_at"?: string | null,"used_by"?: string | null
                  }
                  Update: {
                    "code_hash"?: string,"created_at"?: string,"created_by"?: string | null,"email"?: string,"expires_at"?: string,"id"?: string,"used_at"?: string | null,"used_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"app_owner": {
                  Row: {
                    "created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"eat_soon_sent": {
                  Row: {
                    "day": string,"household_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"household_id": string
                  }
                  Update: {
                    "day"?: string,"household_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"feedback": {
                  Row: {
                    "app_version": string | null,"area": string | null,"body": string,"created_at": string,"digest": string | null,"id": string,"kind": string,"page": string | null,"read_at": string | null,"sender_email": string,"stars": number | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "app_version"?: string | null,"area"?: string | null,"body"?: string,"created_at"?: string,"digest"?: string | null,"id"?: string,"kind": string,"page"?: string | null,"read_at"?: string | null,"sender_email"?: string,"stars"?: number | null,"user_id"?: string
                  }
                  Update: {
                    "app_version"?: string | null,"area"?: string | null,"body"?: string,"created_at"?: string,"digest"?: string | null,"id"?: string,"kind"?: string,"page"?: string | null,"read_at"?: string | null,"sender_email"?: string,"stars"?: number | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"food_profile": {
                  Row: {
                    "allergies": (string)[],"created_at": string,"dislikes": (string)[],"drink": string | null,"household_id": string,"id": string,"kind": string,"likes": (string)[],"name": string | null,"person_key": string,"saved": boolean,"tastes": NonNullable<Json>,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "allergies"?: (string)[],"created_at"?: string,"dislikes"?: (string)[],"drink"?: string | null,"household_id"?: string,"id"?: string,"kind": string,"likes"?: (string)[],"name"?: string | null,"person_key": string,"saved"?: boolean,"tastes"?: NonNullable<Json>,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "allergies"?: (string)[],"created_at"?: string,"dislikes"?: (string)[],"drink"?: string | null,"household_id"?: string,"id"?: string,"kind"?: string,"likes"?: (string)[],"name"?: string | null,"person_key"?: string,"saved"?: boolean,"tastes"?: NonNullable<Json>,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "food_profile_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"household": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"name_is_default": boolean,"share_all": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"name_is_default"?: boolean,"share_all"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"name_is_default"?: boolean,"share_all"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"household_code_attempt": {
                  Row: {
                    "attempted_at": string,"id": number,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attempted_at"?: string,"id"?: never,"user_id"?: string | null
                  }
                  Update: {
                    "attempted_at"?: string,"id"?: never,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"household_invite": {
                  Row: {
                    "code_hash": string,"created_at": string,"created_by": string | null,"expires_at": string,"household_id": string,"id": string,"revoked_at": string | null,"signup_count": number,"used_at": string | null,"used_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code_hash": string,"created_at"?: string,"created_by"?: string | null,"expires_at": string,"household_id": string,"id"?: string,"revoked_at"?: string | null,"signup_count"?: number,"used_at"?: string | null,"used_by"?: string | null
                  }
                  Update: {
                    "code_hash"?: string,"created_at"?: string,"created_by"?: string | null,"expires_at"?: string,"household_id"?: string,"id"?: string,"revoked_at"?: string | null,"signup_count"?: number,"used_at"?: string | null,"used_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "household_invite_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"household_member": {
                  Row: {
                    "color": string,"display_name": string,"household_id": string,"joined_at": string,"named_at": string | null,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string,"display_name": string,"household_id": string,"joined_at"?: string,"named_at"?: string | null,"role"?: string,"user_id": string
                  }
                  Update: {
                    "color"?: string,"display_name"?: string,"household_id"?: string,"joined_at"?: string,"named_at"?: string | null,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "household_member_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"household_note": {
                  Row: {
                    "actions": NonNullable<Json>,"created_at": string,"done_at": string | null,"done_by": string | null,"household_id": string,"id": string,"mood": Database["public"]['Enums']["household_note_mood"] | null,"reply_to": string | null,"text": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actions"?: NonNullable<Json>,"created_at"?: string,"done_at"?: string | null,"done_by"?: string | null,"household_id"?: string,"id"?: string,"mood"?: Database["public"]['Enums']["household_note_mood"] | null,"reply_to"?: string | null,"text": string,"user_id"?: string | null
                  }
                  Update: {
                    "actions"?: NonNullable<Json>,"created_at"?: string,"done_at"?: string | null,"done_by"?: string | null,"household_id"?: string,"id"?: string,"mood"?: Database["public"]['Enums']["household_note_mood"] | null,"reply_to"?: string | null,"text"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "household_note_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "household_note_reply_to_fkey"
      columns: ["reply_to","household_id"]
isOneToOne: false
      referencedRelation: "household_note"
      referencedColumns: ["id","household_id"]
    }
                  ]
                },"household_staple": {
                  Row: {
                    "created_at": string,"household_id": string,"id": string,"max_amount": number | null,"max_unit": string | null,"name": string,"normalized_name": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"max_amount"?: number | null,"max_unit"?: string | null,"name": string,"normalized_name": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"max_amount"?: number | null,"max_unit"?: string | null,"name"?: string,"normalized_name"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "household_staple_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"household_week_agent_settings": {
                  Row: {
                    "created_at": string,"household_id": string,"id": string,"settings": NonNullable<Json>,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"settings"?: NonNullable<Json>,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"settings"?: NonNullable<Json>,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "household_week_agent_settings_household_id_fkey"
      columns: ["household_id"]
isOneToOne: true
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"ingredient": {
                  Row: {
                    "created_at": string,"default_unit": string | null,"household_id": string,"id": string,"keeps_days": number | null,"location": string,"name": string,"normalized_name": string,"section": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"default_unit"?: string | null,"household_id"?: string,"id"?: string,"keeps_days"?: number | null,"location": string,"name": string,"normalized_name": string,"section": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"default_unit"?: string | null,"household_id"?: string,"id"?: string,"keeps_days"?: number | null,"location"?: string,"name"?: string,"normalized_name"?: string,"section"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ingredient_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"ingredient_nutrition": {
                  Row: {
                    "carbs_g": number | null,"fat_g": number | null,"fiber_g": number | null,"grams_per_dl": number | null,"grams_per_package": number | null,"grams_per_piece": number | null,"grams_per_slice": number | null,"kcal": number | null,"kostrad_group": string,"lmv_name": string | null,"lmv_number": number | null,"normalized_name": string,"protein_g": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "carbs_g"?: number | null,"fat_g"?: number | null,"fiber_g"?: number | null,"grams_per_dl"?: number | null,"grams_per_package"?: number | null,"grams_per_piece"?: number | null,"grams_per_slice"?: number | null,"kcal"?: number | null,"kostrad_group": string,"lmv_name"?: string | null,"lmv_number"?: number | null,"normalized_name": string,"protein_g"?: number | null
                  }
                  Update: {
                    "carbs_g"?: number | null,"fat_g"?: number | null,"fiber_g"?: number | null,"grams_per_dl"?: number | null,"grams_per_package"?: number | null,"grams_per_piece"?: number | null,"grams_per_slice"?: number | null,"kcal"?: number | null,"kostrad_group"?: string,"lmv_name"?: string | null,"lmv_number"?: number | null,"normalized_name"?: string,"protein_g"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"ingredient_synonym": {
                  Row: {
                    "created_at": string,"household_id": string,"id": string,"ingredient_id": string,"normalized": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"ingredient_id": string,"normalized": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"ingredient_id"?: string,"normalized"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ingredient_synonym_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ingredient_synonym_ingredient_fkey"
      columns: ["ingredient_id","household_id"]
isOneToOne: false
      referencedRelation: "ingredient"
      referencedColumns: ["id","household_id"]
    }
                  ]
                },"meal_plan": {
                  Row: {
                    "created_at": string,"household_id": string,"id": string,"is_current": boolean,"name": string,"user_id": string | null,"week_start": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"is_current"?: boolean,"name": string,"user_id"?: string | null,"week_start"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"is_current"?: boolean,"name"?: string,"user_id"?: string | null,"week_start"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "meal_plan_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"meal_plan_recipe": {
                  Row: {
                    "cooked_at": string | null,"cooked_deductions": Json | null,"created_at": string,"household_id": string,"id": string,"meal_plan_id": string,"position": number,"recipe_id": string | null,"recipe_title": string,"servings": number,"source": string | null,"user_id": string | null,"weekday": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cooked_at"?: string | null,"cooked_deductions"?: Json | null,"created_at"?: string,"household_id"?: string,"id"?: string,"meal_plan_id": string,"position": number,"recipe_id"?: string | null,"recipe_title": string,"servings": number,"source"?: string | null,"user_id"?: string | null,"weekday"?: number | null
                  }
                  Update: {
                    "cooked_at"?: string | null,"cooked_deductions"?: Json | null,"created_at"?: string,"household_id"?: string,"id"?: string,"meal_plan_id"?: string,"position"?: number,"recipe_id"?: string | null,"recipe_title"?: string,"servings"?: number,"source"?: string | null,"user_id"?: string | null,"weekday"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "meal_plan_recipe_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "meal_plan_recipe_meal_plan_fkey"
      columns: ["meal_plan_id","household_id"]
isOneToOne: false
      referencedRelation: "meal_plan"
      referencedColumns: ["id","household_id"]
    },{
      foreignKeyName: "meal_plan_recipe_recipe_fkey"
      columns: ["recipe_id","household_id"]
isOneToOne: false
      referencedRelation: "recipe"
      referencedColumns: ["id","household_id"]
    }
                  ]
                },"occasion": {
                  Row: {
                    "created_at": string,"day": string | null,"guests": number,"household_id": string,"id": string,"name": string,"status": string,"type": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"day"?: string | null,"guests"?: number,"household_id"?: string,"id"?: string,"name": string,"status"?: string,"type": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"day"?: string | null,"guests"?: number,"household_id"?: string,"id"?: string,"name"?: string,"status"?: string,"type"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "occasion_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"occasion_check": {
                  Row: {
                    "created_at": string,"household_id": string,"id": string,"line_key": string,"occasion_id": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"line_key": string,"occasion_id": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"line_key"?: string,"occasion_id"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "occasion_check_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "occasion_check_occasion_fkey"
      columns: ["occasion_id","household_id"]
isOneToOne: false
      referencedRelation: "occasion"
      referencedColumns: ["id","household_id"]
    }
                  ]
                },"occasion_dish": {
                  Row: {
                    "course": string,"created_at": string,"household_id": string,"id": string,"occasion_id": string,"per_guest": number,"position": number,"prep_days": number,"recipe_id": string | null,"title": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "course": string,"created_at"?: string,"household_id"?: string,"id"?: string,"occasion_id": string,"per_guest"?: number,"position"?: number,"prep_days"?: number,"recipe_id"?: string | null,"title": string,"user_id"?: string | null
                  }
                  Update: {
                    "course"?: string,"created_at"?: string,"household_id"?: string,"id"?: string,"occasion_id"?: string,"per_guest"?: number,"position"?: number,"prep_days"?: number,"recipe_id"?: string | null,"title"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "occasion_dish_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "occasion_dish_occasion_fkey"
      columns: ["occasion_id","household_id"]
isOneToOne: false
      referencedRelation: "occasion"
      referencedColumns: ["id","household_id"]
    },{
      foreignKeyName: "occasion_dish_recipe_fkey"
      columns: ["recipe_id","household_id"]
isOneToOne: false
      referencedRelation: "recipe"
      referencedColumns: ["id","household_id"]
    }
                  ]
                },"offer_idea_set": {
                  Row: {
                    "claimed_at": string,"created_at": string,"error_code": string | null,"household_id": string,"id": string,"ideas": NonNullable<Json>,"intro": string,"status": string,"updated_at": string,"user_id": string | null,"week_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "claimed_at"?: string,"created_at"?: string,"error_code"?: string | null,"household_id"?: string,"id"?: string,"ideas"?: NonNullable<Json>,"intro"?: string,"status"?: string,"updated_at"?: string,"user_id"?: string | null,"week_start": string
                  }
                  Update: {
                    "claimed_at"?: string,"created_at"?: string,"error_code"?: string | null,"household_id"?: string,"id"?: string,"ideas"?: NonNullable<Json>,"intro"?: string,"status"?: string,"updated_at"?: string,"user_id"?: string | null,"week_start"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "offer_idea_set_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"pantry_addition": {
                  Row: {
                    "created_at": string,"household_id": string,"id": string,"key": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"key": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"key"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pantry_addition_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"pantry_item": {
                  Row: {
                    "amount": number | null,"created_at": string,"household_id": string,"id": string,"ingredient_id": string,"label": string | null,"location": string,"photo_id": string | null,"photo_number": number | null,"site_id": string,"unit": string | null,"updated_at": string | null,"updated_by": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount"?: number | null,"created_at"?: string,"household_id"?: string,"id"?: string,"ingredient_id": string,"label"?: string | null,"location": string,"photo_id"?: string | null,"photo_number"?: number | null,"site_id"?: string,"unit"?: string | null,"updated_at"?: string | null,"updated_by"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "amount"?: number | null,"created_at"?: string,"household_id"?: string,"id"?: string,"ingredient_id"?: string,"label"?: string | null,"location"?: string,"photo_id"?: string | null,"photo_number"?: number | null,"site_id"?: string,"unit"?: string | null,"updated_at"?: string | null,"updated_by"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pantry_item_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pantry_item_ingredient_fkey"
      columns: ["ingredient_id","household_id"]
isOneToOne: false
      referencedRelation: "ingredient"
      referencedColumns: ["id","household_id"]
    },{
      foreignKeyName: "pantry_item_photo_id_fkey"
      columns: ["photo_id"]
isOneToOne: false
      referencedRelation: "pantry_photo"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pantry_item_site_fkey"
      columns: ["site_id","household_id"]
isOneToOne: false
      referencedRelation: "pantry_site"
      referencedColumns: ["id","household_id"]
    }
                  ]
                },"pantry_photo": {
                  Row: {
                    "confirmed_numbers": (number)[] | null,"created_at": string,"height": number,"household_id": string,"id": string,"location": string,"media_type": string,"object_path": string,"points": Json | null,"reading": NonNullable<Json>,"site_id": string,"taken_at": string,"user_id": string | null,"width": number
                  }
                  ComputedFields: never
                  Insert: {
                    "confirmed_numbers"?: (number)[] | null,"created_at"?: string,"height": number,"household_id"?: string,"id": string,"location": string,"media_type": string,"object_path": string,"points"?: Json | null,"reading": NonNullable<Json>,"site_id": string,"taken_at": string,"user_id"?: string | null,"width": number
                  }
                  Update: {
                    "confirmed_numbers"?: (number)[] | null,"created_at"?: string,"height"?: number,"household_id"?: string,"id"?: string,"location"?: string,"media_type"?: string,"object_path"?: string,"points"?: Json | null,"reading"?: NonNullable<Json>,"site_id"?: string,"taken_at"?: string,"user_id"?: string | null,"width"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "pantry_photo_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pantry_photo_site_fkey"
      columns: ["site_id","household_id"]
isOneToOne: false
      referencedRelation: "pantry_site"
      referencedColumns: ["id","household_id"]
    }
                  ]
                },"pantry_removal": {
                  Row: {
                    "created_at": string,"household_id": string,"id": string,"removed_rows": NonNullable<Json>,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"household_id"?: string,"id": string,"removed_rows": NonNullable<Json>,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"removed_rows"?: NonNullable<Json>,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pantry_removal_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"pantry_site": {
                  Row: {
                    "created_at": string,"household_id": string,"id": string,"is_selected": boolean,"name": string,"normalized_name": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"is_selected"?: boolean,"name": string,"normalized_name": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"is_selected"?: boolean,"name"?: string,"normalized_name"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pantry_site_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"product_choice": {
                  Row: {
                    "created_at": string,"household_id": string,"id": string,"ingredient_id": string,"package_size": string | null,"product_name": string,"store_id": string,"updated_at": string,"url": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"ingredient_id": string,"package_size"?: string | null,"product_name": string,"store_id": string,"updated_at"?: string,"url"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"ingredient_id"?: string,"package_size"?: string | null,"product_name"?: string,"store_id"?: string,"updated_at"?: string,"url"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_choice_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_choice_ingredient_fkey"
      columns: ["ingredient_id","household_id"]
isOneToOne: false
      referencedRelation: "ingredient"
      referencedColumns: ["id","household_id"]
    },{
      foreignKeyName: "product_choice_store_fkey"
      columns: ["store_id","household_id"]
isOneToOne: false
      referencedRelation: "store"
      referencedColumns: ["id","household_id"]
    }
                  ]
                },"push_event": {
                  Row: {
                    "actor_id": string | null,"created_at": string,"household_id": string,"kind": string,"note_text": string | null,"seq": number
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"created_at"?: string,"household_id": string,"kind": string,"note_text"?: string | null,"seq"?: never
                  }
                  Update: {
                    "actor_id"?: string | null,"created_at"?: string,"household_id"?: string,"kind"?: string,"note_text"?: string | null,"seq"?: never
                  }
                  Relationships: [
                    
                  ]
                },"push_preference": {
                  Row: {
                    "atsnart": boolean,"created_at": string,"forrad": boolean,"id": string,"lappar": boolean,"lista": boolean,"matsedel": boolean,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "atsnart"?: boolean,"created_at"?: string,"forrad"?: boolean,"id"?: string,"lappar"?: boolean,"lista"?: boolean,"matsedel"?: boolean,"user_id"?: string
                  }
                  Update: {
                    "atsnart"?: boolean,"created_at"?: string,"forrad"?: boolean,"id"?: string,"lappar"?: boolean,"lista"?: boolean,"matsedel"?: boolean,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"push_subscription": {
                  Row: {
                    "auth": string,"created_at": string,"endpoint": string,"id": string,"p256dh": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"endpoint": string,"id"?: string,"p256dh": string,"user_id"?: string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"endpoint"?: string,"id"?: string,"p256dh"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"recipe": {
                  Row: {
                    "created_at": string,"household_id": string,"id": string,"image_path": string | null,"image_url": string | null,"is_favorite": boolean,"is_shared": boolean,"offer_names": (string)[],"original_servings": number,"shared_at": string | null,"shared_from_name": string | null,"shared_from_recipe_id": string | null,"source_kind": string,"source_url": string | null,"starter_fingerprint": string | null,"starter_item_id": string | null,"title": string,"total_minutes": number | null,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"image_path"?: string | null,"image_url"?: string | null,"is_favorite"?: boolean,"is_shared"?: boolean,"offer_names"?: (string)[],"original_servings": number,"shared_at"?: string | null,"shared_from_name"?: string | null,"shared_from_recipe_id"?: string | null,"source_kind": string,"source_url"?: string | null,"starter_fingerprint"?: string | null,"starter_item_id"?: string | null,"title": string,"total_minutes"?: number | null,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"image_path"?: string | null,"image_url"?: string | null,"is_favorite"?: boolean,"is_shared"?: boolean,"offer_names"?: (string)[],"original_servings"?: number,"shared_at"?: string | null,"shared_from_name"?: string | null,"shared_from_recipe_id"?: string | null,"source_kind"?: string,"source_url"?: string | null,"starter_fingerprint"?: string | null,"starter_item_id"?: string | null,"title"?: string,"total_minutes"?: number | null,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipe_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"recipe_ingredient": {
                  Row: {
                    "amount": number | null,"created_at": string,"household_id": string,"id": string,"ingredient_id": string | null,"is_staple_marked": boolean,"is_struck": boolean,"is_vague": boolean,"original_text": string,"position": number,"recipe_id": string,"replaced_from_ingredient_id": string | null,"replaced_from_text": string | null,"section": string | null,"step_id": string | null,"unit": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount"?: number | null,"created_at"?: string,"household_id"?: string,"id"?: string,"ingredient_id"?: string | null,"is_staple_marked"?: boolean,"is_struck"?: boolean,"is_vague": boolean,"original_text": string,"position": number,"recipe_id": string,"replaced_from_ingredient_id"?: string | null,"replaced_from_text"?: string | null,"section"?: string | null,"step_id"?: string | null,"unit"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "amount"?: number | null,"created_at"?: string,"household_id"?: string,"id"?: string,"ingredient_id"?: string | null,"is_staple_marked"?: boolean,"is_struck"?: boolean,"is_vague"?: boolean,"original_text"?: string,"position"?: number,"recipe_id"?: string,"replaced_from_ingredient_id"?: string | null,"replaced_from_text"?: string | null,"section"?: string | null,"step_id"?: string | null,"unit"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipe_ingredient_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recipe_ingredient_ingredient_fkey"
      columns: ["ingredient_id","household_id"]
isOneToOne: false
      referencedRelation: "ingredient"
      referencedColumns: ["id","household_id"]
    },{
      foreignKeyName: "recipe_ingredient_recipe_fkey"
      columns: ["recipe_id","household_id"]
isOneToOne: false
      referencedRelation: "recipe"
      referencedColumns: ["id","household_id"]
    },{
      foreignKeyName: "recipe_ingredient_step_fkey"
      columns: ["step_id","recipe_id","household_id"]
isOneToOne: false
      referencedRelation: "recipe_step"
      referencedColumns: ["id","recipe_id","household_id"]
    }
                  ]
                },"recipe_site": {
                  Row: {
                    "created_at": string,"domain": string,"household_id": string,"id": string,"is_active": boolean,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"domain": string,"household_id"?: string,"id"?: string,"is_active"?: boolean,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"domain"?: string,"household_id"?: string,"id"?: string,"is_active"?: boolean,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipe_site_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"recipe_step": {
                  Row: {
                    "created_at": string,"household_id": string,"id": string,"position": number,"recipe_id": string,"text": string,"title": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"position": number,"recipe_id": string,"text": string,"title"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"position"?: number,"recipe_id"?: string,"text"?: string,"title"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipe_step_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recipe_step_recipe_fkey"
      columns: ["recipe_id","household_id"]
isOneToOne: false
      referencedRelation: "recipe"
      referencedColumns: ["id","household_id"]
    }
                  ]
                },"shopping_check": {
                  Row: {
                    "created_at": string,"household_id": string,"id": string,"line_key": string,"meal_plan_id": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"line_key": string,"meal_plan_id"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"line_key"?: string,"meal_plan_id"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "shopping_check_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "shopping_check_meal_plan_fkey"
      columns: ["meal_plan_id","household_id"]
isOneToOne: false
      referencedRelation: "meal_plan"
      referencedColumns: ["id","household_id"]
    }
                  ]
                },"shopping_custom_item": {
                  Row: {
                    "amount": number | null,"created_at": string,"household_id": string,"id": string,"ingredient_id": string | null,"label": string,"meal_plan_id": string | null,"unit": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount"?: number | null,"created_at"?: string,"household_id"?: string,"id"?: string,"ingredient_id"?: string | null,"label": string,"meal_plan_id"?: string | null,"unit"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "amount"?: number | null,"created_at"?: string,"household_id"?: string,"id"?: string,"ingredient_id"?: string | null,"label"?: string,"meal_plan_id"?: string | null,"unit"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "shopping_custom_item_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "shopping_custom_item_ingredient_fkey"
      columns: ["ingredient_id","household_id"]
isOneToOne: false
      referencedRelation: "ingredient"
      referencedColumns: ["id","household_id"]
    },{
      foreignKeyName: "shopping_custom_item_meal_plan_fkey"
      columns: ["meal_plan_id","household_id"]
isOneToOne: false
      referencedRelation: "meal_plan"
      referencedColumns: ["id","household_id"]
    }
                  ]
                },"shopping_flag": {
                  Row: {
                    "created_at": string,"household_id": string,"id": string,"line_key": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"line_key": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"line_key"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "shopping_flag_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"shopping_line_override": {
                  Row: {
                    "amount": number | null,"base_amount": number | null,"created_at": string,"hidden": boolean,"household_id": string,"id": string,"line_key": string,"meal_plan_id": string,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount"?: number | null,"base_amount"?: number | null,"created_at"?: string,"hidden"?: boolean,"household_id"?: string,"id"?: string,"line_key": string,"meal_plan_id": string,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "amount"?: number | null,"base_amount"?: number | null,"created_at"?: string,"hidden"?: boolean,"household_id"?: string,"id"?: string,"line_key"?: string,"meal_plan_id"?: string,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "shopping_line_override_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "shopping_line_override_meal_plan_fkey"
      columns: ["meal_plan_id","household_id"]
isOneToOne: false
      referencedRelation: "meal_plan"
      referencedColumns: ["id","household_id"]
    }
                  ]
                },"starter_pack_item": {
                  Row: {
                    "created_at": string,"id": string,"note": string | null,"position": number,"recipe_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"note"?: string | null,"position"?: number,"recipe_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"note"?: string | null,"position"?: number,"recipe_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "starter_pack_item_recipe_id_fkey"
      columns: ["recipe_id"]
isOneToOne: true
      referencedRelation: "recipe"
      referencedColumns: ["id"]
    }
                  ]
                },"store": {
                  Row: {
                    "address": string | null,"chain": string,"created_at": string,"external_store_id": string | null,"household_id": string,"id": string,"is_selected": boolean,"name": string,"offers_attempted_at": string | null,"offers_url": string | null,"url": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"chain": string,"created_at"?: string,"external_store_id"?: string | null,"household_id"?: string,"id"?: string,"is_selected"?: boolean,"name": string,"offers_attempted_at"?: string | null,"offers_url"?: string | null,"url"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"chain"?: string,"created_at"?: string,"external_store_id"?: string | null,"household_id"?: string,"id"?: string,"is_selected"?: boolean,"name"?: string,"offers_attempted_at"?: string | null,"offers_url"?: string | null,"url"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "store_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"store_offer": {
                  Row: {
                    "ai_matched_at": string | null,"created_at": string,"household_id": string,"id": string,"ingredient_id": string | null,"label": string,"label_key": string | null,"member_only": boolean,"name": string,"note": string | null,"price": string | null,"regular_price": number | null,"saving_percent": number | null,"section": string,"source": string,"store_id": string,"user_id": string | null,"valid_to": string | null,"week_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_matched_at"?: string | null,"created_at"?: string,"household_id"?: string,"id"?: string,"ingredient_id"?: string | null,"label": string,"label_key"?: never,"member_only"?: boolean,"name": string,"note"?: string | null,"price"?: string | null,"regular_price"?: number | null,"saving_percent"?: number | null,"section": string,"source": string,"store_id": string,"user_id"?: string | null,"valid_to"?: string | null,"week_start": string
                  }
                  Update: {
                    "ai_matched_at"?: string | null,"created_at"?: string,"household_id"?: string,"id"?: string,"ingredient_id"?: string | null,"label"?: string,"label_key"?: never,"member_only"?: boolean,"name"?: string,"note"?: string | null,"price"?: string | null,"regular_price"?: number | null,"saving_percent"?: number | null,"section"?: string,"source"?: string,"store_id"?: string,"user_id"?: string | null,"valid_to"?: string | null,"week_start"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "store_offer_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "store_offer_ingredient_fkey"
      columns: ["ingredient_id","household_id"]
isOneToOne: false
      referencedRelation: "ingredient"
      referencedColumns: ["id","household_id"]
    },{
      foreignKeyName: "store_offer_store_fkey"
      columns: ["store_id","household_id"]
isOneToOne: false
      referencedRelation: "store"
      referencedColumns: ["id","household_id"]
    }
                  ]
                },"thing_change": {
                  Row: {
                    "cleared": number | null,"created_at": string,"delta": number | null,"household_id": string,"id": string,"item_id": string,"kind": string,"member_id": string | null,"quantity_after": number,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cleared"?: number | null,"created_at"?: string,"delta"?: number | null,"household_id"?: string,"id"?: string,"item_id": string,"kind": string,"member_id"?: string | null,"quantity_after": number,"user_id"?: string | null
                  }
                  Update: {
                    "cleared"?: number | null,"created_at"?: string,"delta"?: number | null,"household_id"?: string,"id"?: string,"item_id"?: string,"kind"?: string,"member_id"?: string | null,"quantity_after"?: number,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "thing_change_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "thing_change_item_fkey"
      columns: ["item_id","household_id"]
isOneToOne: false
      referencedRelation: "thing_item"
      referencedColumns: ["id","household_id"]
    }
                  ]
                },"thing_item": {
                  Row: {
                    "box_height": number | null,"box_left": number | null,"box_missed": boolean,"box_top": number | null,"box_width": number | null,"category": string,"confidence": string,"created_at": string,"household_id": string,"id": string,"name": string,"photo_id": string | null,"place_id": string,"position": number,"quantity": number | null,"same_as": string | null,"source": string,"updated_at": string | null,"updated_by": string | null,"user_id": string | null,"where_hint": string | null,"worth_confidence": string | null,"worth_detail": string | null,"worth_set_by_user": boolean | null,"worth_why": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "box_height"?: number | null,"box_left"?: number | null,"box_missed"?: boolean,"box_top"?: number | null,"box_width"?: number | null,"category": string,"confidence": string,"created_at"?: string,"household_id"?: string,"id"?: string,"name": string,"photo_id"?: string | null,"place_id": string,"position"?: number,"quantity"?: number | null,"same_as"?: string | null,"source"?: string,"updated_at"?: string | null,"updated_by"?: string | null,"user_id"?: string | null,"where_hint"?: string | null,"worth_confidence"?: string | null,"worth_detail"?: string | null,"worth_set_by_user"?: boolean | null,"worth_why"?: string | null
                  }
                  Update: {
                    "box_height"?: number | null,"box_left"?: number | null,"box_missed"?: boolean,"box_top"?: number | null,"box_width"?: number | null,"category"?: string,"confidence"?: string,"created_at"?: string,"household_id"?: string,"id"?: string,"name"?: string,"photo_id"?: string | null,"place_id"?: string,"position"?: number,"quantity"?: number | null,"same_as"?: string | null,"source"?: string,"updated_at"?: string | null,"updated_by"?: string | null,"user_id"?: string | null,"where_hint"?: string | null,"worth_confidence"?: string | null,"worth_detail"?: string | null,"worth_set_by_user"?: boolean | null,"worth_why"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "thing_item_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "thing_item_photo_fkey"
      columns: ["photo_id","household_id"]
isOneToOne: false
      referencedRelation: "thing_photo"
      referencedColumns: ["id","household_id"]
    },{
      foreignKeyName: "thing_item_place_fkey"
      columns: ["place_id","household_id"]
isOneToOne: false
      referencedRelation: "thing_place"
      referencedColumns: ["id","household_id"]
    },{
      foreignKeyName: "thing_item_same_as_fkey"
      columns: ["same_as","household_id"]
isOneToOne: false
      referencedRelation: "thing_item"
      referencedColumns: ["id","household_id"]
    }
                  ]
                },"thing_photo": {
                  Row: {
                    "ai_title": string | null,"created_at": string,"error_code": string | null,"height": number,"household_id": string,"id": string,"media_type": string,"object_path": string,"place_id": string,"replaces_photo_id": string | null,"status": string,"summary": string | null,"taken_at": string,"unseen_count": number,"unseen_note": string | null,"user_id": string | null,"user_title": string | null,"width": number
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_title"?: string | null,"created_at"?: string,"error_code"?: string | null,"height": number,"household_id"?: string,"id": string,"media_type": string,"object_path": string,"place_id": string,"replaces_photo_id"?: string | null,"status"?: string,"summary"?: string | null,"taken_at": string,"unseen_count"?: number,"unseen_note"?: string | null,"user_id"?: string | null,"user_title"?: string | null,"width": number
                  }
                  Update: {
                    "ai_title"?: string | null,"created_at"?: string,"error_code"?: string | null,"height"?: number,"household_id"?: string,"id"?: string,"media_type"?: string,"object_path"?: string,"place_id"?: string,"replaces_photo_id"?: string | null,"status"?: string,"summary"?: string | null,"taken_at"?: string,"unseen_count"?: number,"unseen_note"?: string | null,"user_id"?: string | null,"user_title"?: string | null,"width"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "thing_photo_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "thing_photo_place_fkey"
      columns: ["place_id","household_id"]
isOneToOne: false
      referencedRelation: "thing_place"
      referencedColumns: ["id","household_id"]
    },{
      foreignKeyName: "thing_photo_replaces_fkey"
      columns: ["replaces_photo_id","household_id"]
isOneToOne: false
      referencedRelation: "thing_photo"
      referencedColumns: ["id","household_id"]
    }
                  ]
                },"thing_place": {
                  Row: {
                    "created_at": string,"household_id": string,"id": string,"kind": string,"part": string | null,"part_key": string,"room": string,"room_key": string,"site_id": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"kind"?: string,"part"?: string | null,"part_key"?: string,"room": string,"room_key": string,"site_id": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"kind"?: string,"part"?: string | null,"part_key"?: string,"room"?: string,"room_key"?: string,"site_id"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "thing_place_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "thing_place_site_fkey"
      columns: ["site_id","household_id"]
isOneToOne: false
      referencedRelation: "pantry_site"
      referencedColumns: ["id","household_id"]
    }
                  ]
                },"week_agent_proposals": {
                  Row: {
                    "created_at": string,"household_id": string,"id": string,"model": string | null,"proposal": NonNullable<Json>,"status": string,"updated_at": string,"user_id": string | null,"week_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"model"?: string | null,"proposal": NonNullable<Json>,"status"?: string,"updated_at"?: string,"user_id"?: string | null,"week_start": string
                  }
                  Update: {
                    "created_at"?: string,"household_id"?: string,"id"?: string,"model"?: string | null,"proposal"?: NonNullable<Json>,"status"?: string,"updated_at"?: string,"user_id"?: string | null,"week_start"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "week_agent_proposals_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "household"
      referencedColumns: ["id"]
    }
                  ]
                },"welcome_tour": {
                  Row: {
                    "created_at": string,"id": string,"tour_seen_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"tour_seen_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"tour_seen_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_household_invite":
{ Args: { "code": string }; Returns: {
              "household_id": string,"household_name": string
            }[]
                           },
"add_card_things":
{ Args: { "photo": string,"things": Json }; Returns: number
                           },
"add_items_by_api_key":
{ Args: { "hash": string,"labels": (string)[] }; Returns: (string)[]
                           },
"add_shopping_custom_item":
{ Args: { "item": Json }; Returns: {
              "amount": number | null,
"created_at": string,
"household_id": string,
"id": string,
"ingredient_id": string | null,
"label": string,
"meal_plan_id": string | null,
"unit": string | null,
"user_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "shopping_custom_item"
        isOneToOne: true
        isSetofReturn: false
      } },
"add_to_current_plan":
{ Args: { "dish_id": string,"dish_recipe_id": string,"dish_recipe_title": string,"dish_servings": number,"dish_weekday"?: number,"plan_name": string }; Returns: {
              "cooked_at": string | null,
"cooked_deductions": Json | null,
"created_at": string,
"household_id": string,
"id": string,
"meal_plan_id": string,
"position": number,
"recipe_id": string | null,
"recipe_title": string,
"servings": number,
"source": string | null,
"user_id": string | null,
"weekday": number | null
            }
                          SetofOptions: {
        from: "*"
        to: "meal_plan_recipe"
        isOneToOne: true
        isSetofReturn: false
      } },
"add_to_pantry":
{ Args: { "items": Json,"site"?: string }; Returns: number
                           },
"add_to_plan":
{ Args: { "dish_id": string,"dish_recipe_id": string,"dish_recipe_title": string,"dish_servings": number,"dish_weekday"?: number,"plan_name": string,"week_start": string }; Returns: {
              "cooked_at": string | null,
"cooked_deductions": Json | null,
"created_at": string,
"household_id": string,
"id": string,
"meal_plan_id": string,
"position": number,
"recipe_id": string | null,
"recipe_title": string,
"servings": number,
"source": string | null,
"user_id": string | null,
"weekday": number | null
            }
                          SetofOptions: {
        from: "*"
        to: "meal_plan_recipe"
        isOneToOne: true
        isSetofReturn: false
      } },
"ai_cap_exempt":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"ai_cap_households":
{ Args: Record<PropertyKey, never>; Returns: {
              "cap_sek": number,"day_input_tokens": number,"day_output_tokens": number,"exempt": boolean,"household_id": string,"members": string,"model": string,"month_input_tokens": number,"month_output_tokens": number,"name": string
            }[]
                           },
"ai_cap_status":
{ Args: Record<PropertyKey, never>; Returns: {
              "cap_sek": number,"exempt": boolean,"input_tokens": number,"model": string,"output_tokens": number
            }[]
                           },
"ai_day_start":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"ai_household_exempt":
{ Args: { "hid": string }; Returns: boolean
                           },
"ai_job_expire":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"ai_job_lock":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"ai_month_start":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"ai_usage_check_rows":
{ Args: { "min_rows": number,"usage": Json }; Returns: undefined
                           },
"ai_usage_month":
{ Args: { "from_at": string,"to_at": string }; Returns: {
              "calls": number,"input_tokens": number,"model": string,"output_tokens": number
            }[]
                           },
"ai_usage_reserve":
{ Args: { "usage": Json }; Returns: Json
                           },
"ai_usage_settle":
{ Args: { "reservation": string,"usage": Json }; Returns: boolean
                           },
"app_invite_open":
{ Args: { "code": string,"who": string }; Returns: string
                           },
"app_invite_preview":
{ Args: { "code": string }; Returns: Json
                           },
"app_invited_access":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"app_invites":
{ Args: Record<PropertyKey, never>; Returns: {
              "accepted": boolean,"active_days_30": number,"ai_calls_30": number,"created_at": string,"email": string,"expires_at": string,"id": string,"last_active_at": string,"meal_plans": number,"pantry_items": number,"recipes": number,"shopping_items": number,"things": number
            }[]
                           },
"apply_pantry_inventory":
{ Args: { "items": Json,"operation_id"?: string,"place": string,"remove_ids": (string)[],"replace_ids": (string)[],"site"?: string }; Returns: Json
                           },
"cancel_ai_job":
{ Args: { "job_id": string }; Returns: boolean
                           },
"catalog_display_name":
{ Args: { "name_text": string }; Returns: string
                           },
"change_thing_quantity":
{ Args: { "delta": number,"item": string }; Returns: {
              "change_id": string,"quantity_now": number
            }[]
                           },
"claim_ai_job":
{ Args: { "job_id": string,"run_deadline": string }; Returns: Json
                           },
"claim_app_invite":
{ Args: { "code": string }; Returns: boolean
                           },
"claim_eat_soon_devices":
{ Args: Record<PropertyKey, never>; Returns: {
              "auth": string,"endpoint": string,"p256dh": string,"user_id": string
            }[]
                           },
"claim_push_batches":
{ Args: { "max_wait"?: string,"quiet"?: string }; Returns: {
              "actor_name": string,"auth": string,"endpoint": string,"kind": string,"n": number,"note_text": string,"p256dh": string,"user_id": string
            }[]
                           },
"clear_ai_setting":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"clear_other_store_offers":
{ Args: { "keep": (string)[] }; Returns: number
                           },
"clear_put_in_pantry":
{ Args: { "check_ids": (string)[],"custom_item_ids": (string)[],"override_keys": (string)[],"plan_id": string }; Returns: number
                           },
"clear_things":
{ Args: { "in_room"?: string,"site": string }; Returns: Json
                           },
"commit_ingredients":
{ Args: { "new_ingredients": Json,"synonyms": Json }; Returns: {
              "id": string,"normalized_name": string
            }[]
                           },
"copy_meal_plan":
{ Args: { "source_plan": string,"target_week": string }; Returns: number
                           },
"create_app_invite":
{ Args: { "invite_email": string }; Returns: {
              "code": string,"expires_at": string,"id": string
            }[]
                           },
"create_household_invite":
{ Args: Record<PropertyKey, never>; Returns: {
              "code": string,"expires_at": string,"id": string
            }[]
                           },
"delete_expired_pantry_photos":
{ Args: { "photo_ids": (string)[],"taken_before": string }; Returns: string[]
                           },
"delete_meal_plan":
{ Args: { "plan_id": string }; Returns: boolean
                           },
"delete_pantry_site":
{ Args: { "site_id": string }; Returns: boolean
                           },
"delete_untouched_starter_copies":
{ Args: { "recipe_ids": (string)[] }; Returns: {
              "id": string,"image_path": string
            }[]
                           },
"detach_recipe_from_current_plan":
{ Args: { "detached_recipe_id": string }; Returns: number
                           },
"dismiss_ai_job":
{ Args: { "job_id": string }; Returns: undefined
                           },
"drop_push_subscriptions":
{ Args: { "endpoints": (string)[] }; Returns: number
                           },
"empty_pantry_place":
{ Args: { "operation_id": string,"place": string,"site"?: string }; Returns: Json
                           },
"enqueue_ai_job":
{ Args: { "job_client_key": string,"job_context": Json,"job_kind": string,"queue_deadline": string }; Returns: Json
                           },
"ensure_pantry_defaults":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"ensure_user_defaults":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"finish_ai_job":
{ Args: { "job_error_code"?: string,"job_id": string,"job_result"?: Json,"job_status": string }; Returns: boolean
                           },
"food_tags_valid":
{ Args: { "tags": (string)[] }; Returns: boolean
                           },
"food_tastes_valid":
{ Args: { "tastes": Json }; Returns: boolean
                           },
"get_shared_recipe":
{ Args: { "shared_recipe_id": string }; Returns: Json
                           },
"get_starter_recipe":
{ Args: { "item": string }; Returns: Json
                           },
"hide_shopping_line":
{ Args: { "line_key": string,"plan_id": string }; Returns: Json
                           },
"household_code_limit":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"household_code_locked":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"household_default_name":
{ Args: { "display_name": string }; Returns: string
                           },
"household_display_name":
{ Args: { "email": string }; Returns: string
                           },
"household_has_data":
{ Args: { "hid": string }; Returns: boolean
                           },
"household_invite_hash":
{ Args: { "code": string }; Returns: string
                           },
"household_invite_preview":
{ Args: { "code": string }; Returns: Json
                           },
"household_invites":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"created_by_name": string,"expires_at": string,"id": string
            }[]
                           },
"household_member_out":
{ Args: { "who": string }; Returns: Record<string, unknown>
                           },
"household_members":
{ Args: Record<PropertyKey, never>; Returns: {
              "color": string,"display_name": string,"email": string,"is_me": boolean,"joined_at": string,"named": boolean,"role": string,"user_id": string
            }[]
                           },
"household_new_for":
{ Args: { "named": string,"shown": string,"who": string }; Returns: string
                           },
"household_next_color":
{ Args: { "hid": string }; Returns: string
                           },
"household_note_daily_limit":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"household_open_invite":
{ Args: { "code": string }; Returns: string
                           },
"household_shared_name":
{ Args: { "household_name": string,"is_default": boolean }; Returns: string
                           },
"household_signup_hook":
{ Args: { "event": Json }; Returns: Json
                           },
"household_signup_limit":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"household_staple_defaults":
{ Args: Record<PropertyKey, never>; Returns: {
              "max_amount": number,"max_unit": string,"name": string,"normalized_name": string
            }[]
                           },
"household_staple_seed":
{ Args: { "hid": string }; Returns: undefined
                           },
"ingredient_keeps_days":
{ Args: { "normalized_name": string }; Returns: number
                           },
"is_app_owner":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_household_member":
{ Args: { "hid": string }; Returns: boolean
                           },
"leave_household":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"link_pantry_items_photo":
{ Args: { "links": Json,"photo": string }; Returns: number
                           },
"list_shared_recipes":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"household_name": string,"id": string,"image_url": string,"line_texts": (string)[],"original_servings": number,"saved_copy_id": string,"shared_at": string,"title": string,"total_minutes": number
            }[]
                           },
"make_household_owner":
{ Args: { "member": string }; Returns: undefined
                           },
"mark_ai_job_seen":
{ Args: { "job_id": string }; Returns: undefined
                           },
"mark_dish_cooked":
{ Args: { "deductions": Json,"dish": string,"site": string }; Returns: Json
                           },
"meal_plan_close_past":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"meal_plan_lock":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"meal_plan_week_start":
{ Args: { "at"?: string }; Returns: string
                           },
"merge_thing_items":
{ Args: { "pairs": Json,"photo": string }; Returns: number
                           },
"my_household_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"pantry_added_time":
{ Args: { "value": string }; Returns: string
                           },
"pantry_lock":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"pantry_owner_lock":
{ Args: { "owner": string }; Returns: undefined
                           },
"pantry_photo_orphans":
{ Args: { "min_age": string }; Returns: string[]
                           },
"pantry_photo_points_valid":
{ Args: { "points": Json,"reading": Json }; Returns: boolean
                           },
"pantry_photo_reading_valid":
{ Args: { "reading": Json }; Returns: boolean
                           },
"pantry_place_has_item":
{ Args: { "ingredient": string,"item_unit": string,"place": string,"site"?: string }; Returns: boolean
                           },
"pantry_selected_site":
{ Args: { "owner"?: string }; Returns: string
                           },
"pantry_session_site":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"pantry_site_item_counts":
{ Args: Record<PropertyKey, never>; Returns: {
              "item_count": number,"site_id": string
            }[]
                           },
"pantry_target_site":
{ Args: { "site": string }; Returns: string
                           },
"photo_file_in_my_household":
{ Args: { "bucket": string,"object_name": string }; Returns: boolean
                           },
"photo_folder_in_my_household":
{ Args: { "bucket": string,"object_name": string }; Returns: boolean
                           },
"photo_household_cap":
{ Args: { "bucket": string }; Returns: number
                           },
"photo_household_count":
{ Args: { "bucket": string,"hid": string }; Returns: number
                           },
"photo_room_in_my_household":
{ Args: { "bucket": string }; Returns: boolean
                           },
"put_thing_changes":
{ Args: { "changes": Json,"item": string }; Returns: undefined
                           },
"recipe_image_count":
{ Args: { "hid": string }; Returns: number
                           },
"recipe_image_folder_in_my_household":
{ Args: { "object_name": string }; Returns: boolean
                           },
"recipe_image_household_cap":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"recipe_image_in_starter_pack":
{ Args: { "object_name": string }; Returns: boolean
                           },
"recipe_image_orphans":
{ Args: { "min_age": string }; Returns: string[]
                           },
"recipe_image_room_in_my_household":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"recipe_sharing":
{ Args: Record<PropertyKey, never>; Returns: {
              "name_is_default": boolean,"share_all": boolean,"shared_count": number
            }[]
                           },
"relink_thing_items":
{ Args: { "links": Json }; Returns: number
                           },
"remember_thing":
{ Args: { "place": string,"replaces"?: string,"thing_category": string,"thing_name": string }; Returns: string
                           },
"remove_app_invite":
{ Args: { "invite_id": string }; Returns: boolean
                           },
"remove_household_member":
{ Args: { "member": string }; Returns: undefined
                           },
"remove_shopping_custom_item":
{ Args: { "item_id": string }; Returns: {
              "amount": number | null,
"created_at": string,
"household_id": string,
"id": string,
"ingredient_id": string | null,
"label": string,
"meal_plan_id": string | null,
"unit": string | null,
"user_id": string | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "shopping_custom_item"
        isOneToOne: false
        isSetofReturn: true
      } },
"remove_thing_place":
{ Args: { "place": string }; Returns: Json
                           },
"rename_household":
{ Args: { "new_name": string }; Returns: string
                           },
"rename_thing_room":
{ Args: { "in_room": string,"new_key": string,"new_name": string,"site": string }; Returns: Json
                           },
"replace_box_things":
{ Args: { "box": string,"things": Json }; Returns: number
                           },
"replace_recipe_line":
{ Args: { "expected_updated_at": string,"new_ingredient": string,"new_text": string,"target_line": string,"target_recipe": string }; Returns: string
                           },
"reset_household_staples":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"restore_household_invite":
{ Args: { "invite_id": string }; Returns: boolean
                           },
"restore_pantry_item":
{ Args: { "item": Json,"site"?: string }; Returns: {
              "amount": number | null,
"created_at": string,
"household_id": string,
"id": string,
"ingredient_id": string,
"label": string | null,
"location": string,
"photo_id": string | null,
"photo_number": number | null,
"site_id": string,
"unit": string | null,
"updated_at": string | null,
"updated_by": string | null,
"user_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "pantry_item"
        isOneToOne: true
        isSetofReturn: false
      } },
"restore_pantry_removal":
{ Args: { "operation_id": string,"site"?: string }; Returns: Json
                           },
"restore_plan_recipe":
{ Args: { "dish": Json }; Returns: {
              "cooked_at": string | null,
"cooked_deductions": Json | null,
"created_at": string,
"household_id": string,
"id": string,
"meal_plan_id": string,
"position": number,
"recipe_id": string | null,
"recipe_title": string,
"servings": number,
"source": string | null,
"user_id": string | null,
"weekday": number | null
            }
                          SetofOptions: {
        from: "*"
        to: "meal_plan_recipe"
        isOneToOne: true
        isSetofReturn: false
      } },
"restore_shopping_line":
{ Args: { "hidden_updated_at"?: string,"line_key": string,"plan_id": string,"previous": Json }; Returns: undefined
                           },
"restore_thing_count":
{ Args: { "amount": number,"changes": Json,"item": string }; Returns: undefined
                           },
"revoke_household_invite":
{ Args: { "invite_id": string }; Returns: boolean
                           },
"save_pantry_photo":
{ Args: { "photo_height": number,"photo_id": string,"photo_path": string,"photo_points"?: Json,"photo_reading": Json,"photo_taken_at": string,"photo_type": string,"photo_width": number,"place": string,"site": string }; Returns: {
              "outcome": string,"previous_path": string
            }[]
                           },
"save_pantry_site":
{ Args: { "mode": string,"site_id": string,"site_name": string,"site_normalized_name": string }; Returns: {
              "created_at": string,
"household_id": string,
"id": string,
"is_selected": boolean,
"name": string,
"normalized_name": string,
"user_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "pantry_site"
        isOneToOne: true
        isSetofReturn: false
      } },
"save_product_choice":
{ Args: { "choice": Json,"expected_id": string,"expected_updated_at": string }; Returns: {
              "created_at": string,
"household_id": string,
"id": string,
"ingredient_id": string,
"package_size": string | null,
"product_name": string,
"store_id": string,
"updated_at": string,
"url": string | null,
"user_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "product_choice"
        isOneToOne: true
        isSetofReturn: false
      } },
"save_push_subscription":
{ Args: { "device_auth": string,"device_endpoint": string,"device_p256dh": string }; Returns: undefined
                           },
"save_recipe":
{ Args: { "lines": Json,"recipe": Json,"steps": Json }; Returns: string
                           },
"save_shared_recipe":
{ Args: { "ingredient_ids": (string)[],"shared_recipe_id": string }; Returns: string
                           } |
{ Args: { "expected_version": string,"ingredient_ids": (string)[],"shared_recipe_id": string }; Returns: string
                           },
"save_starter_recipe":
{ Args: { "expected_version": string,"ingredient_ids": (string)[],"item": string }; Returns: string
                           },
"save_store":
{ Args: { "make_selected": boolean,"mode": string,"store": Json }; Returns: {
              "address": string | null,
"chain": string,
"created_at": string,
"external_store_id": string | null,
"household_id": string,
"id": string,
"is_selected": boolean,
"name": string,
"offers_attempted_at": string | null,
"offers_url": string | null,
"url": string | null,
"user_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "store"
        isOneToOne: true
        isSetofReturn: false
      } },
"save_store_offers":
{ Args: { "items": Json,"replace_source"?: string,"store": string,"week": string }; Returns: number
                           },
"save_thing_card":
{ Args: { "hidden_count"?: number,"note"?: string,"photo": string,"things": Json }; Returns: (string)[]
                           },
"save_thing_reading":
{ Args: { "hidden_count"?: number,"note"?: string,"photo": string,"things": Json }; Returns: (string)[]
                           },
"search_things":
{ Args: { "max_hits"?: number,"terms": (string)[] }; Returns: {
              "category": string,"id": string,"kind": string,"name": string,"noted": boolean,"part": string,"photo_id": string,"place_id": string,"quantity": number,"room": string,"room_key": string,"score": number,"seen_on": number,"site_id": string,"site_name": string,"source": string,"taken_at": string,"where_hint": string
            }[]
                           },
"select_pantry_site":
{ Args: { "site_id": string }; Returns: {
              "created_at": string,
"household_id": string,
"id": string,
"is_selected": boolean,
"name": string,
"normalized_name": string,
"user_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "pantry_site"
        isOneToOne: true
        isSetofReturn: false
      } },
"select_store":
{ Args: { "store_id": string }; Returns: undefined
                           },
"set_ai_cap":
{ Args: { "new_cap": number }; Returns: number
                           },
"set_ai_job_result":
{ Args: { "job_id": string,"job_result": Json }; Returns: boolean
                           },
"set_ai_setting":
{ Args: { "new_effort": string,"new_model": string,"new_provider": string }; Returns: undefined
                           },
"set_current_meal_plan":
{ Args: { "new_plan_id": string,"plan_name": string,"source_id"?: string }; Returns: {
              "created_at": string,
"household_id": string,
"id": string,
"is_current": boolean,
"name": string,
"user_id": string | null,
"week_start": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "meal_plan"
        isOneToOne: true
        isSetofReturn: false
      } },
"set_my_display_name":
{ Args: { "new_name": string }; Returns: string
                           },
"set_pantry_items":
{ Args: { "items": Json,"replace_id"?: string,"site"?: string }; Returns: {
              "amount": number | null,
"created_at": string,
"household_id": string,
"id": string,
"ingredient_id": string,
"label": string | null,
"location": string,
"photo_id": string | null,
"photo_number": number | null,
"site_id": string,
"unit": string | null,
"updated_at": string | null,
"updated_by": string | null,
"user_id": string | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "pantry_item"
        isOneToOne: false
        isSetofReturn: true
      } },
"set_pantry_photo_points":
{ Args: { "photo_id": string,"photo_points": Json }; Returns: boolean
                           },
"set_recipe_line":
{ Args: { "expected_updated_at": string,"new_amount": number,"new_is_struck": boolean,"target_line": string,"target_recipe": string }; Returns: string
                           },
"set_recipe_share_all":
{ Args: { "share": boolean }; Returns: number
                           },
"set_shopping_check":
{ Args: { "checked": boolean,"line_key": string,"plan_id": string }; Returns: undefined
                           },
"set_shopping_line_amount":
{ Args: { "amount": number,"base_amount"?: number,"line_key": string,"plan_id": string }; Returns: undefined
                           },
"set_thing_quantity":
{ Args: { "amount": number,"item": string }; Returns: {
              "change_id": string,"quantity_now": number
            }[]
                           },
"shared_image_url":
{ Args: { "url": string }; Returns: string
                           },
"shared_recipe_savers":
{ Args: { "own_recipe_id": string }; Returns: string[]
                           },
"shared_recipe_version":
{ Args: { "recipe": string }; Returns: string
                           },
"show_shopping_line":
{ Args: { "line_key": string,"plan_id": string }; Returns: undefined
                           },
"starter_copies":
{ Args: Record<PropertyKey, never>; Returns: {
              "recipe_id": string,"untouched": boolean
            }[]
                           },
"starter_image_folder":
{ Args: { "item": string }; Returns: string
                           },
"starter_pack_add":
{ Args: { "pack_recipe": string }; Returns: string
                           },
"starter_pack_cap":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"starter_pack_items":
{ Args: Record<PropertyKey, never>; Returns: {
              "copies": number,"image_path": string,"image_url": string,"item_id": string,"note": string,"original_servings": number,"position": number,"recipe_id": string,"title": string,"total_minutes": number
            }[]
                           },
"starter_pack_list":
{ Args: Record<PropertyKey, never>; Returns: {
              "copy_id": string,"has_image": boolean,"image_url": string,"item_id": string,"line_texts": (string)[],"note": string,"original_servings": number,"title": string,"total_minutes": number
            }[]
                           },
"starter_pack_move":
{ Args: { "item": string,"step": number }; Returns: boolean
                           },
"starter_pack_remove":
{ Args: { "item": string }; Returns: boolean
                           },
"starter_pack_set_note":
{ Args: { "item": string,"item_note": string }; Returns: boolean
                           },
"starter_recipe_fingerprint":
{ Args: { "recipe": string }; Returns: string
                           },
"starter_recipe_household_cap":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"starter_recipe_room":
{ Args: Record<PropertyKey, never>; Returns: {
              "recipe_cap": number,"recipe_count": number
            }[]
                           },
"stop_sharing_recipes":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"stop_thing_count":
{ Args: { "item": string }; Returns: Json
                           },
"store_lock":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"thing_clear_counts":
{ Args: { "in_room"?: string,"site": string }; Returns: {
              "boxes": number,"cards": number,"things": number
            }[]
                           },
"thing_place_counts":
{ Args: { "in_room": string,"site": string }; Returns: {
              "cards": number,"place_id": string,"things": number
            }[]
                           },
"thing_room_categories":
{ Args: { "in_room": string,"site": string }; Returns: {
              "category": string,"things": number
            }[]
                           },
"thing_room_merge_moves":
{ Args: { "in_room": string,"new_key": string,"site": string }; Returns: {
              "from_path": string,"photo": string,"to_path": string
            }[]
                           },
"thing_room_stats":
{ Args: { "site": string }; Returns: {
              "cards": number,"latest": string,"reading": number,"room": string,"room_key": string,"things": number
            }[]
                           },
"thing_room_things":
{ Args: { "in_room": string,"site": string,"wanted": string }; Returns: {
              "category": string,"confidence": string,"id": string,"kind": string,"name": string,"noted": boolean,"noted_at": string,"part": string,"quantity": number,"seen_on": number,"where_hint": string
            }[]
                           },
"thing_room_written":
{ Args: { "in_room": string,"site": string }; Returns: {
              "part": string,"place_id": string,"things": number,"written_at": string
            }[]
                           },
"thing_unseen_by_room":
{ Args: Record<PropertyKey, never>; Returns: {
              "room": string,"room_key": string,"site_id": string,"unseen": number
            }[]
                           },
"undo_dish_cooked":
{ Args: { "dish": string }; Returns: undefined
                           },
"undo_thing_change":
{ Args: { "change": string }; Returns: number
                           },
"update_recipe":
{ Args: { "expected_updated_at": string,"id": string,"lines": Json,"recipe": Json,"steps": Json }; Returns: string
                           },
"update_shopping_custom_item":
{ Args: { "item": Json }; Returns: {
              "amount": number | null,
"created_at": string,
"household_id": string,
"id": string,
"ingredient_id": string | null,
"label": string,
"meal_plan_id": string | null,
"unit": string | null,
"user_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "shopping_custom_item"
        isOneToOne: true
        isSetofReturn: false
      } },
"week_agent_proposal_valid":
{ Args: { "p": Json }; Returns: boolean
                           },
"week_agent_settings_valid":
{ Args: { "s": Json }; Returns: boolean
                           }
          }
          Enums: {
            "household_note_mood": "happy"|"love"|"yum"|"cross"|"weary"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "household_note_mood": ["happy", "love", "yum", "cross", "weary"]
          }
        }
} as const
