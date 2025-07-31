/**
 * Header Component
 *
 * Provides the top navigation bar with user controls, status indicators,
 * and platform-wide actions. Features real-time data status, refresh controls,
 * and user account management.
 *
 * Features:
 * - Live data status indicator
 * - Last update timestamp
 * - Manual refresh button
 * - Notification bell
 * - User account dropdown
 * - Responsive design
 *
 * @author Options Analytics Platform Team
 * @version 1.0.0
 */

"use client"

import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { Bell, Settings, User, RefreshCw } from "lucide-react"

/**
 * Header Component
 *
 * Renders the main application header with:
 * - Data status indicators (live/delayed)
 * - Last update timestamp with visual indicator
 * - Manual refresh functionality
 * - Notification center access
 * - User account management dropdown
 *
 * @returns JSX.Element - The complete header component
 */
export function Header() {
  /**
   * Handle manual data refresh
   * TODO: Implement actual data refresh logic
   */
  const handleRefresh = () => {
    // Placeholder for refresh functionality
    console.log("Refreshing data...")
  }

  /**
   * Handle notification bell click
   * TODO: Implement notification center
   */
  const handleNotifications = () => {
    // Placeholder for notifications
    console.log("Opening notifications...")
  }

  return (
    <header className="h-16 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex items-center justify-between h-full px-6">
        {/* Left Section: Data Status */}
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-4">
            {/* Live Data Status Badge */}
            <Badge variant="outline" className="text-green-600 border-green-600" aria-label="Data status: Live">
              Live Data
            </Badge>

            {/* Market Status and Last Update */}
            <div className="flex items-center space-x-2">
              <span className="text-sm text-muted-foreground">Market Open • Last Update: 2 min ago</span>
              {/* Animated pulse indicator for live data */}
              <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse" aria-hidden="true" />
            </div>
          </div>
        </div>

        {/* Right Section: User Controls */}
        <div className="flex items-center space-x-4">
          {/* Manual Refresh Button */}
          <Button variant="outline" size="sm" onClick={handleRefresh} aria-label="Refresh data">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>

          {/* Notifications Button */}
          <Button variant="outline" size="icon" onClick={handleNotifications} aria-label="View notifications">
            <Bell className="h-4 w-4" />
          </Button>

          {/* User Account Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" aria-label="User account menu">
                <User className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuItem>Profile</DropdownMenuItem>
              <DropdownMenuItem>Logout</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
