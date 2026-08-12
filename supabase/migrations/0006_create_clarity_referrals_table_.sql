CREATE TABLE public.clarity_referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  affiliate_id UUID NOT NULL REFERENCES public.clarity_affiliates(id) ON DELETE CASCADE,
  referred_user_id UUID NOT NULL REFERENCES public.clarity_users(user_id) ON DELETE CASCADE, -- Link to clarity_users.user_id
  commission_amount NUMERIC(10, 2),
  paid_at TIMESTAMP WITH TIME ZONE
);