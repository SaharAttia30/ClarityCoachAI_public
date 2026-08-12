ALTER TABLE public.clarity_referrals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated affiliates to view their own referrals"
ON public.clarity_referrals FOR SELECT
USING (EXISTS (SELECT 1 FROM public.clarity_affiliates WHERE id = clarity_referrals.affiliate_id AND email = auth.email()));