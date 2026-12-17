'use client';

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="fr">
      <body style={{ fontFamily: 'system-ui, sans-serif', background: '#0E1115', color: '#F5F2EC', display: 'grid', placeItems: 'center', minHeight: '100vh', margin: 0 }}>
        <main style={{ textAlign: 'center', padding: 24 }}>
          <h1 style={{ fontSize: 32 }}>ORVANE est momentanément indisponible</h1>
          <p style={{ opacity: 0.8 }}>Veuillez réessayer dans quelques instants.</p>
          <button onClick={reset} style={{ marginTop: 16, padding: '12px 24px', borderRadius: 999, border: 0, background: '#C99D5D', fontWeight: 700, cursor: 'pointer' }}>Réessayer</button>
        </main>
      </body>
    </html>
  );
}
