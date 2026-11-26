import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MERCHANT SIGNAL | Operational Resolution Studio",
  description: "Independent interactive merchant operations and support engineering concept by Sandeep Pariyar. Synthetic data only; not affiliated with Wolt.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
