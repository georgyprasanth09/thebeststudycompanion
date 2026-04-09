import { del, get, set } from "idb-keyval";

const PREFIX = "sound-data:";

export const saveSoundDataUrl = (id: string, url: string) => set(`${PREFIX}${id}`, url);

export const getSoundDataUrl = (id: string): Promise<string | null> =>
  get<string>(`${PREFIX}${id}`).then((value) => value ?? null);

export const deleteSoundDataUrl = (id: string) => del(`${PREFIX}${id}`);
