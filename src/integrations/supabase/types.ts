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
      ai_generation_logs: {
        Row: {
          accepted: number
          created_at: string
          discarded: NonNullable<Json>
          id: string
          teacher_id: string
          word_id: string
        }
        ComputedFields: never
        Insert: {
          accepted: number
          created_at?: string
          discarded?: NonNullable<Json>
          id?: string
          teacher_id: string
          word_id: string
        }
        Update: {
          accepted?: number
          created_at?: string
          discarded?: NonNullable<Json>
          id?: string
          teacher_id?: string
          word_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_generation_logs_word_id_fkey"
            columns: ["word_id"]
            isOneToOne: false
            referencedRelation: "words"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_sentences: {
        Row: {
          created_at: string
          embedding: string | null
          embedding_state: string
          grade: number
          id: string
          source: string
          teacher_id: string
          text: string
          translation: string
          unit: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          embedding?: string | null
          embedding_state?: string
          grade: number
          id?: string
          source?: string
          teacher_id?: string
          text: string
          translation?: string
          unit?: number | null
        }
        Update: {
          created_at?: string
          embedding?: string | null
          embedding_state?: string
          grade?: number
          id?: string
          source?: string
          teacher_id?: string
          text?: string
          translation?: string
          unit?: number | null
        }
        Relationships: []
      }
      card_study_progress: {
        Row: {
          homework_id: string
          record_id: string | null
          student_id: string
          word_ids: string[]
        }
        ComputedFields: never
        Insert: {
          homework_id: string
          record_id?: string | null
          student_id: string
          word_ids?: string[]
        }
        Update: {
          homework_id?: string
          record_id?: string | null
          student_id?: string
          word_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "card_study_progress_homework_id_fkey"
            columns: ["homework_id"]
            isOneToOne: false
            referencedRelation: "homeworks"
            referencedColumns: ["id"]
          },
        ]
      }
      class_members: {
        Row: {
          class_id: string
          joined_at: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          joined_at?: string
          student_id: string
        }
        Update: {
          class_id?: string
          joined_at?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_members_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          created_at: string
          grade: number
          id: string
          join_code: string
          name: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          grade: number
          id?: string
          join_code?: string
          name: string
          teacher_id?: string
        }
        Update: {
          created_at?: string
          grade?: number
          id?: string
          join_code?: string
          name?: string
          teacher_id?: string
        }
        Relationships: []
      }
      grammar_defaults: {
        Row: {
          code: string
          grade: number
          unit: number
        }
        ComputedFields: never
        Insert: {
          code: string
          grade: number
          unit: number
        }
        Update: {
          code?: string
          grade?: number
          unit?: number
        }
        Relationships: [
          {
            foreignKeyName: "grammar_defaults_code_fkey"
            columns: ["code"]
            isOneToOne: false
            referencedRelation: "grammar_points"
            referencedColumns: ["code"]
          },
        ]
      }
      grammar_points: {
        Row: {
          code: string
          name: string
          sort: number
          unlocks: string[]
        }
        ComputedFields: never
        Insert: {
          code: string
          name: string
          sort?: number
          unlocks?: string[]
        }
        Update: {
          code?: string
          name?: string
          sort?: number
          unlocks?: string[]
        }
        Relationships: []
      }
      homework_submissions: {
        Row: {
          answers: NonNullable<Json>
          created_at: string
          homework_id: string
          id: string
          score: number
          student_id: string
          total: number
          verified_attempt_id: string | null
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          created_at?: string
          homework_id: string
          id?: string
          score: number
          student_id?: string
          total: number
          verified_attempt_id?: string | null
        }
        Update: {
          answers?: NonNullable<Json>
          created_at?: string
          homework_id?: string
          id?: string
          score?: number
          student_id?: string
          total?: number
          verified_attempt_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "homework_submissions_homework_id_fkey"
            columns: ["homework_id"]
            isOneToOne: false
            referencedRelation: "homeworks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_submissions_verified_attempt_id_fkey"
            columns: ["verified_attempt_id"]
            isOneToOne: false
            referencedRelation: "quiz_attempts"
            referencedColumns: ["id"]
          },
        ]
      }
      homeworks: {
        Row: {
          class_id: string
          created_at: string
          due_date: string | null
          id: string
          set_id: string
          teacher_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          due_date?: string | null
          id?: string
          set_id: string
          teacher_id?: string
          title: string
        }
        Update: {
          class_id?: string
          created_at?: string
          due_date?: string | null
          id?: string
          set_id?: string
          teacher_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "homeworks_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homeworks_set_id_fkey"
            columns: ["set_id"]
            isOneToOne: false
            referencedRelation: "word_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      irregular_verbs: {
        Row: {
          base: string
          past: string
          past_participle: string
        }
        ComputedFields: never
        Insert: {
          base: string
          past: string
          past_participle: string
        }
        Update: {
          base?: string
          past?: string
          past_participle?: string
        }
        Relationships: []
      }
      learning_records: {
        Row: {
          cards: number
          created_at: string
          homework_key: string
          id: string
          kind: string
          review_correct: number
          score: number
          student_id: string
          total: number
          verified_attempt_id: string | null
          wrong_word_ids: string[]
        }
        ComputedFields: never
        Insert: {
          cards?: number
          created_at?: string
          homework_key: string
          id?: string
          kind: string
          review_correct?: number
          score?: number
          student_id?: string
          total?: number
          verified_attempt_id?: string | null
          wrong_word_ids?: string[]
        }
        Update: {
          cards?: number
          created_at?: string
          homework_key?: string
          id?: string
          kind?: string
          review_correct?: number
          score?: number
          student_id?: string
          total?: number
          verified_attempt_id?: string | null
          wrong_word_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "learning_records_verified_attempt_id_fkey"
            columns: ["verified_attempt_id"]
            isOneToOne: false
            referencedRelation: "quiz_attempts"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
        }
        Relationships: []
      }
      quiz_attempts: {
        Row: {
          created_at: string
          homework_id: string
          id: string
          questions: NonNullable<Json>
          responses: NonNullable<Json>
          student_id: string
          submission_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          homework_id: string
          id?: string
          questions: NonNullable<Json>
          responses?: NonNullable<Json>
          student_id: string
          submission_id?: string | null
        }
        Update: {
          created_at?: string
          homework_id?: string
          id?: string
          questions?: NonNullable<Json>
          responses?: NonNullable<Json>
          student_id?: string
          submission_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_homework_id_fkey"
            columns: ["homework_id"]
            isOneToOne: false
            referencedRelation: "homeworks"
            referencedColumns: ["id"]
          },
        ]
      }
      sentences: {
        Row: {
          answer_form: string
          approved_at: string | null
          created_at: string
          id: string
          source: string
          status: string
          text: string
          translation: string
          unit: number | null
          word_id: string
        }
        ComputedFields: never
        Insert: {
          answer_form: string
          approved_at?: string | null
          created_at?: string
          id?: string
          source: string
          status?: string
          text: string
          translation?: string
          unit?: number | null
          word_id: string
        }
        Update: {
          answer_form?: string
          approved_at?: string | null
          created_at?: string
          id?: string
          source?: string
          status?: string
          text?: string
          translation?: string
          unit?: number | null
          word_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sentences_word_id_fkey"
            columns: ["word_id"]
            isOneToOne: false
            referencedRelation: "words"
            referencedColumns: ["id"]
          },
        ]
      }
      set_link_activity: {
        Row: {
          first_search_at: string | null
          last_link_at: string | null
          set_id: string
        }
        ComputedFields: never
        Insert: {
          first_search_at?: string | null
          last_link_at?: string | null
          set_id: string
        }
        Update: {
          first_search_at?: string | null
          last_link_at?: string | null
          set_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "set_link_activity_set_id_fkey"
            columns: ["set_id"]
            isOneToOne: true
            referencedRelation: "word_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      study_events: {
        Row: {
          cards: number
          created_at: string
          id: string
          set_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          cards?: number
          created_at?: string
          id?: string
          set_id: string
          student_id?: string
        }
        Update: {
          cards?: number
          created_at?: string
          id?: string
          set_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_events_set_id_fkey"
            columns: ["set_id"]
            isOneToOne: false
            referencedRelation: "word_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_grammar_setup: {
        Row: {
          created_at: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          teacher_id: string
        }
        Update: {
          created_at?: string
          teacher_id?: string
        }
        Relationships: []
      }
      teacher_grammar_units: {
        Row: {
          code: string
          grade: number
          teacher_id: string
          unit: number
        }
        ComputedFields: never
        Insert: {
          code: string
          grade: number
          teacher_id: string
          unit: number
        }
        Update: {
          code?: string
          grade?: number
          teacher_id?: string
          unit?: number
        }
        Relationships: [
          {
            foreignKeyName: "teacher_grammar_units_code_fkey"
            columns: ["code"]
            isOneToOne: false
            referencedRelation: "grammar_points"
            referencedColumns: ["code"]
          },
        ]
      }
      teacher_signup_codes: {
        Row: {
          code: string
          id: number
        }
        ComputedFields: never
        Insert: {
          code: string
          id?: number
        }
        Update: {
          code?: string
          id?: number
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
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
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
      word_sentence_links: {
        Row: {
          approved_at: string | null
          created_at: string
          edited_at: string | null
          form: string
          form_kind: string | null
          grammar_tags: string[]
          id: string
          method: string
          score: number
          sentence_id: string
          status: string
          word_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          created_at?: string
          edited_at?: string | null
          form: string
          form_kind?: string | null
          grammar_tags?: string[]
          id?: string
          method: string
          score?: number
          sentence_id: string
          status?: string
          word_id: string
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          edited_at?: string | null
          form?: string
          form_kind?: string | null
          grammar_tags?: string[]
          id?: string
          method?: string
          score?: number
          sentence_id?: string
          status?: string
          word_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "word_sentence_links_sentence_id_fkey"
            columns: ["sentence_id"]
            isOneToOne: false
            referencedRelation: "bank_sentences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "word_sentence_links_word_id_fkey"
            columns: ["word_id"]
            isOneToOne: false
            referencedRelation: "words"
            referencedColumns: ["id"]
          },
        ]
      }
      word_sets: {
        Row: {
          created_at: string
          description: string
          grade: number
          id: string
          teacher_id: string
          title: string
          unit: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          grade: number
          id?: string
          teacher_id?: string
          title: string
          unit: number
        }
        Update: {
          created_at?: string
          description?: string
          grade?: number
          id?: string
          teacher_id?: string
          title?: string
          unit?: number
        }
        Relationships: []
      }
      words: {
        Row: {
          created_at: string
          id: string
          meaning: string
          part_of_speech: string
          set_id: string
          word: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          meaning: string
          part_of_speech?: string
          set_id: string
          word: string
        }
        Update: {
          created_at?: string
          id?: string
          meaning?: string
          part_of_speech?: string
          set_id?: string
          word?: string
        }
        Relationships: [
          {
            foreignKeyName: "words_set_id_fkey"
            columns: ["set_id"]
            isOneToOne: false
            referencedRelation: "word_sets"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      assert_student_homework: {
        Args: { target_homework_id: string }
        Returns: undefined
      }
      can_read_word: {
        Args: { _user_id: string; _word_id: string }
        Returns: boolean
      }
      choose_role: {
        Args: { _role: Database["public"]["Enums"]["app_role"] }
        Returns: undefined
      }
      claim_sentence_embeddings: {
        Args: { batch_size?: number }
        Returns: {
          id: string
          text: string
        }[]
      }
      classify_word_form: {
        Args: { base_word: string; part_of_speech: string; word_form: string }
        Returns: string
      }
      ensure_teacher_grammar: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      finish_card_study: {
        Args: { target_homework_id: string }
        Returns: undefined
      }
      finish_quiz_attempt: {
        Args: { target_attempt_id: string }
        Returns: string
      }
      get_ai_quality_metrics: { Args: { target_set_id: string }; Returns: Json }
      get_improvement_metrics: {
        Args: { target_set_id: string }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_class_member: {
        Args: { _class_id: string; _user_id: string }
        Returns: boolean
      }
      is_class_teacher: {
        Args: { _class_id: string; _user_id: string }
        Returns: boolean
      }
      is_student_of_teacher: {
        Args: { _student_id: string; _teacher_id: string }
        Returns: boolean
      }
      join_class: { Args: { _code: string }; Returns: string }
      match_candidate_sentences: {
        Args: { query_embedding: string; target_word_id: string }
        Returns: {
          grade: number
          id: string
          score: number
          text: string
          translation: string
          unit: number
        }[]
      }
      normalize_quiz_answer: { Args: { value: string }; Returns: string }
      owns_word: {
        Args: { _user_id: string; _word_id: string }
        Returns: boolean
      }
      quiz_attempt_action: {
        Args: {
          action: string
          request_id: string
          target_attempt_id: string
          target_question_id: string
          typed_answer: string
        }
        Returns: Json
      }
      quiz_excluded_words: { Args: { target_set_id: string }; Returns: Json }
      record_card_seen: {
        Args: { target_homework_id: string; target_word_id: string }
        Returns: undefined
      }
      record_sentence_search: {
        Args: { target_set_id: string }
        Returns: undefined
      }
      save_ai_examples: {
        Args: { discarded: Json; examples: Json; target_word_id: string }
        Returns: undefined
      }
      save_ai_sentence_pair: {
        Args: { examples: Json; target_word_id: string }
        Returns: undefined
      }
      sentence_has_visible_link: {
        Args: { _sentence_id: string; _user_id: string }
        Returns: boolean
      }
      set_allowed_grammar: { Args: { target_set_id: string }; Returns: Json }
      set_form_kinds: { Args: { target_set_id: string }; Returns: string[] }
      set_grammar_codes: { Args: { target_set_id: string }; Returns: string[] }
      start_quiz_attempt: {
        Args: { target_homework_id: string }
        Returns: Json
      }
      update_ai_sentence_draft: {
        Args: {
          answer_form: string
          sentence_text: string
          sentence_translation: string
          target_link_id: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "teacher" | "student"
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
      app_role: ["teacher", "student"],
    },
  },
} as const
