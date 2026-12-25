import { Stage } from "@/components/Stage";
import Link from "next/link";

export default function Home() {
  return (
    <main className="app-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Air Magic home">
          <span className="brand__mark" aria-hidden="true">✳</span>
          <span>Air Magic</span>
        </Link>
        <span className="status"><span className="status__dot" /> CAMERA OFF</span>
      </header>
      <Stage />
      <footer className="footer"><span>CREATIVE SPACE</span><span>All processing stays in your browser</span></footer>
    </main>
  );
}
