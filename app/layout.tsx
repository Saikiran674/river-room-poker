import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chips With Chai | Texas Hold’em",
  description: "Play Texas Hold’em online with friends using free play chips.",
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
