export const metadata = { title: "Adatvédelem" };
export default function Page() {
  return (
    <div className="container-page max-w-3xl py-12">
      <h1 className="text-3xl font-bold">Adatkezelési tájékoztató</h1>
      <div className="prose-text mt-6 space-y-4">
        <p>A regisztráció során megadott adatokat kizárólag a konferenciák szervezéséhez és a résztvevők közötti kapcsolattartáshoz használjuk.</p>
        <p>Az elérhetőségeidből (e-mail, telefon, WhatsApp, Viber) csak azt látják az adott konferencia résztvevői, amit jelentkezéskor engedélyeztél. Ezt bármikor módosíthatod a Fiókom oldalon.</p>
        <p>Ez a szöveg mintatartalom: az üzemeltető saját tájékoztatójával kell helyettesíteni.</p>
      </div>
    </div>
  );
}
