import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

// GET /api/leads — lista leads do banco
export async function GET() {
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data);
}

// POST /api/leads — busca no Google Places e salva
export async function POST(req: NextRequest) {
  const { query, latitude, longitude, radius = 5000 } = await req.json();

  if (!query || !latitude || !longitude) {
    return NextResponse.json(
      { error: "query, latitude e longitude são obrigatórios" },
      { status: 400 }
    );
  }

  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GOOGLE_PLACES_API_KEY não configurada" },
      { status: 500 }
    );
  }

  // Busca no Google Places API (Text Search)
  const url = new URL(
    "https://maps.googleapis.com/maps/api/place/textsearch/json"
  );
  url.searchParams.set("query", query);
  url.searchParams.set("location", `${latitude},${longitude}`);
  url.searchParams.set("radius", String(radius));
  url.searchParams.set("key", apiKey);
  url.searchParams.set("language", "pt-BR");

  const allResults = [];
  let nextPageToken: string | undefined;

  // Pega até 3 páginas (60 resultados)
  for (let page = 0; page < 3; page++) {
    if (page > 0 && nextPageToken) {
      url.searchParams.set("pagetoken", nextPageToken);
      // Google exige delay entre páginas
      await new Promise((r) => setTimeout(r, 2000));
    }

    const res = await fetch(url.toString());
    const json = await res.json();

    if (json.status !== "OK" && json.status !== "ZERO_RESULTS") {
      return NextResponse.json(
        { error: `Google Places: ${json.status}` },
        { status: 502 }
      );
    }

    allResults.push(...(json.results || []));
    nextPageToken = json.next_page_token;
    if (!nextPageToken) break;
  }

  // Busca detalhes (telefone) para cada resultado
  const leads = [];
  for (const place of allResults) {
    let phone: string | null = null;

    // Tenta buscar telefone via Place Details
    try {
      const detailsUrl = new URL(
        "https://maps.googleapis.com/maps/api/place/details/json"
      );
      detailsUrl.searchParams.set("place_id", place.place_id);
      detailsUrl.searchParams.set("fields", "formatted_phone_number");
      detailsUrl.searchParams.set("key", apiKey);

      const detailsRes = await fetch(detailsUrl.toString());
      const detailsJson = await detailsRes.json();
      phone = detailsJson.result?.formatted_phone_number || null;
    } catch {
      // ignora erro de detalhes
    }

    leads.push({
      place_id: place.place_id,
      name: place.name,
      phone,
      address: place.formatted_address,
      city: extractCity(place.formatted_address),
      rating: place.rating || null,
      user_ratings_total: place.user_ratings_total || 0,
      types: place.types || [],
      latitude: place.geometry?.location?.lat,
      longitude: place.geometry?.location?.lng,
      search_term: query,
    });
  }

  // Upsert no Supabase (ignora duplicatas por place_id)
  const { data, error } = await supabase
    .from("leads")
    .upsert(leads, { onConflict: "place_id", ignoreDuplicates: true })
    .select();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    found: allResults.length,
    saved: data?.length || 0,
    leads: data,
  });
}

function extractCity(address: string | undefined): string | null {
  if (!address) return null;
  const parts = address.split(",").map((p) => p.trim());
  // Cidade geralmente é o penúltimo ou antepenúltimo segmento
  return parts.length >= 3 ? parts[parts.length - 3] : parts[0];
}
