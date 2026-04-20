# Tapio — Plateforme multi-tenant pour boulangeries et restaurants

> **Placeholder nom** : "Tapio" est utilisé partout dans le code. Quand tu auras choisi ton nom final, un simple Ctrl+F dans tout le projet remplace tout.

## Ce que c'est

Une plateforme où chaque restaurateur client a sa propre page à l'adresse `tapio.app/son-nom` (par exemple `tapio.app/gahfif` pour Maison Gahfif). Chaque page présente :

- Le menu digital du restaurant (brunch, pâtisseries, boissons)
- Un bouton pour laisser un avis Google
- Un programme de fidélité par téléphone (le client cumule des points à chaque passage)
- Les infos de contact (Instagram, WhatsApp, adresse, horaires)

Le restaurateur a accès à une interface admin à `tapio.app/son-nom/admin` pour :
- Éditer son menu (ajouter/modifier/masquer des plats, changer des prix)
- Ajouter des points à un client qui vient de payer

---

## Ce que tu vas voir dans ce projet

```
tapio/
├── README.md                 ← Ce fichier
├── ARCHITECTURE.md           ← Diagrammes et flux de données
├── SETUP.md                  ← Comment déployer quand tu seras prêt
├── package.json              ← Dépendances du projet
├── supabase/
│   └── schema.sql            ← Structure de la base de données + données initiales
└── src/
    ├── app/                  ← Les pages et API (Next.js)
    │   ├── page.tsx          ← Homepage de tapio.app
    │   ├── [slug]/
    │   │   ├── page.tsx      ← Landing publique : tapio.app/gahfif
    │   │   └── admin/
    │   │       └── page.tsx  ← Interface admin : tapio.app/gahfif/admin
    │   └── api/              ← Les endpoints API (lire/écrire en base)
    ├── components/           ← Briques React réutilisables (formulaires, listes)
    └── lib/
        ├── supabase.ts       ← Connexion à la base de données
        └── types.ts          ← Types TypeScript (structure des données)
```

---

## Les 5 concepts à comprendre avant de lire le code

### 1. Next.js — le framework frontend + backend

**Next.js est un framework basé sur React.** Tu peux voir ça comme "un générateur de sites web intelligent". Au lieu d'un fichier HTML figé, Next.js génère tes pages dynamiquement en fonction des données en base.

Trois choses importantes à savoir :

- **Routing automatique** : le fichier `src/app/[slug]/page.tsx` crée automatiquement l'URL `tapio.app/GAHFIF`, `tapio.app/AUTRE_CLIENT`, etc. Les crochets `[slug]` veulent dire "c'est une partie variable de l'URL". Pas besoin d'écrire de règles de routage.

- **Server Components (le code qui tourne sur le serveur)** : par défaut, les composants `page.tsx` s'exécutent côté serveur. Ils peuvent lire directement la base de données sans exposer de clés secrètes au navigateur. Rapide, sécurisé.

- **Client Components (le code qui tourne dans le navigateur)** : pour les parties interactives (formulaire qui réagit au clic), on met `'use client'` en haut du fichier. Ces composants sont dans `src/components/`.

### 2. Supabase — la base de données

**Supabase est une base de données PostgreSQL accessible par internet, avec une API générée automatiquement.** Tu crées des tables, Supabase te donne des fonctions pour lire/écrire dedans depuis ton code.

Dans notre projet, Supabase stocke :
- La liste des restaurateurs clients (tenants)
- Les menus de chaque tenant
- Les clients du programme de fidélité et leurs points
- L'historique des transactions de points
- Les événements d'analytics

Tout passe par la connexion définie dans `src/lib/supabase.ts`.

### 3. Multi-tenancy — un seul code, plusieurs clients

**Le même code Next.js sert TOUS les restaurateurs clients.** La magie vient du `slug` dans l'URL.

Quand quelqu'un visite `tapio.app/gahfif` :
1. Next.js extrait `slug = "gahfif"` de l'URL
2. Le serveur demande à Supabase : "donne-moi le tenant dont le slug est 'gahfif'"
3. Supabase renvoie : logo, couleurs, menu, etc.
4. La page est rendue avec ces données

Ajouter un nouveau client = ajouter une ligne dans la table `tenants`. Aucun code à toucher. C'est exactement ce qui rend le business scalable.

### 4. Server Actions — écrire en base sans écrire d'API

Dans Next.js moderne, au lieu de créer 10 routes API pour chaque action, on utilise des **Server Actions** : des fonctions marquées `'use server'` qu'on peut appeler directement depuis un formulaire React. Plus simple à lire, plus court.

Exemple dans notre code : `addLoyaltyPoints()` est une fonction serveur qu'on appelle depuis le formulaire admin quand le staff valide l'ajout de points.

### 5. TypeScript — JavaScript avec types

Tous les fichiers en `.ts` et `.tsx` utilisent TypeScript. Ne te laisse pas intimider : c'est du JavaScript avec des annotations qui disent "cette variable doit être un nombre, cet objet doit avoir un champ `phone` qui est une chaîne de caractères". Ça évite 90% des bugs classiques.

Les types de données du projet sont dans `src/lib/types.ts` — c'est la première chose à lire pour comprendre les structures.

---

## Par où commencer la lecture

Dans l'ordre, pour que tout s'éclaire :

1. **`supabase/schema.sql`** — vois les tables qui existent et leurs colonnes. C'est la fondation.
2. **`src/lib/types.ts`** — les mêmes structures mais en TypeScript (ce que le code manipule).
3. **`src/lib/supabase.ts`** — comment on se connecte à la base.
4. **`src/app/[slug]/page.tsx`** — la page que voient les clients de Gahfif. Regarde comment elle lit les données.
5. **`src/app/[slug]/admin/page.tsx`** — la page admin que voit l'équipe de Gahfif.
6. **`src/components/*.tsx`** — les briques interactives (formulaires).

Chaque fichier contient un commentaire en tête qui explique son rôle.

---

## Ce qui est dedans vs ce qui manque encore

**Livré dans cette version (MVP)** :
- ✓ Schéma base de données complet avec 5 tables
- ✓ Données initiales pour Maison Gahfif (menu + config)
- ✓ Landing publique dynamique
- ✓ Programme de fidélité fonctionnel (inscription + consultation)
- ✓ Admin login par mot de passe
- ✓ Admin : ajouter des points à un client
- ✓ Admin : éditer le menu (ajouter/modifier/masquer des plats)
- ✓ Tracking basique des événements pour analytics futures

**À faire dans des itérations suivantes** :
- ✗ Dashboard analytics avec graphiques (les événements sont déjà trackés, faut les afficher)
- ✗ Upload de photos de plats (pour l'instant on utilise des URLs)
- ✗ Module commande à table (palier Premium)
- ✗ Module paiement (palier Tout-en-un)
- ✗ Multi-utilisateurs par tenant (pour l'instant un seul mot de passe admin)

Ces ajouts ne changeront pas la structure actuelle — ils s'ajoutent par-dessus.

---

## Les limites volontaires de ce MVP

J'ai pris quelques décisions simplificatrices qu'il est important de connaître :

**Auth admin minimaliste** : un seul mot de passe par tenant, stocké en clair dans la base. C'est OK pour un premier client, pas pour 100. Quand tu en seras à 5-10 clients, on passera sur Supabase Auth avec vrais comptes utilisateurs + hash des mots de passe.

**Pas d'upload d'images** : les photos de plats se définissent via une URL dans la base. Pour Gahfif, tu peux utiliser des images Unsplash ou leur propre Instagram pour commencer. Storage Supabase à brancher plus tard.

**Pas de tests automatisés** : pour un MVP à un seul client, ça n'est pas critique. On ajoutera Vitest quand la logique métier se complexifiera.

**Pas de gestion des langues** : tout est en français. Simple à ajouter avec `next-intl` plus tard.

---

## Étapes suivantes (quand tu es prêt)

Voir `SETUP.md` pour le pas-à-pas complet. En résumé :

1. Créer un compte Supabase (gratuit, 2 min)
2. Exécuter le contenu de `supabase/schema.sql` dans l'éditeur SQL Supabase
3. Copier les clés Supabase dans un fichier `.env.local` (modèle dans `.env.example`)
4. Lancer en local : `npm install && npm run dev`
5. Ouvrir `http://localhost:3000/gahfif` — tu vois la landing
6. Ouvrir `http://localhost:3000/gahfif/admin` — tu te connectes avec le mot de passe défini dans la base
7. Pousser sur GitHub et connecter Vercel pour déployer en ligne

Tu peux faire les étapes 1 à 6 sans dépenser un centime, sans déployer en public. C'est fait pour apprendre et tester.

---

## Quand tu bloques

- **Je comprends pas à quoi sert ce fichier** → lis le commentaire en tête du fichier
- **Je veux comprendre comment une donnée circule** → lis `ARCHITECTURE.md`, il y a des schémas
- **Je veux modifier quelque chose sans tout casser** → Claude, Cursor ou ChatGPT sont tes amis — copie-leur le fichier concerné et décris ce que tu veux
- **Je veux déployer** → suis `SETUP.md` étape par étape

---

## Philosophie du code

Tout le code est écrit pour être **lu par un humain d'abord**. Pas du code ultra-optimisé, pas de patterns obscurs. Chaque fichier fait une chose et le fait clairement. Les commentaires expliquent le "pourquoi", pas le "quoi" (le code dit le quoi).

Bonne lecture.
