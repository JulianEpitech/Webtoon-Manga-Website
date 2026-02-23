import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { AuthProvider } from "@/context/AuthContext";
import { XPNotificationProvider } from "@/context/XPNotificationContext";
import ActivityTracker from "@/components/ActivityTracker";
import WelcomePopupWrapper from "@/components/WelcomePopupWrapper";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Rimu Scans - Manhwa, Webtoon & Manga",
  description: "Lisez vos manhwa, webtoons et mangas préférés gratuitement sur Rimu Scans",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <head>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-15931G300R"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-15931G300R');
          `}
        </Script>
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen flex flex-col overflow-x-hidden`}
      >
        <AuthProvider>
          <XPNotificationProvider>
            <ActivityTracker />
            <Header />
            <main className="flex-grow">
              {children}
            </main>
            <Footer />
            <WelcomePopupWrapper />
          </XPNotificationProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
