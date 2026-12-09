export function LoadingScreen({ text = 'Abrindo a portinha…' }: { text?: string }) {
  return (
    <main className="center-screen" aria-busy="true">
      <div className="loading-heart" aria-hidden="true">♥</div>
      <p className="muted">{text}</p>
    </main>
  );
}
