import { useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { Upload, CheckCircle2, Loader2 } from "lucide-react";

const schema = z.object({
  full_name: z.string().trim().min(3, "Nome muito curto").max(120),
  cpf: z.string().trim().min(11, "CPF inválido").max(14),
  rg: z.string().trim().max(20).optional().or(z.literal("")),
  birth_date: z.string().min(1, "Data obrigatória"),
  phone: z.string().trim().min(8, "Telefone inválido").max(20),
  email: z.string().trim().email("E-mail inválido").max(255).optional().or(z.literal("")),
  address: z.string().trim().min(5, "Endereço obrigatório").max(255),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().length(2, "Use a sigla (ex: SP)"),
  supply_description: z.string().trim().min(3, "Descreva o insumo").max(500),
  justification: z.string().trim().min(10, "Justifique sua solicitação").max(2000),
});

const MAX_FILE_MB = 10;

export default function PatientRequestForm() {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [protocol, setProtocol] = useState<string>("");
  const [medicalReport, setMedicalReport] = useState<File | null>(null);
  const [prescription, setPrescription] = useState<File | null>(null);
  const [additional, setAdditional] = useState<FileList | null>(null);

  const uploadFile = async (file: File, folder: string): Promise<string> => {
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      throw new Error(`${file.name} excede ${MAX_FILE_MB}MB`);
    }
    const ext = file.name.split(".").pop();
    const path = `${folder}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage
      .from("patient-documents")
      .upload(path, file, { contentType: file.type });
    if (error) throw error;
    return path;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    try {
      const fd = new FormData(e.currentTarget);
      const raw = Object.fromEntries(fd.entries());
      const parsed = schema.safeParse(raw);
      if (!parsed.success) {
        const first = parsed.error.errors[0];
        toast({ title: "Verifique o formulário", description: first.message, variant: "destructive" });
        setLoading(false);
        return;
      }

      if (!medicalReport) {
        toast({ title: "Anexe o laudo médico", variant: "destructive" });
        setLoading(false);
        return;
      }
      if (!prescription) {
        toast({ title: "Anexe a receita médica", variant: "destructive" });
        setLoading(false);
        return;
      }

      const folder = crypto.randomUUID();
      const medical_report_url = await uploadFile(medicalReport, `${folder}/laudo`);
      const prescription_url = await uploadFile(prescription, `${folder}/receita`);
      const additional_docs_urls: string[] = [];
      if (additional) {
        for (const f of Array.from(additional)) {
          additional_docs_urls.push(await uploadFile(f, `${folder}/extras`));
        }
      }

      const { data, error } = await supabase
        .from("patient_requests")
        .insert({
          full_name: parsed.data.full_name,
          cpf: parsed.data.cpf,
          birth_date: parsed.data.birth_date,
          phone: parsed.data.phone,
          address: parsed.data.address,
          city: parsed.data.city,
          state: parsed.data.state.toUpperCase(),
          supply_description: parsed.data.supply_description,
          justification: parsed.data.justification,
          rg: parsed.data.rg || null,
          email: parsed.data.email || null,
          medical_report_url,
          prescription_url,
          additional_docs_urls,
        })
        .select("id")
        .single();

      if (error) throw error;
      setProtocol(data.id.slice(0, 8).toUpperCase());
      setDone(true);
    } catch (err: any) {
      toast({
        title: "Erro ao enviar",
        description: err.message ?? "Tente novamente",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <Card className="mx-auto max-w-2xl">
        <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
          <CheckCircle2 className="h-16 w-16 text-primary" />
          <h3 className="text-2xl font-bold">Solicitação enviada!</h3>
          <p className="text-muted-foreground">
            Seu protocolo é{" "}
            <span className="font-mono font-semibold text-foreground">#{protocol}</span>
          </p>
          <p className="max-w-md text-sm text-muted-foreground">
            A Defensoria Pública analisará seu pedido e entrará em contato pelos dados informados.
          </p>
          <Button
            onClick={() => {
              setDone(false);
              setMedicalReport(null);
              setPrescription(null);
              setAdditional(null);
            }}
            variant="outline"
          >
            Nova solicitação
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mx-auto max-w-3xl shadow-[var(--shadow-card)]">
      <CardHeader>
        <CardTitle>Formulário de Solicitação</CardTitle>
        <CardDescription>Campos marcados com * são obrigatórios.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <fieldset className="space-y-4">
            <legend className="text-sm font-semibold uppercase tracking-wide text-primary">
              Dados pessoais
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome completo *" name="full_name" required />
              <Field label="CPF *" name="cpf" placeholder="000.000.000-00" required />
              <Field label="RG" name="rg" />
              <Field label="Data de nascimento *" name="birth_date" type="date" required />
              <Field label="Telefone *" name="phone" placeholder="(00) 00000-0000" required />
              <Field label="E-mail" name="email" type="email" />
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="text-sm font-semibold uppercase tracking-wide text-primary">
              Endereço
            </legend>
            <Field label="Endereço completo *" name="address" required />
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Field label="Cidade *" name="city" required />
              </div>
              <Field label="UF *" name="state" placeholder="SP" maxLength={2} required />
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="text-sm font-semibold uppercase tracking-wide text-primary">
              Insumo solicitado
            </legend>
            <div className="space-y-2">
              <Label htmlFor="supply_description">Descrição do insumo *</Label>
              <Input
                id="supply_description"
                name="supply_description"
                placeholder="Ex: Insulina, fraldas geriátricas, sonda..."
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="justification">Justificativa *</Label>
              <Textarea
                id="justification"
                name="justification"
                rows={4}
                placeholder="Descreva sua condição médica e a necessidade do insumo"
                required
              />
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="text-sm font-semibold uppercase tracking-wide text-primary">
              Documentos (PDF ou imagem, até 10MB cada)
            </legend>
            <FileField
              label="Laudo médico *"
              file={medicalReport}
              onChange={(f) => setMedicalReport(f)}
            />
            <FileField
              label="Receita médica *"
              file={prescription}
              onChange={(f) => setPrescription(f)}
            />
            <div className="space-y-2">
              <Label>Documentos adicionais (opcional)</Label>
              <input
                type="file"
                multiple
                accept="application/pdf,image/*"
                onChange={(e) => setAdditional(e.target.files)}
                className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-4 file:py-2 file:text-sm file:font-medium file:text-secondary-foreground hover:file:bg-secondary/80"
              />
              {additional && additional.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {additional.length} arquivo(s) selecionado(s)
                </p>
              )}
            </div>
          </fieldset>

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="animate-spin" /> Enviando...
              </>
            ) : (
              "Enviar solicitação"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function Field({
  label,
  name,
  ...rest
}: { label: string; name: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} {...rest} />
    </div>
  );
}

function FileField({
  label,
  file,
  onChange,
}: {
  label: string;
  file: File | null;
  onChange: (f: File | null) => void;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <label className="flex cursor-pointer items-center gap-3 rounded-md border border-dashed border-input bg-secondary/30 px-4 py-3 transition hover:bg-secondary/60">
        <Upload className="h-4 w-4 text-primary" />
        <span className="flex-1 truncate text-sm">
          {file ? file.name : "Clique para selecionar um arquivo"}
        </span>
        <input
          type="file"
          accept="application/pdf,image/*"
          className="hidden"
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        />
      </label>
    </div>
  );
}