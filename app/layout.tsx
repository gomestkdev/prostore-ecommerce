import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "@/styles/globals.css";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/constants";
import { SERVER_URL } from "@/lib/env/server";

const inter = Inter({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    template: `%s | ${APP_NAME}`,
    default: APP_NAME,
  },
  description: APP_DESCRIPTION,
  metadataBase: new URL(SERVER_URL),
};

/** Root HTML layout: font, theme provider and global metadata. */
export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
      <html
          lang={"en"}
          className={ `${inter.className} h-full antialiased` }
          suppressHydrationWarning={ true }
      >
      <body className={"min-h-full flex flex-col"}>
      <ThemeProvider
          attribute={"class"}
          defaultTheme={"light"}
          enableSystem={ true }
          disableTransitionOnChange={ true }
      >
        { children }
      </ThemeProvider>
      </body>
      </html>
  );
}
