import Link from "next/link";
import Image from "next/image";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <Link className="footer-brand" href="/">
          <Image src="/learn-it-mark.svg" width={32} height={32} alt="" className="brand-logo" />
          <span>Learn It</span>
        </Link>
        <p>Understand your tech, one step at a time.</p>
        <Link href="/settings">Settings</Link>
      </div>
    </footer>
  );
}
