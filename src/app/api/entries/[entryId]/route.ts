import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request, { params }: { params: { entryId: string } }) {
  const supabase = await createClient();
  const { entryId } = params;
  const { action } = await request.json(); // 'like', 'save', 'report'

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let responseData;
  let error;

  switch (action) {
    case "like":
      ({ data: responseData, error } = await supabase.from("likes").insert({ entry_id: entryId, user_id: user.id }));
      break;
    case "unlike":
      ({ data: responseData, error } = await supabase.from("likes").delete().eq("entry_id", entryId).eq("user_id", user.id));
      break;
    case "save":
      ({ data: responseData, error } = await supabase.from("saves").insert({ entry_id: entryId, user_id: user.id }));
      break;
    case "unsave":
      ({ data: responseData, error } = await supabase.from("saves").delete().eq("entry_id", entryId).eq("user_id", user.id));
      break;
    case "report":
      const { reason } = await request.json();
      if (!reason) {
        return NextResponse.json({ error: "Reason is required for reporting" }, { status: 400 });
      }
      ({ data: responseData, error } = await supabase.from("reports").insert({ target_id: entryId, target_type: "entry", user_id: user.id, reason }));
      break;
    default:
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  if (error) {
    console.error(`Error performing ${action} on entry ${entryId}:`, error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, data: responseData });
}