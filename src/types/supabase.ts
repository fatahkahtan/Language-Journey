import type {
  ActivityStatus,
  ActivityType,
  DifficultyLevel,
  GoalStatus,
  LanguageCode,
  MasteryStatus,
  ResourceCategory,
  ResourceStatus,
  ReviewResult,
  SkillType,
} from './index';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          timezone: string;
          daily_target_minutes: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name: string;
          timezone?: string;
          daily_target_minutes?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          timezone?: string;
          daily_target_minutes?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      languages: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          code: LanguageCode;
          current_level: string;
          target_level: string;
          learning_objective: string;
          active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          code: LanguageCode;
          current_level: string;
          target_level: string;
          learning_objective: string;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          code?: LanguageCode;
          current_level?: string;
          target_level?: string;
          learning_objective?: string;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'languages_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      learning_schedules: {
        Row: {
          id: string;
          user_id: string;
          language_id: string;
          day_of_week: number;
          active: boolean;
        };
        Insert: {
          id?: string;
          user_id: string;
          language_id: string;
          day_of_week: number;
          active?: boolean;
        };
        Update: {
          id?: string;
          user_id?: string;
          language_id?: string;
          day_of_week?: number;
          active?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'learning_schedules_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'learning_schedules_language_id_fkey';
            columns: ['language_id'];
            isOneToOne: false;
            referencedRelation: 'languages';
            referencedColumns: ['id'];
          },
        ];
      };
      scheduled_classes: {
        Row: {
          id: string;
          user_id: string;
          language_id: string;
          day_of_week: number;
          start_time: string;
          end_time: string;
          title: string;
          notes: string | null;
          active: boolean;
        };
        Insert: {
          id?: string;
          user_id: string;
          language_id: string;
          day_of_week: number;
          start_time: string;
          end_time: string;
          title: string;
          notes?: string | null;
          active?: boolean;
        };
        Update: {
          id?: string;
          user_id?: string;
          language_id?: string;
          day_of_week?: number;
          start_time?: string;
          end_time?: string;
          title?: string;
          notes?: string | null;
          active?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'scheduled_classes_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'scheduled_classes_language_id_fkey';
            columns: ['language_id'];
            isOneToOne: false;
            referencedRelation: 'languages';
            referencedColumns: ['id'];
          },
        ];
      };
      daily_activities: {
        Row: {
          id: string;
          user_id: string;
          language_id: string;
          title: string;
          activity_type: ActivityType;
          scheduled_date: string;
          target_duration: number;
          actual_duration: number | null;
          status: ActivityStatus;
          notes: string | null;
          completed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          language_id: string;
          title: string;
          activity_type: ActivityType;
          scheduled_date: string;
          target_duration: number;
          actual_duration?: number | null;
          status?: ActivityStatus;
          notes?: string | null;
          completed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          language_id?: string;
          title?: string;
          activity_type?: ActivityType;
          scheduled_date?: string;
          target_duration?: number;
          actual_duration?: number | null;
          status?: ActivityStatus;
          notes?: string | null;
          completed_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'daily_activities_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'daily_activities_language_id_fkey';
            columns: ['language_id'];
            isOneToOne: false;
            referencedRelation: 'languages';
            referencedColumns: ['id'];
          },
        ];
      };
      learning_logs: {
        Row: {
          id: string;
          user_id: string;
          language_id: string;
          activity_type: ActivityType;
          duration_minutes: number;
          activity_date: string;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          language_id: string;
          activity_type: ActivityType;
          duration_minutes: number;
          activity_date: string;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          language_id?: string;
          activity_type?: ActivityType;
          duration_minutes?: number;
          activity_date?: string;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'learning_logs_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'learning_logs_language_id_fkey';
            columns: ['language_id'];
            isOneToOne: false;
            referencedRelation: 'languages';
            referencedColumns: ['id'];
          },
        ];
      };
      daily_reflections: {
        Row: {
          id: string;
          user_id: string;
          language_id: string;
          reflection_date: string;
          what_learned: string;
          difficulties: string | null;
          tomorrow_focus: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          language_id: string;
          reflection_date: string;
          what_learned: string;
          difficulties?: string | null;
          tomorrow_focus?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          language_id?: string;
          reflection_date?: string;
          what_learned?: string;
          difficulties?: string | null;
          tomorrow_focus?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'daily_reflections_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'daily_reflections_language_id_fkey';
            columns: ['language_id'];
            isOneToOne: false;
            referencedRelation: 'languages';
            referencedColumns: ['id'];
          },
        ];
      };
      vocabulary: {
        Row: {
          id: string;
          user_id: string;
          language_id: string;
          word: string;
          pronunciation: string | null;
          meaning: string;
          example_sentence: string | null;
          example_translation: string | null;
          category: string | null;
          source: string | null;
          mastery_status: MasteryStatus;
          review_interval: number;
          next_review_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          language_id: string;
          word: string;
          pronunciation?: string | null;
          meaning: string;
          example_sentence?: string | null;
          example_translation?: string | null;
          category?: string | null;
          source?: string | null;
          mastery_status?: MasteryStatus;
          review_interval?: number;
          next_review_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          language_id?: string;
          word?: string;
          pronunciation?: string | null;
          meaning?: string;
          example_sentence?: string | null;
          example_translation?: string | null;
          category?: string | null;
          source?: string | null;
          mastery_status?: MasteryStatus;
          review_interval?: number;
          next_review_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'vocabulary_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'vocabulary_language_id_fkey';
            columns: ['language_id'];
            isOneToOne: false;
            referencedRelation: 'languages';
            referencedColumns: ['id'];
          },
        ];
      };
      vocabulary_reviews: {
        Row: {
          id: string;
          user_id: string;
          vocabulary_id: string;
          review_date: string;
          result: ReviewResult;
          previous_interval: number;
          next_interval: number;
          next_review_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          vocabulary_id: string;
          review_date?: string;
          result: ReviewResult;
          previous_interval: number;
          next_interval: number;
          next_review_at: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          vocabulary_id?: string;
          review_date?: string;
          result?: ReviewResult;
          previous_interval?: number;
          next_interval?: number;
          next_review_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'vocabulary_reviews_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'vocabulary_reviews_vocabulary_id_fkey';
            columns: ['vocabulary_id'];
            isOneToOne: false;
            referencedRelation: 'vocabulary';
            referencedColumns: ['id'];
          },
        ];
      };
      resources: {
        Row: {
          id: string;
          user_id: string;
          language_id: string;
          title: string;
          url: string;
          category: ResourceCategory;
          difficulty: DifficultyLevel;
          estimated_duration: number | null;
          description: string | null;
          status: ResourceStatus;
          personal_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          language_id: string;
          title: string;
          url: string;
          category: ResourceCategory;
          difficulty?: DifficultyLevel;
          estimated_duration?: number | null;
          description?: string | null;
          status?: ResourceStatus;
          personal_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          language_id?: string;
          title?: string;
          url?: string;
          category?: ResourceCategory;
          difficulty?: DifficultyLevel;
          estimated_duration?: number | null;
          description?: string | null;
          status?: ResourceStatus;
          personal_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'resources_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'resources_language_id_fkey';
            columns: ['language_id'];
            isOneToOne: false;
            referencedRelation: 'languages';
            referencedColumns: ['id'];
          },
        ];
      };
      practice_sessions: {
        Row: {
          id: string;
          user_id: string;
          language_id: string;
          skill_type: SkillType;
          title: string;
          prompt: string | null;
          written_answer: string | null;
          recording_path: string | null;
          duration_minutes: number | null;
          self_rating: number | null;
          notes: string | null;
          practice_date: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          language_id: string;
          skill_type: SkillType;
          title: string;
          prompt?: string | null;
          written_answer?: string | null;
          recording_path?: string | null;
          duration_minutes?: number | null;
          self_rating?: number | null;
          notes?: string | null;
          practice_date?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          language_id?: string;
          skill_type?: SkillType;
          title?: string;
          prompt?: string | null;
          written_answer?: string | null;
          recording_path?: string | null;
          duration_minutes?: number | null;
          self_rating?: number | null;
          notes?: string | null;
          practice_date?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'practice_sessions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'practice_sessions_language_id_fkey';
            columns: ['language_id'];
            isOneToOne: false;
            referencedRelation: 'languages';
            referencedColumns: ['id'];
          },
        ];
      };
      assessments: {
        Row: {
          id: string;
          user_id: string;
          language_id: string;
          assessment_type: string;
          score: number;
          maximum_score: number | null;
          assessment_date: string;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          language_id: string;
          assessment_type: string;
          score: number;
          maximum_score?: number | null;
          assessment_date: string;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          language_id?: string;
          assessment_type?: string;
          score?: number;
          maximum_score?: number | null;
          assessment_date?: string;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'assessments_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'assessments_language_id_fkey';
            columns: ['language_id'];
            isOneToOne: false;
            referencedRelation: 'languages';
            referencedColumns: ['id'];
          },
        ];
      };
      goals: {
        Row: {
          id: string;
          user_id: string;
          language_id: string;
          title: string;
          goal_type: string;
          target_value: number;
          current_value: number;
          deadline: string | null;
          status: GoalStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          language_id: string;
          title: string;
          goal_type: string;
          target_value: number;
          current_value?: number;
          deadline?: string | null;
          status?: GoalStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          language_id?: string;
          title?: string;
          goal_type?: string;
          target_value?: number;
          current_value?: number;
          deadline?: string | null;
          status?: GoalStatus;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'goals_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'goals_language_id_fkey';
            columns: ['language_id'];
            isOneToOne: false;
            referencedRelation: 'languages';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      language_code: LanguageCode;
      activity_type: ActivityType;
      activity_status: ActivityStatus;
      mastery_status: MasteryStatus;
      review_result: ReviewResult;
      resource_category: ResourceCategory;
      resource_status: ResourceStatus;
      difficulty_level: DifficultyLevel;
      skill_type: SkillType;
      goal_status: GoalStatus;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export type PublicSchema = Database['public'];

export type Tables<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Row'];

export type TablesInsert<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Insert'];

export type TablesUpdate<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Update'];
