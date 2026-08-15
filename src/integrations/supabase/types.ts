export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      admin_audit_logs: {
        Row: {
          action: string
          admin_email: string | null
          admin_id: string
          created_at: string
          details: Json | null
          entity: string | null
          entity_id: string | null
          id: string
          result: string
        }
        Insert: {
          action: string
          admin_email?: string | null
          admin_id: string
          created_at?: string
          details?: Json | null
          entity?: string | null
          entity_id?: string | null
          id?: string
          result?: string
        }
        Update: {
          action?: string
          admin_email?: string | null
          admin_id?: string
          created_at?: string
          details?: Json | null
          entity?: string | null
          entity_id?: string | null
          id?: string
          result?: string
        }
        Relationships: []
      }
      ai_conversations: {
        Row: {
          created_at: string
          id: string
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          title?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_messages: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          message: string
          role: string
          user_id: string
        }
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          message: string
          role: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          message?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_models: {
        Row: {
          accuracy: number | null
          created_at: string
          deployed_at: string | null
          evaluated_at: string | null
          f1_score: number | null
          id: string
          name: string
          notes: string | null
          precision_score: number | null
          provider: string | null
          recall_score: number | null
          stage: string
          updated_at: string
          version: string
        }
        Insert: {
          accuracy?: number | null
          created_at?: string
          deployed_at?: string | null
          evaluated_at?: string | null
          f1_score?: number | null
          id?: string
          name: string
          notes?: string | null
          precision_score?: number | null
          provider?: string | null
          recall_score?: number | null
          stage?: string
          updated_at?: string
          version: string
        }
        Update: {
          accuracy?: number | null
          created_at?: string
          deployed_at?: string | null
          evaluated_at?: string | null
          f1_score?: number | null
          id?: string
          name?: string
          notes?: string | null
          precision_score?: number | null
          provider?: string | null
          recall_score?: number | null
          stage?: string
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      crop_health_records: {
        Row: {
          created_at: string
          crop_id: string
          disease_risk: string | null
          health_score: number
          id: string
          notes: string | null
          scan_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          crop_id: string
          disease_risk?: string | null
          health_score: number
          id?: string
          notes?: string | null
          scan_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          crop_id?: string
          disease_risk?: string | null
          health_score?: number
          id?: string
          notes?: string | null
          scan_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crop_health_records_crop_id_fkey"
            columns: ["crop_id"]
            isOneToOne: false
            referencedRelation: "crops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crop_health_records_scan_id_fkey"
            columns: ["scan_id"]
            isOneToOne: false
            referencedRelation: "plant_scans"
            referencedColumns: ["id"]
          },
        ]
      }
      crops: {
        Row: {
          area: number | null
          created_at: string
          crop_name: string
          expected_harvest_date: string | null
          farm_id: string
          id: string
          planting_date: string | null
          status: string
          updated_at: string
          user_id: string
          variety: string | null
        }
        Insert: {
          area?: number | null
          created_at?: string
          crop_name: string
          expected_harvest_date?: string | null
          farm_id: string
          id?: string
          planting_date?: string | null
          status?: string
          updated_at?: string
          user_id: string
          variety?: string | null
        }
        Update: {
          area?: number | null
          created_at?: string
          crop_name?: string
          expected_harvest_date?: string | null
          farm_id?: string
          id?: string
          planting_date?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          variety?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crops_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
        ]
      }
      diseases: {
        Row: {
          created_at: string
          created_by: string | null
          crop: string | null
          description: string | null
          id: string
          name: string
          prevention: string | null
          recommendations: string | null
          severity: string
          source: string | null
          status: string
          symptoms: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          crop?: string | null
          description?: string | null
          id?: string
          name: string
          prevention?: string | null
          recommendations?: string | null
          severity?: string
          source?: string | null
          status?: string
          symptoms?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          crop?: string | null
          description?: string | null
          id?: string
          name?: string
          prevention?: string | null
          recommendations?: string | null
          severity?: string
          source?: string | null
          status?: string
          symptoms?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      farms: {
        Row: {
          area: number | null
          area_unit: string
          created_at: string
          id: string
          irrigation_type: string | null
          latitude: number | null
          location: string | null
          longitude: number | null
          name: string
          soil_type: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          area?: number | null
          area_unit?: string
          created_at?: string
          id?: string
          irrigation_type?: string | null
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          name: string
          soil_type?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          area?: number | null
          area_unit?: string
          created_at?: string
          id?: string
          irrigation_type?: string | null
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          name?: string
          soil_type?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      knowledge_articles: {
        Row: {
          created_at: string
          crop: string | null
          disease_name: string
          id: string
          notes: string | null
          prevention: string | null
          recommended_actions: string | null
          severity: string
          sources: string | null
          status: string
          symptoms: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          crop?: string | null
          disease_name: string
          id?: string
          notes?: string | null
          prevention?: string | null
          recommended_actions?: string | null
          severity?: string
          sources?: string | null
          status?: string
          symptoms?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          crop?: string | null
          disease_name?: string
          id?: string
          notes?: string | null
          prevention?: string | null
          recommended_actions?: string | null
          severity?: string
          sources?: string | null
          status?: string
          symptoms?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      model_feedback: {
        Row: {
          corrected_label: string | null
          created_at: string
          id: string
          model_version: string | null
          notes: string | null
          original_confidence: number | null
          original_prediction: string | null
          reviewed_at: string | null
          reviewer_id: string | null
          scan_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          corrected_label?: string | null
          created_at?: string
          id?: string
          model_version?: string | null
          notes?: string | null
          original_confidence?: number | null
          original_prediction?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          scan_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          corrected_label?: string | null
          created_at?: string
          id?: string
          model_version?: string | null
          notes?: string | null
          original_confidence?: number | null
          original_prediction?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          scan_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "model_feedback_scan_id_fkey"
            columns: ["scan_id"]
            isOneToOne: false
            referencedRelation: "plant_scans"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          message: string | null
          read: boolean
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message?: string | null
          read?: boolean
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string | null
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      plant_scans: {
        Row: {
          confidence: number | null
          created_at: string
          crop_detected: string | null
          crop_id: string | null
          disease_detected: string | null
          error_message: string | null
          explanation: string | null
          farm_id: string | null
          health_score: number | null
          id: string
          image_path: string | null
          model_version: string | null
          recommendations: Json | null
          severity: string | null
          status: string
          symptoms: string | null
          user_id: string
        }
        Insert: {
          confidence?: number | null
          created_at?: string
          crop_detected?: string | null
          crop_id?: string | null
          disease_detected?: string | null
          error_message?: string | null
          explanation?: string | null
          farm_id?: string | null
          health_score?: number | null
          id?: string
          image_path?: string | null
          model_version?: string | null
          recommendations?: Json | null
          severity?: string | null
          status?: string
          symptoms?: string | null
          user_id: string
        }
        Update: {
          confidence?: number | null
          created_at?: string
          crop_detected?: string | null
          crop_id?: string | null
          disease_detected?: string | null
          error_message?: string | null
          explanation?: string | null
          farm_id?: string | null
          health_score?: number | null
          id?: string
          image_path?: string | null
          model_version?: string | null
          recommendations?: Json | null
          severity?: string | null
          status?: string
          symptoms?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plant_scans_crop_id_fkey"
            columns: ["crop_id"]
            isOneToOne: false
            referencedRelation: "crops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plant_scans_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_notifications: {
        Row: {
          audience: string
          created_at: string
          created_by: string | null
          crop: string | null
          delivered_count: number
          ends_at: string | null
          id: string
          message: string | null
          priority: string
          region: string | null
          starts_at: string | null
          title: string
          updated_at: string
        }
        Insert: {
          audience?: string
          created_at?: string
          created_by?: string | null
          crop?: string | null
          delivered_count?: number
          ends_at?: string | null
          id?: string
          message?: string | null
          priority?: string
          region?: string | null
          starts_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          audience?: string
          created_at?: string
          created_by?: string | null
          crop?: string | null
          delivered_count?: number
          ends_at?: string | null
          id?: string
          message?: string | null
          priority?: string
          region?: string | null
          starts_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          experience_years: number | null
          full_name: string | null
          id: string
          language: string
          last_active_at: string | null
          location: string | null
          onboarding_completed: boolean
          phone: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          experience_years?: number | null
          full_name?: string | null
          id?: string
          language?: string
          last_active_at?: string | null
          location?: string | null
          onboarding_completed?: boolean
          phone?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          experience_years?: number | null
          full_name?: string | null
          id?: string
          language?: string
          last_active_at?: string | null
          location?: string | null
          onboarding_completed?: boolean
          phone?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancelled_at: string | null
          created_at: string
          id: string
          plan: string
          status: string
          trial_ends_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          cancelled_at?: string | null
          created_at?: string
          id?: string
          plan?: string
          status?: string
          trial_ends_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cancelled_at?: string | null
          created_at?: string
          id?: string
          plan?: string
          status?: string
          trial_ends_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      weather_records: {
        Row: {
          disease_risk: string | null
          farm_id: string
          humidity: number | null
          id: string
          rainfall: number | null
          recorded_at: string
          temperature: number | null
          user_id: string
          weather_condition: string | null
          wind_speed: number | null
        }
        Insert: {
          disease_risk?: string | null
          farm_id: string
          humidity?: number | null
          id?: string
          rainfall?: number | null
          recorded_at?: string
          temperature?: number | null
          user_id: string
          weather_condition?: string | null
          wind_speed?: number | null
        }
        Update: {
          disease_risk?: string | null
          farm_id?: string
          humidity?: number | null
          id?: string
          rainfall?: number | null
          recorded_at?: string
          temperature?: number | null
          user_id?: string
          weather_condition?: string | null
          wind_speed?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "weather_records_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      app_role:
        | "admin"
        | "consultant"
        | "farmer"
        | "agricultural_expert"
        | "super_admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "admin",
        "consultant",
        "farmer",
        "agricultural_expert",
        "super_admin",
      ],
    },
  },
} as const
