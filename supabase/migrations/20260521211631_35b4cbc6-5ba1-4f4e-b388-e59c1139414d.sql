
-- Status enum
CREATE TYPE public.request_status AS ENUM ('pendente', 'em_analise', 'aprovado', 'negado', 'concluido');

-- Patient requests table
CREATE TABLE public.patient_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  cpf TEXT NOT NULL,
  rg TEXT,
  birth_date DATE NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  supply_description TEXT NOT NULL,
  justification TEXT NOT NULL,
  medical_report_url TEXT,
  prescription_url TEXT,
  additional_docs_urls TEXT[] DEFAULT '{}',
  status public.request_status NOT NULL DEFAULT 'pendente',
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.patient_requests ENABLE ROW LEVEL SECURITY;

-- Roles infrastructure
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE(user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- RLS policies for patient_requests
CREATE POLICY "Anyone can submit a request"
  ON public.patient_requests FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can view all requests"
  ON public.patient_requests FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update requests"
  ON public.patient_requests FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete requests"
  ON public.patient_requests FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

-- user_roles policies
CREATE POLICY "Users can view own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage roles"
  ON public.user_roles FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.patient_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Storage bucket for patient documents (private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('patient-documents', 'patient-documents', false);

-- Anyone can upload documents (for the public form)
CREATE POLICY "Anyone can upload patient documents"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'patient-documents');

-- Only admins can read documents
CREATE POLICY "Admins can view patient documents"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'patient-documents' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete patient documents"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'patient-documents' AND public.has_role(auth.uid(), 'admin'));
