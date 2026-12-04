type Props = {size?: number};

/** Official-color Google G and the familiar Apple silhouette, bundled locally so auth works without third-party icon fonts. */
export function GoogleMark({size = 20}: Props) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M21.8 12.23c0-.71-.06-1.2-.2-1.7H12v3.45h5.64c-.11.86-.72 2.15-2.07 3.02l-.02.12 3 2.28.2.02c1.84-1.65 3.05-4.09 3.05-7.19Z" />
    <path fill="#34A853" d="M12 21.98c2.76 0 5.08-.9 6.77-2.44l-3.22-2.42c-.86.59-2.01 1-3.55 1a6.13 6.13 0 0 1-5.8-4.15l-.12.01-3.12 2.37-.04.11A10.2 10.2 0 0 0 12 21.98Z" />
    <path fill="#FBBC05" d="M6.2 13.97a6.2 6.2 0 0 1-.33-1.97c0-.69.12-1.36.32-1.97v-.13l-3.16-2.4-.1.05A9.9 9.9 0 0 0 1.85 12c0 1.6.39 3.11 1.08 4.45l3.27-2.48Z" />
    <path fill="#EA4335" d="M12 5.88c1.94 0 3.25.82 4 1.5l2.92-2.78C17.08 2.9 14.76 1.85 12 1.85a10.2 10.2 0 0 0-9.08 5.7l3.26 2.48A6.14 6.14 0 0 1 12 5.88Z" />
  </svg>;
}

export function AppleMark({size = 20}: Props) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.06 12.54c.02-1.84 1.5-2.72 1.57-2.77-.86-1.24-2.19-1.41-2.66-1.43-1.13-.11-2.2.66-2.78.66-.57 0-1.46-.64-2.4-.62-1.24.02-2.38.72-3.02 1.84-1.3 2.22-.33 5.5.94 7.32.62.89 1.36 1.89 2.33 1.85.93-.04 1.28-.6 2.4-.6 1.12 0 1.44.6 2.42.58 1-.02 1.63-.9 2.25-1.79.71-1.04 1-2.05 1.02-2.1-.02-.01-2.01-.77-2.03-2.94Zm-1.8-5.3c.52-.63.87-1.5.77-2.37-.75.03-1.67.5-2.2 1.12-.48.56-.9 1.45-.78 2.3.84.06 1.69-.42 2.21-1.05Z" />
  </svg>;
}

export function MicrosoftMark({size=20}: Props) {return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path fill="#F25022" d="M1 1h10v10H1z"/><path fill="#7FBA00" d="M13 1h10v10H13z"/><path fill="#00A4EF" d="M1 13h10v10H1z"/><path fill="#FFB900" d="M13 13h10v10H13z"/></svg>;}
