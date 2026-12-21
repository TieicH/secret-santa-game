import type { Metadata } from "next";
import { Figtree, Young_Serif } from "next/font/google";
import { Lights } from "@/components/festive";
import "./globals.css";

const heading = Young_Serif({ variable: "--font-heading", subsets: ["latin"], weight: "400" });
const body = Figtree({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Amigo secreto",
  description: "Sortea, arma tu lista de deseos y descubre a quién le regalas.",
  robots: { index: false },
  // The URL is the credential: never leak it to the stores linked from a wish list.
  referrer: "same-origin",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${heading.variable} ${body.variable} antialiased`}>
      <body className="relative">
        <Lights />
        <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 pt-14 pb-10">{children}</main>
      </body>
    </html>
  );
}
