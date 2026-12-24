import type { Metadata } from 'next';
import { applyPageSeo } from '@/features/seo/server';
import { fetchPackageTypes } from '@/lib/quote-request/package-types';
import DeferredVideo from '@/components/site/DeferredVideo';
import TrustBadge from '@/components/site/TrustBadge';
import { CONTACT } from '@/components/site/site-config';
import ExHeader from '../Home/ex/ExHeader';
import { ExFooter } from '../Home/ex/ExSections';
import { EX_FONTS } from '../Home/ex/fonts';
import QuoteForm from './QuoteForm';
import '../Home/ex/ex.css';
import '../travel-enquiry/enquiry.css';
import '../travel-enquiry/enquiry-ex.css';
import './quote.css';

export const revalidate = 600;

const PAGE_METADATA: Metadata = {
  title: 'Get a Quote | Aapka Tourism',
  description: 'Tell us your travellers, nights and package type, and our Dubai travel experts will send your price on WhatsApp within 24 hours.',
};

export function generateMetadata(): Promise<Metadata> {
  return applyPageSeo(PAGE_METADATA);
}

export default async function GetAQuotePage() {
  const packageTypes = await fetchPackageTypes();
  return (
    <div className={'desert-ember ex ' + EX_FONTS}>
      <ExHeader />
      <main className="at-site desert-ember">
        <div className="te-page gq-page">
          <div className="te-band" aria-hidden="true">
            <DeferredVideo className="te-band__video" src="/videos/hero-desert-sunset.mp4" poster="/images/hero/hero-desert-sunset-poster.webp" priority autoPlay muted loop playsInline />
          </div>
          <div className="container">
            <header className="te-hero">
              <TrustBadge />
              <h1>
                Get your <span className="te-hero__accent">Dubai quote</span>
              </h1>
              <p className="te-hero__sub">Share a few details and we’ll reply on WhatsApp within 24 hours.</p>
            </header>
            <QuoteForm packageTypes={packageTypes} />
            <p className="te-help">
              Prefer to talk? <a href={CONTACT.uaePhoneHref}>Call</a> or{' '}
              <a href={CONTACT.whatsappHref} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>{' '}
              us
            </p>
          </div>
        </div>
      </main>
      <ExFooter />
    </div>
  );
}
