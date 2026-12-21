import { z } from 'zod';
import { UPLOAD_PERMISSIONS } from '@/lib/access';
import { readBody, withPermission } from '@/lib/api/route';
import { deleteUnusedBlogImages } from '@/features/blog/images';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const cleanupSchema = z.object({
  urls: z.array(z.string().url().max(1000)).max(50),
});

export const POST = withPermission(UPLOAD_PERMISSIONS, async (req) => {
  const { urls } = await readBody(req, cleanupSchema);
  return { removed: await deleteUnusedBlogImages(urls) };
});
