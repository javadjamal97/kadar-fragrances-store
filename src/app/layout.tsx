import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KADAR FRAGRANCES — Scent · Style · You",
  description:
    "Feel the Essence of Elegance. Long-lasting 8+ hour perfumes in Kannur, Kerala with direct WhatsApp ordering.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans-ui bg-[#FAF9F6] text-[#141414] selection:bg-[#B89B72]/25 selection:text-[#141414]">
        {children}
      </body>
    </html>
  );
}
