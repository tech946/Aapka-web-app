import { NextRequest, NextResponse } from 'next/server';
import { getBlog, getRelatedBlogs } from '@/lib/blog-source';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getBlog(decodeURIComponent(slug || '').trim());
  if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });
  const related = await getRelatedBlogs(post, 4);
  return NextResponse.json({ data: { ...post, schema: undefined }, related });
}
