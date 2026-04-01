"use client";

import { useState, useMemo } from "react";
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
import { Search, MapPin, Download, Loader2, Star, Phone, LocateFixed } from "lucide-react";
import { SearchMap } from "@/components/search-map";

interface Lead {
  id: string;
  place_id: string;
  name: string;
  phone: string | null;
  address: string;
  city: string | null;
  rating: number | null;
  user_ratings_total: number;
  latitude: number;
  longitude: number;
  status: string;
  search_term: string;
  created_at: string;
}

export function LeadGeneration() {
  const [query, setQuery] = useState("pet shop");
  const [city, setCity] = useState("");
  const [latitude, setLatitude] = useState(-23.5505);
  const [longitude, setLongitude] = useState(-46.6333);
  const [radius, setRadius] = useState(5000);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [searchResult, setSearchResult] = useState<{
    found: number;
    saved: number;
  } | null>(null);

  async function geocodeCity() {
    if (!city.trim()) return;
    setGeocoding(true);
    try {
      const res = await fetch(
        `/api/geocode?address=${encodeURIComponent(city)}`
      );
      const data = await res.json();
      if (data.lat && data.lng) {
        setLatitude(data.lat);
        setLongitude(data.lng);
      } else {
        alert(data.error || "Cidade não encontrada");
      }
    } finally {
      setGeocoding(false);
    }
  }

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
          latitude,
          longitude,
          radius,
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

  const mapLeads = useMemo(
    () =>
      leads
        .filter((l) => l.latitude && l.longitude)
        .map((l) => ({
          id: l.id,
          latitude: l.latitude,
          longitude: l.longitude,
          name: l.name,
        })),
    [leads]
  );

  // Presets de raio
  const radiusPresets = [
    { label: "1 km", value: 1000 },
    { label: "2 km", value: 2000 },
    { label: "5 km", value: 5000 },
    { label: "10 km", value: 10000 },
    { label: "20 km", value: 20000 },
    { label: "50 km", value: 50000 },
  ];

  return (
    <div className="space-y-6">
      {/* Mapa + Controles */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <MapPin className="h-5 w-5" />
            Buscar Leads no Google Maps
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4">
            {/* Mapa */}
            <div className="h-[400px] rounded-lg overflow-hidden border">
              <SearchMap
                latitude={latitude}
                longitude={longitude}
                radius={radius}
                onLocationChange={(lat, lng) => {
                  setLatitude(lat);
                  setLongitude(lng);
                }}
                onRadiusChange={setRadius}
                leads={mapLeads}
              />
            </div>

            {/* Controles */}
            <div className="space-y-4">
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
                <div className="flex gap-2">
                  <Input
                    id="city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && geocodeCity()}
                    placeholder="São Paulo, Campinas..."
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={geocodeCity}
                    disabled={geocoding || !city.trim()}
                    className="shrink-0"
                  >
                    {geocoding ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <LocateFixed className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Digite e pressione Enter ou clique no ícone pra centralizar o mapa
                </p>
              </div>
              <div className="space-y-2">
                <Label>
                  Raio: <span className="font-mono text-primary">{radius >= 1000 ? `${radius / 1000} km` : `${radius} m`}</span>
                </Label>
                <input
                  type="range"
                  min={500}
                  max={50000}
                  step={500}
                  value={radius}
                  onChange={(e) => setRadius(parseInt(e.target.value))}
                  className="w-full accent-primary"
                />
                <div className="flex flex-wrap gap-1">
                  {radiusPresets.map((p) => (
                    <Button
                      key={p.value}
                      variant={radius === p.value ? "default" : "outline"}
                      size="sm"
                      className="text-xs h-6 px-2"
                      onClick={() => setRadius(p.value)}
                    >
                      {p.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="text-xs text-muted-foreground space-y-1 pt-2 border-t">
                <p>Clique no mapa ou arraste o pin para escolher o local.</p>
                <p className="font-mono">
                  {latitude.toFixed(4)}, {longitude.toFixed(4)}
                </p>
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <Button onClick={searchLeads} disabled={loading} className="w-full">
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Search className="h-4 w-4 mr-2" />
                  )}
                  {loading ? "Buscando..." : "Buscar Leads"}
                </Button>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={loadLeads}
                    disabled={loadingList}
                    className="flex-1"
                  >
                    {loadingList && <Loader2 className="h-3 w-3 animate-spin mr-1" />}
                    Atualizar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={exportCSV}
                    disabled={!leads.length}
                    className="flex-1"
                  >
                    <Download className="h-3 w-3 mr-1" />
                    CSV
                  </Button>
                </div>
              </div>

              {searchResult && (
                <p className="text-sm text-muted-foreground">
                  Encontrados: <strong>{searchResult.found}</strong> | Salvos:{" "}
                  <strong>{searchResult.saved}</strong>
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Leads */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Leads ({leads.length})</CardTitle>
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
