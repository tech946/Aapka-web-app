import 'server-only';
import { FALLBACK_PACKAGE_TYPES, type PackageTypeOption } from './quote';

const CRM_PACKAGE_TYPES_URL = `${process.env.CRM_API_URL?.replace(/\/$/, '') || 'https://crm.aapkatourism.com'}/api/website/package-types`;
const TIMEOUT_MS = 5000;
const FRESH_SECONDS = 600;

export async function fetchPackageTypes(): Promise<PackageTypeOption[]> {
  const apiKey = process.env.WEBSITE_API_KEY?.trim();
  if (!apiKey || process.env.NEXT_PHASE === 'phase-production-build') return FALLBACK_PACKAGE_TYPES;
  try {
    const res = await fetch(CRM_PACKAGE_TYPES_URL, {
      headers: { 'x-api-key': apiKey },
      next: { revalidate: FRESH_SECONDS },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`CRM returned ${res.status}`);
    const body = (await res.json()) as { package_types?: { name?: unknown; display_name?: unknown }[] };
    const options = (body.package_types ?? []).flatMap((row) =>
      typeof row.name === 'string' && row.name ? [{ value: row.name, label: typeof row.display_name === 'string' && row.display_name ? row.display_name : row.name }] : []
    );
    return options.length ? options : FALLBACK_PACKAGE_TYPES;
  } catch (error) {
    console.error('[quote-request] package types:', error instanceof Error ? error.message : error);
    return FALLBACK_PACKAGE_TYPES;
  }
}
