import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Swiggy Campus Mode • IIT Kharagpur | Powered by Swiggy MCP",
  description:
    "Scheduled Campus Express hot-box waves, Campus Eats class-break & night canteen pickup, Campus Point OTP hubs, and Live Swiggy MCP AI Concierge — Team Sarvottam Munchies, Swiggy Food for Thought 2.0.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-swiggy-cream font-sans text-swiggy-ink antialiased selection:bg-swiggy-orange/20 selection:text-swiggy-ink">
        {children}
      </body>
    </html>
  );
}
