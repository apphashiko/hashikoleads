"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, MapPin, Download, Loader2, Star, Phone } from "lucide-react";

interface Lead {
  id: string;
  place_id: string;
  name: string;
  phone: string | null;
  address: string;
  city: string | null;
  rating: number | null;
  user_ratings_total: number;
  status: string;
  search_term: string;
  created_at: string;
}

export function LeadGeneration() {
  const [query, setQuery] = useState("pet shop");
  const [city, setCity] = useState("");
  const [latitude, setLatitude] = useState("-23.5505");
  const [longitude, setLongitude] = useState("-46.6333");
  const [radius, setRadius] = useState("5000");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [searchResult, setSearchResult] = useState<{
    found: number;
    saved: number;
  } | null>(null);

  async function loadLeads() {
    setLoadingList(true);
    try {
      const res = await fetch("/api/leads");
      const data = await res.json();
      if (Array.isArray(data)) setLeads(data);
    } finally {
      setLoadingList(false);
    }
  }

  async function searchLeads() {
    setLoading(true);
    setSearchResult(null);
    try {
      const searchQuery = city ? `${query} em ${city}` : query;
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: searchQuery,
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          radius: parseInt(radius),
        }),
      });
      const data = await res.json();
      if (data.error) {
        alert(data.error);
      } else {
        setSearchResult({ found: data.found, saved: data.saved });
        await loadLeads();
      }
    } finally {
      setLoading(false);
    }
  }

  function exportCSV() {
    if (!leads.length) return;
    const headers = ["Nome", "Telefone", "Endereço", "Cidade", "Rating", "Status"];
    const rows = leads.map((l) => [
      l.name,
      l.phone || "",
      l.address || "",
      l.city || "",
      l.rating?.toString() || "",
      l.status,
    ]);
    const csv = [headers, ...rows].map((r) => r.join(";")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const statusColor: Record<string, string> = {
    new: "bg-blue-500/20 text-blue-400",
    sent: "bg-yellow-500/20 text-yellow-400",
    replied: "bg-green-500/20 text-green-400",
    converted: "bg-emerald-500/20 text-emerald-400",
    blacklist: "bg-red-500/20 text-red-400",
  };

  return (
    <div className="space-y-6">
      {/* Busca */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <MapPin className="h-5 w-5" />
            Buscar Leads no Google Maps
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="query">Termo de busca</Label>
              <Input
                id="query"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="pet shop, banho e tosa..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="city">Cidade</Label>
              <Input
                id="city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="São Paulo, Campinas..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="radius">Raio (metros)</Label>
              <Input
                id="radius"
                type="number"
                value={radius}
                onChange={(e) => setRadius(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="lat">Latitude</Label>
              <Input
                id="lat"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lng">Longitude</Label>
              <Input
                id="lng"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
              />
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <Button onClick={searchLeads} disabled={loading}>
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Search className="h-4 w-4 mr-2" />
              )}
              {loading ? "Buscando..." : "Buscar"}
            </Button>
            <Button variant="outline" onClick={loadLeads} disabled={loadingList}>
              {loadingList ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              Atualizar Lista
            </Button>
            <Button variant="outline" onClick={exportCSV} disabled={!leads.length}>
              <Download className="h-4 w-4 mr-2" />
              Exportar CSV
            </Button>
          </div>
          {searchResult && (
            <p className="text-sm text-muted-foreground mt-3">
              Encontrados: <strong>{searchResult.found}</strong> | Novos salvos:{" "}
              <strong>{searchResult.saved}</strong>
            </p>
          )}
        </CardContent>
      </Card>

      {/* Lista de Leads */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Leads ({leads.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[500px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Telefone</TableHead>
                  <TableHead>Cidade</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leads.map((lead) => (
                  <TableRow key={lead.id}>
                    <TableCell className="font-medium">{lead.name}</TableCell>
                    <TableCell>
                      {lead.phone ? (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {lead.phone}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>{lead.city || "—"}</TableCell>
                    <TableCell>
                      {lead.rating ? (
                        <span className="flex items-center gap-1">
                          <Star className="h-3 w-3 text-yellow-400 fill-yellow-400" />
                          {lead.rating}
                          <span className="text-muted-foreground text-xs">
                            ({lead.user_ratings_total})
                          </span>
                        </span>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={statusColor[lead.status] || ""}
                      >
                        {lead.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {leads.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="text-center text-muted-foreground py-8"
                    >
                      Nenhum lead. Faça uma busca ou clique em Atualizar Lista.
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
