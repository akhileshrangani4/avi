import { footerLinks } from 'lib/site';
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="mt-16 pt-6 border-t border-neutral-100 dark:border-neutral-900 flex gap-4 sm:gap-5">
      {footerLinks.map(link => (
        <Link
          key={link.path}
          href={link.path}
          className="text-sm text-neutral-400 hover:text-neutral-900 dark:text-neutral-500 dark:hover:text-neutral-100"
        >
          {link.name}
        </Link>
      ))}
    </footer>
  );
}
