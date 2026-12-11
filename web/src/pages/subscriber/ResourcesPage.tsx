import { ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import { API_BASE } from "../../api";
import { resourcesCatalog as catalog } from "../../lib/resources";
import { Card, CardContent, CardHeader } from "../../components/ui";

type AccountStatus = "account_pending" | "account_ready" | "account_guest" | "account_error";

export function ResourcesPage() {
  const [status, setStatus] = useState<AccountStatus>("account_pending");

  useEffect(() => {
    const controller = new AbortController();
    void fetch(`${API_BASE}/api/v1/account/session`, {
      cache: "no-store",
      signal: controller.signal,
    }).then(async response => {
      if (response.status === 401) {
        setStatus("account_guest");
        return;
      }
      if (!response.ok) throw new Error();
      const identity: unknown = await response.json();
      if (!identity || typeof identity !== "object" || !("id" in identity) || typeof identity.id !== "string") {
        throw new Error();
      }
      setStatus("account_ready");
    }).catch(() => {
      if (!controller.signal.aborted) setStatus("account_error");
    });
    return () => controller.abort();
  }, []);

  return (
    <div className="space-y-4 pb-[env(safe-area-inset-bottom)]">
      <Card>
        <CardHeader title={catalog.account_title} />
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="text-sm text-[#b4b4b4]">{catalog[status]}</p>
          {(status === "account_guest" || status === "account_error") && (
            <a href="/account/?from=resources"
              className="inline-flex min-h-11 items-center rounded-lg bg-white px-4 text-sm font-medium text-[#171717]">
              {catalog.sign_in}
            </a>
          )}
        </CardContent>
      </Card>
      <div className="grid gap-3 md:grid-cols-3">
        {catalog.items.map(item => (
          <Card key={item.name} className="min-w-0">
            <CardHeader title={item.name} description={item.description} />
            <CardContent>
              <a href={item.href} aria-label={`${catalog.open} ${item.name}`} referrerPolicy="no-referrer"
                className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#75d6b2]">
                {catalog.open}
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
