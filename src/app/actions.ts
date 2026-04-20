'use server';

/**
 * Server Actions — les fonctions serveur appelées depuis les formulaires
 *
 * La directive 'use server' en haut du fichier dit à Next.js :
 * "ces fonctions doivent tourner sur le serveur, jamais dans le navigateur".
 *
 * Avantages :
 * - On peut parler à Supabase sans exposer de secrets
 * - On peut valider les données avant d'écrire en base
 * - On peut lire les cookies pour vérifier qu'un admin est connecté
 *
 * Comment ça marche côté client : on importe la fonction et on l'appelle
 * comme n'importe quelle fonction. Next.js se charge de faire l'aller-retour.
 */

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { supabase, normalizePhone } from '@/lib/supabase';
import type { Tenant, LoyaltyCustomer } from '@/lib/types';

// ============================================================================
// FIDÉLITÉ
// ============================================================================

/**
 * Un client entre son numéro sur la landing.
 * Si c'est sa première fois, on le crée avec 0 points.
 * On renvoie toujours ses points actuels.
 */
export async function joinOrGetLoyalty(
  phoneInput: string,
  tenantSlug: string
): Promise<{ success: boolean; points?: number; threshold?: number; rewardLabel?: string; error?: string }> {
  const phone = normalizePhone(phoneInput);

  if (phone.length < 8) {
    return { success: false, error: 'Numéro trop court' };
  }

  // 1. Trouve le tenant
  const { data: tenant, error: tErr } = await supabase
    .from('tenants')
    .select('id, loyalty_reward_threshold, loyalty_reward_label')
    .eq('slug', tenantSlug)
    .single();

  if (tErr || !tenant) return { success: false, error: 'Établissement introuvable' };

  // 2. Cherche le client existant
  const { data: existing } = await supabase
    .from('loyalty_customers')
    .select('*')
    .eq('tenant_id', tenant.id)
    .eq('phone', phone)
    .maybeSingle();

  if (existing) {
    // Client existe — met à jour sa dernière visite
    await supabase
      .from('loyalty_customers')
      .update({ last_visit: new Date().toISOString() })
      .eq('id', existing.id);

    await trackEvent(tenant.id, 'loyalty_check', { phone_prefix: phone.slice(0, 4) });

    return {
      success: true,
      points: existing.points,
      threshold: tenant.loyalty_reward_threshold,
      rewardLabel: tenant.loyalty_reward_label,
    };
  }

  // 3. Crée le client avec 0 points
  const { data: created, error: cErr } = await supabase
    .from('loyalty_customers')
    .insert({ tenant_id: tenant.id, phone, points: 0 })
    .select()
    .single();

  if (cErr || !created) return { success: false, error: 'Erreur création compte' };

  await trackEvent(tenant.id, 'loyalty_join', { phone_prefix: phone.slice(0, 4) });

  return {
    success: true,
    points: 0,
    threshold: tenant.loyalty_reward_threshold,
    rewardLabel: tenant.loyalty_reward_label,
  };
}

/**
 * Staff ajoute des points à un client après un achat.
 * Appelé depuis le formulaire admin.
 */
export async function addLoyaltyPoints(
  phoneInput: string,
  amountEuros: number,
  tenantSlug: string
): Promise<{ success: boolean; newPoints?: number; error?: string }> {
  // Vérifie que l'admin est connecté pour ce tenant
  const isAuth = await isAdminAuthenticated(tenantSlug);
  if (!isAuth) return { success: false, error: 'Non autorisé' };

  const phone = normalizePhone(phoneInput);
  if (phone.length < 8) return { success: false, error: 'Numéro invalide' };
  if (amountEuros <= 0) return { success: false, error: 'Montant invalide' };

  // 1. Récupère le tenant et son ratio points/euro
  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, loyalty_points_per_euro')
    .eq('slug', tenantSlug)
    .single();

  if (!tenant) return { success: false, error: 'Tenant introuvable' };

  const pointsToAdd = Math.round(amountEuros * Number(tenant.loyalty_points_per_euro));

  // 2. Trouve ou crée le client
  let customer: LoyaltyCustomer | null = null;
  const { data: existing } = await supabase
    .from('loyalty_customers')
    .select('*')
    .eq('tenant_id', tenant.id)
    .eq('phone', phone)
    .maybeSingle();

  if (existing) {
    customer = existing;
  } else {
    const { data: created } = await supabase
      .from('loyalty_customers')
      .insert({ tenant_id: tenant.id, phone, points: 0 })
      .select()
      .single();
    customer = created;
  }

  if (!customer) return { success: false, error: 'Erreur création client' };

  // 3. Mise à jour des points
  const newPoints = customer.points + pointsToAdd;
  const { error: uErr } = await supabase
    .from('loyalty_customers')
    .update({ points: newPoints, last_visit: new Date().toISOString() })
    .eq('id', customer.id);

  if (uErr) return { success: false, error: 'Erreur mise à jour' };

  // 4. Enregistre la transaction dans l'historique
  await supabase.from('loyalty_transactions').insert({
    customer_id: customer.id,
    tenant_id: tenant.id,
    type: 'earn',
    amount_spent_cents: Math.round(amountEuros * 100),
    points_change: pointsToAdd,
  });

  revalidatePath(`/${tenantSlug}/admin`);

  return { success: true, newPoints };
}

// ============================================================================
// ADMIN AUTH
// ============================================================================

/**
 * Vérifie le mot de passe admin et crée un cookie de session.
 * MVP : mot de passe en clair dans la base. À sécuriser quand on scalera.
 */
export async function authenticateAdmin(
  password: string,
  tenantSlug: string
): Promise<{ success: boolean; error?: string }> {
  const { data: tenant } = await supabase
    .from('tenants')
    .select('admin_password')
    .eq('slug', tenantSlug)
    .single();

  if (!tenant) return { success: false, error: 'Tenant introuvable' };

  if (password !== tenant.admin_password) {
    return { success: false, error: 'Mot de passe incorrect' };
  }

  // Cookie valide 8 heures, HttpOnly pour qu'aucun script client ne puisse le lire
  cookies().set(`admin_${tenantSlug}`, 'ok', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 8,
    path: `/${tenantSlug}`,
  });

  return { success: true };
}

/**
 * Vérifie la présence du cookie de session admin pour ce tenant.
 */
export async function isAdminAuthenticated(tenantSlug: string): Promise<boolean> {
  const cookie = cookies().get(`admin_${tenantSlug}`);
  return cookie?.value === 'ok';
}

export async function logoutAdmin(tenantSlug: string): Promise<void> {
  cookies().delete(`admin_${tenantSlug}`);
}

// ============================================================================
// MENU EDITION
// ============================================================================

export async function updateMenuItem(
  itemId: string,
  changes: { name?: string; description?: string; price_cents?: number; is_available?: boolean; is_signature?: boolean },
  tenantSlug: string
): Promise<{ success: boolean; error?: string }> {
  const isAuth = await isAdminAuthenticated(tenantSlug);
  if (!isAuth) return { success: false, error: 'Non autorisé' };

  const { error } = await supabase
    .from('menu_items')
    .update(changes)
    .eq('id', itemId);

  if (error) return { success: false, error: error.message };

  revalidatePath(`/${tenantSlug}`);
  revalidatePath(`/${tenantSlug}/admin`);
  return { success: true };
}

export async function createMenuItem(
  categoryId: string,
  item: { name: string; description?: string; price_cents: number },
  tenantSlug: string
): Promise<{ success: boolean; error?: string }> {
  const isAuth = await isAdminAuthenticated(tenantSlug);
  if (!isAuth) return { success: false, error: 'Non autorisé' };

  if (!item.name || item.price_cents < 0) {
    return { success: false, error: 'Nom et prix obligatoires' };
  }

  const { error } = await supabase
    .from('menu_items')
    .insert({
      category_id: categoryId,
      name: item.name,
      description: item.description || null,
      price_cents: item.price_cents,
    });

  if (error) return { success: false, error: error.message };

  revalidatePath(`/${tenantSlug}`);
  revalidatePath(`/${tenantSlug}/admin`);
  return { success: true };
}

export async function deleteMenuItem(
  itemId: string,
  tenantSlug: string
): Promise<{ success: boolean; error?: string }> {
  const isAuth = await isAdminAuthenticated(tenantSlug);
  if (!isAuth) return { success: false, error: 'Non autorisé' };

  const { error } = await supabase.from('menu_items').delete().eq('id', itemId);
  if (error) return { success: false, error: error.message };

  revalidatePath(`/${tenantSlug}`);
  revalidatePath(`/${tenantSlug}/admin`);
  return { success: true };
}

// ============================================================================
// ANALYTICS
// ============================================================================

/**
 * Enregistre un événement dans la table analytics_events.
 * Appelé depuis le code serveur à chaque action notable.
 */
export async function trackEvent(
  tenantId: string,
  eventType: string,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  // On ne renvoie pas d'erreur si ça échoue — l'analytics ne doit jamais casser l'UX
  try {
    await supabase.from('analytics_events').insert({
      tenant_id: tenantId,
      event_type: eventType as any,
      metadata,
    });
  } catch {
    // Silencieux par design
  }
}
