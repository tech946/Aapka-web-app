'use client';

import { usePathname } from 'next/navigation';
import { useIsEmbedded } from '@/hooks/use-is-embedded';
import { isPackageDetail } from '@/components/site/chrome-routes';
import { CONTACT } from '@/components/site/site-config';
import { WhatsAppIcon } from '@/components/site/WhatsAppIcon';
import './whatsapp-button.css';

const HIDDEN_ON = ['/dashboard', '/cms', '/login', '/auth', '/checkout', '/thank-you', '/influencer', '/ref', '/agent', '/customize-your-package'];

export default function WhatsAppButton() {
  const pathname = usePathname() || '/';
  const embedded = useIsEmbedded();

  if (embedded || HIDDEN_ON.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) return null;

  return (
    <div className={'desert-ember wa-fab' + (isPackageDetail(pathname) ? ' wa-fab--lifted' : ' wa-fab--strip')}>
      <a href={CONTACT.whatsappChatHref} target="_blank" rel="noopener noreferrer" className="wa-fab__btn" aria-label="Chat with us on WhatsApp">
        <WhatsAppIcon size={30} />
        <span className="wa-fab__label">Chat with us<span className="wa-fab__more"> on WhatsApp</span></span>
      </a>
    </div>
  );
}
