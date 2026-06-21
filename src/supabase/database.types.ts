export type UserRole = 'user' | 'admin'
export type QuestionType = 'multiple_choice' | 'fill_blank' | 'true_false' | 'multiple_select' | 'short_answer'
export type AttemptStatus = 'completed' | 'abandoned'

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          user_id: string
          name: string
          email: string
          role: UserRole
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          email: string
          role?: UserRole
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          email?: string
          role?: UserRole
          updated_at?: string
        }
        Relationships: []
      }
      topics: {
        Row: {
          id: string
          name: string
          description: string | null
          display_order: number
          is_active: boolean
          questions_per_attempt: number
          created_at: string
          updated_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          display_order?: number
          is_active?: boolean
          questions_per_attempt?: number
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          display_order?: number
          is_active?: boolean
          questions_per_attempt?: number
          updated_at?: string
          created_by?: string | null
        }
        Relationships: []
      }
      subtopics: {
        Row: {
          id: string
          topic_id: string
          name: string
          description: string | null
          display_order: number
          is_active: boolean
          created_at: string
          updated_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          topic_id: string
          name: string
          description?: string | null
          display_order?: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          topic_id?: string
          name?: string
          description?: string | null
          display_order?: number
          is_active?: boolean
          updated_at?: string
          created_by?: string | null
        }
        Relationships: []
      }
      questions: {
        Row: {
          id: string
          topic_id: string
          subtopic_id: string | null
          question_text: string
          question_type: QuestionType
          correct_answer: string
          explanation: string | null
          difficulty: string | null
          display_order: number
          is_active: boolean
          created_at: string
          updated_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          topic_id: string
          subtopic_id?: string | null
          question_text: string
          question_type: QuestionType
          correct_answer: string
          explanation?: string | null
          difficulty?: string | null
          display_order?: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          topic_id?: string
          subtopic_id?: string | null
          question_text?: string
          question_type?: QuestionType
          correct_answer?: string
          explanation?: string | null
          difficulty?: string | null
          display_order?: number
          is_active?: boolean
          updated_at?: string
          created_by?: string | null
        }
        Relationships: []
      }
      question_options: {
        Row: {
          id: string
          question_id: string
          option_key: string
          option_text: string
          display_order: number
          created_at: string
        }
        Insert: {
          id?: string
          question_id: string
          option_key: string
          option_text: string
          display_order: number
          created_at?: string
        }
        Update: {
          id?: string
          question_id?: string
          option_key?: string
          option_text?: string
          display_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "question_options_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          }
        ]
      }
      learning_resources: {
        Row: {
          id: string
          topic_id: string
          subtopic_id: string | null
          title: string
          url: string
          resource_type: string
          description: string | null
          is_active: boolean
          created_at: string
          updated_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          topic_id: string
          subtopic_id?: string | null
          title: string
          url: string
          resource_type?: string
          description?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          topic_id?: string
          subtopic_id?: string | null
          title?: string
          url?: string
          resource_type?: string
          description?: string | null
          is_active?: boolean
          updated_at?: string
          created_by?: string | null
        }
        Relationships: []
      }
      exam_attempts: {
        Row: {
          id: string
          user_id: string
          topic_id: string
          started_at: string
          ended_at: string | null
          attempt_number: number
          total_questions: number
          correct_answers: number
          wrong_answers: number
          score_percentage: number | null
          time_taken_seconds: number | null
          status: AttemptStatus
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          topic_id: string
          started_at?: string
          ended_at?: string | null
          attempt_number: number
          total_questions: number
          correct_answers?: number
          wrong_answers?: number
          score_percentage?: number | null
          time_taken_seconds?: number | null
          status?: AttemptStatus
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          topic_id?: string
          started_at?: string
          ended_at?: string | null
          attempt_number?: number
          total_questions?: number
          correct_answers?: number
          wrong_answers?: number
          score_percentage?: number | null
          time_taken_seconds?: number | null
          status?: AttemptStatus
        }
        Relationships: []
      }
      attempt_answers: {
        Row: {
          id: string
          attempt_id: string
          question_id: string
          selected_answer: string | null
          correct_answer: string
          is_correct: boolean
          answered_at: string | null
          question_order: number
          created_at: string
        }
        Insert: {
          id?: string
          attempt_id: string
          question_id: string
          selected_answer?: string | null
          correct_answer: string
          is_correct: boolean
          answered_at?: string | null
          question_order: number
          created_at?: string
        }
        Update: {
          id?: string
          attempt_id?: string
          question_id?: string
          selected_answer?: string | null
          correct_answer?: string
          is_correct?: boolean
          answered_at?: string | null
          question_order?: number
        }
        Relationships: []
      }
      topic_scores: {
        Row: {
          id: string
          attempt_id: string
          subtopic_id: string
          score: number
          correct_answers: number
          wrong_answers: number
          percentage: number
          created_at: string
        }
        Insert: {
          id?: string
          attempt_id: string
          subtopic_id: string
          score?: number
          correct_answers?: number
          wrong_answers?: number
          percentage?: number
          created_at?: string
        }
        Update: {
          id?: string
          attempt_id?: string
          subtopic_id?: string
          score?: number
          correct_answers?: number
          wrong_answers?: number
          percentage?: number
        }
        Relationships: []
      }
      user_sessions: {
        Row: {
          id: string
          user_id: string
          session_token: string
          created_at: string
          last_activity_at: string
          is_active: boolean
        }
        Insert: {
          id?: string
          user_id: string
          session_token: string
          created_at?: string
          last_activity_at?: string
          is_active?: boolean
        }
        Update: {
          id?: string
          user_id?: string
          session_token?: string
          last_activity_at?: string
          is_active?: boolean
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
