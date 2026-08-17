export function ConnectionBanner({ connected }: { connected: boolean }) {
  if (connected) return null;
  return (
    <div className="fixed inset-x-0 top-0 z-50 bg-warning px-4 py-2 text-center text-sm font-semibold text-black">
      Connexion perdue — reconnexion en cours...
    </div>
  );
}
