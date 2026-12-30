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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      activities: {
        Row: {
          correct_answer: number
          explanation: string
          id: string
          options: NonNullable<Json>
          question: string
          reward: number
        }
        ComputedFields: never
        Insert: {
          correct_answer: number
          explanation: string
          id: string
          options: NonNullable<Json>
          question: string
          reward?: number
        }
        Update: {
          correct_answer?: number
          explanation?: string
          id?: string
          options?: NonNullable<Json>
          question?: string
          reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "activities_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      children: {
        Row: {
          avatar: string
          created_at: string
          id: string
          name: string
          parent_id: string
        }
        ComputedFields: never
        Insert: {
          avatar?: string
          created_at?: string
          id?: string
          name: string
          parent_id: string
        }
        Update: {
          avatar?: string
          created_at?: string
          id?: string
          name?: string
          parent_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "children_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      floo_conversations: {
        Row: {
          answer: string
          child_id: string
          created_at: string
          id: string
          question: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          child_id: string
          created_at?: string
          id?: string
          question: string
        }
        Update: {
          answer?: string
          child_id?: string
          created_at?: string
          id?: string
          question?: string
        }
        Relationships: [
          {
            foreignKeyName: "floo_conversations_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_progress: {
        Row: {
          activity_id: string
          child_id: string
          completed_at: string
          points: number
        }
        ComputedFields: never
        Insert: {
          activity_id: string
          child_id: string
          completed_at?: string
          points: number
        }
        Update: {
          activity_id?: string
          child_id?: string
          completed_at?: string
          points?: number
        }
        Relationships: [
          {
            foreignKeyName: "learning_progress_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_progress_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
        ]
      }
      piggy_models: {
        Row: {
          child_id: string
          created_at: string
          id: string
          model_path: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          child_id: string
          created_at?: string
          id?: string
          model_path?: string | null
          status?: string
        }
        Update: {
          child_id?: string
          created_at?: string
          id?: string
          model_path?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "piggy_models_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
        ]
      }
      piggy_photos: {
        Row: {
          angle: string
          child_id: string
          created_at: string
          id: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          angle: string
          child_id: string
          created_at?: string
          id?: string
          storage_path: string
        }
        Update: {
          angle?: string
          child_id?: string
          created_at?: string
          id?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "piggy_photos_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          ai_enabled: boolean
          created_at: string
          display_name: string
          id: string
          parental_consent: boolean
        }
        ComputedFields: never
        Insert: {
          ai_enabled?: boolean
          created_at?: string
          display_name?: string
          id: string
          parental_consent?: boolean
        }
        Update: {
          ai_enabled?: boolean
          created_at?: string
          display_name?: string
          id?: string
          parental_consent?: boolean
        }
        Relationships: []
      }
      savings_goals: {
        Row: {
          child_id: string
          created_at: string
          id: string
          name: string
          target: number
        }
        ComputedFields: never
        Insert: {
          child_id: string
          created_at?: string
          id?: string
          name: string
          target: number
        }
        Update: {
          child_id?: string
          created_at?: string
          id?: string
          name?: string
          target?: number
        }
        Relationships: [
          {
            foreignKeyName: "savings_goals_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
        ]
      }
      savings_records: {
        Row: {
          amount: number
          created_at: string
          goal_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          goal_id: string
          id?: string
        }
        Update: {
          amount?: number
          created_at?: string
          goal_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "savings_records_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "savings_goals"
            referencedColumns: ["id"]
          },
        ]
      }
      stations: {
        Row: {
          badge: string
          id: string
          name: string
          skill: string
        }
        ComputedFields: never
        Insert: {
          badge: string
          id: string
          name: string
          skill: string
        }
        Update: {
          badge?: string
          id?: string
          name?: string
          skill?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      complete_kenzi_activity: {
        Args: { p_activity: string; p_answer: number; p_child: string }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
