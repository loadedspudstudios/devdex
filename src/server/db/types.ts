
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "connection_secrets": {
                  Row: {
                    "auth_tag": string,"ciphertext": string,"connection_id": string,"iv": string,"key_version": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth_tag": string,"ciphertext": string,"connection_id": string,"iv": string,"key_version"?: number,"updated_at"?: string
                  }
                  Update: {
                    "auth_tag"?: string,"ciphertext"?: string,"connection_id"?: string,"iv"?: string,"key_version"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "connection_secrets_connection_id_fkey"
      columns: ["connection_id"]
isOneToOne: true
      referencedRelation: "connections"
      referencedColumns: ["id"]
    }
                  ]
                },"connections": {
                  Row: {
                    "account_handle": string | null,"created_at": string,"created_by": string | null,"display_name": string,"expires_at": string | null,"id": string,"last_checked_at": string | null,"last_error": string | null,"platform_key": string,"scopes": (string)[] | null,"status": string,"studio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_handle"?: string | null,"created_at"?: string,"created_by"?: string | null,"display_name": string,"expires_at"?: string | null,"id"?: string,"last_checked_at"?: string | null,"last_error"?: string | null,"platform_key": string,"scopes"?: (string)[] | null,"status"?: string,"studio_id": string
                  }
                  Update: {
                    "account_handle"?: string | null,"created_at"?: string,"created_by"?: string | null,"display_name"?: string,"expires_at"?: string | null,"id"?: string,"last_checked_at"?: string | null,"last_error"?: string | null,"platform_key"?: string,"scopes"?: (string)[] | null,"status"?: string,"studio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "connections_platform_key_fkey"
      columns: ["platform_key"]
isOneToOne: false
      referencedRelation: "platforms"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "connections_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"destinations": {
                  Row: {
                    "connection_id": string,"created_at": string,"enabled": boolean,"id": string,"label": string,"studio_id": string,"target": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "connection_id": string,"created_at"?: string,"enabled"?: boolean,"id"?: string,"label": string,"studio_id": string,"target"?: NonNullable<Json>
                  }
                  Update: {
                    "connection_id"?: string,"created_at"?: string,"enabled"?: boolean,"id"?: string,"label"?: string,"studio_id"?: string,"target"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "destinations_connection_id_fkey"
      columns: ["connection_id"]
isOneToOne: false
      referencedRelation: "connections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "destinations_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"dev_log_media": {
                  Row: {
                    "asset_id": string,"dev_log_id": string,"position": number,"studio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "asset_id": string,"dev_log_id": string,"position"?: number,"studio_id": string
                  }
                  Update: {
                    "asset_id"?: string,"dev_log_id"?: string,"position"?: number,"studio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dev_log_media_asset_id_fkey"
      columns: ["asset_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dev_log_media_dev_log_id_fkey"
      columns: ["dev_log_id"]
isOneToOne: false
      referencedRelation: "dev_logs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dev_log_media_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"dev_logs": {
                  Row: {
                    "author_id": string | null,"body_json": NonNullable<Json>,"body_text": string,"created_at": string,"game_id": string,"id": string,"published_at": string | null,"search": unknown,"status": Database["public"]['Enums']["dev_log_status"],"studio_id": string,"template_id": string | null,"title": string,"updated_at": string,"version_tag": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body_json"?: NonNullable<Json>,"body_text"?: string,"created_at"?: string,"game_id": string,"id"?: string,"published_at"?: string | null,"search"?: never,"status"?: Database["public"]['Enums']["dev_log_status"],"studio_id": string,"template_id"?: string | null,"title": string,"updated_at"?: string,"version_tag"?: string | null
                  }
                  Update: {
                    "author_id"?: string | null,"body_json"?: NonNullable<Json>,"body_text"?: string,"created_at"?: string,"game_id"?: string,"id"?: string,"published_at"?: string | null,"search"?: never,"status"?: Database["public"]['Enums']["dev_log_status"],"studio_id"?: string,"template_id"?: string | null,"title"?: string,"updated_at"?: string,"version_tag"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "dev_logs_game_id_fkey"
      columns: ["game_id"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dev_logs_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dev_logs_template_fk"
      columns: ["template_id"]
isOneToOne: false
      referencedRelation: "templates"
      referencedColumns: ["id"]
    }
                  ]
                },"game_media": {
                  Row: {
                    "asset_id": string,"game_id": string,"role": string,"studio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "asset_id": string,"game_id": string,"role": string,"studio_id": string
                  }
                  Update: {
                    "asset_id"?: string,"game_id"?: string,"role"?: string,"studio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_media_asset_id_fkey"
      columns: ["asset_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_media_game_id_fkey"
      columns: ["game_id"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_media_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"games": {
                  Row: {
                    "accent_color": string | null,"archived_at": string | null,"created_at": string,"description": string | null,"dex_number": number | null,"id": string,"sort_order": number,"splash_asset_id": string | null,"status": Database["public"]['Enums']["game_status"],"studio_id": string,"tagline": string | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accent_color"?: string | null,"archived_at"?: string | null,"created_at"?: string,"description"?: string | null,"dex_number"?: number | null,"id"?: string,"sort_order"?: number,"splash_asset_id"?: string | null,"status"?: Database["public"]['Enums']["game_status"],"studio_id": string,"tagline"?: string | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "accent_color"?: string | null,"archived_at"?: string | null,"created_at"?: string,"description"?: string | null,"dex_number"?: number | null,"id"?: string,"sort_order"?: number,"splash_asset_id"?: string | null,"status"?: Database["public"]['Enums']["game_status"],"studio_id"?: string,"tagline"?: string | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "games_splash_asset_id_fkey"
      columns: ["splash_asset_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "games_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"media_assets": {
                  Row: {
                    "alt_text": string | null,"bytes": number,"created_at": string,"height": number | null,"id": string,"mime_type": string,"storage_path": string,"studio_id": string,"uploaded_by": string | null,"width": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_text"?: string | null,"bytes": number,"created_at"?: string,"height"?: number | null,"id"?: string,"mime_type": string,"storage_path": string,"studio_id": string,"uploaded_by"?: string | null,"width"?: number | null
                  }
                  Update: {
                    "alt_text"?: string | null,"bytes"?: number,"created_at"?: string,"height"?: number | null,"id"?: string,"mime_type"?: string,"storage_path"?: string,"studio_id"?: string,"uploaded_by"?: string | null,"width"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "media_assets_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"platforms": {
                  Row: {
                    "auth_type": string,"char_limit": number | null,"enabled": boolean,"key": string,"max_images": number | null,"name": string,"supports_scheduling": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "auth_type": string,"char_limit"?: number | null,"enabled"?: boolean,"key": string,"max_images"?: number | null,"name": string,"supports_scheduling"?: boolean
                  }
                  Update: {
                    "auth_type"?: string,"char_limit"?: number | null,"enabled"?: boolean,"key"?: string,"max_images"?: number | null,"name"?: string,"supports_scheduling"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "active_studio_id": string | null,"created_at": string,"display_name": string | null,"id": string,"preferences": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active_studio_id"?: string | null,"created_at"?: string,"display_name"?: string | null,"id": string,"preferences"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "active_studio_id"?: string | null,"created_at"?: string,"display_name"?: string | null,"id"?: string,"preferences"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_active_studio_id_fkey"
      columns: ["active_studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"publishing_profile_destinations": {
                  Row: {
                    "destination_id": string,"profile_id": string,"studio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "destination_id": string,"profile_id": string,"studio_id": string
                  }
                  Update: {
                    "destination_id"?: string,"profile_id"?: string,"studio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "publishing_profile_destinations_destination_id_fkey"
      columns: ["destination_id"]
isOneToOne: false
      referencedRelation: "destinations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "publishing_profile_destinations_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "publishing_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "publishing_profile_destinations_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"publishing_profiles": {
                  Row: {
                    "created_at": string,"game_id": string | null,"id": string,"name": string,"studio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"game_id"?: string | null,"id"?: string,"name": string,"studio_id": string
                  }
                  Update: {
                    "created_at"?: string,"game_id"?: string | null,"id"?: string,"name"?: string,"studio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "publishing_profiles_game_id_fkey"
      columns: ["game_id"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "publishing_profiles_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"publishing_queue": {
                  Row: {
                    "created_at": string,"dev_log_id": string,"finished_at": string | null,"id": string,"idempotency_key": string,"requested_by": string | null,"scheduled_for": string | null,"started_at": string | null,"status": Database["public"]['Enums']["job_status"],"studio_id": string,"triggered_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dev_log_id": string,"finished_at"?: string | null,"id"?: string,"idempotency_key": string,"requested_by"?: string | null,"scheduled_for"?: string | null,"started_at"?: string | null,"status"?: Database["public"]['Enums']["job_status"],"studio_id": string,"triggered_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"dev_log_id"?: string,"finished_at"?: string | null,"id"?: string,"idempotency_key"?: string,"requested_by"?: string | null,"scheduled_for"?: string | null,"started_at"?: string | null,"status"?: Database["public"]['Enums']["job_status"],"studio_id"?: string,"triggered_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "publishing_queue_dev_log_id_fkey"
      columns: ["dev_log_id"]
isOneToOne: false
      referencedRelation: "dev_logs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "publishing_queue_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"publishing_results": {
                  Row: {
                    "attempts": number,"destination_id": string,"error_code": string | null,"error_message": string | null,"external_id": string | null,"external_url": string | null,"id": string,"last_attempt_at": string | null,"queue_id": string,"rendered_payload": Json | null,"status": Database["public"]['Enums']["result_status"],"studio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"destination_id": string,"error_code"?: string | null,"error_message"?: string | null,"external_id"?: string | null,"external_url"?: string | null,"id"?: string,"last_attempt_at"?: string | null,"queue_id": string,"rendered_payload"?: Json | null,"status"?: Database["public"]['Enums']["result_status"],"studio_id": string
                  }
                  Update: {
                    "attempts"?: number,"destination_id"?: string,"error_code"?: string | null,"error_message"?: string | null,"external_id"?: string | null,"external_url"?: string | null,"id"?: string,"last_attempt_at"?: string | null,"queue_id"?: string,"rendered_payload"?: Json | null,"status"?: Database["public"]['Enums']["result_status"],"studio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "publishing_results_destination_id_fkey"
      columns: ["destination_id"]
isOneToOne: false
      referencedRelation: "destinations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "publishing_results_queue_id_fkey"
      columns: ["queue_id"]
isOneToOne: false
      referencedRelation: "publishing_queue"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "publishing_results_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"rate_limits": {
                  Row: {
                    "hits": number,"key": string,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hits"?: number,"key": string,"window_start": string
                  }
                  Update: {
                    "hits"?: number,"key"?: string,"window_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"studio_members": {
                  Row: {
                    "created_at": string,"role": Database["public"]['Enums']["studio_role"],"studio_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"role"?: Database["public"]['Enums']["studio_role"],"studio_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"role"?: Database["public"]['Enums']["studio_role"],"studio_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "studio_members_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"studios": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"owner_id": string,"settings": NonNullable<Json>,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"owner_id": string,"settings"?: NonNullable<Json>,"slug": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"owner_id"?: string,"settings"?: NonNullable<Json>,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"templates": {
                  Row: {
                    "body_json": NonNullable<Json>,"created_at": string,"default_profile_id": string | null,"id": string,"name": string,"studio_id": string,"title_pattern": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body_json"?: NonNullable<Json>,"created_at"?: string,"default_profile_id"?: string | null,"id"?: string,"name": string,"studio_id": string,"title_pattern"?: string,"updated_at"?: string
                  }
                  Update: {
                    "body_json"?: NonNullable<Json>,"created_at"?: string,"default_profile_id"?: string | null,"id"?: string,"name"?: string,"studio_id"?: string,"title_pattern"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "templates_default_profile_id_fkey"
      columns: ["default_profile_id"]
isOneToOne: false
      referencedRelation: "publishing_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "templates_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"themes": {
                  Row: {
                    "created_at": string,"id": string,"key": string | null,"name": string,"studio_id": string | null,"tokens": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"key"?: string | null,"name": string,"studio_id"?: string | null,"tokens": NonNullable<Json>
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"key"?: string | null,"name"?: string,"studio_id"?: string | null,"tokens"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "themes_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "hit_rate_limit":
{ Args: { "bucket": string,"max_hits": number,"window_seconds": number }; Returns: boolean
                           },
"is_studio_member":
{ Args: { "min_role"?: Database["public"]['Enums']["studio_role"],"sid": string }; Returns: boolean
                           },
"storage_studio_id":
{ Args: { "object_name": string }; Returns: string
                           }
          }
          Enums: {
            "dev_log_status": "draft"|"queued"|"publishing"|"published"|"partial"|"failed","game_status": "concept"|"prototype"|"alpha"|"beta"|"early_access"|"released"|"paused","job_status": "pending"|"running"|"succeeded"|"partial"|"failed"|"cancelled","result_status": "pending"|"running"|"succeeded"|"failed"|"skipped","studio_role": "owner"|"editor"|"viewer"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "dev_log_status": ["draft", "queued", "publishing", "published", "partial", "failed"],"game_status": ["concept", "prototype", "alpha", "beta", "early_access", "released", "paused"],"job_status": ["pending", "running", "succeeded", "partial", "failed", "cancelled"],"result_status": ["pending", "running", "succeeded", "failed", "skipped"],"studio_role": ["owner", "editor", "viewer"]
          }
        }
} as const
