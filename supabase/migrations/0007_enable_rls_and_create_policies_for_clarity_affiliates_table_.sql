ALTER TABLE public.clarity_affiliates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated users to view their own affiliate profile"
ON public.clarity_affiliates FOR SELECT
USING (auth.email() = email);

CREATE POLICY "Allow authenticated users to update their own affiliate profile"
ON public.clarity_affiliates FOR UPDATE
USING (auth.email() = email);

CREATE POLICY "Allow anyone to insert new affiliate applications"
ON public.clarity_affiliates FOR INSERT
WITH CHECK (true);