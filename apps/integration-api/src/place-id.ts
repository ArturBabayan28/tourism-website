const PLACE_ID = /^[A-Za-z0-9]{1,32}$/;

export function isPlaceId(value: string): boolean {
  return PLACE_ID.test(value);
}
