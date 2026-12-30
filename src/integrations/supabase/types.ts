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
      admin_invites: {
        Row: {
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      children: {
        Row: {
          ai_enabled: boolean
          avatar: string
          created_at: string
          daily_allowance: number
          guardian_id: string | null
          id: string
          link_code: string
          name: string
          parent_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          ai_enabled?: boolean
          avatar?: string
          created_at?: string
          daily_allowance?: number
          guardian_id?: string | null
          id?: string
          link_code?: string
          name: string
          parent_id: string
          user_id?: string | null
        }
        Update: {
          ai_enabled?: boolean
          avatar?: string
          created_at?: string
          daily_allowance?: number
          guardian_id?: string | null
          id?: string
          link_code?: string
          name?: string
          parent_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "children_guardian_id_fkey"
            columns: ["guardian_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "children_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "children_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_items: {
        Row: {
          badge: string | null
          created_at: string
          emoji: string
          id: string
          kind: string
          period: string | null
          published: boolean
          questions: NonNullable<Json>
          reward: number
          slides: NonNullable<Json>
          sort: number
          summary: string
          title: string
          topic: string
        }
        ComputedFields: never
        Insert: {
          badge?: string | null
          created_at?: string
          emoji?: string
          id: string
          kind: string
          period?: string | null
          published?: boolean
          questions?: NonNullable<Json>
          reward?: number
          slides?: NonNullable<Json>
          sort?: number
          summary?: string
          title: string
          topic?: string
        }
        Update: {
          badge?: string | null
          created_at?: string
          emoji?: string
          id?: string
          kind?: string
          period?: string | null
          published?: boolean
          questions?: NonNullable<Json>
          reward?: number
          slides?: NonNullable<Json>
          sort?: number
          summary?: string
          title?: string
          topic?: string
        }
        Relationships: []
      }
      content_progress: {
        Row: {
          child_id: string
          completed_at: string
          item_id: string
          period_key: string
          points: number
        }
        ComputedFields: never
        Insert: {
          child_id: string
          completed_at?: string
          item_id: string
          period_key?: string
          points: number
        }
        Update: {
          child_id?: string
          completed_at?: string
          item_id?: string
          period_key?: string
          points?: number
        }
        Relationships: [
          {
            foreignKeyName: "content_progress_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_progress_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "content_items"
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
      market_purchases: {
        Row: {
          child_id: string
          created_at: string
          day: string
          id: string
          price: number
          product_id: string
        }
        ComputedFields: never
        Insert: {
          child_id: string
          created_at?: string
          day: string
          id?: string
          price: number
          product_id: string
        }
        Update: {
          child_id?: string
          created_at?: string
          day?: string
          id?: string
          price?: number
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "market_purchases_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
        ]
      }
      piggy_deposits: {
        Row: {
          amount: number
          child_id: string
          created_at: string
          goal_id: string | null
          id: string
          note: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          child_id: string
          created_at?: string
          goal_id?: string | null
          id?: string
          note?: string
        }
        Update: {
          amount?: number
          child_id?: string
          created_at?: string
          goal_id?: string | null
          id?: string
          note?: string
        }
        Relationships: [
          {
            foreignKeyName: "piggy_deposits_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "piggy_deposits_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "savings_goals"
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
          account_type: string
          ai_enabled: boolean
          created_at: string
          disabled: boolean
          display_name: string
          id: string
          parental_consent: boolean
          username: string | null
        }
        ComputedFields: never
        Insert: {
          account_type?: string
          ai_enabled?: boolean
          created_at?: string
          disabled?: boolean
          display_name?: string
          id: string
          parental_consent?: boolean
          username?: string | null
        }
        Update: {
          account_type?: string
          ai_enabled?: boolean
          created_at?: string
          disabled?: boolean
          display_name?: string
          id?: string
          parental_consent?: boolean
          username?: string | null
        }
        Relationships: []
      }
      savings_goals: {
        Row: {
          child_id: string
          created_at: string
          id: string
          image_path: string | null
          name: string
          target: number
        }
        ComputedFields: never
        Insert: {
          child_id: string
          created_at?: string
          id?: string
          image_path?: string | null
          name: string
          target: number
        }
        Update: {
          child_id?: string
          created_at?: string
          id?: string
          image_path?: string | null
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
      support_messages: {
        Row: {
          admin_reply: string
          body: string
          created_at: string
          id: string
          kind: string
          sender_id: string
          status: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_reply?: string
          body: string
          created_at?: string
          id?: string
          kind: string
          sender_id: string
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          admin_reply?: string
          body?: string
          created_at?: string
          id?: string
          kind?: string
          sender_id?: string
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      kenzi_child_totals: { Args: { p_child: string }; Returns: Json }
      kenzi_claim_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      app_role: "admin"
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
    Enums: {
      app_role: ["admin"],
    },
  },
} as const
