import { Geist } from "next/font/google";
import "./globals.css";
import ToastHost from "@/components/ToastHost";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata = {
  title: "DobiLink — Find Home Workers Near You",
  description:
    "Connect with trusted nannies, cleaners, cooks, and groundsmen for hire.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={geistSans.variable} data-role="employer">
      <body>
        <ToastHost />
        {children}
      </body>
    </html>
  );
}
