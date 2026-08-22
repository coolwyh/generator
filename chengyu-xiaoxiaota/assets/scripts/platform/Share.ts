export interface SharePayload {
  levelId: number;
  title: string;
  query: string;
}

export interface ShareBridge {
  share(payload: SharePayload): Promise<boolean>;
  consumeLaunchLevel(): number | null;
}

export class WebShareBridge implements ShareBridge {
  async share(payload: SharePayload): Promise<boolean> {
    const url = new URL(window.location.href);
    url.searchParams.set('level', String(payload.levelId));
    try {
      if (navigator.share) {
        await navigator.share({ title: payload.title, url: url.toString() });
        return true;
      }
    } catch {
      return false;
    }
    try {
      await navigator.clipboard.writeText(url.toString());
      return true;
    } catch {
      return false;
    }
  }

  consumeLaunchLevel(): number | null {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('level');
    if (!raw) return null;
    const id = Number(raw);
    return Number.isInteger(id) && id >= 1 && id <= 200 ? id : null;
  }
}
