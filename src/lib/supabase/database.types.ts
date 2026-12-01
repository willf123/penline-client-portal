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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          auto_assign: boolean
          id: number
          overdue_alerts: boolean
          rates: NonNullable<Json>
          staff_2fa: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_assign?: boolean
          id?: number
          overdue_alerts?: boolean
          rates?: NonNullable<Json>
          staff_2fa?: boolean
          updated_at?: string
        }
        Update: {
          auto_assign?: boolean
          id?: number
          overdue_alerts?: boolean
          rates?: NonNullable<Json>
          staff_2fa?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      brand_profiles: {
        Row: {
          audience: string
          created_at: string
          donts: string[]
          dos: string[]
          id: string
          is_default: boolean
          is_demo: boolean
          name: string
          org_id: string
          refs: string[]
          tone: string[]
          updated_at: string
          voice: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          created_at?: string
          donts?: string[]
          dos?: string[]
          id?: string
          is_default?: boolean
          is_demo?: boolean
          name: string
          org_id: string
          refs?: string[]
          tone?: string[]
          updated_at?: string
          voice?: string
        }
        Update: {
          audience?: string
          created_at?: string
          donts?: string[]
          dos?: string[]
          id?: string
          is_default?: boolean
          is_demo?: boolean
          name?: string
          org_id?: string
          refs?: string[]
          tone?: string[]
          updated_at?: string
          voice?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_profiles_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          author_color: string
          author_id: string | null
          author_name: string
          body: string
          created_at: string
          id: string
          is_staff: boolean
          order_id: string
        }
        ComputedFields: never
        Insert: {
          author_color?: string
          author_id?: string | null
          author_name?: string
          body: string
          created_at?: string
          id?: string
          is_staff?: boolean
          order_id: string
        }
        Update: {
          author_color?: string
          author_id?: string | null
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          is_staff?: boolean
          order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      deliverables: {
        Row: {
          body: string
          delivered_at: string
          excerpt: string
          format: string
          id: string
          note: string | null
          order_id: string
          title: string
          version: number
          word_count: number
        }
        ComputedFields: never
        Insert: {
          body?: string
          delivered_at?: string
          excerpt?: string
          format?: string
          id?: string
          note?: string | null
          order_id: string
          title: string
          version: number
          word_count?: number
        }
        Update: {
          body?: string
          delivered_at?: string
          excerpt?: string
          format?: string
          id?: string
          note?: string | null
          order_id?: string
          title?: string
          version?: number
          word_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "deliverables_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          email: string
          id: string
          invited_by: string | null
          org_id: string
          role: Database["public"]["Enums"]["org_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          invited_by?: string | null
          org_id: string
          role?: Database["public"]["Enums"]["org_role"]
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          invited_by?: string | null
          org_id?: string
          role?: Database["public"]["Enums"]["org_role"]
        }
        Relationships: [
          {
            foreignKeyName: "invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount_cents: number
          due_at: string
          id: string
          is_demo: boolean
          issued_at: string
          number: string
          order_ids: string[]
          org_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          due_at?: string
          id?: string
          is_demo?: boolean
          issued_at?: string
          number: string
          order_ids?: string[]
          org_id: string
          status?: string
        }
        Update: {
          amount_cents?: number
          due_at?: string
          id?: string
          is_demo?: boolean
          issued_at?: string
          number?: string
          order_ids?: string[]
          org_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      memberships: {
        Row: {
          created_at: string
          org_id: string
          role: Database["public"]["Enums"]["org_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          org_id: string
          role?: Database["public"]["Enums"]["org_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          org_id?: string
          role?: Database["public"]["Enums"]["org_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          audience: string
          body: string
          created_at: string
          href: string
          id: string
          kind: string
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          body?: string
          created_at?: string
          href?: string
          id?: string
          kind: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          audience?: string
          body?: string
          created_at?: string
          href?: string
          id?: string
          kind?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          actor: string
          created_at: string
          id: string
          message: string
          order_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          actor?: string
          created_at?: string
          id?: string
          message?: string
          order_id: string
          type: string
        }
        Update: {
          actor?: string
          created_at?: string
          id?: string
          message?: string
          order_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          add_ons: string[]
          audience: string
          brand_profile_id: string | null
          brief: string
          content_type: string
          created_at: string
          created_by: string | null
          delivered_at: string | null
          due_at: string
          editor_id: string | null
          id: string
          is_demo: boolean
          keywords: string[]
          number: number
          org_id: string
          price_cents: number
          priority: string
          progress: number
          quantity: number
          status: Database["public"]["Enums"]["order_status"]
          tier: string
          title: string
          tone: string
          turnaround: string
          word_count: number
          writer_id: string | null
        }
        ComputedFields: never
        Insert: {
          add_ons?: string[]
          audience?: string
          brand_profile_id?: string | null
          brief?: string
          content_type: string
          created_at?: string
          created_by?: string | null
          delivered_at?: string | null
          due_at: string
          editor_id?: string | null
          id?: string
          is_demo?: boolean
          keywords?: string[]
          number?: number
          org_id: string
          price_cents: number
          priority?: string
          progress?: number
          quantity?: number
          status?: Database["public"]["Enums"]["order_status"]
          tier: string
          title: string
          tone?: string
          turnaround: string
          word_count: number
          writer_id?: string | null
        }
        Update: {
          add_ons?: string[]
          audience?: string
          brand_profile_id?: string | null
          brief?: string
          content_type?: string
          created_at?: string
          created_by?: string | null
          delivered_at?: string | null
          due_at?: string
          editor_id?: string | null
          id?: string
          is_demo?: boolean
          keywords?: string[]
          number?: number
          org_id?: string
          price_cents?: number
          priority?: string
          progress?: number
          quantity?: number
          status?: Database["public"]["Enums"]["order_status"]
          tier?: string
          title?: string
          tone?: string
          turnaround?: string
          word_count?: number
          writer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_brand_profile_id_fkey"
            columns: ["brand_profile_id"]
            isOneToOne: false
            referencedRelation: "brand_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_editor_id_fkey"
            columns: ["editor_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_writer_id_fkey"
            columns: ["writer_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          address: string
          balance_cents: number
          billing: NonNullable<Json>
          client_settings: NonNullable<Json>
          contact_email: string
          contact_name: string
          country: string
          created_at: string
          id: string
          industry: string
          instructions: string
          is_demo: boolean
          logo_color: string
          name: string
          phone: string
          plan: string
          slug: string
          status: string
          website: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          balance_cents?: number
          billing?: NonNullable<Json>
          client_settings?: NonNullable<Json>
          contact_email?: string
          contact_name?: string
          country?: string
          created_at?: string
          id?: string
          industry?: string
          instructions?: string
          is_demo?: boolean
          logo_color?: string
          name: string
          phone?: string
          plan?: string
          slug: string
          status?: string
          website?: string
        }
        Update: {
          address?: string
          balance_cents?: number
          billing?: NonNullable<Json>
          client_settings?: NonNullable<Json>
          contact_email?: string
          contact_name?: string
          country?: string
          created_at?: string
          id?: string
          industry?: string
          instructions?: string
          is_demo?: boolean
          logo_color?: string
          name?: string
          phone?: string
          plan?: string
          slug?: string
          status?: string
          website?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_color: string
          created_at: string
          email: string
          full_name: string
          id: string
          last_active_at: string | null
          notification_prefs: NonNullable<Json>
          phone: string
          timezone: string
        }
        ComputedFields: never
        Insert: {
          avatar_color?: string
          created_at?: string
          email?: string
          full_name?: string
          id: string
          last_active_at?: string | null
          notification_prefs?: NonNullable<Json>
          phone?: string
          timezone?: string
        }
        Update: {
          avatar_color?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          last_active_at?: string | null
          notification_prefs?: NonNullable<Json>
          phone?: string
          timezone?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          hits: number
          key: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          hits?: number
          key: string
          window_start?: string
        }
        Update: {
          hits?: number
          key?: string
          window_start?: string
        }
        Relationships: []
      }
      revision_requests: {
        Row: {
          created_at: string
          deliverable_id: string | null
          id: string
          notes: string
          order_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deliverable_id?: string | null
          id?: string
          notes: string
          order_id: string
          status?: string
        }
        Update: {
          created_at?: string
          deliverable_id?: string | null
          id?: string
          notes?: string
          order_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "revision_requests_deliverable_id_fkey"
            columns: ["deliverable_id"]
            isOneToOne: false
            referencedRelation: "deliverables"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revision_requests_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_members: {
        Row: {
          avatar_color: string
          capacity_words: number
          created_at: string
          email: string
          id: string
          is_demo: boolean
          name: string
          rating: number
          role: Database["public"]["Enums"]["staff_role"]
          specialties: string[]
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_color?: string
          capacity_words?: number
          created_at?: string
          email: string
          id?: string
          is_demo?: boolean
          name: string
          rating?: number
          role?: Database["public"]["Enums"]["staff_role"]
          specialties?: string[]
          user_id?: string | null
        }
        Update: {
          avatar_color?: string
          capacity_words?: number
          created_at?: string
          email?: string
          id?: string
          is_demo?: boolean
          name?: string
          rating?: number
          role?: Database["public"]["Enums"]["staff_role"]
          specialties?: string[]
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      support_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          org_id: string | null
          subject: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          org_id?: string | null
          subject: string
          user_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          org_id?: string | null
          subject?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_view_order: { Args: { p_order: string }; Returns: boolean }
      is_assigned_to_my_orders: { Args: { p_staff: string }; Returns: boolean }
      is_demo_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_org_member: { Args: { p_org: string }; Returns: boolean }
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      next_invoice_number: { Args: Record<PropertyKey, never>; Returns: string }
      rate_limit_hit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number }
        Returns: boolean
      }
      shares_org_with: { Args: { p_user: string }; Returns: boolean }
      staff_can_see_org: { Args: { p_org: string }; Returns: boolean }
      staff_can_see_profile: { Args: { p_user: string }; Returns: boolean }
    }
    Enums: {
      order_status:
        | "draft"
        | "submitted"
        | "in_progress"
        | "in_review"
        | "delivered"
        | "revision_requested"
        | "completed"
        | "on_hold"
        | "cancelled"
      org_role: "owner" | "admin" | "member" | "viewer"
      staff_role: "admin" | "editor" | "writer"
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
      order_status: [
        "draft",
        "submitted",
        "in_progress",
        "in_review",
        "delivered",
        "revision_requested",
        "completed",
        "on_hold",
        "cancelled",
      ],
      org_role: ["owner", "admin", "member", "viewer"],
      staff_role: ["admin", "editor", "writer"],
    },
  },
} as const
