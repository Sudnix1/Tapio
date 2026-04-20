/**
 * Homepage de la plateforme (tapio.app).
 *
 * Pour l'instant : page minimale qui explique que Tapio est une plateforme
 * et invite à se rendre sur la page d'un tenant spécifique.
 *
 * Plus tard : remplacer par le site vitrine B2B complet (voir tapio-platform.html
 * livré séparément, à convertir en React).
 */

export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-8">
      <div className="max-w-xl text-center">
        <h1 className="font-serif text-5xl text-brown mb-4" style={{ letterSpacing: '2px' }}>
          <span className="text-gold">T</span>apio
        </h1>
        <div className="h-px w-16 bg-gold mx-auto mb-6" />
        <p className="text-brown-mid mb-8 leading-relaxed">
          La plateforme qui unifie votre expérience à table. Une plaque NFC, un menu digital,
          un programme de fidélité, des avis Google.
        </p>

        <div className="bg-white rounded-2xl p-8 border border-cream-deep">
          <p className="text-sm text-brown-soft mb-4 uppercase tracking-widest font-semibold">
            Page en construction
          </p>
          <p className="text-brown-mid mb-6">
            Vous cherchez un établissement ? L'URL est au format{' '}
            <code className="bg-cream-warm px-2 py-1 rounded text-sm">tapio.app/nom-du-resto</code>
          </p>
          <p className="text-brown-mid text-sm">
            Exemple de démo&nbsp;:{' '}
            <a href="/gahfif" className="text-gold hover:text-brown underline font-semibold">
              /gahfif
            </a>
          </p>
        </div>

        <p className="text-xs text-brown-soft mt-8 uppercase tracking-widest">
          Pour les restaurateurs · Pour les boulangeries · Pour les cafés
        </p>
      </div>
    </main>
  );
}
