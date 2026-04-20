/**
 * Types TypeScript — miroir des tables Supabase
 *
 * Chaque interface représente une ligne d'une table. Quand tu modifies
 * supabase/schema.sql, pense à mettre à jour ce fichier en parallèle.
 *
 * TypeScript utilise ces types pour vérifier que ton code manipule bien
 * les bons champs (ex: empêche d'accéder à `tenants.unknown_field`).
 */

export interface Tenant {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  welcome_title: string | null;
  welcome_text: string | null;
  logo_url: string | null;
  primary_color: string;
  accent_color: string;
  google_review_url: string | null;
  instagram_handle: string | null;
  whatsapp_number: string | null;
  address_line1: string | null;
  address_line2: string | null;
  hours_json: HoursEntry[] | null;
  admin_password: string;
  tier: 'essentiel' | 'premium' | 'tout-en-un';
  loyalty_points_per_euro: number;
  loyalty_reward_threshold: number;
  loyalty_reward_label: string;
  created_at: string;
}

export interface HoursEntry {
  day: string;
  hours: string;
  closed?: boolean;
}

export interface MenuCategory {
  id: string;
  tenant_id: string;
  name: string;
  display_order: number;
  created_at: string;
}

export interface MenuItem {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price_cents: number;
  photo_url: string | null;
  is_signature: boolean;
  is_available: boolean;
  display_order: number;
  created_at: string;
}

export interface LoyaltyCustomer {
  id: string;
  tenant_id: string;
  phone: string;
  points: number;
  created_at: string;
  last_visit: string;
}

export interface LoyaltyTransaction {
  id: string;
  customer_id: string;
  tenant_id: string;
  type: 'earn' | 'redeem' | 'adjust';
  amount_spent_cents: number | null;
  points_change: number;
  note: string | null;
  created_at: string;
}

export interface AnalyticsEvent {
  id: string;
  tenant_id: string;
  event_type:
    | 'page_view'
    | 'menu_click'
    | 'review_click'
    | 'whatsapp_click'
    | 'instagram_click'
    | 'loyalty_join'
    | 'loyalty_check';
  metadata: Record<string, unknown> | null;
  created_at: string;
}

/**
 * Type spécial pour le client Supabase — il sait quelles tables existent
 * et vérifie les types quand on fait des requêtes.
 */
export interface Database {
  public: {
    Tables: {
      tenants: { Row: Tenant; Insert: Partial<Tenant>; Update: Partial<Tenant> };
      menu_categories: { Row: MenuCategory; Insert: Partial<MenuCategory>; Update: Partial<MenuCategory> };
      menu_items: { Row: MenuItem; Insert: Partial<MenuItem>; Update: Partial<MenuItem> };
      loyalty_customers: { Row: LoyaltyCustomer; Insert: Partial<LoyaltyCustomer>; Update: Partial<LoyaltyCustomer> };
      loyalty_transactions: { Row: LoyaltyTransaction; Insert: Partial<LoyaltyTransaction>; Update: Partial<LoyaltyTransaction> };
      analytics_events: { Row: AnalyticsEvent; Insert: Partial<AnalyticsEvent>; Update: Partial<AnalyticsEvent> };
    };
  };
}

/**
 * Type composite : un tenant avec son menu complet déjà joint
 * (utilisé par la page landing pour tout charger d'un coup)
 */
export interface TenantWithMenu extends Tenant {
  categories: (MenuCategory & { items: MenuItem[] })[];
}
