import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CUSTOM_PACKAGE_LIVE } from '@/lib/custom-trip/live';
import { applyPageSeo } from '@/features/seo/server';
import { fetchTripCatalog } from '@/lib/custom-trip/crm';
import ExHeader from '../Home/ex/ExHeader';
import { EX_FONTS } from '../Home/ex/fonts';
import TripBuilder from './TripBuilder';
import '../Home/ex/ex.css';
import './builder.css';

export const dynamic = 'force-dynamic';

const PAGE_METADATA: Metadata = {
  title: 'Customize Your Dubai Package | Aapka Tourism',
  description:
    'Build your own Dubai holiday: pick your dates, hotel, experiences, airport transfers and visa, see the price live, and send it to our travel experts.',
};

export async function generateMetadata(): Promise<Metadata> {
  return { ...(await applyPageSeo(PAGE_METADATA)), robots: { index: false, follow: false } };
}

export default async function CustomizeYourPackagePage() {
  if (!CUSTOM_PACKAGE_LIVE) notFound();
  const catalog = await fetchTripCatalog();
  return (
    <div className={'desert-ember ex cb ' + EX_FONTS}>
      <ExHeader />
      <h1 className="cb-sr">Customize your Dubai package</h1>
      <TripBuilder catalog={catalog} />
    </div>
  );
}
