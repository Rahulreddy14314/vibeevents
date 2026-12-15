export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "volunteer" | "admin";
export type EventType = "concert" | "comic_con" | "other";
export type EventStatus = "draft" | "open" | "closed" | "completed";
export type ApplicationStatus =
  | "pending"
  | "accepted"
  | "waitlisted"
  | "rejected"
  | "withdrawn";
export type ApplicationDayStatus = "available" | "confirmed" | "declined";

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
};

export type EventRow = {
  id: string;
  slug: string;
  title: string;
  type: EventType;
  tagline: string;
  description: string;
  venue: string;
  city: string;
  venue_map_url: string | null;
  perks: string[];
  poster_url: string | null;
  banner_url: string | null;
  accent_color: string;
  registration_deadline: string;
  status: EventStatus;
  created_at: string;
};

export type EventDay = {
  id: string;
  event_id: string;
  day_date: string;
  label: string;
  start_time: string;
  end_time: string;
  call_time: string;
};

export type EventRole = {
  id: string;
  event_id: string;
  name: string;
  description: string;
  slots_total: number;
};

export type EventWithRelations = EventRow & {
  event_days: EventDay[];
  event_roles: EventRole[];
};

export type ApplicationRow = {
  id: string;
  event_id: string;
  user_id: string;
  status: ApplicationStatus;
  assigned_role_id: string | null;
  full_name: string;
  email: string;
  phone: string;
  whatsapp: string;
  dob: string;
  gender: string;
  college: string;
  course: string;
  year_of_study: string;
  roll_no: string;
  city: string;
  emergency_name: string;
  emergency_phone: string;
  emergency_relation: string;
  tshirt_size: string;
  dietary: string;
  medical_notes: string | null;
  prior_experience: string | null;
  why_volunteer: string;
  skills: string[];
  preferred_role_ids: string[];
  govt_id_url: string;
  college_id_url: string;
  terms_accepted: boolean;
  acknowledgement_accepted: boolean;
  e_signature: string;
  accepted_at: string | null;
  ip_address: string | null;
  admin_notes: string | null;
  admin_message: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ApplicationDay = {
  application_id: string;
  event_day_id: string;
  status: ApplicationDayStatus;
};

export type AttendanceRow = {
  id: string;
  application_id: string;
  event_day_id: string;
  checked_in_at: string | null;
  checked_out_at: string | null;
};

export type NotificationRow = {
  id: string;
  user_id: string;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  created_at: string;
};

export type AuditLogRow = {
  id: string;
  actor_id: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  meta: Json;
  created_at: string;
};

export type ApplicationWithRelations = ApplicationRow & {
  events?: EventWithRelations | null;
  assigned_role?: EventRole | null;
  application_days?: (ApplicationDay & { event_days?: EventDay | null })[];
  attendance?: AttendanceRow[];
};

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & { id: string };
        Update: Partial<Profile>;
        Relationships: [];
      };
      events: {
        Row: EventRow;
        Insert: Omit<EventRow, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<EventRow>;
        Relationships: [];
      };
      event_days: {
        Row: EventDay;
        Insert: Omit<EventDay, "id"> & { id?: string };
        Update: Partial<EventDay>;
        Relationships: [
          {
            foreignKeyName: "event_days_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          }
        ];
      };
      event_roles: {
        Row: EventRole;
        Insert: Omit<EventRole, "id"> & { id?: string };
        Update: Partial<EventRole>;
        Relationships: [
          {
            foreignKeyName: "event_roles_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          }
        ];
      };
      applications: {
        Row: ApplicationRow;
        Insert: Omit<
          ApplicationRow,
          "id" | "created_at" | "updated_at" | "status"
        > & {
          id?: string;
          status?: ApplicationStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<ApplicationRow>;
        Relationships: [
          {
            foreignKeyName: "applications_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "applications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "applications_assigned_role_id_fkey";
            columns: ["assigned_role_id"];
            isOneToOne: false;
            referencedRelation: "event_roles";
            referencedColumns: ["id"];
          }
        ];
      };
      application_days: {
        Row: ApplicationDay;
        Insert: ApplicationDay;
        Update: Partial<ApplicationDay>;
        Relationships: [
          {
            foreignKeyName: "application_days_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: false;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "application_days_event_day_id_fkey";
            columns: ["event_day_id"];
            isOneToOne: false;
            referencedRelation: "event_days";
            referencedColumns: ["id"];
          }
        ];
      };
      attendance: {
        Row: AttendanceRow;
        Insert: Omit<AttendanceRow, "id" | "checked_in_at" | "checked_out_at"> & {
          id?: string;
          checked_in_at?: string | null;
          checked_out_at?: string | null;
        };
        Update: Partial<AttendanceRow>;
        Relationships: [
          {
            foreignKeyName: "attendance_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: false;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_event_day_id_fkey";
            columns: ["event_day_id"];
            isOneToOne: false;
            referencedRelation: "event_days";
            referencedColumns: ["id"];
          }
        ];
      };
      notifications: {
        Row: NotificationRow;
        Insert: Omit<NotificationRow, "id" | "created_at" | "read"> & {
          id?: string;
          read?: boolean;
          created_at?: string;
        };
        Update: Partial<NotificationRow>;
        Relationships: [];
      };
      audit_log: {
        Row: AuditLogRow;
        Insert: Omit<AuditLogRow, "id" | "created_at" | "entity_id" | "meta"> & {
          id?: string;
          entity_id?: string | null;
          meta?: Json;
          created_at?: string;
        };
        Update: Partial<AuditLogRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: {
      user_role: UserRole;
      event_type: EventType;
      event_status: EventStatus;
      application_status: ApplicationStatus;
      application_day_status: ApplicationDayStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};
