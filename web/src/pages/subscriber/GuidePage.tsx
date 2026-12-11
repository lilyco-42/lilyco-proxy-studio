import { Apple, Copy, Download, Laptop, Smartphone, Zap } from "lucide-react";
import { useState } from "react";
import { copyText } from "../../api";
import { Card, CardContent, CardHeader } from "../../components/ui";
import { clientGuide, type GuideClient, type GuidePlatform } from "../../lib/clientGuide";
import { subscriptionForFormat, subscriptionImportUrl } from "../../lib/subscription";

const platformIcons = { android: Smartphone, harmony: Smartphone, apple: Apple, desktop: Laptop };
const primaryAction = "inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-medium text-[#171717] hover:bg-[#e3e3e3]";
const secondaryAction = "inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm hover:bg-white/[0.06]";

function ClientEntry({ client, fullSubUrl }: { client: GuideClient; fullSubUrl?: string }) {
  const [showCopyField, setShowCopyField] = useState(false);
  const link = fullSubUrl && subscriptionForFormat(fullSubUrl, client.format);
  return (
    <div className="space-y-2.5 py-4 first:pt-0 last:pb-0">
      <h4 className="text-base font-semibold">{client.name}</h4>
      <p className="text-sm leading-relaxed text-[#b4b4b4]">{client.steps}</p>
      <div className="flex flex-wrap gap-2">
        <a href={client.download_url} target="_blank" rel="noreferrer" className={secondaryAction}
          aria-label={`${client.download_label ?? clientGuide.download} ${client.name}`}>
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          {client.download_label ?? clientGuide.download}
        </a>
        {client.install_guide && (
          <a href={client.install_guide} target="_blank" rel="noreferrer"
            className="inline-flex min-h-11 items-center px-2 text-sm text-[#75d6b2] underline">
            {client.install_guide_label}
          </a>
        )}
        {link && client.import_target && (
          <a href={subscriptionImportUrl(link, client.import_target)} className={primaryAction}
            aria-label={`${clientGuide.open_with} ${client.name}`}>
            <Zap className="h-4 w-4 shrink-0" aria-hidden="true" />
            {clientGuide.open_with}
          </a>
        )}
        {link && (
          <button type="button" onClick={async () => setShowCopyField(!await copyText(link, clientGuide.copy_label))}
            className={secondaryAction}
            aria-label={`${clientGuide.copy} · ${client.name}`}>
            <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
            {clientGuide.copy}
          </button>
        )}
      </div>
      {link && showCopyField && (
        <label className="block space-y-2 text-sm text-[#b4b4b4]">
          <span>{clientGuide.manual_copy}</span>
          <input readOnly value={link} onFocus={(event) => event.currentTarget.select()}
            className="min-h-11 w-full min-w-0 rounded-lg border border-white/15 bg-[#171717] px-3 text-base text-[#ececec]" />
        </label>
      )}
    </div>
  );
}

function PlatformCard({ platform, fullSubUrl }: { platform: GuidePlatform; fullSubUrl?: string }) {
  const Icon = platformIcons[platform.id];
  return (
    <section aria-label={platform.title} className="min-w-0">
      <Card>
        <CardHeader title={platform.title} description={platform.note} icon={<Icon className="h-4 w-4" />} />
        <CardContent className="divide-y divide-white/10">
          {platform.clients.map((client) => (
            <ClientEntry key={client.name} client={client} fullSubUrl={fullSubUrl} />
          ))}
        </CardContent>
      </Card>
    </section>
  );
}

export function GuidePage({ fullSubUrl }: { fullSubUrl?: string }) {
  return (
    <div className="space-y-5 pb-[env(safe-area-inset-bottom)]">
      <Card>
        <CardHeader title={clientGuide.title} description={clientGuide.description} />
        <CardContent>
          {fullSubUrl ? (
            <p className="text-sm text-[#b4b4b4]">{clientGuide.manual}</p>
          ) : (
            <a href="#/home" className={primaryAction}>{clientGuide.sign_in}</a>
          )}
        </CardContent>
      </Card>
      <div className="grid items-start gap-4 md:grid-cols-2">
        {clientGuide.platforms.map((platform) => (
          <PlatformCard key={platform.id} platform={platform} fullSubUrl={fullSubUrl} />
        ))}
      </div>
    </div>
  );
}
