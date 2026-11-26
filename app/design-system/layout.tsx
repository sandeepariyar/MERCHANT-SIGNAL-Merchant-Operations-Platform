import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "MERCHANT SIGNAL | Design System",
  description: "Interactive design system for the Merchant Signal operational resolution studio. Reusable React and TypeScript components, semantic tokens and accessibility patterns.",
};

export default function DesignSystemLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
