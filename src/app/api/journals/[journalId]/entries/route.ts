import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request, { params }: { params: { journalId: string } }) {
  const supabase = await createClient();
  const { journalId } = params;

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: entries, error } = await supabase
    .from("entries")
    .select(`
      *,
      canonical_link(*)
    `)
    .eq("journal_id", journalId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching journal entries:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(entries);
}

export async function POST(request: Request, { params }: { params: { journalId: string } }) {
  const supabase = await createClient();
  const { journalId } = params;
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { url_submitted, curator_note, tags } = await request.json();

  // Verify that the user owns the journal
  const { data: journal, error: journalError } = await supabase
    .from("journals")
    .select("user_id")
    .eq("id", journalId)
    .single();

  if (journalError || !journal || journal.user_id !== user.id) {
    return NextResponse.json({ error: "Journal not found or not owned by user" }, { status: 403 });
  }

  // Insert the entry. The canonical_link_id will be handled by a Supabase function/trigger.
  const { data: newEntry, error } = await supabase
    .from("entries")
    .insert({
      journal_id: journalId,
      url_submitted,
      curator_note,
      tags,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating entry:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(newEntry, { status: 201 });
}