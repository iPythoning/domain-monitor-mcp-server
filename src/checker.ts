// Domain + SSL expiry checker via RDAP and crt.sh
// Zero dependencies — uses only fetch() (Node 18+)

export interface CheckResult {
  domain: string;
  whoisExpiry: string | null;
  whoisDaysLeft: number | null;
  sslExpiry: string | null;
  sslDaysLeft: number | null;
  sslIssuer: string | null;
  error?: string;
}

export interface BatchCheckResult {
  domain: string;
  status: "ok" | "warning" | "critical" | "expired" | "error";
  whoisExpiry: string | null;
  whoisDaysLeft: number | null;
  sslExpiry: string | null;
  sslDaysLeft: number | null;
  sslIssuer: string | null;
  error?: string;
}

async function rdapLookup(domain: string): Promise<string | null> {
  try {
    const resp = await fetch(`https://rdap.org/domain/${domain}`, {
      headers: { Accept: "application/json" },
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as Record<string, unknown>;
    const events = data.events as Array<Record<string, string>> | undefined;
    if (events) {
      for (const event of events) {
        if (event.eventAction === "expiration") return event.eventDate;
      }
    }
    return null;
  } catch {
    return null;
  }
}

interface CRTShEntry {
  not_after: string;
  issuer_name: string;
}

async function crtshLookup(
  domain: string
): Promise<{ expiry: string; issuer: string } | null> {
  try {
    const resp = await fetch(
      `https://crt.sh/?q=%.${domain}&output=json&deduplicate=Y`
    );
    if (!resp.ok) return null;
    const entries = (await resp.json()) as CRTShEntry[];
    let latest: CRTShEntry | null = null;
    for (const entry of entries) {
      const na = new Date(entry.not_after).getTime();
      if (!latest || na > new Date(latest.not_after).getTime()) latest = entry;
    }
    return latest ? { expiry: latest.not_after, issuer: latest.issuer_name } : null;
  } catch {
    return null;
  }
}

function normalize(domain: string): string {
  return domain
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "")
    .toLowerCase();
}

export function daysUntil(dateStr: string): number {
  return Math.ceil(
    (new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
}

export async function checkDomain(domain: string): Promise<CheckResult> {
  const n = normalize(domain);
  try {
    const [whois, ssl] = await Promise.all([rdapLookup(n), crtshLookup(n)]);
    const whoisDays = whois ? daysUntil(whois) : null;
    const sslDays = ssl?.expiry ? daysUntil(ssl.expiry) : null;
    return {
      domain: n,
      whoisExpiry: whois,
      whoisDaysLeft: whoisDays,
      sslExpiry: ssl?.expiry ?? null,
      sslDaysLeft: sslDays,
      sslIssuer: ssl?.issuer ?? null,
    };
  } catch (err) {
    return {
      domain: n,
      whoisExpiry: null,
      whoisDaysLeft: null,
      sslExpiry: null,
      sslDaysLeft: null,
      sslIssuer: null,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

function severity(days: number | null, warnDays: number, critDays: number): string {
  if (days === null) return "unknown";
  if (days <= 0) return "expired";
  if (days <= critDays) return "critical";
  if (days <= warnDays) return "warning";
  return "ok";
}

export async function checkDomainBatch(
  domains: string[],
  whoisWarnDays: number,
  sslWarnDays: number
): Promise<BatchCheckResult[]> {
  const results = await Promise.all(domains.map(checkDomain));
  return results.map((r) => {
    const whoisStatus = severity(r.whoisDaysLeft, whoisWarnDays, Math.floor(whoisWarnDays / 2));
    const sslStatus = severity(r.sslDaysLeft, sslWarnDays, Math.floor(sslWarnDays / 2));
    // Overall status is the worst of the two
    const statuses = [whoisStatus, sslStatus].filter((s) => s !== "unknown");
    const overall = statuses.includes("expired")
      ? "expired"
      : statuses.includes("critical")
        ? "critical"
        : statuses.includes("warning")
          ? "warning"
          : statuses.includes("ok")
            ? "ok"
            : "unknown";
    return {
      domain: r.domain,
      status: overall as BatchCheckResult["status"],
      whoisExpiry: r.whoisExpiry,
      whoisDaysLeft: r.whoisDaysLeft,
      sslExpiry: r.sslExpiry,
      sslDaysLeft: r.sslDaysLeft,
      sslIssuer: r.sslIssuer,
      error: r.error,
    };
  });
}
