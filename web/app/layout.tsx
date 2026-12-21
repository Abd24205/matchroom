import "./globals.css";
import Link from "next/link";

export const metadata = { title: "MatchRoom", description: "Talk the match. Settle who called it." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="top" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Link href="/" className="brand">MatchRoom</Link>
          <Link href="/rooms" style={{ color: "var(--chalk-dim)" }}>My rooms</Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
