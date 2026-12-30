CREATE FUNCTION public.kenzi_child_totals(p_child uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT jsonb_build_object(
    'points', (SELECT coalesce(sum(points), 0) FROM public.content_progress WHERE child_id = p_child),
    'saved', (SELECT coalesce(sum(amount), 0) FROM public.piggy_deposits WHERE child_id = p_child),
    'deposits', (SELECT count(*) FROM public.piggy_deposits WHERE child_id = p_child),
    'goals', (SELECT coalesce(jsonb_object_agg(g.goal_id, g.s), '{}'::jsonb) FROM (SELECT goal_id, sum(amount) AS s FROM public.piggy_deposits WHERE child_id = p_child AND goal_id IS NOT NULL GROUP BY goal_id) g),
    'done', (SELECT coalesce(jsonb_object_agg(d.kind, d.c), '{}'::jsonb) FROM (SELECT i.kind, count(*) AS c FROM public.content_progress p JOIN public.content_items i ON i.id = p.item_id WHERE p.child_id = p_child GROUP BY i.kind) d)
  )
$$;
REVOKE EXECUTE ON FUNCTION public.kenzi_child_totals(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.kenzi_child_totals(uuid) TO authenticated, service_role;