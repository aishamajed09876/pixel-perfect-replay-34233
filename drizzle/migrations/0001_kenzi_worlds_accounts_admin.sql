-- Accounts
ALTER TABLE public.profiles ADD COLUMN username text, ADD COLUMN account_type text NOT NULL DEFAULT 'parent' CHECK (account_type IN ('child','parent')), ADD COLUMN disabled boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX profiles_username_key ON public.profiles (lower(username));
DROP POLICY profiles_owner ON public.profiles;
REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM authenticated;
CREATE POLICY profiles_read_own ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));

-- Roles
CREATE TYPE public.app_role AS ENUM ('admin');
CREATE TABLE public.user_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, role public.app_role NOT NULL, UNIQUE (user_id, role));
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY user_roles_read_own ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- Children: own account + linked guardian
ALTER TABLE public.children
  ADD COLUMN user_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  ADD COLUMN guardian_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN link_code text NOT NULL DEFAULT upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  ADD COLUMN daily_allowance integer NOT NULL DEFAULT 20 CHECK (daily_allowance BETWEEN 0 AND 200),
  ADD COLUMN ai_enabled boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX children_link_code_key ON public.children (link_code);
CREATE INDEX children_guardian_idx ON public.children (guardian_id);
COMMENT ON COLUMN public.children.parent_id IS 'DEPRECATED: replaced by user_id (the child account) and guardian_id (the linked parent); holds the creating account';
DROP POLICY children_owner ON public.children;
REVOKE INSERT, UPDATE, DELETE ON public.children FROM authenticated;
CREATE POLICY children_read ON public.children FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR guardian_id = (select auth.uid()));

-- Signup: profile for everyone, child file for child accounts
CREATE OR REPLACE FUNCTION public.kenzi_new_parent() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_username text := nullif(lower(trim(coalesce(NEW.raw_user_meta_data->>'username', ''))), '');
  v_type text := CASE WHEN NEW.raw_user_meta_data->>'account_type' = 'child' THEN 'child' ELSE 'parent' END;
BEGIN
  IF v_username IS NOT NULL AND v_username !~ '^[a-z0-9_ء-ي]{3,20}$' THEN
    RAISE EXCEPTION 'Invalid username';
  END IF;
  INSERT INTO public.profiles (id, username, account_type, display_name)
  VALUES (NEW.id, v_username, v_type, coalesce(v_username, 'ولي الأمر'));
  IF v_type = 'child' THEN
    INSERT INTO public.children (parent_id, user_id, name) VALUES (NEW.id, NEW.id, coalesce(v_username, 'بطل كنزي'));
  END IF;
  RETURN NEW;
END; $$;

-- Savings goals
ALTER TABLE public.savings_goals ADD COLUMN image_path text;
DROP POLICY goals_owner ON public.savings_goals;
REVOKE INSERT, UPDATE, DELETE ON public.savings_goals FROM authenticated;
CREATE POLICY goals_read ON public.savings_goals FOR SELECT TO authenticated USING (child_id IN (SELECT id FROM public.children WHERE user_id = (select auth.uid()) OR guardian_id = (select auth.uid())));

-- Real savings log
CREATE TABLE public.piggy_deposits (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE, goal_id uuid REFERENCES public.savings_goals(id) ON DELETE SET NULL, amount numeric NOT NULL CHECK (amount > 0 AND amount <= 100000), note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 80), created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX piggy_deposits_child_idx ON public.piggy_deposits (child_id, created_at DESC);
CREATE INDEX piggy_deposits_goal_idx ON public.piggy_deposits (goal_id);
GRANT SELECT ON public.piggy_deposits TO authenticated;
GRANT ALL ON public.piggy_deposits TO service_role;
ALTER TABLE public.piggy_deposits ENABLE ROW LEVEL SECURITY;
CREATE POLICY deposits_read ON public.piggy_deposits FOR SELECT TO authenticated USING (child_id IN (SELECT id FROM public.children WHERE user_id = (select auth.uid()) OR guardian_id = (select auth.uid())));

-- Virtual market, separate from real savings
CREATE TABLE public.market_purchases (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE, product_id text NOT NULL, price integer NOT NULL CHECK (price > 0), day date NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX market_purchases_child_day_idx ON public.market_purchases (child_id, day);
GRANT SELECT ON public.market_purchases TO authenticated;
GRANT ALL ON public.market_purchases TO service_role;
ALTER TABLE public.market_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY purchases_read ON public.market_purchases FOR SELECT TO authenticated USING (child_id IN (SELECT id FROM public.children WHERE user_id = (select auth.uid()) OR guardian_id = (select auth.uid())));

-- Learning content managed by admins
CREATE TABLE public.content_items (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]{2,40}$'),
  kind text NOT NULL CHECK (kind IN ('lesson','book','challenge')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 80),
  emoji text NOT NULL DEFAULT '⭐',
  summary text NOT NULL DEFAULT '',
  topic text NOT NULL DEFAULT '',
  slides jsonb NOT NULL DEFAULT '[]'::jsonb,
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  reward integer NOT NULL DEFAULT 50 CHECK (reward BETWEEN 0 AND 500),
  badge text,
  period text CHECK (period IN ('daily','weekly')),
  sort integer NOT NULL DEFAULT 0,
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX content_items_kind_idx ON public.content_items (kind, sort);
GRANT SELECT ON public.content_items TO anon, authenticated;
GRANT ALL ON public.content_items TO service_role;
ALTER TABLE public.content_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY content_read_published ON public.content_items FOR SELECT TO anon, authenticated USING (published);

CREATE TABLE public.content_progress (child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE, item_id text NOT NULL REFERENCES public.content_items(id) ON DELETE CASCADE, period_key text NOT NULL DEFAULT '', points integer NOT NULL, completed_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (child_id, item_id, period_key));
CREATE INDEX content_progress_item_idx ON public.content_progress (item_id);
GRANT SELECT ON public.content_progress TO authenticated;
GRANT ALL ON public.content_progress TO service_role;
ALTER TABLE public.content_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY content_progress_read ON public.content_progress FOR SELECT TO authenticated USING (child_id IN (SELECT id FROM public.children WHERE user_id = (select auth.uid()) OR guardian_id = (select auth.uid())));

-- Parent messages to KENZI management
CREATE TABLE public.support_messages (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, kind text NOT NULL CHECK (kind IN ('problem','suggestion','help')), subject text NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 120), body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000), status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_progress','resolved')), admin_reply text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX support_messages_sender_idx ON public.support_messages (sender_id, created_at DESC);
CREATE INDEX support_messages_status_idx ON public.support_messages (status, created_at DESC);
GRANT SELECT ON public.support_messages TO authenticated;
GRANT ALL ON public.support_messages TO service_role;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY support_read_own ON public.support_messages FOR SELECT TO authenticated USING (sender_id = (select auth.uid()));

-- Piggy photos: add the top angle, child accounts own their files
ALTER TABLE public.piggy_photos DROP CONSTRAINT piggy_photos_angle_check;
ALTER TABLE public.piggy_photos ADD CONSTRAINT piggy_photos_angle_check CHECK (angle IN ('front','back','right','left','top'));
DROP POLICY photos_owner ON public.piggy_photos;
REVOKE INSERT, UPDATE, DELETE ON public.piggy_photos FROM authenticated;
CREATE POLICY photos_read ON public.piggy_photos FOR SELECT TO authenticated USING (child_id IN (SELECT id FROM public.children WHERE user_id = (select auth.uid()) OR guardian_id = (select auth.uid())));
DROP POLICY piggy_storage_owner ON storage.objects;
CREATE POLICY piggy_storage_owner ON storage.objects FOR ALL TO authenticated USING (bucket_id = 'piggy-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text) WITH CHECK (bucket_id = 'piggy-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);

-- FLOO conversations: read-only for the family, written by the server
DROP POLICY floo_owner ON public.floo_conversations;
REVOKE INSERT, DELETE ON public.floo_conversations FROM authenticated;
CREATE POLICY floo_read ON public.floo_conversations FOR SELECT TO authenticated USING (child_id IN (SELECT id FROM public.children WHERE user_id = (select auth.uid()) OR guardian_id = (select auth.uid())));

-- Retired five-station model
DROP POLICY records_owner ON public.savings_records;
REVOKE INSERT, DELETE ON public.savings_records FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.complete_kenzi_activity(uuid, text, integer) FROM authenticated;
COMMENT ON TABLE public.savings_records IS 'DEPRECATED: replaced by piggy_deposits';
COMMENT ON TABLE public.learning_progress IS 'DEPRECATED: replaced by content_progress';
COMMENT ON TABLE public.activities IS 'DEPRECATED: replaced by content_items';
COMMENT ON TABLE public.stations IS 'DEPRECATED: replaced by content_items';
COMMENT ON TABLE public.piggy_models IS 'DEPRECATED: the digital piggy is built from piggy_photos';

-- Starting content
INSERT INTO public.content_items (id, kind, title, emoji, summary, topic, slides, questions, reward, badge, period, sort) VALUES
('keep-money','lesson','كيف أحافظ على مالي؟','🔐','تعلّم أين تضع مالك وكيف تعرف دائمًا كم معك.','حفظ المال',
 $j$["مالك يحتاج بيتًا آمنًا! ضعه في حصّالتك أو في محفظة صغيرة، لا في جيبك المفتوح.","عُدّ نقودك كل أسبوع واكتب الرقم في دفتر صغير. هكذا تعرف دائمًا كم معك.","قبل أن تخرج، خذ فقط ما تحتاجه. الباقي يبقى في أمان داخل الحصّالة."]$j$,
 $j$[{"q":"أين المكان الأفضل لحفظ نقودك؟","options":["في جيب مفتوح","في الحصّالة أو المحفظة","على طاولة الصف"],"answer":1,"explanation":"الحصّالة والمحفظة تحفظان مالك من الضياع."},{"q":"لماذا تعدّ نقودك كل أسبوع؟","options":["لأعرف كم معي","لأنفقها كلها","لا فائدة من العدّ"],"answer":0,"explanation":"عندما تعرف كم معك، تستطيع أن تخطط جيدًا."}]$j$,50,'حارس الكنز',NULL,1),
('saving-art','lesson','فنّ الادخار','🐷','اكتشف كيف تكبر العملات الصغيرة حتى تصير حلمًا.','الادخار',
 $j$["الادخار يعني أن تحتفظ بجزء من مالك اليوم، لتشتري شيئًا أجمل غدًا.","لو ادخرت 5 ريالات كل أسبوع، فسيصير معك 20 ريالًا بعد 4 أسابيع!","اختر هدفًا تحبه، وارسم صورته. كلما نظرت إليه، تذكّرت لماذا تدّخر."]$j$,
 $j$[{"q":"ادخرت 5 ريالات كل أسبوع لمدة 4 أسابيع. كم صار معك؟","options":["9 ريالات","20 ريالًا","45 ريالًا"],"answer":1,"explanation":"5 × 4 = 20 ريالًا. أحسنت!"},{"q":"ما الذي يساعدك على الاستمرار في الادخار؟","options":["هدف واضح أحبه","إنفاق كل المصروف","نسيان الحصّالة"],"answer":0,"explanation":"الهدف الواضح يجعل الادخار مغامرة ممتعة."}]$j$,50,'فنان الادخار',NULL,2),
('need-or-want','lesson','أحتاج أم أريد؟','🤔','فرّق بين ما لا تستغني عنه وما تتمناه فقط.','الاحتياجات والرغبات',
 $j$["الاحتياجات أشياء لا نستغني عنها: الطعام، الماء، الملابس، أدوات المدرسة.","الرغبات أشياء جميلة نتمناها، لكننا نستطيع العيش بدونها: لعبة جديدة أو حلوى إضافية.","القاعدة الذهبية: الاحتياجات أولًا، ثم الادخار، ثم الرغبات إن بقي مال."]$j$,
 $j$[{"q":"أيّ هذه الأشياء احتياج؟","options":["دفتر للمدرسة","لعبة فيديو جديدة","ملصقات لامعة"],"answer":0,"explanation":"الدفتر تحتاجه للتعلّم، أما اللعبة والملصقات فهي رغبات."},{"q":"معك 10 ريالات وتحتاج وجبة بـ 7 ريالات. ماذا تفعل أولًا؟","options":["أشتري حلوى بـ 10 ريالات","أشتري الوجبة ثم أدّخر الباقي","لا أشتري شيئًا أبدًا"],"answer":1,"explanation":"الاحتياج أولًا، وما يبقى يذهب للحصّالة."}]$j$,50,'بطل القرار',NULL,3),
('smart-shopping','lesson','التسوق الذكي','🛒','قارن الأسعار واكتب قائمتك قبل أن تشتري.','التسوق',
 $j$["المتسوق الذكي يكتب قائمة قبل الذهاب إلى السوق، ويلتزم بها.","الشيء نفسه قد يكون له سعران في متجرين. قارن دائمًا قبل أن تدفع.","اسأل نفسك قبل الشراء: هل أحتاجه؟ هل سعره مناسب؟ هل معي ما يكفي؟"]$j$,
 $j$[{"q":"قلم بـ 4 ريالات في متجر، وبـ 6 ريالات في متجر آخر. كم توفّر إن اخترت الأرخص؟","options":["ريالين","4 ريالات","10 ريالات"],"answer":0,"explanation":"6 − 4 = 2. وفّرت ريالين بمقارنة بسيطة!"},{"q":"ماذا يفعل المتسوق الذكي قبل الذهاب إلى السوق؟","options":["يكتب قائمة بما يحتاجه","يشتري أول شيء يراه","يأخذ كل ماله معه"],"answer":0,"explanation":"القائمة تحميك من شراء ما لا تحتاجه."}]$j$,50,'المتسوق الذكي',NULL,4),
('money-value','lesson','قيمة المال','💎','اعرف من أين يأتي المال ولماذا نقدّره.','قيمة المال',
 $j$["المال لا يظهر فجأة! يحصل عليه الكبار مقابل عملهم وجهدهم ووقتهم.","كل ريال له قيمة. خمسة ريالات قد تشتري عصيرًا، وخمسون قد تشتري كتابًا جميلًا.","عندما نقدّر المال، نشكر من تعب لأجله، ونستخدمه في ما ينفعنا وينفع غيرنا."]$j$,
 $j$[{"q":"من أين يأتي المال؟","options":["من العمل والجهد","يظهر وحده في الحصّالة","من آلة لا تتوقف"],"answer":0,"explanation":"المال ثمرة العمل، ولذلك نحافظ عليه."},{"q":"كيف تُظهر أنك تقدّر قيمة المال؟","options":["أرميه في أي مكان","أستخدمه بحكمة وأدّخر منه","أنفقه كله في يوم واحد"],"answer":1,"explanation":"الاستخدام الحكيم هو أجمل شكر."}]$j$,50,'خبير القيمة',NULL,5),

('book-coins','book','حكاية العملة الصغيرة','🪙','عملة صغيرة تحلم أن تصير شيئًا كبيرًا.','المال',
 $j$["كانت هناك عملة صغيرة اسمها «لمعة»، تعيش وحدها في جيب قديم.","في يوم، وضعها طفل في حصّالته. هناك وجدت عملات كثيرة تشبهها!","ومعًا، صارت العملات كافية لشراء كرة جميلة. قالت لمعة: الصغير يكبر مع أصحابه!"]$j$,
 $j$[{"q":"ماذا تعلّمت العملة «لمعة»؟","options":["العملات الصغيرة تكبر عندما تجتمع","العملة الصغيرة لا تنفع","الجيب أفضل من الحصّالة"],"answer":0,"explanation":"كل عملة صغيرة تقرّبك من هدفك."}]$j$,30,NULL,NULL,1),
('book-jobs','book','كيف يكسب الناس المال؟','👩‍🍳','الخبّاز والطبيبة والمعلّم: لكل عمل قيمة.','المال',
 $j$["الخبّاز يستيقظ مبكرًا ليصنع الخبز، فيشتريه الناس ويحصل على المال.","الطبيبة تعالج المرضى، والمعلّم يعلّم الأطفال. كل عمل يساعد الآخرين.","حين تكبر، ستختار عملًا تحبه وتنفع به الناس."]$j$,
 $j$[{"q":"لماذا يحصل الخبّاز على المال؟","options":["لأنه يصنع خبزًا يحتاجه الناس","لأنه يستيقظ متأخرًا","بلا سبب"],"answer":0,"explanation":"نحصل على المال عندما نقدّم عملًا نافعًا."}]$j$,30,NULL,NULL,2),
('book-three-jars','book','الجِرار الثلاث','🏺','جرّة للإنفاق، وجرّة للادخار، وجرّة للعطاء.','الادخار',
 $j$["سلمى تقسم مصروفها على ثلاث جِرار ملوّنة.","الأولى للإنفاق على ما تحتاجه، والثانية للادخار لحلمها، والثالثة للعطاء.","بهذه الطريقة لا تنسى سلمى شيئًا: حاجتها، وحلمها، ومن حولها."]$j$,
 $j$[{"q":"ما الجرّة التي تساعد سلمى على تحقيق حلمها؟","options":["جرّة الإنفاق","جرّة الادخار","جرّة العطاء"],"answer":1,"explanation":"الادخار هو طريق الأحلام."}]$j$,30,NULL,NULL,3),
('book-patience','book','الصبر يصنع الأحلام','⏳','لماذا ينتظر خالد قبل أن يشتري؟','الادخار',
 $j$["رأى خالد سيارة لعبة صغيرة، ودراجة كبيرة يحلم بها.","لو اشترى السيارة اليوم، فسيتأخر حلم الدراجة.","انتظر خالد وادّخر، وبعد أسابيع ركب دراجته وهو يبتسم."]$j$,
 $j$[{"q":"لماذا لم يشترِ خالد السيارة اللعبة؟","options":["لأنه يدّخر لحلم أكبر","لأنه لا يحب الألعاب","لأن المتجر مغلق"],"answer":0,"explanation":"الانتظار قليلًا يوصلك إلى ما تحبه أكثر."}]$j$,30,NULL,NULL,4),
('book-list','book','قائمة التسوق السحرية','📝','ورقة صغيرة تحميك من الشراء الزائد.','التسوق',
 $j$["قبل السوق، كتبت ريم قائمتها: حليب، خبز، تفاح.","في المتجر رأت حلوى لامعة، لكنها نظرت إلى القائمة وتذكّرت.","عادت ريم بكل ما تحتاجه، وبقي معها مال للحصّالة."]$j$,
 $j$[{"q":"كيف ساعدت القائمة ريم؟","options":["جعلتها تشتري ما تحتاجه فقط","جعلتها تشتري كل شيء","أضاعت وقتها"],"answer":0,"explanation":"القائمة صديقة المتسوق الذكي."}]$j$,30,NULL,NULL,5),
('book-prices','book','محقق الأسعار','🔎','قارن قبل أن تدفع، مثل المحقق الذكي.','التسوق',
 $j$["المحقق الذكي لا يشتري من أول متجر.","ينظر إلى السعر، والحجم، والجودة، ثم يقرّر.","أحيانًا الأرخص ليس الأفضل، وأحيانًا الأغلى ليس ضروريًا. فكّر ثم اختر."]$j$,
 $j$[{"q":"ماذا يقارن محقق الأسعار؟","options":["السعر فقط","السعر والحجم والجودة","لون العلبة"],"answer":1,"explanation":"المقارنة الكاملة تعطيك أفضل قرار."}]$j$,30,NULL,NULL,6),
('book-giving','book','العطاء يُكبّر القلب','💝','ليس العطاء مالًا فقط.','العطاء',
 $j$["أعطى يوسف كتبه القديمة لطفل يحب القراءة.","وساعدت لينا جارتها في حمل الأكياس. لم تدفع شيئًا، لكنها أعطت وقتها.","العطاء قد يكون مالًا، أو وقتًا، أو ابتسامة. وكلّه يُسعد القلب."]$j$,
 $j$[{"q":"أيّ هذه عطاء؟","options":["مساعدة جارتي بوقتي","إخفاء ألعابي القديمة","رمي الكتب"],"answer":0,"explanation":"الوقت والمساعدة عطاء جميل."}]$j$,30,NULL,NULL,7),
('book-share','book','نصيب من الخير','🤲','كيف نخصص جزءًا صغيرًا لمن يحتاج؟','العطاء',
 $j$["كل أسبوع، يضع عمر ريالًا واحدًا في جرّة العطاء.","في نهاية الشهر، يختار مع أهله كيف يساعد به.","الجزء الصغير المنتظم يصنع خيرًا كبيرًا."]$j$,
 $j$[{"q":"وضع عمر ريالًا كل أسبوع لمدة 4 أسابيع. كم صار في جرّة العطاء؟","options":["ريالان","4 ريالات","10 ريالات"],"answer":1,"explanation":"1 × 4 = 4 ريالات من الخير."}]$j$,30,NULL,NULL,8),

('daily-change','challenge','كم الباقي؟','🧮','مسألة حسابية سريعة عن مصروفك.','حساب',
 '[]'::jsonb,
 $j$[{"q":"مصروفك اليوم 10 ريالات. اشتريت عصيرًا بـ 3 ريالات وشطيرة بـ 4 ريالات. كم بقي معك؟","options":["3 ريالات","7 ريالات","5 ريالات"],"answer":0,"explanation":"3 + 4 = 7، و10 − 7 = 3 ريالات."}]$j$,20,NULL,'daily',1),
('daily-choice','challenge','قرار اليوم','⚖️','موقف يحتاج قرارًا حكيمًا.','قرار',
 '[]'::jsonb,
 $j$[{"q":"رأيت لعبة تعجبك وأنت تدّخر لهدف آخر. ما القرار الأذكى؟","options":["أشتريها فورًا","أنتظر يومًا وأفكر: هل أحتاجها؟","أستلف مالًا لأشتريها"],"answer":1,"explanation":"الانتظار والتفكير يحميانك من قرار تندم عليه."}]$j$,20,NULL,'daily',2),
('daily-need','challenge','احتياج أم رغبة؟','🎯','صنّف بسرعة!','احتياجات',
 '[]'::jsonb,
 $j$[{"q":"أيّ هذه رغبة وليست احتياجًا؟","options":["ماء للشرب","حذاء للمدرسة","حلوى ثانية بعد الغداء"],"answer":2,"explanation":"الحلوى الإضافية رغبة نستطيع تأجيلها."}]$j$,20,NULL,'daily',3),
('weekly-plan','challenge','خطة الأسبوع','🗓️','وزّع مصروف الأسبوع بحكمة.','تخطيط',
 '[]'::jsonb,
 $j$[{"q":"مصروفك هذا الأسبوع 35 ريالًا. أي خطة أفضل؟","options":["35 ريالًا للحلوى","20 للاحتياجات و10 للادخار و5 للعطاء","لا أخطط وأنفق كما أشاء"],"answer":1,"explanation":"خطة متوازنة: حاجتك، وحلمك، ومن حولك."},{"q":"في هذه الخطة، كم ستدّخر بعد 4 أسابيع؟","options":["10 ريالات","40 ريالًا","35 ريالًا"],"answer":1,"explanation":"10 × 4 = 40 ريالًا."}]$j$,60,NULL,'weekly',4),
('weekly-goal','challenge','الطريق إلى الهدف','🚲','احسب كم أسبوعًا تحتاج.','ادخار',
 '[]'::jsonb,
 $j$[{"q":"تريد كرة بـ 30 ريالًا، وتدّخر 5 ريالات كل أسبوع. كم أسبوعًا تحتاج؟","options":["3 أسابيع","6 أسابيع","10 أسابيع"],"answer":1,"explanation":"30 ÷ 5 = 6 أسابيع."},{"q":"لو ادخرت 10 ريالات كل أسبوع بدلًا من 5، كم أسبوعًا تحتاج؟","options":["3 أسابيع","6 أسابيع","أسبوعًا واحدًا"],"answer":0,"explanation":"30 ÷ 10 = 3 أسابيع. الادخار الأكثر يختصر الطريق!"}]$j$,60,NULL,'weekly',5);