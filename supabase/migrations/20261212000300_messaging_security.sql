
BEGIN;

-- Remove existing message policies
DO $$
DECLARE
    p record;
BEGIN
    FOR p IN
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'messages'
    LOOP
        EXECUTE format(
            'DROP POLICY %I ON public.messages',
            p.policyname
        );
    END LOOP;
END;
$$;

-- Enable row-level security
ALTER TABLE public.messages
ENABLE ROW LEVEL SECURITY;

-- Remove excessive permissions
REVOKE ALL PRIVILEGES ON TABLE public.messages
FROM PUBLIC, anon, authenticated;

-- Remove explicit column permissions
DO $$
DECLARE
    col record;
BEGIN
    FOR col IN
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'messages'
    LOOP
        EXECUTE format(
            'REVOKE ALL PRIVILEGES (%I)
             ON public.messages
             FROM PUBLIC, anon, authenticated',
            col.column_name
        );
    END LOOP;
END;
$$;

-- Allow authenticated users to read and send messages
GRANT SELECT ON public.messages TO authenticated;

GRANT INSERT (
    sender_id,
    sender_name,
    receiver_id,
    content,
    image_url
)
ON public.messages TO authenticated;

-- Protect the message ID sequence
REVOKE ALL ON SEQUENCE public.messages_id_seq
FROM PUBLIC, anon, authenticated;

GRANT USAGE ON SEQUENCE public.messages_id_seq
TO authenticated;

-- Only participants can read messages
CREATE POLICY messages_select_participants
ON public.messages
FOR SELECT
TO authenticated
USING (
    auth.uid() = sender_id
    OR auth.uid() = receiver_id
);

-- Users can only send messages as themselves
CREATE POLICY messages_insert_own
ON public.messages
FOR INSERT
TO authenticated
WITH CHECK (
    auth.uid() = sender_id
    AND receiver_id IS NOT NULL
);

COMMIT;
