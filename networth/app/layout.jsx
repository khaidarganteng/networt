import "./globals.css";
import { Baloo_2 } from "next/font/google";
const font = Baloo_2({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-main" });
export const metadata = { title: "Catatan Hartaku", robots: { index: false, follow: false } };
export default function RootLayout({ children }) {
  return (<html lang="id"><body className={`${font.variable} font-sans min-h-screen`}>{children}</body></html>);
}
