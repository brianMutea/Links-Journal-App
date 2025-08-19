import { NextResponse } from "next/server";
import ogs from "open-graph-scraper";

export async function POST(request: Request) {
  const { url } = await request.json();

  if (!url) {
    return NextResponse.json({ error: "URL is required" }, { status: 400 });
  }

  try {
    const { result } = await ogs({ url });

    if (result.success) {
      const metadata = {
        title: result.ogTitle || result.dcTitle || null,
        description: result.ogDescription || result.dcDescription || null,
        image: result.ogImage?.length ? result.ogImage[0].url : null,
        url: result.ogUrl || url,
        domain: new URL(result.ogUrl || url).hostname.replace("www.", ""),
      };
      return NextResponse.json(metadata);
    } else {
      // Fallback if ogs fails but URL is valid
      const parsedUrl = new URL(url);
      const fallbackMetadata = {
        title: parsedUrl.hostname,
        description: null,
        image: null,
        url: url,
        domain: parsedUrl.hostname.replace("www.", ""),
      };
      return NextResponse.json(fallbackMetadata);
    }
  } catch (error: any) {
    console.error("Error fetching metadata:", error);
    // Attempt a fallback for basic URL info even if ogs completely fails
    try {
      const parsedUrl = new URL(url);
      const fallbackMetadata = {
        title: parsedUrl.hostname,
        description: null,
        image: null,
        url: url,
        domain: parsedUrl.hostname.replace("www.", ""),
      };
      return NextResponse.json(fallbackMetadata);
    } catch (parseError) {
      return NextResponse.json({ error: "Failed to fetch or parse URL metadata" }, { status: 500 });
    }
  }
}