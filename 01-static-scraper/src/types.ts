export interface Book {
  readonly title: string;
  readonly priceGbp: number;
  readonly rating: number;
  readonly url: string;
}

export interface ParsedPage {
  readonly books: readonly Book[];
  readonly nextPageUrl: string | null;
}
