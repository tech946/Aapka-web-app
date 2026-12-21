import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { getUserRoles } from '@/lib/roles';
import { canUseArea, resolvePermissions, type AccessArea } from '@/lib/access';

export const dynamic = 'force-dynamic';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readArea(value: unknown): AccessArea | null {
  return value === 'dashboard' || value === 'cms' ? value : null;
}

export async function POST(request: Request) {
  try {
    const { email, area: rawArea } = await request.json();
    const area = readArea(rawArea);
    const normalized = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!EMAIL_RE.test(normalized)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const pattern = normalized.replace(/[\\%_]/g, (c) => `\\${c}`);

    const [byEmailAddress, byEmail] = await Promise.all([
      supabaseAdmin.from('profiles').select('id').ilike('email_address', pattern).limit(5),
      supabaseAdmin.from('profiles').select('id').ilike('email', pattern).limit(5),
    ]);

    if (byEmailAddress.error && byEmail.error) {
      console.error('check-email lookup failed:', byEmailAddress.error, byEmail.error);
      return NextResponse.json({ error: 'Could not verify email. Please try again.' }, { status: 500 });
    }

    const ids = [
      ...new Set([...(byEmailAddress.data ?? []), ...(byEmail.data ?? [])].map((row) => row.id as string)),
    ];

    if (ids.length === 0) {
      return NextResponse.json({ exists: false });
    }

    for (const id of ids) {
      const roles = await getUserRoles(id);
      if (roles.length === 0) continue;
      if (!area) return NextResponse.json({ exists: true, access: true });
      const permissions = resolvePermissions(roles.map((r) => Number(r.role_id)));
      if (canUseArea(permissions, area)) return NextResponse.json({ exists: true, access: true });
    }

    return NextResponse.json({ exists: true, access: false });
  } catch (error) {
    console.error('check-email error:', error);
    return NextResponse.json({ error: 'Could not verify email. Please try again.' }, { status: 500 });
  }
}
