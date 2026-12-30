ALTER TABLE public.children ALTER COLUMN ai_enabled SET DEFAULT true;
UPDATE public.children SET ai_enabled = true WHERE ai_enabled = false;