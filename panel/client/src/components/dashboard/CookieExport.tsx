import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Cookie } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Cookie {
  Name: string;
  Value: string;
  Path: string;
  HttpOnly: boolean;
}

interface CookieExportProps {
  domainTokens: Record<string, Record<string, Cookie>>;
}

export default function CookieExport({ domainTokens }: CookieExportProps) {
  const { toast } = useToast();

  const formatCookiesForBrowser = () => {
    const cookies = [];

    for (const [domain, tokens] of Object.entries(domainTokens)) {
      for (const [name, cookie] of Object.entries(tokens)) {
        cookies.push({
          name: cookie.Name,
          value: cookie.Value,
          domain: domain.startsWith('.') ? domain : `.${domain}`,
          path: cookie.Path || "/",
          secure: true,
          httpOnly: cookie.HttpOnly,
          sameSite: "",
          session: false,
          hostOnly: false,
          expirationDate: Math.floor(Date.now() / 1000) + 86400 * 365 // 1 year from now
        });
      }
    }

    return JSON.stringify(cookies, null, 2);
  };

  const handleCopyClick = () => {
    const cookieStr = formatCookiesForBrowser();
    navigator.clipboard.writeText(cookieStr);
    toast({
      title: "Copied!",
      description: "Cookie data copied to clipboard",
      duration: 2000
    });
  };

  return (
    <Card className="bg-purple-900/70 border-purple-700 backdrop-blur-sm">
      <CardHeader className="border-b border-purple-700/50">
        <CardTitle className="flex items-center gap-2 text-purple-100">
          <Cookie className="h-5 w-5 text-purple-400" />
          Export Cookies
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="mb-4">
          <p className="text-sm text-purple-300">
            Copy these cookies to import them into your browser's cookie editor
          </p>
        </div>
        <div className="relative">
          <pre className="bg-purple-950/50 p-4 rounded-lg overflow-auto max-h-96 text-sm text-purple-200 border border-purple-700/50">
            {formatCookiesForBrowser()}
          </pre>
          <Button 
            className="absolute top-4 right-4 bg-purple-700 hover:bg-purple-600 text-purple-100"
            size="sm"
            onClick={handleCopyClick}
          >
            Copy
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}