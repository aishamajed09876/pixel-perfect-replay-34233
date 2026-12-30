CREATE TABLE public.profiles (id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, display_name text NOT NULL DEFAULT 'ولي الأمر', parental_consent boolean NOT NULL DEFAULT false, ai_enabled boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,UPDATE,DELETE ON public.profiles TO authenticated; GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_owner ON public.profiles FOR ALL TO authenticated USING (id=(select auth.uid())) WITH CHECK (id=(select auth.uid()));
CREATE FUNCTION public.kenzi_new_parent() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN INSERT INTO public.profiles(id) VALUES(NEW.id); RETURN NEW; END; $$;
CREATE TRIGGER kenzi_parent_signup AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.kenzi_new_parent();
CREATE TABLE public.children (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), parent_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, name text NOT NULL CHECK(char_length(name) BETWEEN 1 AND 40), avatar text NOT NULL DEFAULT '🧑‍🚀', created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX children_parent_idx ON public.children(parent_id);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.children TO authenticated; GRANT ALL ON public.children TO service_role;
ALTER TABLE public.children ENABLE ROW LEVEL SECURITY;
CREATE POLICY children_owner ON public.children FOR ALL TO authenticated USING(parent_id=(select auth.uid())) WITH CHECK(parent_id=(select auth.uid()) AND EXISTS(SELECT 1 FROM public.profiles WHERE id=(select auth.uid()) AND parental_consent));
CREATE TABLE public.stations (id text PRIMARY KEY, name text NOT NULL, skill text NOT NULL, badge text NOT NULL);
GRANT SELECT ON public.stations TO anon,authenticated; GRANT ALL ON public.stations TO service_role;
ALTER TABLE public.stations ENABLE ROW LEVEL SECURITY;
CREATE POLICY stations_read ON public.stations FOR SELECT TO anon,authenticated USING(true);
INSERT INTO public.stations VALUES ('school','مدرسة المصروف','الاحتياجات والرغبات','بطل المصروف'),('market','سوق القرارات','التسوق الذكي','المتسوق الذكي'),('bank','بنك الأحلام','الادخار والأهداف','بطل الادخار'),('giving','حي العطاء','المشاركة والعطاء','صديق العطاء'),('planning','بيت التخطيط','التخطيط والميزانية','مخطط المستقبل');
CREATE TABLE public.activities (id text PRIMARY KEY REFERENCES public.stations(id), question text NOT NULL, options jsonb NOT NULL, correct_answer integer NOT NULL, explanation text NOT NULL, reward integer NOT NULL DEFAULT 50);
GRANT SELECT ON public.activities TO anon,authenticated; GRANT ALL ON public.activities TO service_role;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
CREATE POLICY activities_read ON public.activities FOR SELECT TO anon,authenticated USING(true);
INSERT INTO public.activities VALUES
('school','معك 20 ريالًا. ما القرار الأفضل لشراء وجبة وادخار جزء من مصروفك؟','["وجبة بـ 10 ريالات وادخار 10 ريالات","لعبة بـ 20 ريالًا دون وجبة","شراء كل ما أريده"]',0,'الوجبة حاجة مهمة. عندما تختار ما تحتاجه أولًا، تستطيع ادخار الباقي لحلمك!',50),
('market','وجدت الكتاب نفسه بسعر 15 ريالًا في متجر، و10 ريالات في متجر آخر. أيهما تختار؟','["الكتاب بـ 15 ريالًا","الكتاب بـ 10 ريالات","أشتري الكتابين"]',1,'أحسنت! عندما يكون المنتج والجودة متشابهين، تساعدك مقارنة الأسعار على توفير 5 ريالات.',50),
('bank','تريد دراجة بـ 100 ريال، وادخرت 60 ريالًا. كم بقي لتحقيق حلمك؟','["60 ريالًا","100 ريال","40 ريالًا"]',2,'بقي 40 ريالًا! كل مبلغ صغير تدخره يقربك من دراجتك.',50),
('giving','لديك كتب لم تعد تستخدمها. كيف تستطيع مشاركة الخير؟','["أرميها","أهدي الكتب المناسبة لمن يحتاجها بمساعدة أهلي","أخفيها دائمًا"]',1,'العطاء ليس مالًا فقط! مشاركة كتاب أو وقتك قد تجعل يوم شخص آخر أجمل.',50),
('planning','معك 50 ريالًا. أي خطة تهتم بالاحتياجات والادخار والعطاء؟','["إنفاق 50 ريالًا على الألعاب","30 للاحتياجات و15 للادخار و5 للعطاء","شراء شيء دون معرفة سعره"]',1,'خطة رائعة! وزعت مالك بين ما تحتاجه وحلمك ومساعدة الآخرين.',50);
CREATE TABLE public.savings_goals (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE, name text NOT NULL CHECK(char_length(name) BETWEEN 1 AND 80), target numeric NOT NULL CHECK(target>0 AND target<=1000000), created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX savings_goals_child_idx ON public.savings_goals(child_id,created_at);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.savings_goals TO authenticated; GRANT ALL ON public.savings_goals TO service_role;
ALTER TABLE public.savings_goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY goals_owner ON public.savings_goals FOR ALL TO authenticated USING(child_id IN(SELECT id FROM public.children WHERE parent_id=(select auth.uid()))) WITH CHECK(child_id IN(SELECT id FROM public.children WHERE parent_id=(select auth.uid())));
CREATE TABLE public.savings_records (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), goal_id uuid NOT NULL REFERENCES public.savings_goals(id) ON DELETE CASCADE, amount numeric NOT NULL CHECK(amount>0 AND amount<=1000000), created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX savings_records_goal_idx ON public.savings_records(goal_id,created_at);
GRANT SELECT,INSERT,DELETE ON public.savings_records TO authenticated; GRANT ALL ON public.savings_records TO service_role;
ALTER TABLE public.savings_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY records_owner ON public.savings_records FOR ALL TO authenticated USING(goal_id IN(SELECT id FROM public.savings_goals)) WITH CHECK(goal_id IN(SELECT id FROM public.savings_goals));
CREATE TABLE public.learning_progress (child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE, activity_id text NOT NULL REFERENCES public.activities(id), points integer NOT NULL, completed_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(child_id,activity_id));
CREATE INDEX progress_activity_idx ON public.learning_progress(activity_id);
GRANT SELECT ON public.learning_progress TO authenticated; GRANT ALL ON public.learning_progress TO service_role;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY progress_read ON public.learning_progress FOR SELECT TO authenticated USING(child_id IN(SELECT id FROM public.children WHERE parent_id=(select auth.uid())));
CREATE FUNCTION public.complete_kenzi_activity(p_child uuid,p_activity text,p_answer integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE a public.activities; inserted integer; BEGIN IF NOT EXISTS(SELECT 1 FROM public.children WHERE id=p_child AND parent_id=(select auth.uid())) THEN RAISE EXCEPTION 'Not allowed'; END IF; SELECT * INTO a FROM public.activities WHERE id=p_activity; IF a.id IS NULL THEN RAISE EXCEPTION 'Activity not found'; END IF; IF p_answer<>a.correct_answer THEN RETURN jsonb_build_object('correct',false,'reward',0); END IF; INSERT INTO public.learning_progress(child_id,activity_id,points) VALUES(p_child,p_activity,a.reward) ON CONFLICT DO NOTHING; GET DIAGNOSTICS inserted=ROW_COUNT; RETURN jsonb_build_object('correct',true,'reward',CASE WHEN inserted=1 THEN a.reward ELSE 0 END); END; $$;
REVOKE ALL ON FUNCTION public.complete_kenzi_activity(uuid,text,integer) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.complete_kenzi_activity(uuid,text,integer) TO authenticated;
CREATE TABLE public.piggy_photos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE, angle text NOT NULL CHECK(angle IN('front','back','right','left')), storage_path text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(child_id,angle));
CREATE INDEX piggy_photos_child_idx ON public.piggy_photos(child_id);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.piggy_photos TO authenticated; GRANT ALL ON public.piggy_photos TO service_role;
ALTER TABLE public.piggy_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY photos_owner ON public.piggy_photos FOR ALL TO authenticated USING(child_id IN(SELECT id FROM public.children WHERE parent_id=(select auth.uid()))) WITH CHECK(child_id IN(SELECT id FROM public.children WHERE parent_id=(select auth.uid())) AND split_part(storage_path,'/',1)=(select auth.uid())::text);
CREATE TABLE public.piggy_models (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE, model_path text, status text NOT NULL DEFAULT 'awaiting_service', created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX piggy_models_child_idx ON public.piggy_models(child_id);
GRANT SELECT ON public.piggy_models TO authenticated; GRANT ALL ON public.piggy_models TO service_role;
ALTER TABLE public.piggy_models ENABLE ROW LEVEL SECURITY;
CREATE POLICY models_read ON public.piggy_models FOR SELECT TO authenticated USING(child_id IN(SELECT id FROM public.children WHERE parent_id=(select auth.uid())));
CREATE TABLE public.floo_conversations (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE, question text NOT NULL CHECK(char_length(question)<=1000), answer text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX floo_child_idx ON public.floo_conversations(child_id,created_at);
GRANT SELECT,INSERT,DELETE ON public.floo_conversations TO authenticated; GRANT ALL ON public.floo_conversations TO service_role;
ALTER TABLE public.floo_conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY floo_owner ON public.floo_conversations FOR ALL TO authenticated USING(child_id IN(SELECT id FROM public.children WHERE parent_id=(select auth.uid()))) WITH CHECK(child_id IN(SELECT id FROM public.children WHERE parent_id=(select auth.uid())) AND EXISTS(SELECT 1 FROM public.profiles WHERE id=(select auth.uid()) AND parental_consent AND ai_enabled));
CREATE POLICY piggy_storage_owner ON storage.objects FOR ALL TO authenticated USING(bucket_id='piggy-photos' AND (storage.foldername(name))[1]=(select auth.uid())::text) WITH CHECK(bucket_id='piggy-photos' AND (storage.foldername(name))[1]=(select auth.uid())::text AND EXISTS(SELECT 1 FROM public.profiles WHERE id=(select auth.uid()) AND parental_consent));