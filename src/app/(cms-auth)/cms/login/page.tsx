import type { Metadata } from 'next';
import { CmsLoginScreen } from './CmsLoginScreen';

export const metadata: Metadata = {
  title: 'CMS Login | Aapka Tourism',
  robots: { index: false, follow: false },
};

export default function CmsLoginPage() {
  return <CmsLoginScreen />;
}
