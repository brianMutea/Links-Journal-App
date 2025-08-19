import { NextResponse } from "next/server";
import { GOOGLE_SAFE_BROWSING_API_URL } from "@/lib/constants";

export async function POST(request: Request) {
  const { url } = await request.json();

  if (!url) {
    return NextResponse.json({ error: "URL is required" }, { status: 400 });
  }

  const GOOGLE_SAFE_BROWSING_API_KEY = process.env.GOOGLE_SAFE_BROWSING_API_KEY;

  if (!GOOGLE_SAFE_BROWSING_API_KEY) {
    console.error("GOOGLE_SAFE_BROWSING_API_KEY is not set");
    return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
  }

  try {
    const response = await fetch(`${GOOGLE_SAFE_BROWSING_API_URL}?key=${GOOGLE_SAFE_BROWSING_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client: {
          clientId: "link-journal-app", // A client ID that uniquely identifies your client
          clientVersion: "1.0.0", // The version of your client
        },
        threatInfo: {
          threatTypes: [
            "MALWARE",
            "SOCIAL_ENGINEERING",
            "UNWANTED_SOFTWARE",
            "POTENTIALLY_UNWANTED_APPLICATION",
          ],
          platformTypes: ["ANY_PLATFORM"],
          threatEntryTypes: ["URL"],
          threatEntries: [{ url: url }],
        },
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Google Safe Browsing API error:", errorData);
      return NextResponse.json({ error: "Failed to check URL safety with Google Safe Browsing API" }, { status: response.status });
    }

    const data = await response.json();

    if (data && data.matches && data.matches.length > 0) {
      return NextResponse.json({ isUnsafe: true, matches: data.matches });
    } else {
      return NextResponse.json({ isUnsafe: false });
    }
  } catch (error: any) {
    console.error("Error in safe browsing API route:", error);
    return NextResponse.json({ error: "Internal server error during safe browsing check" }, { status: 500 });
  }
}
