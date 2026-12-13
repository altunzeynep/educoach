BEGIN;

REVOKE SELECT ON public.arena_participants
FROM authenticated;

GRANT SELECT (
    id,
    match_id,
    user_id,
    nickname,
    joined_at
)
ON public.arena_participants
TO authenticated;

COMMIT;