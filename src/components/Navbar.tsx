import { Link, useLocation } from "react-router-dom";
import { useAuthSession } from "@/hooks/useAuthSession";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { LogOut } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"; // Import Tooltip components

const navLinks = [
  { name: "About", href: "#about" },
  { name: "Benefits", href: "#benefits" },
  { name: "Pricing", href: "#pricing" },
  { name: "How It Works", href: "#how" },
  { name: "Topics", href: "#topics" },
  { name: "FAQs", href: "#faqs" },
  { name: "Partners", href: "/partners" },
];

const Navbar = () => {
  const { user } = useAuthSession();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  const handleLogoClick = (e) => {
    e.preventDefault();
    if (location.pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      navigate("/");
    }
  };

  const handleNavLinkClick = (href) => {
    if (href.startsWith("#")) {
      const sectionId = href.slice(1);
      if (location.pathname === "/") {
        const element = document.getElementById(sectionId);
        if (element) {
          element.scrollIntoView({ behavior: "smooth" });
        }
      } else {
        navigate(`/${href}`);
      }
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (location.hash) {
        const sectionId = location.hash.slice(1);
        const element = document.getElementById(sectionId);
        if (element) {
          element.scrollIntoView({ behavior: "smooth" });
        }
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [location]);

  // Determine if the user has access to multiple dashboards
  const hasAdminAccess = user?.roles?.includes("admin");
  const hasPartnerAccess = user?.roles?.includes("partner");
  // The 'user' role implicitly grants access to the coaching dashboard and other user-specific pages.
  // If a user has 'admin' or 'partner' in addition to 'user', they have multiple dashboard types.
  const hasMultipleDashboardAccess = (hasAdminAccess || hasPartnerAccess) && (user?.roles?.length || 0) > 1;


  return (
    <header className="sticky top-0 z-40 bg-white/90 border-b border-border flex justify-between items-center py-5 px-4 md:px-12 max-w-screen-2xl mx-auto transition-shadow shadow-none">
      <Link to="/" onClick={handleLogoClick}>
        <span className="text-2xl md:text-3xl font-black text-brand-brown tracking-tight">
          ClarityCoach
          <span className="text-brand-clay">AI</span>
        </span>
      </Link>

      <nav className="hidden md:flex gap-7 items-center ml-10">
        {!user && navLinks.map((link) =>
          link.href.startsWith("#") ? (
            <a
              key={link.name}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                handleNavLinkClick(link.href);
              }}
              className="text-base transition hover:text-brand-coral focus-visible:text-brand-coral"
            >
              {link.name}
            </a>
          ) : (
            <Link
              to={link.href}
              key={link.name}
              className="text-base transition hover:text-brand-coral focus-visible:text-brand-coral"
            >
              {link.name}
            </Link>
          )
        )}

        {user && (
          <>
            {hasMultipleDashboardAccess ? (
              <Link
                to="/dashboards"
                className="text-base transition hover:text-brand-coral focus-visible:text-brand-coral font-semibold"
              >
                Dashboards
              </Link>
            ) : (
              <>
                {/* Show individual dashboard links if not multiple dashboard access */}
                {location.pathname !== "/coaching" && location.pathname !== "/admin" && location.pathname !== "/partner-dashboard" &&
                  <Link
                    to="/coaching"
                    className="text-base transition hover:text-brand-coral focus-visible:text-brand-coral font-semibold"
                  >
                    Coaching
                  </Link>
                }
                {hasAdminAccess && location.pathname !== "/admin" &&
                  <Link
                    to="/admin"
                    className="text-base transition hover:text-brand-coral focus-visible:text-brand-coral font-semibold"
                  >
                    Admin
                  </Link>
                }
                {hasPartnerAccess && location.pathname !== "/partner-dashboard" &&
                  <Link
                    to="/partner-dashboard"
                    className="text-base transition hover:text-brand-coral focus-visible:text-brand-coral font-semibold"
                  >
                    Partner
                  </Link>
                }
              </>
            )}
            {/* These links are always shown for logged-in users, regardless of dashboard access */}
            <Link
              to="/journal"
              className="text-base transition hover:text-brand-coral focus-visible:text-brand-coral font-semibold"
            >
              Journal
            </Link>
            <Link
              to="/goals"
              className="text-base transition hover:text-brand-coral focus-visible:text-brand-coral font-semibold"
            >
              Goals
            </Link>
            <Link
              to="/account/subscription"
              className="text-base transition hover:text-brand-coral focus-visible:text-brand-coral font-semibold"
            >
              Subscription
            </Link>
          </>
        )}
      </nav>
      <div className="flex items-center gap-4 ml-10">
        {!user ? (
          <button
            className="hidden md:block rounded bg-transparent border border-brand-brown text-brand-brown font-medium px-5 py-2 shadow-sm hover:bg-brand-brown hover:text-white transition"
            onClick={() => navigate("/auth?mode=login")}
          >
            Login
          </button>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                className="hidden md:block p-2 rounded-full text-brand-brown hover:bg-brand-rose/20 transition"
                onClick={handleLogout}
                aria-label="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Logout</p>
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </header>
  );
};

export default Navbar;