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
      reports: {
        Row: {
          id: string;
          public_id: string;
          created_at: string;
          workload_data: Json;
          calculation_result: Json;
          pricing_catalog_version: string | null;
          pricing_checked_at: string | null;
          is_public: boolean;
          manage_token_hash: string | null;
        };
        Insert: {
          id?: string;
          public_id: string;
          created_at?: string;
          workload_data: Json;
          calculation_result: Json;
          pricing_catalog_version?: string | null;
          pricing_checked_at?: string | null;
          is_public?: boolean;
          manage_token_hash?: string | null;
        };
        Update: {
          id?: string;
          public_id?: string;
          created_at?: string;
          workload_data?: Json;
          calculation_result?: Json;
          pricing_catalog_version?: string | null;
          pricing_checked_at?: string | null;
          is_public?: boolean;
          manage_token_hash?: string | null;
        };
        Relationships: [];
      };
      leads: {
        Row: {
          id: string;
          report_id: string;
          email: string;
          company_name: string | null;
          role: string | null;
          monthly_spend_band: string | null;
          consent: boolean;
          consent_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          report_id: string;
          email: string;
          company_name?: string | null;
          role?: string | null;
          monthly_spend_band?: string | null;
          consent?: boolean;
          consent_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          report_id?: string;
          email?: string;
          company_name?: string | null;
          role?: string | null;
          monthly_spend_band?: string | null;
          consent?: boolean;
          consent_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
