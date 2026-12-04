export function WorkspaceIcon({kind = 'grid'}: {kind?: string}) {
  const paths: Record<string, string> = {
    grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    book: 'M12 5C8 2 3 4 3 4v15s5-2 9 1c4-3 9-1 9-1V4s-5-2-9 1Z M12 5v15',
    users:
      'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M16 4a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',
    check: 'm5 12 4 4L19 6',
    shield: 'm12 3 8 3v6c0 5-8 9-8 9S4 17 4 12V6l8-3Z m-4 9 3 3 5-6',
    heart:
      'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',
    cart: 'M2 3h3l3 12h11l3-9H6 M10 20h.01 M18 20h.01',
    award: 'M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12 M8 14l-2 8 6-3 6 3-2-8',
    message:
      'M21 15a3 3 0 0 1-3 3H8l-5 4V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3Z M7 8h10 M7 12h7',
    profile: 'M20 21v-2a7 7 0 0 0-14 0v2 M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8',
    settings:
      'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
    arrow: 'M5 12h14 m-6-6 6 6-6 6',
    logout: 'M9 21H3V3h6 M14 8l5 4-5 4 M8 12h11',
    menu: 'M4 6h16 M4 12h16 M4 18h16',
    lock: 'M6 10h12v11H6z M8 10V6a4 4 0 0 1 8 0v4',
    alert: 'm12 3 10 18H2L12 3Z M12 9v5 M12 17h.01',
    loading: 'M21 12a9 9 0 1 1-9-9',
    chart: 'M4 20V10 M10 20V4 M16 20v-8 M22 20H2',
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[kind] ?? paths.grid} />
    </svg>
  );
}
