import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

// POST /api/dispatch — dispara mensagens via EvolutionAPI
export async function POST(req: NextRequest) {
  const { leadIds, templateId, method } = await req.json();

  if (!leadIds?.length || !templateId) {
    return NextResponse.json(
      { error: "leadIds e templateId são obrigatórios" },
      { status: 400 }
    );
  }

  // Busca template
  const { data: template, error: tErr } = await supabase
    .from("templates")
    .select("*")
    .eq("id", templateId)
    .single();

  if (tErr || !template) {
    return NextResponse.json({ error: "Template não encontrado" }, { status: 404 });
  }

  // Busca leads selecionados
  const { data: leads, error: lErr } = await supabase
    .from("leads")
    .select("*")
    .in("id", leadIds)
    .not("phone", "is", null);

  if (lErr) {
    return NextResponse.json({ error: lErr.message }, { status: 500 });
  }

  if (!leads?.length) {
    return NextResponse.json({ error: "Nenhum lead com telefone" }, { status: 400 });
  }

  // Se método é "wame", retorna links wa.me
  if (method === "wame") {
    const links = leads.map((lead) => {
      const phone = lead.phone?.replace(/\D/g, "");
      const text = encodeURIComponent(
        template.message.replace("{nome}", lead.name)
      );
      return {
        leadId: lead.id,
        name: lead.name,
        phone: lead.phone,
        link: `https://wa.me/55${phone}?text=${text}`,
      };
    });
    return NextResponse.json({ method: "wame", links });
  }

  // Método EvolutionAPI
  const evolutionUrl = process.env.EVOLUTION_API_URL;
  const evolutionKey = process.env.EVOLUTION_API_KEY;
  const instance = process.env.EVOLUTION_INSTANCE;

  if (!evolutionUrl || !evolutionKey || !instance) {
    return NextResponse.json(
      { error: "EvolutionAPI não configurada" },
      { status: 500 }
    );
  }

  const results = [];

  for (const lead of leads) {
    const phone = lead.phone?.replace(/\D/g, "");
    const message = template.message.replace("{nome}", lead.name);

    try {
      // Envia imagem primeiro se tiver
      if (template.image_url) {
        await fetch(`${evolutionUrl}/message/sendMedia/${instance}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: evolutionKey,
          },
          body: JSON.stringify({
            number: `55${phone}`,
            mediatype: "image",
            media: template.image_url,
            caption: message,
          }),
        });
      } else {
        await fetch(`${evolutionUrl}/message/sendText/${instance}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: evolutionKey,
          },
          body: JSON.stringify({
            number: `55${phone}`,
            text: message,
          }),
        });
      }

      // Registra disparo
      await supabase.from("dispatches").insert({
        lead_id: lead.id,
        template_id: template.id,
        phone: lead.phone,
        message_sent: message,
        image_url: template.image_url,
        status: "sent",
        sent_at: new Date().toISOString(),
      });

      // Atualiza status do lead
      await supabase
        .from("leads")
        .update({ status: "sent" })
        .eq("id", lead.id);

      results.push({ leadId: lead.id, status: "sent" });

      // Delay entre envios (60s)
      await new Promise((r) => setTimeout(r, 60000));
    } catch (err) {
      results.push({
        leadId: lead.id,
        status: "failed",
        error: err instanceof Error ? err.message : "unknown",
      });
    }
  }

  return NextResponse.json({ results });
}
