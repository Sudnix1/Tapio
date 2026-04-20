# Architecture — comment tout se parle

Ce document explique les flux de données du projet. À lire après `README.md`.

## Vue d'ensemble

```
┌─────────────────┐          ┌──────────────────┐          ┌─────────────┐
│                 │          │                  │          │             │
│   Navigateur    │◄────────►│   Next.js        │◄────────►│  Supabase   │
│   du client     │   HTTPS  │   (Vercel)       │   HTTPS  │  (Postgres) │
│                 │          │                  │          │             │
└─────────────────┘          └──────────────────┘          └─────────────┘
     user-facing               notre code à nous             base de données
```

Trois acteurs :
- **Le navigateur** du visiteur (le client de Gahfif ou son staff)
- **Next.js déployé sur Vercel** — notre code, le serveur qui répond aux URLs
- **Supabase** — la base de données

---

## Flux 1 — un client scanne la plaque NFC et voit la landing

```
Client pose son tél sur la plaque
           │
           ▼
    tapio.app/gahfif
           │
           ▼
┌────────────────────────────────────────┐
│  Vercel : Next.js reçoit la requête   │
│                                        │
│  1. Extrait slug = "gahfif" de l'URL  │
│  2. Appelle src/app/[slug]/page.tsx   │
│  3. Cette page demande à Supabase :   │
│     "donne-moi le tenant 'gahfif'"    │
└────────────┬───────────────────────────┘
             │
             ▼
┌────────────────────────────────────────┐
│  Supabase : exécute la requête SQL     │
│                                        │
│  SELECT * FROM tenants                 │
│  WHERE slug = 'gahfif'                 │
│  (+ menu_categories + menu_items)      │
│                                        │
│  Renvoie toutes les données            │
└────────────┬───────────────────────────┘
             │
             ▼
┌────────────────────────────────────────┐
│  Next.js : génère le HTML              │
│                                        │
│  Utilise les données pour remplir      │
│  la page (logo, menu, couleurs, etc.)  │
│                                        │
│  Renvoie le HTML fini au navigateur    │
└────────────┬───────────────────────────┘
             │
             ▼
     Client voit la landing
```

**Pourquoi c'est bien** : aucun secret n'est exposé au navigateur. La connexion à Supabase se fait côté serveur.

---

## Flux 2 — un client s'inscrit au programme de fidélité

```
Client tape son numéro : 06 12 34 56 78
Clic sur "Voir mes points"
           │
           ▼
┌────────────────────────────────────────┐
│  Le formulaire (client-side React)     │
│  appelle la Server Action              │
│  joinOrGetLoyalty(phone, slug)         │
└────────────┬───────────────────────────┘
             │  (passage du navigateur au serveur)
             ▼
┌────────────────────────────────────────┐
│  Server Action (s'exécute sur Vercel)  │
│                                        │
│  1. Trouve le tenant par slug          │
│  2. Cherche un client avec ce numéro   │
│     chez ce tenant                     │
│     - S'il existe : renvoie ses points │
│     - Sinon : crée une entrée avec 0   │
│  3. Track l'événement 'loyalty_joined' │
└────────────┬───────────────────────────┘
             │
             ▼
┌────────────────────────────────────────┐
│  Supabase répond avec les points       │
└────────────┬───────────────────────────┘
             │
             ▼
     Le navigateur affiche les points
     + la barre de progression
```

---

## Flux 3 — le staff ajoute des points à un client

```
Staff ouvre tapio.app/gahfif/admin
           │
           ▼
      Pas encore connecté ?
      → Formulaire login
      → Tape le mot de passe
      → Server Action authenticateAdmin(password)
      → Si OK, cookie de session créé
           │
           ▼
      Interface admin s'ouvre
           │
           ▼
      Client paye son brunch : 24 €
      Staff tape : numéro 0612345678, montant 24 €
      Clic "Valider"
           │
           ▼
┌────────────────────────────────────────┐
│  Server Action addLoyaltyPoints()      │
│                                        │
│  1. Vérifie que l'admin est connecté   │
│  2. Trouve/crée le client fidélité     │
│  3. Calcule les points (1 € = 1 point) │
│  4. Met à jour le total en base        │
│  5. Enregistre dans loyalty_transactions│
│  6. Track l'événement                  │
└────────────┬───────────────────────────┘
             │
             ▼
      Confirmation : "+ 24 points ajoutés"
```

---

## Flux 4 — le restaurateur édite son menu

```
Admin connecté clique "Éditer menu"
           │
           ▼
┌────────────────────────────────────────┐
│  Next.js charge les catégories + items │
│  depuis Supabase                       │
│                                        │
│  Affiche la liste éditable             │
└────────────┬───────────────────────────┘
             │
             ▼
      Admin modifie un prix, sauvegarde
           │
           ▼
      Server Action updateMenuItem(id, changes)
           │
           ▼
      UPDATE menu_items SET price = X WHERE id = Y
           │
           ▼
      Confirmation + rechargement
           │
           ▼
      La prochaine visite de la landing
      verra le nouveau prix. Instantané.
```

---

## Schéma de la base de données

```
┌──────────────────┐
│     tenants      │  ← un restaurateur client
├──────────────────┤
│ id               │
│ slug             │ ← "gahfif"
│ name             │ ← "Maison Gahfif"
│ tagline          │
│ primary_color    │
│ logo_url         │
│ google_review_url│
│ instagram_url    │
│ whatsapp_number  │
│ address          │
│ hours_json       │
│ admin_password   │
│ tier             │ ← "essentiel" | "premium" | "tout-en-un"
│ created_at       │
└────────┬─────────┘
         │ 1
         │
         │ N
         ▼
┌──────────────────┐          ┌──────────────────┐
│ menu_categories  │          │loyalty_customers │
├──────────────────┤          ├──────────────────┤
│ id               │          │ id               │
│ tenant_id   (FK) │          │ tenant_id   (FK) │
│ name             │          │ phone            │
│ display_order    │          │ points           │
└────────┬─────────┘          │ created_at       │
         │ 1                  └────────┬─────────┘
         │                             │ 1
         │ N                           │
         ▼                             │ N
┌──────────────────┐                   ▼
│   menu_items     │          ┌──────────────────┐
├──────────────────┤          │loyalty_transacts │
│ id               │          ├──────────────────┤
│ category_id (FK) │          │ id               │
│ name             │          │ customer_id (FK) │
│ description      │          │ tenant_id   (FK) │
│ price            │          │ amount_spent     │
│ photo_url        │          │ points_added     │
│ is_signature     │          │ created_at       │
│ is_available     │          └──────────────────┘
│ display_order    │
└──────────────────┘
                              ┌──────────────────┐
                              │ analytics_events │
                              ├──────────────────┤
                              │ id               │
                              │ tenant_id   (FK) │
                              │ event_type       │ ← "page_view" | "review_click" | etc.
                              │ metadata_json    │
                              │ created_at       │
                              └──────────────────┘
```

**Légende** : `FK` = Foreign Key (clé étrangère qui pointe vers une autre table). Les flèches montrent "un tenant a plusieurs catégories", "une catégorie a plusieurs items", etc.

---

## Les fichiers clés et leur rôle

| Fichier | Tourne où | Rôle |
|---|---|---|
| `supabase/schema.sql` | Supabase | Crée toutes les tables au moment du setup |
| `src/lib/supabase.ts` | Partout | Le client Supabase qu'on utilise pour parler à la DB |
| `src/lib/types.ts` | Partout | Les types TypeScript correspondant aux tables |
| `src/app/[slug]/page.tsx` | Serveur (Vercel) | Rend la landing publique |
| `src/app/[slug]/admin/page.tsx` | Serveur | Rend l'interface admin |
| `src/app/actions.ts` | Serveur | Les fonctions appelables depuis les formulaires |
| `src/components/LoyaltyForm.tsx` | Navigateur | Formulaire interactif de fidélité |
| `src/components/MenuTabs.tsx` | Navigateur | Onglets Brunch / Pâtisseries / Boissons |
| `src/components/AdminPointsForm.tsx` | Navigateur | Formulaire admin pour ajouter des points |

---

## Pour aller plus loin

Si tu veux ajouter une nouvelle fonctionnalité (exemple : un module réservation), voici la démarche :

1. **Ajoute une table** dans `supabase/schema.sql` (ex: `reservations`) et applique-la dans Supabase
2. **Ajoute le type** dans `src/lib/types.ts`
3. **Crée une Server Action** dans `src/app/actions.ts` (ex: `createReservation`)
4. **Crée un composant UI** dans `src/components/` (ex: `ReservationForm.tsx`)
5. **Ajoute-le à une page** existante ou crée une nouvelle route

C'est toujours ces 5 étapes. Une fois comprises, tu peux étendre le produit indéfiniment.
