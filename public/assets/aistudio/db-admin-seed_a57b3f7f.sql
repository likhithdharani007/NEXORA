-- Replace your-email@example.com with the email you signed up with.
-- Run in the database SQL editor after confirming your email.
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role FROM public.profiles
WHERE lower(email) = lower('your-email@example.com')
ON CONFLICT (user_id, role) DO NOTHING;
