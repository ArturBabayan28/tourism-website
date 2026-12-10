export type PlaceSummary = {
  id: string;
  name: string;
  kinds: string[];
  longitude: number;
  latitude: number;
};

export type PlaceDetail = PlaceSummary & {
  description: string | null;
  imageUrl: string | null;
  wikipediaUrl: string | null;
};
