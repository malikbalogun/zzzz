import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { type Session } from "@shared/schema";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

export default function SessionSearch() {
  const [query, setQuery] = useState("");

  const { data: sessions } = useQuery<Session[]>({
    queryKey: [`/api/sessions/search`, query],
    enabled: query.length > 0,
  });

  return (
    <div className="relative">
      <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
      <Input
        placeholder="Search sessions..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="pl-9"
      />
    </div>
  );
}
