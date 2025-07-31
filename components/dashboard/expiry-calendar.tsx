import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Calendar } from "lucide-react"

const mockExpiries = [
  { date: "2024-06-28", type: "0DTE", contracts: 1234567, gamma: 15.2 },
  { date: "2024-07-05", type: "Weekly", contracts: 987654, gamma: 8.7 },
  { date: "2024-07-19", type: "Monthly", contracts: 2345678, gamma: 23.4 },
  { date: "2024-08-16", type: "Monthly", contracts: 1876543, gamma: 18.9 },
]

export function ExpiryCalendar() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Calendar className="mr-2 h-5 w-5" />
          Upcoming Expirations
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {mockExpiries.map((expiry) => (
            <div key={expiry.date} className="p-4 border border-gray-600 rounded-lg bg-muted/10">
              <div className="flex items-center justify-between mb-2">
                <Badge
                  variant={expiry.type === "0DTE" ? "destructive" : expiry.type === "Monthly" ? "default" : "secondary"}
                >
                  {expiry.type}
                </Badge>
                <span className="text-sm text-gray-300">{expiry.date}</span>
              </div>
              <div className="space-y-1">
                <div className="text-sm">
                  <span className="text-gray-300">Contracts:</span>
                  <span className="ml-2 font-medium text-white">{expiry.contracts.toLocaleString()}</span>
                </div>
                <div className="text-sm">
                  <span className="text-gray-300">Gamma:</span>
                  <span className="ml-2 font-medium text-white">${expiry.gamma}M</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
