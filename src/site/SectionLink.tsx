import type { AnchorHTMLAttributes } from 'react';
import { Link, useLocation } from 'react-router-dom';

/** A link to a landing page section: a plain anchor on that page, a route change from any other. */
export default function SectionLink({ id, ...props }: { id: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'id'>) {
  const { pathname } = useLocation();
  if (pathname === '/') return <a href={`#${id}`} {...props} />;
  return <Link to={id === 'hero' ? '/' : `/#${id}`} {...props} />;
}
