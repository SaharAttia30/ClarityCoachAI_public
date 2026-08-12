import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const PartnerForm = () => {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    website_or_social: "",
    promotion_method: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Removed setError(null) as it's not defined in this scope and not needed for toast

    const { data, error } = await supabase.from("clarity_affiliates").insert([
      {
        name: formData.name,
        email: formData.email,
        website_or_social: formData.website_or_social,
        promotion_method: formData.promotion_method,
        status: "pending", // Default status
      },
    ]);

    setLoading(false);
    if (error) {
      console.error("Error submitting partner form:", error);
      toast.error("Failed to submit application. Please try again.");
    } else {
      setSent(true);
      toast.success("Application submitted successfully!");
      setFormData({
        name: "",
        email: "",
        website_or_social: "",
        promotion_method: "",
      }); // Clear form
    }
  };

  return (
    <form
      className="max-w-xl mx-auto bg-brand-clay rounded-xl border border-border shadow py-9 px-6 flex flex-col gap-5"
      onSubmit={handleSubmit}
    >
      <div className="flex flex-col md:flex-row gap-5">
        <input
          className="flex-1 bg-white border border-border rounded px-4 py-3 mb-2 md:mb-0 text-brand-brown text-base focus:outline-none focus:border-brand-teal"
          type="text"
          name="name"
          placeholder="Name"
          value={formData.name}
          onChange={handleChange}
          disabled={loading}
          required
        />
        <input
          className="flex-1 bg-white border border-border rounded px-4 py-3 text-brand-brown text-base focus:outline-none focus:border-brand-teal"
          type="email"
          name="email"
          placeholder="Email"
          value={formData.email}
          onChange={handleChange}
          disabled={loading}
          required
        />
      </div>
      <input
        className="bg-white border border-border rounded px-4 py-3 text-brand-brown text-base focus:outline-none focus:border-brand-teal"
        type="text"
        name="website_or_social"
        placeholder="Website or Social Link"
        value={formData.website_or_social}
        onChange={handleChange}
        disabled={loading}
        required
      />
      <textarea
        rows={3}
        className="bg-white border border-border rounded px-4 py-3 text-brand-brown text-base focus:outline-none focus:border-brand-teal resize-none"
        name="promotion_method"
        placeholder="How will you promote ClarityCoachAI?"
        value={formData.promotion_method}
        onChange={handleChange}
        disabled={loading}
        required
      />
      <button
        type="submit"
        disabled={loading}
        className="mt-2 rounded bg-brand-clay px-8 py-3 font-semibold text-brand-brown text-lg shadow-xl hover:bg-brand-rose transition disabled:opacity-70"
      >
        {loading ? "Submitting..." : "Apply"}
      </button>
      {sent && (
        <div className="text-brand-brown text-center text-base mt-2">
          Thank you! We'll review your application soon.
        </div>
      )}
    </form>
  );
};

export default PartnerForm;