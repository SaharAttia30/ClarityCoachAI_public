import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom"; // Import Link

const MainCTA = () => {
const navigate = useNavigate();
  return(
  <section id="cta" className="container py-20 flex flex-col items-center justify-center text-center">
    <h2 className="text-2xl md:text-3xl font-bold mb-4 text-brand-brown">
      Ready to Experience Gentle AI Coaching?
    </h2>
    <p className="text-md text-muted mb-6 max-w-lg">
      Start your first session toward calm self-understanding. Registration and onboarding opens soon!
    </p>
    <button
      className="rounded bg-brand-clay px-12 py-4 font-semibold text-brand-brown text-lg shadow-xl hover:bg-brand-rose transition disabled:opacity-70"
      onClick={() => navigate("/auth?mode=signup")}
    >
      Gain Clarity Today
    </button>
    <div className="mt-4 text-sm text-muted">
      Already have an account? <Link to="/auth?mode=login" className="text-brand-coral hover:underline">Log in</Link>
    </div>
  </section>
)};

export default MainCTA;