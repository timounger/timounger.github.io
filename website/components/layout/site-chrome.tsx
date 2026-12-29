/**
 * Wraps pages in shared site chrome, omitting it on full-screen routes.
 *
 * @module
 */
"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactElement } from "react";
import Header from "./header";
import Footer from "./footer";
import AnimatedBackground from "./animated-background";
import WhatsappFab from "./whatsapp-fab";
import BackToTop from "./back-to-top";

/**
 * Wraps page content with the shared site chrome (animated background, header,
 * footer, back-to-top and WhatsApp button). On full-screen routes such as /demo the chrome
 * is omitted and only the page content is rendered.
 */
export default function SiteChrome({ children }: { children: React.ReactNode }): ReactElement {
  const pathname = usePathname();
  // The page the visit began with is there at once; only those gone to from it fade in
  const [firstPath] = useState(pathname);
  const isFullscreen = pathname?.startsWith("/demo") || pathname?.startsWith("/kiosk");

  if (isFullscreen) {
    return <>{children}</>;
  }

  return (
    <>
      <AnimatedBackground />
      <div className="relative z-10 flex min-h-screen flex-col">
        <Header />
        {/* (a new page fades in: the key starts the animation anew) */}
        <main key={pathname} className={pathname === firstPath ? "flex-1" : "anim-page flex-1"}>
          {children}
        </main>
        <Footer />
      </div>
      <BackToTop />
      <WhatsappFab />
    </>
  );
}
