interface UserChoices {
    videoType: string;
    styleMood: string;
    photoPlacement: string;
    prompt: string;
}

type AspectRatio = '16:9' | '9:16';

export async function generateLocalThumbnail(
    image: string,
    userChoices: UserChoices,
    aspectRatio: AspectRatio
): Promise<string> {
    let response: Response;
    try {
        response = await fetch('/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image, userChoices, aspectRatio })
        });
    } catch {
        throw new Error('Local model server is unavailable. Run the setup script, then restart npm run dev.');
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.error ?? `Local generation failed with status ${response.status}`);
    }
    if (typeof data.image !== 'string' || !data.image.startsWith('data:image/')) {
        throw new Error('Local model returned an invalid image');
    }
    return data.image;
}
