import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, Filter } from "lucide-react";

interface SearchSidebarProps {
  onSearch: (filters: {
    id?: string;
    phishlet?: string;
    email?: string;
    password?: string;
  }) => void;
}

export default function SearchSidebar({ onSearch }: SearchSidebarProps) {
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const filters = {
      [e.target.name]: e.target.value,
    };
    onSearch(filters);
  };

  return (
    <div className="w-64 border-r h-screen bg-card">
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Search className="w-4 h-4" />
          Advanced Search
        </h2>
      </div>
      <ScrollArea className="h-[calc(100vh-64px)] p-4">
        <div className="space-y-4">
          <div>
            <Label htmlFor="id">Session ID</Label>
            <Input
              id="id"
              name="id"
              placeholder="Search by ID..."
              onChange={handleInputChange}
            />
          </div>
          
          <div>
            <Label htmlFor="phishlet">Phishlet</Label>
            <Input
              id="phishlet"
              name="phishlet"
              placeholder="Search phishlets..."
              onChange={handleInputChange}
            />
          </div>
          
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              placeholder="Search by email..."
              onChange={handleInputChange}
            />
          </div>
          
          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              placeholder="Search by password..."
              onChange={handleInputChange}
            />
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
