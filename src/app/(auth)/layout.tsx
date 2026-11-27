export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 -z-10 h-72 bg-gradient-to-b from-brand-100/70 to-transparent" />
      <div className="container-page flex justify-center py-12 sm:py-16">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
