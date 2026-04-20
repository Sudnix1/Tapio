'use client';

/**
 * TrackableLink — un lien qui enregistre un événement analytics au clic
 *
 * On wrap les liens "stratégiques" (avis Google, Instagram, WhatsApp) dans
 * ce composant pour savoir combien de fois ils sont utilisés.
 *
 * Les stats sont stockées dans la table analytics_events et serviront
 * pour le dashboard analytics à venir.
 */

import { trackEvent } from '@/app/actions';
import type { ReactNode } from 'react';

interface Props {
  href: string;
  tenantId: string;
  eventType: string;
  className?: string;
  children: ReactNode;
}

export default function TrackableLink({ href, tenantId, eventType, className, children }: Props) {
  async function handleClick() {
    // Feu-et-oublie : on ne bloque pas la navigation si le tracking échoue
    trackEvent(tenantId, eventType, { href }).catch(() => {});
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      className={className}
    >
      {children}
    </a>
  );
}
