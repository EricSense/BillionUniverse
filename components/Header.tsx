import Link from "next/link";
import { Mark } from "./Mark";

export function Header({ active }: { active: "console" | "protocol" }) {
  return (
    <header className="site-header">
      <Link href="/" className="brand">
        <Mark />
        <span>
          <span className="wordmark">BillionUniverse</span>
          <span className="product-line">TouchAI</span>
        </span>
      </Link>
      <nav className="site-nav" aria-label="Primary">
        <Link href="/" aria-current={active === "console" ? "page" : undefined}>
          Gateway
        </Link>
        <Link
          href="/protocol"
          aria-current={active === "protocol" ? "page" : undefined}
        >
          Protocol
        </Link>
      </nav>
    </header>
  );
}
