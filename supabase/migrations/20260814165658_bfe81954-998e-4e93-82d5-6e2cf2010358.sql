-- helpers
CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role::text IN ('admin','super_admin'))
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role::text = 'super_admin')
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role::text IN ('admin','super_admin','agricultural_expert','consultant'))
$$;

-- profiles: account status
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS last_active_at timestamptz;

-- admin read access on existing tables
CREATE POLICY "admins read profiles" ON public.profiles FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));
CREATE POLICY "admins update profiles" ON public.profiles FOR UPDATE TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY "admins read farms" ON public.farms FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));
CREATE POLICY "admins read crops" ON public.crops FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));
CREATE POLICY "staff read scans" ON public.plant_scans FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "admins read health records" ON public.crop_health_records FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));
CREATE POLICY "admins read weather" ON public.weather_records FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));
CREATE POLICY "admins read roles" ON public.user_roles FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));
CREATE POLICY "super admins manage roles" ON public.user_roles FOR ALL TO authenticated
  USING (public.is_super_admin(auth.uid())) WITH CHECK (public.is_super_admin(auth.uid()));

-- protect the bootstrap super admin from demotion/deletion
CREATE OR REPLACE FUNCTION public.protect_super_admin()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target uuid;
BEGIN
  target := COALESCE(OLD.user_id, NEW.user_id);
  IF (COALESCE(OLD.role::text,'') = 'super_admin')
     AND EXISTS (SELECT 1 FROM auth.users u WHERE u.id = target AND lower(u.email) = 'abhiram.gangapuram@gmail.com') THEN
    RAISE EXCEPTION 'The initial super admin role cannot be modified or removed';
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$;

CREATE TRIGGER protect_super_admin_role
BEFORE UPDATE OR DELETE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.protect_super_admin();

-- diseases
CREATE TABLE public.diseases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  crop text,
  description text,
  symptoms text,
  severity text NOT NULL DEFAULT 'moderate',
  prevention text,
  recommendations text,
  source text,
  status text NOT NULL DEFAULT 'active',
  created_by uuid,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.diseases TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.diseases TO authenticated;
GRANT ALL ON public.diseases TO service_role;
ALTER TABLE public.diseases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read active diseases" ON public.diseases FOR SELECT TO authenticated USING (status = 'active' OR public.is_staff(auth.uid()));
CREATE POLICY "staff manage diseases" ON public.diseases FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE TRIGGER diseases_updated BEFORE UPDATE ON public.diseases FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- knowledge base
CREATE TABLE public.knowledge_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  disease_name text NOT NULL,
  crop text,
  symptoms text,
  prevention text,
  recommended_actions text,
  severity text NOT NULL DEFAULT 'moderate',
  notes text,
  sources text,
  status text NOT NULL DEFAULT 'draft',
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.knowledge_articles TO authenticated;
GRANT ALL ON public.knowledge_articles TO service_role;
ALTER TABLE public.knowledge_articles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read published articles" ON public.knowledge_articles FOR SELECT TO authenticated USING (status = 'published' OR public.is_staff(auth.uid()));
CREATE POLICY "staff manage articles" ON public.knowledge_articles FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE TRIGGER knowledge_articles_updated BEFORE UPDATE ON public.knowledge_articles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ai models
CREATE TABLE public.ai_models (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  version text NOT NULL,
  provider text,
  stage text NOT NULL DEFAULT 'development',
  notes text,
  accuracy numeric,
  precision_score numeric,
  recall_score numeric,
  f1_score numeric,
  evaluated_at timestamptz,
  deployed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (name, version)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_models TO authenticated;
GRANT ALL ON public.ai_models TO service_role;
ALTER TABLE public.ai_models ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins read models" ON public.ai_models FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "super admins manage models" ON public.ai_models FOR ALL TO authenticated USING (public.is_super_admin(auth.uid())) WITH CHECK (public.is_super_admin(auth.uid()));
CREATE TRIGGER ai_models_updated BEFORE UPDATE ON public.ai_models FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- model feedback / review queue
CREATE TABLE public.model_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id uuid REFERENCES public.plant_scans(id) ON DELETE CASCADE,
  original_prediction text,
  original_confidence numeric,
  corrected_label text,
  model_version text,
  status text NOT NULL DEFAULT 'needs_review',
  reviewer_id uuid,
  reviewed_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.model_feedback TO authenticated;
GRANT ALL ON public.model_feedback TO service_role;
ALTER TABLE public.model_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage feedback" ON public.model_feedback FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE TRIGGER model_feedback_updated BEFORE UPDATE ON public.model_feedback FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- audit logs
CREATE TABLE public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL,
  admin_email text,
  action text NOT NULL,
  entity text,
  entity_id text,
  result text NOT NULL DEFAULT 'success',
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.admin_audit_logs TO authenticated;
GRANT ALL ON public.admin_audit_logs TO service_role;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins read audit logs" ON public.admin_audit_logs FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));

-- platform notifications (broadcast definitions)
CREATE TABLE public.platform_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text,
  audience text NOT NULL DEFAULT 'all',
  crop text,
  region text,
  priority text NOT NULL DEFAULT 'normal',
  starts_at timestamptz,
  ends_at timestamptz,
  created_by uuid,
  delivered_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.platform_notifications TO authenticated;
GRANT ALL ON public.platform_notifications TO service_role;
ALTER TABLE public.platform_notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins read platform notifications" ON public.platform_notifications FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));
CREATE TRIGGER platform_notifications_updated BEFORE UPDATE ON public.platform_notifications FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- subscriptions
CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  plan text NOT NULL DEFAULT 'free',
  status text NOT NULL DEFAULT 'active',
  trial_ends_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);
GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own subscription" ON public.subscriptions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "admins read subscriptions" ON public.subscriptions FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));
CREATE TRIGGER subscriptions_updated BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- platform settings
CREATE TABLE public.platform_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.platform_settings TO authenticated;
GRANT ALL ON public.platform_settings TO service_role;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated read settings" ON public.platform_settings FOR SELECT TO authenticated USING (true);

-- bootstrap super admin
INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'super_admin'::app_role FROM auth.users u
WHERE lower(u.email) = 'abhiram.gangapuram@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, NULLIF(NEW.raw_user_meta_data->>'full_name',''))
  ON CONFLICT (user_id) DO NOTHING;

  IF lower(COALESCE(NEW.email,'')) = 'abhiram.gangapuram@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'super_admin'::app_role) ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'farmer'::app_role) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $function$;