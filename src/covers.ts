const MAX_CACHED = 20;

const cache = new Map<string, Promise<string>>();

/**
 * Downloads album art as a data URL, remembering the most recent ones. A large
 * cover suits a whole key, a small one a thumbnail.
 */
export function loadCover(
    url: string,
    size: 'small' | 'large',
): Promise<string> {
    const key = `${size}:${url}`;
    let cover = cache.get(key);
    if (!cover) {
        cover = size === 'large' ? downloadLarge(url) : fetchImage(url);
        cache.set(key, cover);
        // A failed download should be tried again next time.
        cover.catch(() => cache.delete(key));
        if (cache.size > MAX_CACHED) {
            cache.delete(cache.keys().next().value!);
        }
    }
    return cover;
}

async function downloadLarge(url: string): Promise<string> {
    // Sonora reports Spotify's 64px thumbnail, which is blurry on a key. The
    // same image is served at 300px under a different size code.
    const larger = url.replace('/ab67616d00004851', '/ab67616d00001e02');
    if (larger !== url) {
        try {
            return await fetchImage(larger);
        } catch {
            // Fall back to the thumbnail.
        }
    }
    return fetchImage(url);
}

async function fetchImage(url: string): Promise<string> {
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`Cover returned ${response.status}`);
    const type = response.headers.get('content-type') ?? 'image/jpeg';
    const data = Buffer.from(await response.arrayBuffer());
    return `data:${type};base64,${data.toString('base64')}`;
}
