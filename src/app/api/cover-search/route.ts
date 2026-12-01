import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { decrypt } from "@/lib/crypto/encryption";
import { getUserId } from "@/lib/api/auth";
import { groupFor, limitVisible, regionOfEntry, sortByRegionGroup, type EntryRegion, type Region, type RegionGroup } from "@/lib/region/region";
import { resolveRegion } from "@/lib/region/resolve";

export type CoverResult = {
  url: string;
  label: string;
  source: string;
  // Games only: where the entry was released, and how it stands to the region
  // the person collects in.
  region?: EntryRegion;
  regionGroup?: RegionGroup;
};

async function searchDiscogsCover(query: string, apiKey: string): Promise<CoverResult[]> {
  const q = new URLSearchParams({ q: query, type: "release", per_page: "12" });
  const res = await fetch(`https://api.discogs.com/database/search?${q}`, {
    headers: { Authorization: `Discogs token=${apiKey}`, "User-Agent": "RetroMan/1.0" },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) return [];
  const data = await res.json();
  return (data.results ?? [])
    .filter((r: { cover_image?: string }) => r.cover_image?.startsWith("http"))
    .slice(0, 10)
    .map((r: { title: string; cover_image: string; year?: string }) => ({
      url: r.cover_image,
      label: [r.title, r.year].filter(Boolean).join(" — "),
      source: "Discogs",
    }));
}

// Covers of the own and the unknown region; the other regions come on top, folded.
const COVER_HIT_LIMIT = 10;

async function searchTheGamesDbCover(query: string, apiKey: string, ownRegion: Region): Promise<CoverResult[]> {
  const params = new URLSearchParams({ apikey: apiKey, name: query, include: "boxart" });
  const res = await fetch(`https://api.thegamesdb.net/v1/Games/ByGameName?${params}`, {
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) return [];
  const data = await res.json();
  if (data.code !== 200) return [];
  const rawGames = (data.data?.games ?? []) as Array<{
    id: number; game_title: string; release_date?: string;
    // Returned for every entry although the published description omits them.
    region_id?: number; country_id?: number;
  }>;
  // Sort before cutting, so a cover of the own region is not lost at the end.
  const games = sortByRegionGroup(
    rawGames.map((g) => {
      const region = regionOfEntry(g.region_id, g.country_id);
      return { ...g, region, regionGroup: groupFor(region, ownRegion) };
    }),
  );
  const boxartBase: string = data.include?.boxart?.base_url?.large ?? "";
  const boxartData: Record<string, Array<{ type: string; side?: string; filename: string }>> = data.include?.boxart?.data ?? {};
  const results: CoverResult[] = [];
  for (const g of limitVisible(games, COVER_HIT_LIMIT)) {
    const arts = boxartData[String(g.id)] ?? [];
    const front = arts.find((b) => b.type === "boxart" && b.side === "front") ?? arts[0];
    if (front && boxartBase) {
      results.push({
        url: `${boxartBase}${front.filename}`,
        label: [g.game_title, g.release_date ? new Date(g.release_date).getFullYear() : null].filter(Boolean).join(" — "),
        source: "TheGamesDB",
        region: g.region,
        regionGroup: g.regionGroup,
      });
    }
  }
  return results;
}

async function searchTmdbCover(query: string, year: string | undefined, apiKey: string): Promise<CoverResult[]> {
  const q = new URLSearchParams({ query, language: "de-DE" });
  if (year) q.set("year", year);
  const res = await fetch(`https://api.themoviedb.org/3/search/movie?${q}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) return [];
  const data = await res.json();
  return (data.results ?? [])
    .filter((r: { poster_path?: string }) => r.poster_path)
    .slice(0, 10)
    .map((r: { poster_path: string; title: string; release_date?: string }) => ({
      url: `https://image.tmdb.org/t/p/w500${r.poster_path}`,
      label: [r.title, r.release_date?.slice(0, 4)].filter(Boolean).join(" — "),
      source: "TMDB",
    }));
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const title     = searchParams.get("title")?.trim() ?? "";
  const year      = searchParams.get("year") ?? undefined;
  const mediaType = searchParams.get("mediaType") ?? "CUSTOM";
  const collectionId = searchParams.get("collectionId");

  if (!title) return NextResponse.json([]);

  const settings = await prisma.appSettings.findFirst({ where: { id: "singleton" } });

  try {
    if (mediaType === "MUSIC" && settings?.discogsApiKey)
      return NextResponse.json(await searchDiscogsCover(title, decrypt(settings.discogsApiKey)));
    if (mediaType === "GAME" && settings?.theGamesDbKey) {
      // Security-relevant: the region comes from the signed-in person's own
      // settings, looked up by session, never from a value the client sends.
      const userId = await getUserId();
      if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      const region = await resolveRegion(userId, collectionId);
      return NextResponse.json(await searchTheGamesDbCover(title, decrypt(settings.theGamesDbKey), region));
    }
    if (mediaType === "VIDEO" && settings?.tmdbApiKey)
      return NextResponse.json(await searchTmdbCover(title, year, decrypt(settings.tmdbApiKey)));
  } catch {
    // API error
  }

  return NextResponse.json([]);
}
