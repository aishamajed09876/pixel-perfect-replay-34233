-- Retired tables no longer used by the app: close the open read rules.
DROP POLICY IF EXISTS activities_read ON public.activities;
DROP POLICY IF EXISTS stations_read ON public.stations;
REVOKE ALL ON public.activities FROM anon, authenticated;
REVOKE ALL ON public.stations FROM anon, authenticated;

-- The sign-up trigger function is not meant to be called through the API.
REVOKE EXECUTE ON FUNCTION public.kenzi_new_parent() FROM public, anon, authenticated;