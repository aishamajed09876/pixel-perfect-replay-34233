CREATE TABLE public.admin_invites (email text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.admin_invites TO service_role;
ALTER TABLE public.admin_invites ENABLE ROW LEVEL SECURITY;
INSERT INTO public.admin_invites (email) VALUES ('aishamajed12345a@gmail.com');

CREATE OR REPLACE FUNCTION public.kenzi_new_parent() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_username text := nullif(lower(trim(coalesce(NEW.raw_user_meta_data->>'username', ''))), '');
  v_type text := CASE WHEN NEW.raw_user_meta_data->>'account_type' = 'child' THEN 'child' ELSE 'parent' END;
BEGIN
  IF v_username IS NOT NULL AND v_username !~ '^[a-z0-9_ء-ي]{3,20}$' THEN
    RAISE EXCEPTION 'Invalid username';
  END IF;
  INSERT INTO public.profiles (id, username, account_type, display_name)
  VALUES (NEW.id, v_username, v_type, coalesce(v_username, 'ولي الأمر'));
  IF v_type = 'child' THEN
    INSERT INTO public.children (parent_id, user_id, name) VALUES (NEW.id, NEW.id, coalesce(v_username, 'بطل كنزي'));
  END IF;
  IF EXISTS (SELECT 1 FROM public.admin_invites WHERE email = lower(NEW.email)) THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END; $$;