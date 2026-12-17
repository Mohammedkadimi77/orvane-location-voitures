import Link from 'next/link';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Logo } from '@/components/logo';
import { fr } from '@/messages/fr';

const company = [['À propos', '/a-propos'], ['Nos agences', '/agences'], ['Offres', '/offres'], ['Contact', '/contact']];
const support = [['Centre d’aide', '/aide'], ['Questions fréquentes', '/faq'], ['Conditions de location', '/conditions-de-location'], ['Comparer des véhicules', '/comparer']];
const legal = [['Conditions générales', '/conditions-generales'], ['Confidentialité', '/confidentialite'], ['Plan du site', '/plan-du-site']];

export function SiteFooter() {
  return (
    <footer className="bg-ink-950 text-ivory-300">
      <div className="container-x grid gap-12 py-16 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo tone="light" />
          <p className="mt-5 max-w-xs text-sm leading-6 text-ivory-300/80">Location de voitures premium en France. {fr.brand.slogan} Des véhicules soignés, une réservation limpide, une assistance 24h/24.</p>
          <ul className="mt-6 space-y-2.5 text-sm">
            <li className="flex items-center gap-2.5"><Phone className="size-4 text-bronze-400" aria-hidden /><a href="tel:+33184601200" className="hover:text-ivory-50">01 84 60 12 00</a></li>
            <li className="flex items-center gap-2.5"><Mail className="size-4 text-bronze-400" aria-hidden /><a href="mailto:contact@orvane.fr" className="hover:text-ivory-50">contact@orvane.fr</a></li>
            <li className="flex items-center gap-2.5"><MapPin className="size-4 text-bronze-400" aria-hidden />9 agences en France</li>
          </ul>
        </div>
        {[[fr.footer.company, company], [fr.footer.support, support], [fr.footer.legal, legal]].map(([title, items]) => (
          <nav key={title as string} aria-label={title as string}>
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-ivory-50">{title as string}</h2>
            <ul className="mt-5 space-y-3 text-sm">
              {(items as string[][]).map(([label, href]) => (
                <li key={href}><Link href={href} className="text-ivory-300/80 transition-colors hover:text-ivory-50">{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-ivory-50/10">
        <div className="container-x flex flex-col gap-2 py-6 text-xs text-ivory-300/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} ORVANE. {fr.footer.rights}</p>
          <p>{fr.footer.demo}</p>
        </div>
      </div>
    </footer>
  );
}
