# SETUP.md — Du zip au site en ligne

Ce guide te prend par la main de la réception du code jusqu'au site déployé, en suivant l'ordre optimal. Compte environ **45 minutes** pour tout faire, la première fois.

---

## Étape 0 — Prérequis

Tu as déjà :
- ✓ VS Code installé
- ✓ Git configuré
- ✓ Terminal qui fonctionne

Il te faut en plus :
- **Node.js version 18 ou plus** — vérifie avec `node --version` dans un terminal. Si pas installé, télécharge sur [nodejs.org](https://nodejs.org/) (prends la version LTS).
- Un compte GitHub (gratuit)

---

## Étape 1 — Dézipper et ouvrir le projet

```bash
# Dans le terminal, va dans le dossier où tu veux mettre le projet
cd ~/Projets   # ou n'importe où

# Décompresse l'archive (remplace le chemin si nécessaire)
unzip /chemin/vers/tapio-project.zip

# Entre dans le dossier
cd tapio

# Ouvre dans VS Code
code .
```

Prends 10 minutes pour feuilleter les fichiers. Lis `README.md` d'abord, puis `ARCHITECTURE.md`.

---

## Étape 2 — Créer ton compte Supabase

1. Va sur [supabase.com](https://supabase.com), clique "Start your project"
2. Connecte-toi avec GitHub (plus simple)
3. Clique "New project"
4. Remplis :
   - **Name** : `tapio` (ou le nom final de ta plateforme)
   - **Database password** : génère un mot de passe fort et **sauvegarde-le dans un gestionnaire de mots de passe** — tu en auras besoin plus tard
   - **Region** : `West EU (Paris)` pour minimiser la latence France
   - **Pricing plan** : Free
5. Clique "Create new project" — patiente 2 minutes, Supabase provisionne ta base de données

Une fois prêt, tu arrives sur le dashboard du projet.

---

## Étape 3 — Créer les tables

Dans le dashboard Supabase :

1. Clique sur l'icône **SQL Editor** dans la barre latérale gauche
2. Clique "New query"
3. Ouvre `supabase/schema.sql` dans VS Code, sélectionne tout (Ctrl+A), copie (Ctrl+C)
4. Colle dans l'éditeur SQL Supabase
5. Clique "Run" (ou Ctrl+Entrée)
6. Si tout va bien, tu verras "Success. No rows returned"

Pour vérifier :
- Clique sur **Table Editor** dans la barre latérale
- Tu dois voir les 6 tables : `tenants`, `menu_categories`, `menu_items`, `loyalty_customers`, `loyalty_transactions`, `analytics_events`
- Clique sur `tenants` : il y a une ligne "Maison Gahfif" pré-remplie
- Clique sur `menu_categories` puis `menu_items` : il y a des exemples de carte

---

## Étape 4 — Récupérer les clés Supabase

1. Dans la barre latérale Supabase, clique sur l'icône **Project Settings** (engrenage, tout en bas)
2. Puis **API** dans le sous-menu
3. Tu vois deux infos importantes :
   - **Project URL** (ex: `https://xxxxxxxx.supabase.co`)
   - **Project API keys** → la ligne **anon / public** (commence par `eyJhbGc...`)

Garde cette page ouverte.

---

## Étape 5 — Configurer les variables d'environnement en local

Dans VS Code :

1. Copie `.env.example` et renomme la copie en `.env.local` (exactement ce nom, avec le point devant)
2. Ouvre `.env.local`
3. Remplace les valeurs :

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
```

4. Sauvegarde

**Pourquoi `NEXT_PUBLIC_` devant ?** Parce que ces variables sont utilisables côté navigateur. Supabase utilise la "anon key" qui est publique par design — la sécurité vient des règles RLS (Row Level Security) définies dans le SQL, pas du secret de la clé.

---

## Étape 6 — Installer les dépendances

Dans le terminal, à la racine du projet :

```bash
npm install
```

Patiente 1-2 minutes. Node installe React, Next.js, Tailwind, Supabase et tout le reste.

Si tu vois des warnings jaunes, ignore-les. Si tu vois des erreurs rouges, dis-le-moi.

---

## Étape 7 — Lancer le projet en local

```bash
npm run dev
```

Tu dois voir dans le terminal :
```
  ▲ Next.js 14.x.x
  - Local:        http://localhost:3000
  - Environments: .env.local
```

Ouvre ton navigateur sur **[http://localhost:3000/gahfif](http://localhost:3000/gahfif)**.

Tu dois voir la landing de Maison Gahfif, avec le menu dynamique chargé depuis Supabase.

Teste le formulaire de fidélité : tape un numéro, clique "Voir". Ton numéro est maintenant enregistré dans la table `loyalty_customers` de Supabase. Tu peux le vérifier dans Table Editor.

---

## Étape 8 — Tester l'admin

Ouvre **[http://localhost:3000/gahfif/admin](http://localhost:3000/gahfif/admin)**.

On te demande un mot de passe. Dans le seed SQL, on a mis `gahfif2026` par défaut. Connecte-toi.

Tu arrives sur le dashboard admin. Deux sections :
- **Ajouter des points** : tape un numéro de client + un montant → points ajoutés
- **Éditer le menu** : modifie, ajoute, supprime des plats

Chaque changement est immédiatement visible sur la landing publique (rafraîchis `/gahfif` pour voir).

---

## Étape 9 — Pousser sur GitHub

```bash
# Initialise le repo git
git init
git add .
git commit -m "Initial commit"

# Crée un repo sur github.com (vide, sans README)
# Puis connecte-le :
git remote add origin https://github.com/TON_USER/tapio.git
git branch -M main
git push -u origin main
```

---

## Étape 10 — Déployer sur Vercel

1. Va sur [vercel.com](https://vercel.com), connecte-toi avec GitHub
2. Clique "Add New Project"
3. Importe ton repo GitHub `tapio`
4. Dans "Environment Variables", ajoute les mêmes deux clés que dans `.env.local` :
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Clique "Deploy"

Patiente 2-3 minutes. Vercel te donne une URL comme `tapio-xxx.vercel.app`.

Teste `https://tapio-xxx.vercel.app/gahfif` — ta landing est en ligne !

---

## Étape 11 (plus tard) — Brancher ton vrai domaine

Quand tu auras acheté `tapio.app` (ou ton nom final) chez Cloudflare :

1. Dans Vercel → Settings → Domains
2. Ajoute `tapio.app` et `www.tapio.app`
3. Vercel te donne des enregistrements DNS à créer (un A record + un CNAME)
4. Dans Cloudflare → DNS, ajoute ces records
5. Patiente 5-10 minutes pour la propagation
6. `tapio.app/gahfif` fonctionne

---

## Problèmes courants

**"Module not found" au `npm install`**
→ Vérifie que tu es dans le bon dossier (celui qui contient `package.json`)

**"Environment variable not set"**
→ Vérifie que `.env.local` existe et contient les bonnes valeurs. Si tu as modifié ce fichier pendant que `npm run dev` tournait, arrête avec Ctrl+C et relance.

**"Row Level Security prevents insert"**
→ Le SQL inclut les politiques RLS. Si tu les a modifiées, vérifie dans Supabase > Authentication > Policies que les bonnes règles sont actives.

**La page `/gahfif` dit "tenant not found"**
→ Vérifie dans Supabase Table Editor > tenants que la ligne existe et que son `slug` est bien `gahfif`.

**J'ai modifié un fichier, le site n'a pas changé**
→ En dev (`npm run dev`), Next.js recharge automatiquement. Si tu es sur Vercel, il faut push le code (`git push`) pour redéployer.

---

## Ajouter un nouveau client

Une fois que tout tourne, pour onboarder un nouveau restaurateur (par exemple "Chez Marc") :

1. Va dans Supabase Table Editor > `tenants`
2. Clique "Insert row"
3. Remplis :
   - `slug` : `chez-marc`
   - `name` : `Chez Marc`
   - Les autres champs selon son établissement
4. Va dans `menu_categories`, ajoute Brunch/Entrées/Plats/etc. avec son tenant_id
5. Va dans `menu_items`, ajoute ses plats
6. Sa landing est instantanément disponible à `tapio.app/chez-marc`

Aucun code à toucher.

Plus tard on construira une interface admin pour toi (Tapio) qui te permet de créer les nouveaux tenants sans passer par le dashboard Supabase. Mais pour les 3-5 premiers, le dashboard Supabase suffit largement.

---

Bon build.
