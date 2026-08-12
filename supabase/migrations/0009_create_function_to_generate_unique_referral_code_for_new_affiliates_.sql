CREATE OR REPLACE FUNCTION public.generate_referral_code()
RETURNS TRIGGER
LANGUAGE PLPGSQL
AS $$
DECLARE
  new_code TEXT;
  code_exists BOOLEAN;
BEGIN
  IF NEW.referral_code IS NULL THEN
    LOOP
      -- Generate an 8-character alphanumeric code
      new_code := substring(md5(random()::text) for 8);
      
      -- Check if the generated code already exists
      SELECT EXISTS (SELECT 1 FROM public.clarity_affiliates WHERE referral_code = new_code) INTO code_exists;
      
      -- If the code does not exist, assign it and exit the loop
      IF NOT code_exists THEN
        NEW.referral_code := new_code;
        EXIT;
      END IF;
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_clarity_affiliates_insert
BEFORE INSERT ON public.clarity_affiliates
FOR EACH ROW EXECUTE FUNCTION public.generate_referral_code();