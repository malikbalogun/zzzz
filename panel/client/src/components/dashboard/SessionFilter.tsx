import { Button } from "@/components/ui/button";
import { Filter } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface SessionFilterProps {
  showCredentials: boolean;
  showCookies: boolean;
  onFilterChange: (type: 'credentials' | 'cookies', value: boolean) => void;
}

export default function SessionFilter({ showCredentials, showCookies, onFilterChange }: SessionFilterProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="ml-auto">
          <Filter className="mr-2 h-4 w-4" />
          Filter
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Show Sessions With</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem
          checked={showCredentials}
          onCheckedChange={(checked) => onFilterChange('credentials', checked)}
        >
          Credentials (Username/Password)
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem
          checked={showCookies}
          onCheckedChange={(checked) => onFilterChange('cookies', checked)}
        >
          Cookies
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
