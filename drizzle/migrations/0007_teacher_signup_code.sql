CREATE TABLE public.teacher_signup_codes (id int PRIMARY KEY DEFAULT 1 CHECK (id = 1), code text NOT NULL);
REVOKE ALL ON public.teacher_signup_codes FROM anon, authenticated;
GRANT ALL ON public.teacher_signup_codes TO service_role;
ALTER TABLE public.teacher_signup_codes ENABLE ROW LEVEL SECURITY;
INSERT INTO public.teacher_signup_codes(code) VALUES ('MOONKONG2026');

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare display_name_value text; code_value text; role_value public.app_role := 'student';
begin
  display_name_value := btrim(coalesce(nullif(new.raw_user_meta_data->>'display_name',''), nullif(new.raw_user_meta_data->>'full_name',''), nullif(new.raw_user_meta_data->>'name',''), split_part(coalesce(new.email,''),'@',1)));
  if char_length(display_name_value) > 100 then raise exception '이름은 100자 이내로 입력해 주세요.'; end if;
  code_value := upper(btrim(coalesce(new.raw_user_meta_data->>'teacher_code','')));
  if code_value <> '' then
    if not exists (select 1 from public.teacher_signup_codes where upper(code) = code_value) then
      raise exception 'invalid_teacher_code';
    end if;
    role_value := 'teacher';
  end if;
  insert into public.profiles(id, display_name) values(new.id, display_name_value) on conflict(id) do nothing;
  insert into public.user_roles(user_id, role) values(new.id, role_value) on conflict(user_id) do nothing;
  return new;
end $function$;