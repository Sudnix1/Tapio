-- ============================================================================
-- TAPIO — Schéma de base de données + données initiales pour Maison Gahfif
-- ============================================================================
-- À exécuter dans le SQL Editor de Supabase une fois le projet créé.
-- Ce script est idempotent : tu peux le relancer, il supprime et recrée tout.

-- Nettoyage complet (retirer ces 6 lignes si tu veux préserver des données existantes)
DROP TABLE IF EXISTS analytics_events CASCADE;
DROP TABLE IF EXISTS loyalty_transactions CASCADE;
DROP TABLE IF EXISTS loyalty_customers CASCADE;
DROP TABLE IF EXISTS menu_items CASCADE;
DROP TABLE IF EXISTS menu_categories CASCADE;
DROP TABLE IF EXISTS tenants CASCADE;

-- ============================================================================
-- 1. tenants — les restaurateurs clients de Tapio
-- ============================================================================
CREATE TABLE tenants (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            TEXT NOT NULL UNIQUE,           -- ex: "gahfif", utilisé dans l'URL
  name            TEXT NOT NULL,                  -- ex: "Maison Gahfif"
  tagline         TEXT,                           -- ex: "Boulangerie · Pâtisserie"
  welcome_title   TEXT,                           -- titre du bloc hero
  welcome_text    TEXT,                           -- texte du bloc hero
  logo_url        TEXT,                           -- URL du logo (null pour logo textuel)
  primary_color   TEXT DEFAULT '#C89B5A',         -- couleur principale (gold)
  accent_color    TEXT DEFAULT '#2B1810',         -- couleur d'accent (brown)
  google_review_url TEXT,                         -- lien Google Review
  instagram_handle TEXT,                          -- ex: "maisongahfif" (sans @)
  whatsapp_number  TEXT,                          -- ex: "33612345678" (format international sans +)
  address_line1   TEXT,
  address_line2   TEXT,                           -- complément (métro, ville)
  hours_json      JSONB,                          -- horaires structurés
  admin_password  TEXT NOT NULL,                  -- mot de passe admin (en clair pour MVP)
  tier            TEXT DEFAULT 'essentiel',       -- 'essentiel' | 'premium' | 'tout-en-un'
  loyalty_points_per_euro NUMERIC DEFAULT 1,      -- 1 € = 1 point par défaut
  loyalty_reward_threshold INT DEFAULT 100,       -- points pour un brunch offert
  loyalty_reward_label TEXT DEFAULT 'un brunch offert',
  created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_tenants_slug ON tenants(slug);

-- ============================================================================
-- 2. menu_categories — catégories du menu (Brunch, Pâtisseries, etc.)
-- ============================================================================
CREATE TABLE menu_categories (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,                  -- ex: "Brunch"
  display_order   INT DEFAULT 0,                  -- ordre d'affichage
  created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_categories_tenant ON menu_categories(tenant_id);

-- ============================================================================
-- 3. menu_items — les plats et boissons
-- ============================================================================
CREATE TABLE menu_items (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id     UUID NOT NULL REFERENCES menu_categories(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,                  -- ex: "Brunch Signature Gahfif"
  description     TEXT,                           -- ex: "Boisson chaude, jus frais..."
  price_cents     INT NOT NULL,                   -- prix en centimes (2400 = 24 €)
  photo_url       TEXT,                           -- URL optionnelle
  is_signature    BOOLEAN DEFAULT false,          -- mise en avant spéciale
  is_available    BOOLEAN DEFAULT true,           -- permet de masquer sans supprimer
  display_order   INT DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_items_category ON menu_items(category_id);
CREATE INDEX idx_items_available ON menu_items(is_available);

-- ============================================================================
-- 4. loyalty_customers — les clients du programme de fidélité
-- ============================================================================
CREATE TABLE loyalty_customers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  phone           TEXT NOT NULL,                  -- numéro nettoyé (chiffres uniquement)
  points          INT DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT now(),
  last_visit      TIMESTAMPTZ DEFAULT now(),
  UNIQUE(tenant_id, phone)                        -- un numéro unique par tenant
);

CREATE INDEX idx_loyalty_tenant_phone ON loyalty_customers(tenant_id, phone);

-- ============================================================================
-- 5. loyalty_transactions — historique des ajouts/retraits de points
-- ============================================================================
CREATE TABLE loyalty_transactions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id     UUID NOT NULL REFERENCES loyalty_customers(id) ON DELETE CASCADE,
  tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  type            TEXT NOT NULL,                  -- 'earn' | 'redeem' | 'adjust'
  amount_spent_cents INT,                         -- montant de l'achat (pour 'earn')
  points_change   INT NOT NULL,                   -- +24 ou -100 selon le type
  note            TEXT,                           -- commentaire libre
  created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_transactions_customer ON loyalty_transactions(customer_id);
CREATE INDEX idx_transactions_tenant ON loyalty_transactions(tenant_id);

-- ============================================================================
-- 6. analytics_events — événements pour stats futures
-- ============================================================================
CREATE TABLE analytics_events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  event_type      TEXT NOT NULL,                  -- 'page_view' | 'menu_click' | 'review_click' | 'whatsapp_click' | 'instagram_click' | 'loyalty_join'
  metadata        JSONB,                          -- données libres (ex: user agent, device)
  created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_events_tenant_type ON analytics_events(tenant_id, event_type);
CREATE INDEX idx_events_created ON analytics_events(created_at);

-- ============================================================================
-- POLITIQUES DE SÉCURITÉ (Row Level Security)
-- ============================================================================
-- RLS active sur toutes les tables. On définit quelles lignes peuvent être
-- lues/écrites selon le contexte (anonyme vs connecté).

ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE loyalty_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE loyalty_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;

-- Lecture publique des données tenant (tout le monde peut voir une landing)
-- On expose volontairement le mot de passe admin dans la lecture parce que le code
-- serveur en a besoin et qu'on utilise l'anon key partout. En production future,
-- ce champ passera dans une table séparée non lisible publiquement.
CREATE POLICY "Anyone can read tenants"
  ON tenants FOR SELECT USING (true);

CREATE POLICY "Anyone can read menu_categories"
  ON menu_categories FOR SELECT USING (true);

CREATE POLICY "Anyone can read available menu_items"
  ON menu_items FOR SELECT USING (true);

-- Écriture libre pour le MVP (les Server Actions valident côté code)
-- À restreindre quand on aura un vrai système d'auth
CREATE POLICY "Anyone can insert loyalty_customers"
  ON loyalty_customers FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can read their loyalty"
  ON loyalty_customers FOR SELECT USING (true);

CREATE POLICY "Anyone can update loyalty"
  ON loyalty_customers FOR UPDATE USING (true);

CREATE POLICY "Anyone can insert transactions"
  ON loyalty_transactions FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can read transactions"
  ON loyalty_transactions FOR SELECT USING (true);

CREATE POLICY "Anyone can update menu_items"
  ON menu_items FOR UPDATE USING (true);

CREATE POLICY "Anyone can insert menu_items"
  ON menu_items FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can delete menu_items"
  ON menu_items FOR DELETE USING (true);

CREATE POLICY "Anyone can insert analytics"
  ON analytics_events FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can read analytics"
  ON analytics_events FOR SELECT USING (true);

-- ============================================================================
-- DONNÉES INITIALES — Maison Gahfif
-- ============================================================================

INSERT INTO tenants (
  slug, name, tagline, welcome_title, welcome_text,
  google_review_url, instagram_handle, whatsapp_number,
  address_line1, address_line2,
  hours_json,
  admin_password, tier
) VALUES (
  'gahfif',
  'Maison Gahfif',
  'Boulangerie · Pâtisserie',
  'Le meilleur du sucré et du salé vous attend.',
  'Brunchs servis de 9h à 15h. Pâtisseries orientales et françaises à emporter toute la journée.',
  'https://g.page/r/REPLACE_ME/review',
  'maisongahfif',
  '33600000000',
  'Adresse à compléter',
  'Paris — métro le plus proche',
  '[
    {"day": "Lundi", "hours": "Fermé", "closed": true},
    {"day": "Mardi — Vendredi", "hours": "8h — 20h"},
    {"day": "Samedi", "hours": "9h — 21h"},
    {"day": "Dimanche", "hours": "9h — 19h"}
  ]'::jsonb,
  'gahfif2026',
  'essentiel'
);

-- Récupère l'id du tenant Gahfif pour insérer le menu
DO $$
DECLARE
  gahfif_id UUID;
  cat_brunch UUID;
  cat_patisseries UUID;
  cat_boissons UUID;
BEGIN
  SELECT id INTO gahfif_id FROM tenants WHERE slug = 'gahfif';

  -- Catégories
  INSERT INTO menu_categories (tenant_id, name, display_order)
  VALUES (gahfif_id, 'Brunch', 1) RETURNING id INTO cat_brunch;

  INSERT INTO menu_categories (tenant_id, name, display_order)
  VALUES (gahfif_id, 'Pâtisseries', 2) RETURNING id INTO cat_patisseries;

  INSERT INTO menu_categories (tenant_id, name, display_order)
  VALUES (gahfif_id, 'Boissons', 3) RETURNING id INTO cat_boissons;

  -- Items Brunch
  INSERT INTO menu_items (category_id, name, description, price_cents, is_signature, display_order) VALUES
    (cat_brunch, 'Brunch Signature Gahfif', 'Boisson chaude, jus frais, œufs brouillés, msemen garni, miel, amlou, viennoiseries, pain beldi', 2400, true, 1),
    (cat_brunch, 'Brunch Oriental', 'Thé à la menthe, pain beldi, olives, feta, miel, amlou, msemen, œuf au plat', 2200, false, 2),
    (cat_brunch, 'Brunch Gourmand', 'Café ou thé, pain frais, croissant, 2 pâtisseries au choix, jus d''orange pressé', 1800, false, 3),
    (cat_brunch, 'Formule Café', 'Boisson chaude au choix + 1 viennoiserie', 800, false, 4),
    (cat_brunch, 'Msemen Garni', 'Crêpe feuilletée marocaine, beurre fermier et miel de fleurs', 600, false, 5),
    (cat_brunch, 'Baghrir au miel', 'Crêpe mille trous, beurre et miel', 500, false, 6);

  -- Items Pâtisseries
  INSERT INTO menu_items (category_id, name, description, price_cents, display_order) VALUES
    (cat_patisseries, 'Cornes de gazelle', 'Pâte fine, amande, fleur d''oranger', 350, 1),
    (cat_patisseries, 'Baklava pistache', 'Feuilles fines, pistache et miel de fleurs', 400, 2),
    (cat_patisseries, 'Makroud aux dattes', 'Semoule fine, dattes Medjoul, sirop parfumé', 300, 3),
    (cat_patisseries, 'Chebakia maison', 'Fleur frite, miel, graines de sésame', 250, 4),
    (cat_patisseries, 'Croissant pur beurre', 'Beurre AOP, tourage traditionnel', 180, 5),
    (cat_patisseries, 'Pain au chocolat', 'Deux barres de chocolat noir', 220, 6),
    (cat_patisseries, 'Financier amande', 'Beurre noisette, poudre d''amande', 250, 7);

  -- Items Boissons
  INSERT INTO menu_items (category_id, name, description, price_cents, display_order) VALUES
    (cat_boissons, 'Thé à la menthe fraîche', 'Préparé à la marocaine, servi en théière', 350, 1),
    (cat_boissons, 'Café espresso', 'Torréfaction artisanale', 250, 2),
    (cat_boissons, 'Cappuccino', 'Lait entier, mousse crémeuse', 380, 3),
    (cat_boissons, 'Jus d''orange pressé', 'Pressé minute devant vous', 450, 4),
    (cat_boissons, 'Jus détox gingembre', 'Pomme, carotte, citron, gingembre frais', 500, 5),
    (cat_boissons, 'Smoothie fruits rouges', 'Framboise, myrtille, fraise, yaourt grec', 550, 6);
END $$;

-- Vérification
SELECT
  t.name as tenant,
  COUNT(DISTINCT c.id) as categories,
  COUNT(i.id) as items
FROM tenants t
LEFT JOIN menu_categories c ON c.tenant_id = t.id
LEFT JOIN menu_items i ON i.category_id = c.id
GROUP BY t.name;
