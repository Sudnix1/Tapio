/**
 * Client Supabase — le pont entre notre code et la base de données
 *
 * Ce fichier est importé partout où on a besoin de parler à Supabase.
 * Il lit les variables d'environnement (URL + clé anon) et crée le client.
 *
 * La clé "anon" est publique par design — la sécurité vient des règles RLS
 * définies dans supabase/schema.sql, pas du secret de cette clé.
 */

import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Variables Supabase manquantes. Vérifie ton fichier .env.local — il doit contenir ' +
    'NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY. Voir SETUP.md étape 5.'
  );
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false, // On gère notre propre session admin via cookie
  },
});

// Helper : convertir les centimes en euros affichables
export function formatPrice(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',') + ' €';
}

// Helper : nettoyer un numéro de téléphone (garder uniquement les chiffres)
export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '');
}
