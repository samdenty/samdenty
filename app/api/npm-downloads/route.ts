async function downloads(period: 'last-week' | 'last-month') {
  const response = await fetch(`https://api.npmjs.org/downloads/point/${period}/use-stick-to-bottom`, {
    next: { revalidate: 21600 },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error('npm stats unavailable');
  const data = await response.json();
  if (!Number.isSafeInteger(data.downloads)) throw new Error('Invalid npm response');
  return data.downloads as number;
}

export async function GET() {
  try {
    const [week, month] = await Promise.all([downloads('last-week'), downloads('last-month')]);
    return Response.json({ week, month }, {
      headers: { 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=21600' },
    });
  } catch {
    return Response.json({ error: 'Download statistics unavailable' }, { status: 503 });
  }
}
