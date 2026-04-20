/**
 * Admin du tenant — tapio.app/[slug]/admin
 *
 * Deux modes selon l'état de connexion :
 * 1. Pas connecté → formulaire de login
 * 2. Connecté → dashboard avec 2 sections (ajouter points + éditer menu)
 */

import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { isAdminAuthenticated } from '@/app/actions';
import AdminLoginForm from '@/components/AdminLoginForm';
import AdminPointsForm from '@/components/AdminPointsForm';
import AdminMenuEditor from '@/components/AdminMenuEditor';
import AdminLogoutButton from '@/components/AdminLogoutButton';

// Pas de cache sur l'admin — on veut toujours les données fraîches
export const dynamic = 'force-dynamic';

async function getTenantForAdmin(slug: string) {
  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, name, slug')
    .eq('slug', slug)
    .single();

  if (!tenant) return null;

  // Charger le menu pour l'éditeur
  const { data: categories } = await supabase
    .from('menu_categories')
    .select('*, items:menu_items(*)')
    .eq('tenant_id', tenant.id)
    .order('display_order', { ascending: true });

  return { ...tenant, categories: categories || [] };
}

export default async function AdminPage({ params }: { params: { slug: string } }) {
  const tenant = await getTenantForAdmin(params.slug);
  if (!tenant) notFound();

  const isAuth = await isAdminAuthenticated(params.slug);

  // --- MODE 1 : pas connecté -----------------------
  if (!isAuth) {
    return (
      <main className="min-h-screen bg-cream flex items-center justify-center p-6">
        <div className="w-full max-w-sm bg-white rounded-2xl p-8 border border-cream-deep shadow-lg">
          <h1 className="font-serif text-2xl text-brown mb-2">
            Admin · {tenant.name}
          </h1>
          <p className="text-sm text-brown-mid mb-6">
            Accès réservé à l'équipe de l'établissement.
          </p>
          <AdminLoginForm tenantSlug={params.slug} />
        </div>
      </main>
    );
  }

  // --- MODE 2 : connecté — dashboard ------------------
  return (
    <main className="min-h-screen bg-cream p-4 md:p-8">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="flex justify-between items-start mb-8 pt-4">
          <div>
            <div className="text-xs tracking-widest text-gold-dark uppercase font-semibold mb-1">
              Admin
            </div>
            <h1 className="font-serif text-3xl text-brown">{tenant.name}</h1>
          </div>
          <div className="flex gap-3 items-center">
            <a href={`/${params.slug}`} className="text-sm text-gold hover:underline" target="_blank">
              Voir la landing ↗
            </a>
            <AdminLogoutButton tenantSlug={params.slug} />
          </div>
        </div>

        {/* Grid 2 colonnes sur desktop, empilé sur mobile */}
        <div className="grid md:grid-cols-2 gap-6">

          {/* Section Fidélité */}
          <section className="bg-white rounded-2xl p-6 border border-cream-deep">
            <div className="text-[10px] tracking-[2px] uppercase text-gold font-bold mb-2">
              Fidélité
            </div>
            <h2 className="font-serif text-xl text-brown mb-4">Ajouter des points</h2>
            <p className="text-sm text-brown-mid mb-5">
              Après chaque achat : numéro du client + montant → points ajoutés automatiquement.
            </p>
            <AdminPointsForm tenantSlug={params.slug} />
          </section>

          {/* Section Menu */}
          <section className="bg-white rounded-2xl p-6 border border-cream-deep">
            <div className="text-[10px] tracking-[2px] uppercase text-gold font-bold mb-2">
              Menu
            </div>
            <h2 className="font-serif text-xl text-brown mb-4">Stats du jour</h2>
            <p className="text-sm text-brown-mid mb-5">
              Aperçu rapide. Le dashboard analytics complet arrive bientôt.
            </p>
            <QuickStats tenantId={tenant.id} />
          </section>

          {/* Menu editor — pleine largeur */}
          <section className="md:col-span-2 bg-white rounded-2xl p-6 border border-cream-deep">
            <div className="flex justify-between items-baseline mb-4">
              <div>
                <div className="text-[10px] tracking-[2px] uppercase text-gold font-bold mb-1">
                  Carte
                </div>
                <h2 className="font-serif text-xl text-brown">Éditer le menu</h2>
              </div>
              <a href={`/${params.slug}`} target="_blank" className="text-xs text-brown-soft hover:text-gold">
                Prévisualiser →
              </a>
            </div>
            <AdminMenuEditor
              tenantSlug={params.slug}
              categories={tenant.categories as any}
            />
          </section>

        </div>
      </div>
    </main>
  );
}

/**
 * QuickStats — affiche rapidement quelques chiffres depuis Supabase.
 * C'est un Server Component inline (peut faire des requêtes DB directement).
 */
async function QuickStats({ tenantId }: { tenantId: string }) {
  // Compte les événements du jour
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { count: totalLoyalty } = await supabase
    .from('loyalty_customers')
    .select('*', { count: 'exact', head: true })
    .eq('tenant_id', tenantId);

  const { count: todayEvents } = await supabase
    .from('analytics_events')
    .select('*', { count: 'exact', head: true })
    .eq('tenant_id', tenantId)
    .gte('created_at', today.toISOString());

  return (
    <div className="grid grid-cols-2 gap-3">
      <StatCard label="Clients fidélité" value={totalLoyalty ?? 0} />
      <StatCard label="Événements aujourd'hui" value={todayEvents ?? 0} />
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-cream-warm rounded-lg p-4 text-center">
      <div className="font-serif text-3xl text-brown mb-1">{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-brown-soft">{label}</div>
    </div>
  );
}
