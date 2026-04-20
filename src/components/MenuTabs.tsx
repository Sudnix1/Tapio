'use client';

/**
 * MenuTabs — onglets du menu avec images
 *
 * MISE À JOUR : affiche maintenant l'image de chaque plat à gauche,
 * contenu à droite. Si pas de photo_url, affiche un placeholder neutre.
 */

import { useState } from 'react';
import { formatPrice } from '@/lib/supabase';
import type { MenuCategory, MenuItem } from '@/lib/types';

interface Props {
  categories: (MenuCategory & { items: MenuItem[] })[];
  tenantId: string;
}

export default function MenuTabs({ categories }: Props) {
  const [activeId, setActiveId] = useState(categories[0]?.id);

  if (categories.length === 0) return null;

  return (
    <>
      {/* Onglets */}
      <div className="flex gap-1.5 mb-5 px-1">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveId(cat.id)}
            className={`flex-1 border rounded-lg py-3 px-1.5 text-xs font-medium tracking-wider transition-all ${
              activeId === cat.id
                ? 'bg-brown text-gold border-brown -translate-y-px shadow-md'
                : 'bg-white text-brown-mid border-cream-deep hover:bg-cream-warm hover:border-gold'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Panneaux */}
      {categories.map((cat) => (
        <div
          key={cat.id}
          className={cat.id === activeId ? 'block animate-fade-in space-y-2.5' : 'hidden'}
        >
          {cat.items.map((item) => (
            <MenuItemCard key={item.id} item={item} />
          ))}
        </div>
      ))}
    </>
  );
}

function MenuItemCard({ item }: { item: MenuItem }) {
  const isSignature = item.is_signature;

  const cardClasses = isSignature
    ? 'bg-brown text-white rounded-xl p-3 relative overflow-hidden'
    : 'bg-white rounded-xl p-3 border border-transparent hover:border-gold hover:-translate-y-px hover:shadow-md transition-all';

  const nameClass = isSignature ? 'text-gold' : 'text-brown';
  const descClass = isSignature ? 'text-white/70' : 'text-brown-soft';
  const priceClass = isSignature ? 'text-gold' : 'text-brown';

  return (
    <div className={`flex gap-3.5 ${cardClasses}`}>
      {isSignature && (
        <div className="absolute top-2 right-3 text-[7.5px] tracking-[1.5px] text-gold/70 font-bold">
          SIGNATURE
        </div>
      )}

      {/* Image — placeholder si pas fournie */}
      {item.photo_url ? (
        <img
          src={item.photo_url}
          alt=""
          className="w-[84px] h-[84px] rounded-lg object-cover flex-shrink-0 bg-cream-warm"
        />
      ) : (
        <div className="w-[84px] h-[84px] rounded-lg bg-cream-warm flex-shrink-0" />
      )}

      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div className="flex justify-between items-start gap-2.5 mb-1">
          <div className={`font-semibold text-sm leading-snug ${nameClass}`}>{item.name}</div>
          <div className={`font-serif text-base font-medium whitespace-nowrap ${priceClass}`}>
            {formatPrice(item.price_cents)}
          </div>
        </div>
        {item.description && (
          <div className={`text-xs leading-snug ${descClass} line-clamp-2`}>
            {item.description}
          </div>
        )}
      </div>
    </div>
  );
}
