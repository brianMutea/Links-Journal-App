import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: journals, error } = await supabase
    .from("journals")
    .select("*")
    .eq("user_id", user.id);

  if (error) {
    console.error("Error fetching journals:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(journals);
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { title, description, category, cover_url } = await request.json();

  const { data, error } = await supabase
    .from("journals")
    .insert({
      user_id: user.id,
      title,
      description,
      category,
      cover_url,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating journal:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
