/**
 * Sidebar Navigation Component
 *
 * Provides the main navigation interface for the options analytics platform.
 * Features active route highlighting, responsive design, and professional styling.
 *
 * Navigation Structure:
 * - Market Overview: Main dashboard with market summary
 * - Intraday Flow: Real-time options flow and tape
 * - Positioning & Greeks: Greek exposures and dealer positioning
 * - Open Interest: OI analysis and distribution
 * - Expiration Risk: Expiry-based risk analysis
 * - Single Stock/ETF: Individual security analysis
 *
 * @author Options Analytics Platform Team
 * @version 1.0.0
 */

"use client"

import type React from "react"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { BarChart3, TrendingUp, Target, Layers, Calendar, Building2, Activity } from "lucide-react"

/**
 * Navigation Item Interface
 */
interface NavigationItem {
  name: string
  href: string
  icon: React.ComponentType<{ className?: string }>
}

/**
 * Navigation configuration array
 * Each item represents a main section of the platform
 */
const navigation: NavigationItem[] = [
  {
    name: "Market Overview",
    href: "/",
    icon: BarChart3,
  },
  {
    name: "Intraday Flow",
    href: "/flow",
    icon: TrendingUp,
  },
  {
    name: "Positioning & Greeks",
    href: "/positioning",
    icon: Target,
  },
  {
    name: "Open Interest",
    href: "/open-interest",
    icon: Layers,
  },
  {
    name: "Expiration Risk",
    href: "/expiration",
    icon: Calendar,
  },
  {
    name: "Single Stock/ETF",
    href: "/single-stock",
    icon: Building2,
  },
]

/**
 * Sidebar Component
 *
 * Renders the main navigation sidebar with:
 * - Platform branding header
 * - Navigation menu with active state highlighting
 * - Responsive design for different screen sizes
 * - Proper accessibility attributes
 *
 * @returns JSX.Element - The complete sidebar navigation
 */
export function Sidebar() {
  // Get current pathname for active state highlighting
  const pathname = usePathname()

  return (
    <div className="w-64 bg-card border-r border-border">
      {/* Platform Header */}
      <div className="flex items-center h-16 px-6 border-b border-border">
        <Activity className="h-8 w-8 text-primary" />
        <span className="ml-2 text-lg font-semibold">Options Analytics</span>
      </div>

      {/* Navigation Menu */}
      <nav className="mt-6 px-3" role="navigation" aria-label="Main navigation">
        <ul className="space-y-1">
          {navigation.map((item) => {
            // Determine if current route is active
            const isActive = pathname === item.href

            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={cn(
                    // Base styles for all navigation items
                    "flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors",
                    // Conditional styles based on active state
                    isActive
                      ? "bg-primary text-primary-foreground" // Active state
                      : "text-muted-foreground hover:text-foreground hover:bg-muted", // Inactive state
                  )}
                  aria-current={isActive ? "page" : undefined}
                >
                  {/* Navigation icon */}
                  <item.icon className="mr-3 h-4 w-4" aria-hidden="true" />
                  {/* Navigation label */}
                  {item.name}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
