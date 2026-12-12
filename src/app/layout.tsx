import type { Metadata } from "next";
import { Noto_Sans_Kannada, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const notoKannada = Noto_Sans_Kannada({
  variable: "--font-kannada",
  subsets: ["kannada", "latin"],
  weight: ["400", "500", "600", "700"],
});

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "ಜನಸೇವಾ ಸೇತು | ಕಂದಾಯ ಇಲಾಖೆ ಅರ್ಜಿ ಪರಿಶೀಲನಾ ತಂತ್ರಾಂಶ",
  description:
    "ಕರ್ನಾಟಕದ ಗ್ರಾಮ ಲೆಕ್ಕಾಧಿಕಾರಿಗಳು ಮತ್ತು ಕಂದಾಯ ನಿರೀಕ್ಷಕರಿಗಾಗಿ ಆದಾಯ, ಜಾತಿ ಮತ್ತು ನಿವಾಸ ಪ್ರಮಾಣಪತ್ರ ಪರಿಶೀಲನಾ ಕಾರ್ಯಪ್ರವಾಹ",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="kn"
      className={`${notoKannada.variable} ${jakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F7F6F2] text-[#1C242B] font-[family-name:var(--font-kannada),var(--font-sans),sans-serif]">
        {children}
      </body>
    </html>
  );
}
