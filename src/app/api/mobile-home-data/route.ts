import { NextRequest, NextResponse } from 'next/server';
import { GET as getCategories } from '@/app/api/package-categories/route';
import { GET as getPackages } from '@/app/api/packages/route';
import { GET as getMarina } from '@/app/api/marina-cruise-dinners/route';
import { GET as getDeals } from '@/app/api/limited-time-deals/route';
import { GET as getPlatformFee } from '@/app/api/platform-fee/route';
import { listBlogs } from '@/lib/blog-source';
import { categorySlug } from '@/components/site/site-config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALL = 100;

type Handler = (req: NextRequest) => Promise<Response>;

type Category = { id?: string; name?: string };

async function call<T>(handler: Handler, path: string): Promise<T | null> {
  try {
    const res = await handler(new NextRequest(new URL(path, 'http://localhost')));
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function GET() {
  const [categories, marina, deals, fee, blogs] = await Promise.all([
    call<{ data?: Category[] }>(getCategories, `/api/package-categories?limit=${ALL}`),
    call<{ data?: unknown[] }>(getMarina, `/api/marina-cruise-dinners?limit=${ALL}&status=active&listing_page_only=true`),
    call<{ data?: Array<{ package?: unknown }> }>(getDeals, '/api/limited-time-deals'),
    call<{ data?: { fee_percentage?: number } }>(getPlatformFee, '/api/platform-fee'),
    listBlogs({ limit: 6 }).catch(() => []),
  ]);

  const list = (categories?.data ?? []).filter((c): c is Required<Category> => Boolean(c.id && c.name));
  const packages = await Promise.all(
    list.map((c) =>
      call<{ data?: unknown[] }>(
        getPackages,
        `/api/packages?category_id=${c.id}&limit=${ALL}&page=1&status=active&sort_by=created_at_desc&listing_page_only=true`,
      ),
    ),
  );

  return NextResponse.json(
    {
      categories: list.map((c, i) => ({
        ...c,
        slug: categorySlug(c.name),
        packages: packages[i]?.data ?? [],
      })),
      marina: marina?.data ?? [],
      limitedTimeDeals: (deals?.data ?? []).filter((d) => d.package),
      blogs,
      platformFeePercentage: Number(fee?.data?.fee_percentage) || 0,
    },
    { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } },
  );
}
