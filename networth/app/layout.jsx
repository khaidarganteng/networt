import "./globals.css";
import { Bricolage_Grotesque } from "next/font/google";
const font = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-main" });
export const metadata = { title: "Catatan Hartaku", robots: { index: false, follow: false } };
export default function RootLayout({ children }) {
  return (<html lang="id"><body className={`${font.variable} font-sans min-h-screen`}>{children}</body></html>);
}
