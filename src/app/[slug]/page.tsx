/**
 * Page landing d'un tenant — tapio.app/[slug]
 *
 * MISE À JOUR : nouveau hero avec image immersive au lieu du bloc doré.
 * Palette alignée sur la marque Gahfif (noir + beige).
 */

import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import type { TenantWithMenu } from '@/lib/types';
import MenuTabs from '@/components/MenuTabs';
import LoyaltyForm from '@/components/LoyaltyForm';
import TrackableLink from '@/components/TrackableLink';

export const revalidate = 60;

async function getTenantData(slug: string): Promise<TenantWithMenu | null> {
  const { data: tenant, error: tErr } = await supabase
    .from('tenants')
    .select('*')
    .eq('slug', slug)
    .single();

  if (tErr || !tenant) return null;

  const { data: categories } = await supabase
    .from('menu_categories')
    .select('*, items:menu_items(*)')
    .eq('tenant_id', tenant.id)
    .order('display_order', { ascending: true });

  const categoriesWithSortedItems = (categories || []).map((cat: any) => ({
    ...cat,
    items: (cat.items || [])
      .filter((i: any) => i.is_available)
      .sort((a: any, b: any) => a.display_order - b.display_order),
  }));

  return { ...tenant, categories: categoriesWithSortedItems };
}

// URL de l'image hero par défaut — remplaçable par tenant.hero_image_url plus tard
const DEFAULT_HERO_IMAGE = 'https://images.unsplash.com/photo-1509365465985-25d11c17e812?w=900&q=80&auto=format&fit=crop';

export default async function TenantPage({ params }: { params: { slug: string } }) {
  const data = await getTenantData(params.slug);
  if (!data) notFound();

  const {
    name, tagline, welcome_title, welcome_text,
    google_review_url, instagram_handle, whatsapp_number,
    address_line1, address_line2, hours_json,
    categories, id: tenantId,
    loyalty_reward_threshold, loyalty_reward_label,
  } = data;

  return (
    <div className="mx-auto max-w-[480px] bg-cream min-h-screen">

      {/* HEADER */}
      <header className="text-center pt-7 pb-5 px-5">
        <h1 className="font-serif text-[26px] font-medium text-brown leading-tight tracking-[7px]">
          {name.split(' ').map((word, i) => (
            <span key={i}>{word.toUpperCase()}{i < name.split(' ').length - 1 && <br />}</span>
          ))}
        </h1>
        <div className="h-px w-12 bg-gold-dark mx-auto mt-3.5 mb-2.5" />
        {tagline && (
          <div className="text-[10px] tracking-[4px] text-brown-soft uppercase font-medium">
            {tagline}
          </div>
        )}
      </header>

      {/* HERO IMAGE — nouveau design */}
      <section className="mx-5 mb-10 relative h-[380px] rounded-[20px] overflow-hidden shadow-xl">
        <img
          src={DEFAULT_HERO_IMAGE}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0"
          style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.55) 65%, rgba(0,0,0,0.85) 100%)' }}
        />
        <div className="absolute bottom-0 left-0 right-0 p-7 text-white">
          <div className="text-[10px] tracking-[4px] uppercase text-gold font-semibold mb-3">
            Depuis 1998
          </div>
          <h2 className="font-serif text-[30px] font-medium leading-[1.1] mb-2.5">
            {welcome_title || (
              <>L'art du sucré <em className="italic text-gold font-normal">et du salé,</em> à votre table.</>
            )}
          </h2>
          {welcome_text && (
            <p className="text-[13px] leading-relaxed opacity-90 max-w-[320px]">{welcome_text}</p>
          )}
        </div>
      </section>

      {/* MENU */}
      {categories.length > 0 && (
        <section className="mb-9">
          <div className="text-center text-[10px] tracking-[3px] uppercase text-gold-dark font-bold mb-2">
            La carte
          </div>
          <h2 className="text-center font-serif text-[26px] font-medium text-brown mb-5">
            Découvrir nos saveurs
          </h2>
          <MenuTabs categories={categories} tenantId={tenantId} />
        </section>
      )}

      {/* Ornement */}
      <div className="flex items-center justify-center mx-5 my-10 gap-3 opacity-40">
        <div className="flex-1 max-w-[50px] h-px bg-gold-dark" />
        <div className="w-[3px] h-[3px] rounded-full bg-gold-dark" />
        <div className="flex-1 max-w-[50px] h-px bg-gold-dark" />
      </div>

      {/* AVIS GOOGLE */}
      {google_review_url && (
        <section className="mx-5 mb-8 bg-cream-warm rounded-[20px] p-7 text-center border border-cream-deep">
          <div className="text-2xl tracking-[6px] text-gold-dark mb-2.5">★ ★ ★ ★ ★</div>
          <h3 className="font-serif text-[22px] font-medium text-brown mb-2">
            Votre avis compte
          </h3>
          <p className="text-[13px] text-brown-mid mb-[18px] leading-relaxed">
            Vous avez aimé votre visite ? Partagez votre expérience sur Google — ça nous aide à grandir.
          </p>
          <TrackableLink
            href={google_review_url}
            tenantId={tenantId}
            eventType="review_click"
            className="inline-block bg-brown text-white no-underline py-3.5 px-8 rounded-lg text-[13px] font-semibold tracking-wider hover:bg-gold-dark hover:-translate-y-0.5 hover:shadow-lg transition-all"
          >
            Laisser un avis sur Google
          </TrackableLink>
        </section>
      )}

      {/* FIDÉLITÉ */}
      <LoyaltyForm
        tenantSlug={params.slug}
        rewardThreshold={loyalty_reward_threshold}
        rewardLabel={loyalty_reward_label}
      />

      {/* CONTACTS */}
      <div className="grid grid-cols-2 gap-2.5 px-5 mb-4">
        {instagram_handle && (
          <TrackableLink
            href={`https://instagram.com/${instagram_handle}`}
            tenantId={tenantId}
            eventType="instagram_click"
            className="bg-white rounded-xl p-4 text-center no-underline text-brown border border-cream-deep hover:border-gold hover:-translate-y-0.5 hover:shadow-md transition-all flex flex-col items-center gap-2"
          >
            <div className="w-8 h-8 flex items-center justify-center bg-cream-warm rounded-full text-gold-dark">
              <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                <rect x="2" y="2" width="20" height="20" rx="5"/>
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37Z"/>
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
              </svg>
            </div>
            <div className="text-[11px] tracking-wider uppercase text-gold-dark font-bold">Instagram</div>
            <div className="text-[13px] font-medium text-brown">@{instagram_handle}</div>
          </TrackableLink>
        )}

        {whatsapp_number && (
          <TrackableLink
            href={`https://wa.me/${whatsapp_number}`}
            tenantId={tenantId}
            eventType="whatsapp_click"
            className="bg-white rounded-xl p-4 text-center no-underline text-brown border border-cream-deep hover:border-gold hover:-translate-y-0.5 hover:shadow-md transition-all flex flex-col items-center gap-2"
          >
            <div className="w-8 h-8 flex items-center justify-center bg-cream-warm rounded-full text-gold-dark">
              <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
              </svg>
            </div>
            <div className="text-[11px] tracking-wider uppercase text-gold-dark font-bold">WhatsApp</div>
            <div className="text-[13px] font-medium text-brown">Commander</div>
          </TrackableLink>
        )}
      </div>

      {/* ADRESSE */}
      {(address_line1 || hours_json) && (
        <div className="mx-5 mb-8 bg-white rounded-xl p-5 border border-cream-deep">
          <div className="flex items-center gap-2.5 font-serif text-[17px] font-medium text-brown mb-3.5">
            <svg width="18" height="18" fill="none" stroke="#A89479" viewBox="0 0 24 24" strokeWidth="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
            Nous trouver
          </div>
          {address_line1 && <div className="text-[13px] text-brown-mid">{address_line1}</div>}
          {address_line2 && (
            <div className="text-[12px] text-gold-dark mt-1">{address_line2}</div>
          )}

          {hours_json && Array.isArray(hours_json) && (
            <div className="mt-3 pt-3 border-t border-cream-deep space-y-1">
              {hours_json.map((h, i) => (
                <div key={i} className="flex justify-between text-xs py-0.5">
                  <span className="text-brown-soft">{h.day}</span>
                  <span className={h.closed ? 'text-red-700' : 'text-brown-mid'}>{h.hours}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* FOOTER */}
      <footer className="py-6 px-5 pb-10 text-center border-t border-cream-deep">
        <div className="font-serif text-sm tracking-[3px] text-brown mb-1.5">
          {name.toUpperCase()}
        </div>
        <div className="text-[10px] text-brown-soft tracking-wider">
          Propulsé par <a href="/" className="text-gold-dark no-underline">Tapio</a>
          {' '}· {new Date().getFullYear()}
        </div>
      </footer>

    </div>
  );
}
