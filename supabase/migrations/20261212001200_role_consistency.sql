BEGIN;

UPDATE public.profiles
SET roles = ARRAY[role]
WHERE roles IS DISTINCT FROM ARRAY[role];

ALTER TABLE public.profiles
DROP CONSTRAINT IF EXISTS profiles_roles_consistency;

ALTER TABLE public.profiles
ADD CONSTRAINT profiles_roles_consistency
CHECK (
    roles IS NOT NULL
    AND roles = ARRAY[role]
);

COMMIT;

SELECT
    role,
    COUNT(*) AS total_accounts,
    BOOL_AND(
        roles = ARRAY[role]
    ) AS roles_consistent
FROM public.profiles
GROUP BY role
ORDER BY role;