import PatientRequestForm from "@/components/PatientRequestForm";
import { Link } from "react-router-dom";
import { Scale, ShieldCheck, FileText, Lock } from "lucide-react";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-gradient-to-r from-primary to-primary/80 text-primary-foreground">
        <div className="container mx-auto flex items-center justify-between px-4 py-5">
          <div className="flex items-center gap-3">
            <Scale className="h-8 w-8" />
            <div>
              <h1 className="text-xl font-bold leading-tight">Defensoria Pública</h1>
              <p className="text-xs opacity-90">Solicitação de Insumos de Saúde</p>
            </div>
          </div>
          <Link
            to="/admin/login"
            className="flex items-center gap-2 rounded-md bg-primary-foreground/10 px-4 py-2 text-sm font-medium backdrop-blur transition hover:bg-primary-foreground/20"
          >
            <Lock className="h-4 w-4" />
            Acesso Administrativo
          </Link>
        </div>
      </header>

      {/* Hero / intro */}
      <section className="border-b bg-secondary/40">
        <div className="container mx-auto px-4 py-10">
          <div className="max-w-3xl">
            <h2 className="text-3xl font-bold text-foreground md:text-4xl">
              Solicite seus insumos de saúde
            </h2>
            <p className="mt-3 text-muted-foreground">
              Preencha o formulário abaixo, anexe seu laudo médico e receita, e a Defensoria Pública
              analisará sua solicitação. Atendimento gratuito a quem precisa.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="flex items-start gap-3 rounded-lg border bg-card p-4">
                <FileText className="mt-0.5 h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-semibold">Documentação simples</p>
                  <p className="text-xs text-muted-foreground">Anexe laudo e receita em PDF ou imagem</p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-lg border bg-card p-4">
                <ShieldCheck className="mt-0.5 h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-semibold">Dados protegidos</p>
                  <p className="text-xs text-muted-foreground">Suas informações são confidenciais</p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-lg border bg-card p-4">
                <Scale className="mt-0.5 h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-semibold">Acompanhamento jurídico</p>
                  <p className="text-xs text-muted-foreground">Análise por defensores públicos</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Form */}
      <main className="container mx-auto px-4 py-10">
        <PatientRequestForm />
      </main>

      <footer className="border-t bg-secondary/30">
        <div className="container mx-auto px-4 py-6 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Defensoria Pública — Atendimento ao cidadão
        </div>
      </footer>
    </div>
  );
};

export default Index;
