type Props = {
  count: number;
  onOpen: () => void;
};

function FunnelPlusIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13.354 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14v6a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341l1.218-1.348" />
      <path d="M16 6h6" />
      <path d="M19 3v6" />
    </svg>
  );
}

export default function ExDock({ count, onOpen }: Props) {
  return (
    <button type="button" className="exl-fab" aria-haspopup="dialog" aria-label={count ? `Filters and sort, ${count} applied` : 'Filters and sort'} onClick={onOpen}>
      <FunnelPlusIcon />
      {count ? <span className="exl-fab__count">{count}</span> : null}
    </button>
  );
}
