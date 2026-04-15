import { type Session } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Shield, Globe } from "lucide-react";

interface StatsCardsProps {
  sessions: Session[];
}

export default function StatsCards({ sessions }: StatsCardsProps) {
  const totalSessions = sessions.length;
  const uniquePhishlets = new Set(sessions.map((s) => s.phishlet)).size;
  const capturedCredentials = sessions.filter((s) => s.username).length;

  return (
    <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
      <Card className="bg-gray-900 border-gray-800">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-200">Total Sessions</CardTitle>
          <Users className="h-4 w-4 text-gray-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{totalSessions}</div>
        </CardContent>
      </Card>

      <Card className="bg-gray-900 border-gray-800">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-200">Active Phishlets</CardTitle>
          <Shield className="h-4 w-4 text-gray-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{uniquePhishlets}</div>
        </CardContent>
      </Card>

      <Card className="bg-gray-900 border-gray-800 sm:col-span-2 md:col-span-1">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-200">Captured Credentials</CardTitle>
          <Globe className="h-4 w-4 text-gray-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{capturedCredentials}</div>
        </CardContent>
      </Card>
    </div>
  );
}