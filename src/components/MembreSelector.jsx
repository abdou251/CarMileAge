// ============================================================
// components/MembreSelector.jsx
// Grille de tuiles compactes pour sélectionner un membre inscrit
// de la famille. Réutilisé dans deux endroits :
//   1. Vue "Kilométrage" (qui enregistre le km)
//   2. Modal "Remplacement" (qui note qui a remplacé la pièce)
//
// Props :
//   membres   → [{ id, nom, couleur }]
//   valeur    → string : id du membre actuellement sélectionné
//   onChange  → function(id: string) : appelée au clic
// ============================================================

export default function MembreSelector({ membres, valeur, onChange }) {
  return (
    <div className='mb-4 grid grid-cols-5 gap-2' role='group' aria-label='Membre de la famille'>
      {membres.map(({ id, nom, couleur }) => {
        const actif = valeur === id

        return (
          <button
            key={id}
            type='button'
            onClick={() => onChange(id)}
            aria-pressed={actif}
            // Quand actif : bordure + fond teintés de la couleur du membre
            // (suffixe hexadécimal = opacité : 1A ≈ 10 %, 26 ≈ 15 %)
            className={`flex min-h-[74px] min-w-0 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border p-2 transition-all duration-200 hover:translate-y-[-1px] ${
              actif ? '' : 'border-white/[0.07] bg-white/[0.03] hover:bg-white/[0.05]'
            }`}
            style={{
              fontFamily: "'Barlow Condensed', sans-serif",
              ...(actif ? { borderColor: couleur, background: `${couleur}1A` } : {}),
            }}
          >
            {/* Avatar circulaire avec initiale */}
            <span
              aria-hidden='true'
              className='flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-extrabold leading-none transition-colors duration-200'
              style={{
                background: actif ? couleur : `${couleur}26`,
                color: actif ? '#10131b' : couleur,
              }}
            >
              {nom.trim().charAt(0).toUpperCase() || '?'}
            </span>

            {/* Nom du membre */}
            <span
              className={`max-w-full truncate text-[13px] leading-tight ${
                actif ? 'font-bold text-cream' : 'font-semibold text-muted'
              }`}
            >
              {nom}
            </span>
          </button>
        )
      })}
    </div>
  )
}
