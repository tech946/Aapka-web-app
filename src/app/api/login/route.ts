import { createServerSupabaseClient } from '@/lib/supabase-server';
import { NextResponse } from 'next/server';
import { getUserRoles } from '@/lib/roles';
import {
  AREA_HOME,
  areaForPath,
  canAccessPath,
  canUseArea,
  landingPathFor,
  resolvePermissions,
  type AccessArea,
} from '@/lib/access';

const NO_ACCESS_MESSAGE: Record<AccessArea, string> = {
  dashboard: 'This account doesn’t have dashboard access. Blog and SEO team members sign in at the CMS login.',
  cms: 'This account doesn’t have CMS access. Please contact your admin.',
};

function readArea(value: unknown): AccessArea | null {
  return value === 'dashboard' || value === 'cms' ? value : null;
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();

  const { email, password, redirectTo, area: rawArea } = await request.json();
  const area = readArea(rawArea);

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: error.message }, { status: 401 });
  }

  if (!data.session?.user) {
    return NextResponse.json({ error: 'Login failed' }, { status: 401 });
  }

  const roles = await getUserRoles(data.session.user.id);
  const permissions = resolvePermissions(roles.map((r) => Number(r.role_id)));
  const requested = typeof redirectTo === 'string' && /^\/(?!\/)/.test(redirectTo) ? redirectTo : null;

  if (!area) {
    const home = AREA_HOME.dashboard;
    const finalRedirect =
      requested && requested !== home && canAccessPath(permissions, requested)
        ? requested
        : landingPathFor(permissions);
    return NextResponse.json({ redirectTo: finalRedirect });
  }

  if (!canUseArea(permissions, area)) {
    await supabase.auth.signOut();
    return NextResponse.json({ error: NO_ACCESS_MESSAGE[area] }, { status: 403 });
  }

  const finalRedirect =
    requested && areaForPath(requested) === area && canAccessPath(permissions, requested)
      ? requested
      : landingPathFor(permissions, area);

  return NextResponse.json({ redirectTo: finalRedirect });
}
