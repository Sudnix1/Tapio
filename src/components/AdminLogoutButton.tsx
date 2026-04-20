'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { logoutAdmin } from '@/app/actions';

export default function AdminLogoutButton({ tenantSlug }: { tenantSlug: string }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleClick() {
    startTransition(async () => {
      await logoutAdmin(tenantSlug);
      router.refresh();
    });
  }

  return (
    <button
      onClick={handleClick}
      disabled={isPending}
      className="text-sm text-brown-soft hover:text-red-700 disabled:opacity-50"
    >
      {isPending ? '...' : 'Déconnexion'}
    </button>
  );
}
