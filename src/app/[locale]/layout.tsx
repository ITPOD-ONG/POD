export function generateStaticParams() {
  return [{ locale: "hu" }, { locale: "ro" }];
}

export default function LocaleLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
