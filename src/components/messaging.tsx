"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  MessageSquare,
  Plus,
  Send,
  ExternalLink,
  Loader2,
  Check,
} from "lucide-react";

interface Template {
  id: string;
  name: string;
  label: string;
  message: string;
  image_url: string | null;
  active: boolean;
}

interface Lead {
  id: string;
  name: string;
  phone: string | null;
  city: string | null;
  status: string;
}

export function Messaging() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedLeads, setSelectedLeads] = useState<Set<string>>(new Set());
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");
  const [dispatchMethod, setDispatchMethod] = useState<string>("wame");
  const [dispatching, setDispatching] = useState(false);
  const [wameLinks, setWameLinks] = useState<
    { name: string; link: string }[] | null
  >(null);

  // Form novo template
  const [newTemplate, setNewTemplate] = useState({
    name: "",
    label: "",
    message: "",
    image_url: "",
  });
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    loadTemplates();
    loadLeads();
  }, []);

  async function loadTemplates() {
    const res = await fetch("/api/templates");
    const data = await res.json();
    if (Array.isArray(data)) setTemplates(data);
  }

  async function loadLeads() {
    const res = await fetch("/api/leads");
    const data = await res.json();
    if (Array.isArray(data)) setLeads(data);
  }

  async function createTemplate() {
    const body = {
      ...newTemplate,
      image_url: newTemplate.image_url || null,
    };
    const res = await fetch("/api/templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      setNewTemplate({ name: "", label: "", message: "", image_url: "" });
      setDialogOpen(false);
      await loadTemplates();
    }
  }

  function toggleLead(id: string) {
    setSelectedLeads((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    const withPhone = leads.filter((l) => l.phone);
    if (selectedLeads.size === withPhone.length) {
      setSelectedLeads(new Set());
    } else {
      setSelectedLeads(new Set(withPhone.map((l) => l.id)));
    }
  }

  async function handleDispatch() {
    if (!selectedLeads.size || !selectedTemplate) return;
    setDispatching(true);
    setWameLinks(null);
    try {
      const res = await fetch("/api/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadIds: Array.from(selectedLeads),
          templateId: selectedTemplate,
          method: dispatchMethod,
        }),
      });
      const data = await res.json();
      if (data.method === "wame") {
        setWameLinks(data.links);
      } else {
        alert(
          `Disparo concluído: ${data.results?.filter((r: { status: string }) => r.status === "sent").length} enviados`
        );
        await loadLeads();
      }
    } finally {
      setDispatching(false);
    }
  }

  const leadsWithPhone = leads.filter((l) => l.phone);

  return (
    <div className="space-y-6">
      {/* Templates */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <MessageSquare className="h-5 w-5" />
            Templates de Mensagem
          </CardTitle>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger render={<Button size="sm" />}>
              <Plus className="h-4 w-4 mr-1" />
              Novo Template
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Novo Template</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Nome</Label>
                    <Input
                      value={newTemplate.name}
                      onChange={(e) =>
                        setNewTemplate({ ...newTemplate, name: e.target.value })
                      }
                      placeholder="Template Teste Grátis"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Label (A, B, C...)</Label>
                    <Input
                      value={newTemplate.label}
                      onChange={(e) =>
                        setNewTemplate({ ...newTemplate, label: e.target.value })
                      }
                      placeholder="A"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Mensagem</Label>
                  <Textarea
                    value={newTemplate.message}
                    onChange={(e) =>
                      setNewTemplate({
                        ...newTemplate,
                        message: e.target.value,
                      })
                    }
                    placeholder="Olá {nome}! Somos a Hashiko..."
                    rows={4}
                  />
                  <p className="text-xs text-muted-foreground">
                    Use {"{nome}"} para inserir o nome do lead
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>URL da Imagem (opcional)</Label>
                  <Input
                    value={newTemplate.image_url}
                    onChange={(e) =>
                      setNewTemplate({
                        ...newTemplate,
                        image_url: e.target.value,
                      })
                    }
                    placeholder="https://..."
                  />
                </div>
                <Button onClick={createTemplate} className="w-full">
                  Criar Template
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {templates.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Nenhum template criado. Clique em &quot;Novo Template&quot;.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {templates.map((t) => (
                <Card
                  key={t.id}
                  className={`cursor-pointer transition-colors ${
                    selectedTemplate === t.id
                      ? "border-primary ring-1 ring-primary"
                      : ""
                  }`}
                  onClick={() => setSelectedTemplate(t.id)}
                >
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between mb-2">
                      <Badge variant="secondary">{t.label}</Badge>
                      {selectedTemplate === t.id && (
                        <Check className="h-4 w-4 text-primary" />
                      )}
                    </div>
                    <p className="font-medium text-sm">{t.name}</p>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-3">
                      {t.message}
                    </p>
                    {t.image_url && (
                      <Badge variant="outline" className="mt-2 text-xs">
                        Com imagem
                      </Badge>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Seleção de Leads + Disparo */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Disparar Mensagens</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-4">
            <div className="space-y-2">
              <Label>Método de envio</Label>
              <Select value={dispatchMethod} onValueChange={(v) => v && setDispatchMethod(v)}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="wame">Links wa.me (manual)</SelectItem>
                  <SelectItem value="evolution">
                    EvolutionAPI (automático)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-2 mt-auto">
              <Button
                onClick={handleDispatch}
                disabled={
                  dispatching || !selectedLeads.size || !selectedTemplate
                }
              >
                {dispatching ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                Disparar ({selectedLeads.size})
              </Button>
            </div>
          </div>

          <Separator className="my-4" />

          {/* Links wa.me */}
          {wameLinks && (
            <div className="mb-4 p-4 rounded-lg border bg-card">
              <p className="font-medium mb-2">
                Links wa.me ({wameLinks.length}):
              </p>
              <div className="space-y-1">
                {wameLinks.map((w, i) => (
                  <a
                    key={i}
                    href={w.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-primary hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" />
                    {w.name}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Tabela de leads com checkbox */}
          <ScrollArea className="h-[400px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <input
                      type="checkbox"
                      checked={
                        leadsWithPhone.length > 0 &&
                        selectedLeads.size === leadsWithPhone.length
                      }
                      onChange={toggleAll}
                      className="rounded"
                    />
                  </TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Telefone</TableHead>
                  <TableHead>Cidade</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leadsWithPhone.map((lead) => (
                  <TableRow
                    key={lead.id}
                    className={
                      selectedLeads.has(lead.id)
                        ? "bg-primary/5"
                        : ""
                    }
                  >
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={selectedLeads.has(lead.id)}
                        onChange={() => toggleLead(lead.id)}
                        className="rounded"
                      />
                    </TableCell>
                    <TableCell className="font-medium">{lead.name}</TableCell>
                    <TableCell>{lead.phone}</TableCell>
                    <TableCell>{lead.city || "—"}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{lead.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {leadsWithPhone.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="text-center text-muted-foreground py-8"
                    >
                      Nenhum lead com telefone. Gere leads primeiro.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
