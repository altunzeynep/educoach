BEGIN;

CREATE OR REPLACE FUNCTION public.enforce_message_identity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL
       OR NEW.sender_id IS DISTINCT FROM auth.uid() THEN
        RAISE EXCEPTION 'Gecersiz gonderici kimligi';
    END IF;

    SELECT p.full_name
    INTO NEW.sender_name
    FROM public.profiles p
    WHERE p.id = auth.uid();

    IF NEW.sender_name IS NULL THEN
        RAISE EXCEPTION 'Gonderici profili bulunamadi';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_message_identity
ON public.messages;

CREATE TRIGGER enforce_message_identity
BEFORE INSERT ON public.messages
FOR EACH ROW
EXECUTE FUNCTION public.enforce_message_identity();

REVOKE ALL ON FUNCTION public.enforce_message_identity()
FROM PUBLIC, anon, authenticated;

COMMIT;
