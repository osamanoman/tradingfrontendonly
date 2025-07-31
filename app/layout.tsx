import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Sidebar } from "@/components/layout/sidebar"
import { Header } from "@/components/layout/header"

// Configure Inter font with Latin subset for optimal loading
const inter = Inter({ subsets: ["latin"] })

// SEO metadata configuration
export const metadata: Metadata = {
  title: "Options Analytics Platform",
  description: "Professional options analytics and flow monitoring platform",
    generator: 'v0.dev'
}

/**
 * Root Layout Props Interface
 */
interface RootLayoutProps {
  children: React.ReactNode
}

/**
 * Root Layout Component
 *
 * Provides the main application structure with:
 * - Theme provider for dark/light mode
 * - Sidebar navigation (64px width)
 * - Header with user controls (16px height)
 * - Main content area with scroll
 *
 * @param children - Page content to be rendered
 * @returns JSX.Element - The complete application layout
 */
export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {/* Main application container - full screen height */}
          <div className="flex h-screen bg-background">
            {/* Sidebar Navigation - Fixed width */}
            <Sidebar />

            {/* Main content area - Flexible width */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Header - Fixed height */}
              <Header />

              {/* Page content - Scrollable */}
              <main className="flex-1 overflow-y-auto p-6">{children}</main>
            </div>
          </div>
        </ThemeProvider>
      </body>
    </html>
  )
}
