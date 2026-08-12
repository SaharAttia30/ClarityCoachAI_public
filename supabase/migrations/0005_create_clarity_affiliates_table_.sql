CREATE TABLE public.clarity_affiliates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  website_or_social TEXT,
  promotion_method TEXT,
  status public.affiliate_status DEFAULT 'pending',
  approved_at TIMESTAMP WITH TIME ZONE,
  commission_rate NUMERIC(5, 2) DEFAULT 0.20, -- Default 20% commission
  referral_code TEXT UNIQUE,
  total_earnings NUMERIC(10, 2) DEFAULT 0.00
);