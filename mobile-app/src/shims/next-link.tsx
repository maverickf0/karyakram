import React from 'react';

interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  prefetch?: boolean;
}

export default function Link({ href, onClick, children, prefetch: _prefetch, ...rest }: LinkProps) {
  return (
    <a
      href={href}
      onClick={(e) => {
        onClick?.(e);
        // Inside the standalone mobile APK, desktop routes like /settings or /locations don't exist
        if (href.startsWith('/')) {
          e.preventDefault();
        }
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
