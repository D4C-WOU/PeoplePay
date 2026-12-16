import "@fontsource-variable/dm-sans";
import type { Metadata } from "next";

import "./globals.css";
import { AppProviders } from "@/providers/query-provider";

export const metadata: Metadata = {
  title: "PeoplePay360",
  description: "HR and payroll management workspace.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
