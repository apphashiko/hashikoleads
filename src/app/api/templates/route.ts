import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

// GET /api/templates — lista templates
export async function GET() {
  const { data, error } = await supabase
    .from("templates")
    .select("*")
    .order("label");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data);
}

// POST /api/templates — cria template
export async function POST(req: NextRequest) {
  const body = await req.json();

  const { data, error } = await supabase
    .from("templates")
    .insert(body)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data, { status: 201 });
}
