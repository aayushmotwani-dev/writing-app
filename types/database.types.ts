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
          email: string | null;
          display_name: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email?: string | null;
          display_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string | null;
          display_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      books: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          subtitle: string | null;
          genre: string | null;
          synopsis: string | null;
          cover_gradient: string | null;
          active_structure: string | null;
          acts: Json;
          beats: Json;
          characters: Json;
          snippets: Json;
          references: Json;
          neural_nodes: Json;
          neural_edges: Json;
          manuscript: string | null;
          last_edited: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          title?: string;
          subtitle?: string | null;
          genre?: string | null;
          synopsis?: string | null;
          cover_gradient?: string | null;
          active_structure?: string | null;
          acts?: Json;
          beats?: Json;
          characters?: Json;
          snippets?: Json;
          references?: Json;
          neural_nodes?: Json;
          neural_edges?: Json;
          manuscript?: string | null;
          last_edited?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          subtitle?: string | null;
          genre?: string | null;
          synopsis?: string | null;
          cover_gradient?: string | null;
          active_structure?: string | null;
          acts?: Json;
          beats?: Json;
          characters?: Json;
          snippets?: Json;
          references?: Json;
          neural_nodes?: Json;
          neural_edges?: Json;
          manuscript?: string | null;
          last_edited?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
