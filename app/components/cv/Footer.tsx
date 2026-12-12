// The strip at the very bottom of the page. The extra bottom padding keeps
// the floating chat button (bottom-right corner) clear of "Back to top".
export default function Footer() {
  return (
    <footer className="border-t border-line pb-20">
      <div className="page-width flex items-center justify-between gap-4 py-6 text-sm text-muted">
        <p>© 2026 Gal Amano</p>
        <a
          href="#hero"
          className="text-pink transition-colors hover:text-accent"
        >
          Back to top ↑
        </a>
      </div>
    </footer>
  );
}
