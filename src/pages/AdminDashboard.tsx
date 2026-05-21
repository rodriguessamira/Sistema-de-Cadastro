import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { Scale, LogOut, FileText, Loader2, ShieldAlert, RefreshCw } from "lucide-react";
import type { Tables, Enums } from "@/integrations/supabase/types";

type Request = Tables<"patient_requests">;
type Status = Enums<"request_status">;

const STATUS_LABEL: Record<Status, string> = {
  pendente: "Pendente",
  em_analise: "Em análise",
  aprovado: "Aprovado",
  negado: "Negado",
  concluido: "Concluído",
};

const STATUS_VARIANT: Record<Status, "default" | "secondary" | "destructive" | "outline"> = {
  pendente: "secondary",
  em_analise: "default",
  aprovado: "default",
  negado: "destructive",
  concluido: "outline",
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [requests, setRequests] = useState<Request[]>([]);
  const [selected, setSelected] = useState<Request | null>(null);

  useEffect(() => {
    const init = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        navigate("/admin/login", { replace: true });
        return;
      }
      const uid = sessionData.session.user.id;
      setUserId(uid);
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", uid);
      const admin = !!roles?.some((r) => r.role === "admin");
      setIsAdmin(admin);
      if (admin) await loadRequests();
      setLoading(false);
    };
    init();

    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) navigate("/admin/login", { replace: true });
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  const loadRequests = async () => {
    const { data, error } = await supabase
      .from("patient_requests")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      toast({ title: "Erro ao carregar", description: error.message, variant: "destructive" });
      return;
    }
    setRequests(data ?? []);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/admin/login", { replace: true });
  };

  const updateStatus = async (id: string, status: Status) => {
    const { error } = await supabase.from("patient_requests").update({ status }).eq("id", id);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Status atualizado" });
    setRequests((rs) => rs.map((r) => (r.id === id ? { ...r, status } : r)));
    if (selected?.id === id) setSelected({ ...selected, status });
  };

  const openDocument = async (path: string) => {
    const { data, error } = await supabase.storage
      .from("patient-documents")
      .createSignedUrl(path, 60 * 10);
    if (error || !data) {
      toast({ title: "Erro ao abrir documento", variant: "destructive" });
      return;
    }
    window.open(data.signedUrl, "_blank");
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-secondary/30 p-4">
        <Card className="max-w-md">
          <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
            <ShieldAlert className="h-12 w-12 text-destructive" />
            <h2 className="text-xl font-bold">Acesso restrito</h2>
            <p className="text-sm text-muted-foreground">
              Sua conta ainda não possui permissão de administrador. Solicite a liberação a um
              administrador existente.
            </p>
            {userId && (
              <p className="break-all rounded bg-muted px-3 py-2 font-mono text-xs">
                Seu ID: {userId}
              </p>
            )}
            <Button variant="outline" onClick={handleLogout}>
              Sair
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-gradient-to-r from-primary to-primary/80 text-primary-foreground">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <Scale className="h-7 w-7" />
            <div>
              <h1 className="text-lg font-bold leading-tight">Painel Administrativo</h1>
              <p className="text-xs opacity-90">Defensoria Pública</p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={handleLogout}>
            <LogOut className="h-4 w-4" /> Sair
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Solicitações de insumos</h2>
            <p className="text-sm text-muted-foreground">
              {requests.length} solicitação(ões) registrada(s)
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={loadRequests}>
            <RefreshCw className="h-4 w-4" /> Atualizar
          </Button>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Paciente</TableHead>
                  <TableHead>CPF</TableHead>
                  <TableHead>Insumo</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                      Nenhuma solicitação ainda.
                    </TableCell>
                  </TableRow>
                ) : (
                  requests.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.full_name}</TableCell>
                      <TableCell className="font-mono text-xs">{r.cpf}</TableCell>
                      <TableCell className="max-w-xs truncate">{r.supply_description}</TableCell>
                      <TableCell className="text-xs">
                        {new Date(r.created_at).toLocaleDateString("pt-BR")}
                      </TableCell>
                      <TableCell>
                        <Badge variant={STATUS_VARIANT[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => setSelected(r)}>
                          Ver detalhes
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>{selected.full_name}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <Info label="CPF" value={selected.cpf} />
                  <Info label="RG" value={selected.rg || "-"} />
                  <Info label="Nascimento" value={new Date(selected.birth_date).toLocaleDateString("pt-BR")} />
                  <Info label="Telefone" value={selected.phone} />
                  <Info label="E-mail" value={selected.email || "-"} />
                  <Info label="Cidade/UF" value={`${selected.city}/${selected.state}`} />
                </div>
                <Info label="Endereço" value={selected.address} />
                <Info label="Insumo solicitado" value={selected.supply_description} />
                <Info label="Justificativa" value={selected.justification} multiline />

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Documentos</p>
                  <div className="flex flex-wrap gap-2">
                    {selected.medical_report_url && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openDocument(selected.medical_report_url!)}
                      >
                        <FileText className="h-4 w-4" /> Laudo médico
                      </Button>
                    )}
                    {selected.prescription_url && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openDocument(selected.prescription_url!)}
                      >
                        <FileText className="h-4 w-4" /> Receita
                      </Button>
                    )}
                    {selected.additional_docs_urls?.map((u, i) => (
                      <Button key={u} variant="outline" size="sm" onClick={() => openDocument(u)}>
                        <FileText className="h-4 w-4" /> Documento {i + 1}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 border-t pt-4">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Status</p>
                  <Select
                    value={selected.status}
                    onValueChange={(v) => updateStatus(selected.id, v as Status)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
                        <SelectItem key={s} value={s}>
                          {STATUS_LABEL[s]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Info({ label, value, multiline }: { label: string; value: string; multiline?: boolean }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase text-muted-foreground">{label}</p>
      <p className={multiline ? "whitespace-pre-wrap" : ""}>{value}</p>
    </div>
  );
}