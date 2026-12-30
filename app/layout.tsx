import type { Metadata, Viewport } from "next";
import { Courier_Prime, Hanken_Grotesk, Newsreader, Source_Serif_4 } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/context/AuthContext";
import PreventInputZoom from "@/components/PreventInputZoom";
import Notice from "@/components/ui/Notice";
import "./globals.css";

const ui = Hanken_Grotesk({
  variable: "--font-ui",
  subsets: ["latin"],
  display: "swap",
});

const display = Newsreader({
  variable: "--font-display",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  display: "swap",
});

const typed = Courier_Prime({
  variable: "--font-typed",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Manuscripta, a cinematic writing studio",
  description:
    "A writing workspace for novelists, screenwriters and storytellers: notes, story map, outline, manuscript, analysis and references in one place.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Shrink the page when the keyboard opens, so the line being written stays visible
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${ui.variable} ${display.variable} ${typed.variable} ${sourceSerif.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col antialiased bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
        >
          <PreventInputZoom />
          <AuthProvider>
            {children}
            <Notice />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
