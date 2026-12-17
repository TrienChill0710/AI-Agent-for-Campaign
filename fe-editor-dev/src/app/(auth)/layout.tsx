export default function AuthLayout({ children }: { readonly children: React.ReactNode }) {
  return (
    <div className={`antialiased min-h-screen bg-(--background-common-canvas)`}>{children}</div>
  );
}
