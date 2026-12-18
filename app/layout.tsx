import type { Metadata } from "next";
import "./globals.css";
import "./lounge.css";

export const metadata: Metadata = {
  title: "Chips With Chai | Game night with friends",
  description: "Play Ludo, Rummy, Teen Patti, Cricket, Poker and party games in one private room.",
  icons: {
    icon: "/favicon.svg?v=2",
    shortcut: "/favicon.svg?v=2",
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
