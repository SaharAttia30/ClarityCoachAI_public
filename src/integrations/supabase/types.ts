export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      api_usage_logs: {
        Row: {
          id: string;
          created_at: string;
          service_name: string;
          model_name: string | null;
          input_tokens: number | null;
          output_tokens: number | null;
          audio_characters: number | null;
          audio_duration_seconds: number | null;
          estimated_cost: number;
          user_id: string | null;
          session_id: string | null;
          journal_entry_id: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          service_name: string;
          model_name?: string | null;
          input_tokens?: number | null;
          output_tokens?: number | null;
          audio_characters?: number | null;
          audio_duration_seconds?: number | null;
          estimated_cost: number;
          user_id?: string | null;
          session_id?: string | null;
          journal_entry_id?: string | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          service_name?: string;
          model_name?: string | null;
          input_tokens?: number | null;
          output_tokens?: number | null;
          audio_characters?: number | null;
          audio_duration_seconds?: number | null;
          estimated_cost?: number;
          user_id?: string | null;
          session_id?: string | null;
          journal_entry_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "api_usage_logs_journal_entry_id_fkey";
            columns: ["journal_entry_id"];
            isOneToOne: false;
            referencedRelation: "journal_entries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "api_usage_logs_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "coaching_sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "api_usage_logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "clarity_users";
            referencedColumns: ["id"];
          },
        ];
      };
      app_users: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
        }
        Relationships: []
      }
      business_settings: {
        Row: {
          business_category: string | null
          business_name: string | null
          call_handling_settings: Json | null
          created_at: string | null
          custom_personality: string | null
          faq_data: Json | null
          hours: string | null
          id: string
          location: string | null
          owner_name: string | null
          personality_style: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          business_category?: string | null
          business_name?: string | null
          call_handling_settings?: Json | null
          created_at?: string | null
          custom_personality?: string | null
          faq_data?: Json | null
          hours?: string | null
          id?: string
          location?: string | null
          owner_name?: string | null
          personality_style?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          business_category?: string | null
          business_name?: string | null
          call_handling_settings?: Json | null
          created_at?: string | null
          custom_personality?: string | null
          faq_data?: Json | null
          hours?: string | null
          id?: string
          location?: string | null
          owner_name?: string | null
          personality_style?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      call_logs: {
        Row: {
          caller_number: string
          created_at: string | null
          duration: number | null
          flagged: boolean | null
          id: string
          recording_url: string | null
          status: string | null
          transcript: string | null
          user_id: string | null
          voice_used: string | null
        }
        Insert: {
          caller_number: string
          created_at?: string | null
          duration?: number | null
          flagged?: boolean | null
          id?: string
          recording_url?: string | null
          status?: string | null
          transcript?: string | null
          user_id?: string | null
          voice_used?: string | null
        }
        Update: {
          caller_number?: string
          created_at?: string | null
          duration?: number | null
          flagged?: boolean | null
          id?: string
          recording_url?: string | null
          status?: string | null
          transcript?: string | null
          user_id?: string | null
          voice_used?: string | null
        }
        Relationships: []
      }
      clarity_affiliates: {
        Row: {
          approved_at: string | null
          commission_rate: number | null
          created_at: string
          email: string
          id: string
          name: string
          promotion_method: string | null
          referral_code: string | null
          status: Database["public"]["Enums"]["affiliate_status"] | null
          total_earnings: number | null
          website_or_social: string | null
        }
        Insert: {
          approved_at?: string | null
          commission_rate?: number | null
          created_at?: string
          email: string
          id?: string
          name: string
          promotion_method?: string | null
          referral_code?: string | null
          status?: Database["public"]["Enums"]["affiliate_status"] | null
          total_earnings?: number | null
          website_or_social?: string | null
        }
        Update: {
          approved_at?: string | null
          commission_rate?: number | null
          created_at?: string
          email?: string
          id?: string
          name?: string
          promotion_method?: string | null
          referral_code?: string | null
          status?: Database["public"]["Enums"]["affiliate_status"] | null
          total_earnings?: number | null
          website_or_social?: string | null
        }
        Relationships: []
      }
      clarity_referrals: {
        Row: {
          affiliate_id: string
          commission_amount: number | null
          created_at: string
          id: string
          paid_at: string | null
          referred_user_id: string
        }
        Insert: {
          affiliate_id: string
          commission_amount?: number | null
          created_at?: string
          id?: string
          paid_at?: string | null
          referred_user_id: string
        }
        Update: {
          affiliate_id?: string
          commission_amount?: number | null
          created_at?: string
          id?: string
          paid_at?: string | null
          referred_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clarity_referrals_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "clarity_affiliates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clarity_referrals_referred_user_id_fkey"
            columns: ["referred_user_id"]
            isOneToOne: false
            referencedRelation: "clarity_users"
            referencedColumns: ["id"]
          },
        ]
      }
      clarity_subscriptions: {
        Row: {
          cancelled_at: string | null
          created_at: string
          hours_included: number
          hours_used: number | null
          id: string
          next_billing_date: string | null
          plan_type: Database["public"]["Enums"]["subscription_plan"]
          status: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          cancelled_at?: string | null
          created_at?: string
          hours_included: number
          hours_used?: number | null
          id?: string
          next_billing_date?: string | null
          plan_type: Database["public"]["Enums"]["subscription_plan"]
          status?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cancelled_at?: string | null
          created_at?: string
          hours_included?: number
          hours_used?: number | null
          id?: string
          next_billing_date?: string | null
          plan_type?: Database["public"]["Enums"]["subscription_plan"]
          status?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clarity_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "clarity_users"
            referencedColumns: ["id"]
          },
        ]
      }
      clarity_users: {
        Row: {
          ai_voice_gender: Database["public"]["Enums"]["ai_voice_gender"] | null
          ai_voice_tone: Database["public"]["Enums"]["ai_voice_tone"] | null
          created_at: string
          current_plan: Database["public"]["Enums"]["subscription_plan"] | null
          email: string
          hours_remaining: number | null
          id: string
          onboarding_completed: boolean | null
          updated_at: string
          user_id: string
          has_dedicated_line: boolean | null
          stripe_customer_id: string | null
          phone_number: string | null
          coach_name: string | null
        }
        Insert: {
          ai_voice_gender?:
            | Database["public"]["Enums"]["ai_voice_gender"]
            | null
          ai_voice_tone?: Database["public"]["Enums"]["ai_voice_tone"] | null
          created_at?: string
          current_plan?: Database["public"]["Enums"]["subscription_plan"] | null
          email: string
          hours_remaining?: number | null
          id?: string
          onboarding_completed?: boolean | null
          updated_at?: string
          user_id: string
          has_dedicated_line?: boolean | null
          stripe_customer_id?: string | null
          phone_number?: string | null
          coach_name?: string | null
        }
        Update: {
          ai_voice_gender?:
            | Database["public"]["Enums"]["ai_voice_gender"]
            | null
          ai_voice_tone?: Database["public"]["Enums"]["ai_voice_tone"] | null
          created_at?: string
          current_plan?: Database["public"]["Enums"]["subscription_plan"] | null
          email?: string
          hours_remaining?: number | null
          id?: string
          onboarding_completed?: boolean | null
          updated_at?: string
          user_id?: string
          has_dedicated_line?: boolean | null
          stripe_customer_id?: string | null
          phone_number?: string | null
          coach_name?: string | null
        }
        Relationships: []
      }
      claritycoach_user_profiles: {
        Row: {
          avatar_url: string | null
          full_name: string | null
          id: string
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          full_name?: string | null
          id: string
          updated_at?: string | null
        }
        Relationships: []
      }
      coaching_sessions: {
        Row: {
          ai_tone_used: Database["public"]["Enums"]["ai_voice_tone"] | null
          conversation_summary: string | null
          duration_minutes: number | null
          ended_at: string | null
          id: string
          mood_after: number | null
          mood_before: number | null
          session_type: Database["public"]["Enums"]["session_type"]
          started_at: string
          user_id: string
          conversation_history: Json; // Added conversation_history
        }
        Insert: {
          ai_tone_used?: Database["public"]["Enums"]["ai_voice_tone"] | null
          conversation_summary?: string | null
          duration_minutes?: number | null
          ended_at?: string | null
          id?: string
          mood_after?: number | null
          mood_before?: number | null
          session_type: Database["public"]["Enums"]["session_type"]
          started_at?: string
          user_id: string
          conversation_history?: Json; // Added conversation_history
        }
        Update: {
          ai_tone_used?: Database["public"]["Enums"]["ai_voice_tone"] | null
          conversation_summary?: string | null
          duration_minutes?: number | null
          ended_at?: string | null
          id?: string
          mood_after?: number | null
          mood_before?: number | null
          session_type?: Database["public"]["Enums"]["session_type"]
          started_at?: string
          user_id?: string
          conversation_history?: Json; // Added conversation_history
        }
        Relationships: [
          {
            foreignKeyName: "coaching_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "clarity_users"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_ai_analysis: {
        Row: {
          analysis_content: Json
          analysis_type: string
          confidence_score: number | null
          created_at: string
          id: string
          journal_entry_id: string
        }
        Insert: {
          analysis_content: Json
          analysis_type: string
          confidence_score?: number | null
          created_at?: string
          id?: string
          journal_entry_id: string
        }
        Update: {
          analysis_content?: Json
          analysis_type?: string
          confidence_score?: number | null
          created_at?: string
          id?: string
          journal_entry_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "journal_ai_analysis_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_entries: {
        Row: {
          ai_generated_summary: string | null
          created_at: string
          entry_text: string | null
          id: string
          is_voice_entry: boolean | null
          mood_score: number | null
          user_id: string
          voice_recording_url: string | null
        }
        Insert: {
          ai_generated_summary?: string | null
          created_at?: string
          entry_text?: string | null
          id?: string
          is_voice_entry?: boolean | null
          mood_score?: number | null
          user_id: string
          voice_recording_url?: string | null
        }
        Update: {
          ai_generated_summary?: string | null
          created_at?: string
          entry_text?: string | null
          id?: string
          is_voice_entry?: boolean | null
          mood_score?: number | null
          user_id?: string
          voice_recording_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "journal_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "clarity_users"
            referencedColumns: ["id"]
          },
        ]
      }
      media_uploads: {
        Row: {
          ai_analysis: string | null
          file_type: string
          file_url: string
          id: string
          session_id: string | null
          upload_date: string
          user_id: string
        }
        Insert: {
          ai_analysis?: string | null
          file_type: string
          file_url: string
          id?: string
          session_id?: string | null
          upload_date?: string
          user_id: string
        }
        Update: {
          ai_analysis?: string | null
          file_type?: string
          file_url?: string
          id?: string
          session_id?: string | null
          upload_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_uploads_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "coaching_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_uploads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "clarity_users"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_referrals: {
        Row: {
          commission_amount: number | null
          created_at: string | null
          id: string
          partner_id: string | null
          referred_user_id: string | null
          status: string | null
        }
        Insert: {
          commission_amount?: number | null
          created_at?: string | null
          id?: string
          partner_id?: string | null
          referred_user_id?: string | null
          status?: string | null
        }
        Update: {
          commission_amount?: number | null
          created_at?: string | null
          id?: string
          partner_id?: string | null
          referred_user_id?: string | null
          status?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          company: string | null
          created_at: string | null
          email: string | null
          first_name: string | null
          id: string
          last_name: string | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          company?: string | null
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          id: string
          last_name?: string | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          company?: string | null
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      roles: {
        Row: {
          created_at: string | null
          id: string
          name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      twilio_sessions: {
        Row: {
          id: string;
          user_id: string | null;
          call_sid: string;
          conversation_history: Json;
          started_at: string | null;
          ended_at: string | null;
          mood_before: number | null;
          mood_after: number | null;
          summary: string | null;
          ai_voice_gender: string | null;
          ai_voice_tone: string | null;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          call_sid: string;
          conversation_history?: Json;
          started_at?: string | null;
          ended_at?: string | null;
          mood_before?: number | null;
          mood_after?: number | null;
          summary?: string | null;
          ai_voice_gender?: string | null;
          ai_voice_tone?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          call_sid?: string;
          conversation_history?: Json;
          started_at?: string | null;
          ended_at?: string | null;
          mood_before?: number | null;
          mood_after?: number | null;
          summary?: string | null;
          ai_voice_gender?: string | null;
          ai_voice_tone?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "twilio_sessions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "clarity_users";
            referencedColumns: ["id"];
          },
        ];
      };
      user_goals: {
        Row: {
          completed_at: string | null
          created_at: string
          goal_description: string | null
          goal_title: string
          id: string
          progress_percentage: number | null
          target_date: string | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          goal_description?: string | null
          goal_title: string
          id?: string
          progress_percentage?: number | null
          target_date?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          goal_description?: string | null
          goal_title?: string
          id?: string
          progress_percentage?: number | null
          target_date?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_goals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "clarity_users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_subscriptions: {
        Row: {
          created_at: string | null
          id: string
          minutes_remaining: number | null
          plan_name: string
          status: string | null
          twilio_number: string | null
          updated_at: string | null
          user_id: string | null
          voice_style: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          minutes_remaining?: number | null
          plan_name?: string
          status?: string | null
          twilio_number?: string | null
          updated_at?: string | null
          user_id?: string | null
          voice_style?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          minutes_remaining?: number | null
          plan_name?: string
          status?: string | null
          twilio_number?: string | null
          updated_at?: string | null
          user_id?: string | null
          voice_style?: string | null
        }
        Relationships: []
      }
      users_roles: {
        Row: {
          created_at: string | null
          id: string
          role_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "users_roles_role_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "clarity_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "users_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_complete_schema: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
    }
    Enums: {
      affiliate_status: "pending" | "approved" | "rejected"
      ai_voice_gender: "male" | "female" | "neutral"
      ai_voice_tone: "therapist" | "friend" | "spiritual"
      session_type: "chat" | "video" | "voice"
      subscription_plan: "starter_10" | "growth_20"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DefaultSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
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
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof Database },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      affiliate_status: ["pending", "approved", "rejected"],
      ai_voice_gender: ["male", "female", "neutral"],
      ai_voice_tone: ["therapist", "friend", "spiritual"],
      session_type: ["chat", "video", "voice"],
      subscription_plan: ["starter_10", "growth_20"],
    },
  },
} as const