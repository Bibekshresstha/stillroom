/**
 * Display names for the catalog's collections. mock.shop titles are long
 * ("The Communal Hearth"); the storefront speaks in rooms. Unknown handles
 * (a real store) fall back to the collection title.
 */
export const ROOM_NAMES: Record<string, string> = {
  "the-communal-hearth": "Dining",
  "quiet-living-spaces": "Living",
  "restful-sanctuaries": "Bedroom",
  "refined-work-environments": "Workspace",
};

/** Navigation order. Collections not listed here follow, in API order. */
export const ROOM_ORDER = Object.keys(ROOM_NAMES);

export const ALL_HANDLE = "all";

export function roomName(handle: string, fallbackTitle: string): string {
  return ROOM_NAMES[handle] ?? fallbackTitle;
}

export function sortRooms<T extends { handle: string }>(collections: T[]): T[] {
  const rank = (handle: string) => {
    const index = ROOM_ORDER.indexOf(handle);
    return index === -1 ? ROOM_ORDER.length : index;
  };
  return [...collections].sort((a, b) => rank(a.handle) - rank(b.handle));
}
