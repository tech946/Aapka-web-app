import { redirect } from 'next/navigation';
import { CMS_HOME } from '@/lib/access';

export default function CmsRootPage() {
  redirect(CMS_HOME);
}
