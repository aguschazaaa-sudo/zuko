import type { Metadata } from "next";
import { Bagel_Fat_One, Inter } from "next/font/google";
import ScrollSuave from "@/components/ScrollSuave";
import "./globals.css";

// Bagel Fat One está en prueba: el resto del CSS la usa a través de --font-titulo.
const bagel = Bagel_Fat_One({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bagel",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Zuco",
  description: "Figuras impresas en 3D, con diseño a pedido.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={`${bagel.variable} ${inter.variable}`}>
      <body>
        <ScrollSuave />
        {children}
      </body>
    </html>
  );
}
