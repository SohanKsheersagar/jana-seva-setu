import type { Metadata } from "next";
import { Noto_Sans_Kannada, Plus_Jakarta_Sans } from "next/font/google";
import { I18nProvider } from "@/i18n/I18nProvider";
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
  title: "ಜನಸೇವಾ ಸೇತು | ಕಂದಾಯ ಇಲಾಖೆ — ನಾಡಕಚೇರಿ ಕಾರ್ಯಪ್ರವಾಹ",
  description:
    "ಕರ್ನಾಟಕ ಕಂದಾಯ ಇಲಾಖೆಯ (ನಾಡಕಚೇರಿ / ಅಟಲ್‌ಜಿ ಜನಸ್ನೇಹಿ ಕೇಂದ್ರ) ವಿಷಯ ನಿರ್ವಾಹಕರು, ಗ್ರಾಮ ಆಡಳಿತಾಧಿಕಾರಿಗಳು ಮತ್ತು ತಹಶೀಲ್ದಾರ್‌ಗಳಿಗಾಗಿ ಆದಾಯ, ಜಾತಿ-ಆದಾಯ (Form F) ಮತ್ತು ವಾಸಸ್ಥಳ ಪ್ರಮಾಣ ಪತ್ರ ಪರಿಶೀಲನಾ ವ್ಯವಸ್ಥೆ.",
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
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
