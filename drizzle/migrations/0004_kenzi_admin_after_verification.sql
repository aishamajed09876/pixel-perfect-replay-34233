-- Sign-up no longer grants the admin role: it is claimed only after the email is confirmed.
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
  RETURN NEW;
END; $$;

-- Admin holds only while the account's confirmed email is on the manager list.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles r
    JOIN auth.users u ON u.id = r.user_id
    WHERE r.user_id = _user_id
      AND r.role = _role
      AND (_role <> 'admin' OR (
        u.email_confirmed_at IS NOT NULL
        AND EXISTS (SELECT 1 FROM public.admin_invites i WHERE i.email = lower(u.email))
      ))
  )
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- Called for the signed-in caller only: grants the role once the manager's email is confirmed.
CREATE FUNCTION public.kenzi_claim_admin() RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN
    RETURN false;
  END IF;
  INSERT INTO public.user_roles (user_id, role)
  SELECT u.id, 'admin'::public.app_role
  FROM auth.users u
  WHERE u.id = v_user
    AND u.email_confirmed_at IS NOT NULL
    AND EXISTS (SELECT 1 FROM public.admin_invites i WHERE i.email = lower(u.email))
  ON CONFLICT DO NOTHING;
  RETURN public.has_role(v_user, 'admin');
END; $$;
REVOKE EXECUTE ON FUNCTION public.kenzi_claim_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.kenzi_claim_admin() TO authenticated;