// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface KewkErfassung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    anmerkungen?: string;
    titel?: string;
    beschreibung?: string;
    datum?: string; // Format: YYYY-MM-DD oder ISO String
    kategorie?: LookupValue;
  };
}

export const APP_IDS = {
  KEWK_ERFASSUNG: '69b55671474527bcf9492881',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  kewk_erfassung: {
    kategorie: [{ key: "wichtig", label: "Wichtig" }, { key: "sonstiges", label: "Sonstiges" }, { key: "allgemein", label: "Allgemein" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'kewk_erfassung': {
    'anmerkungen': 'string/textarea',
    'titel': 'string/text',
    'beschreibung': 'string/textarea',
    'datum': 'date/date',
    'kategorie': 'lookup/select',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateKewkErfassung = StripLookup<KewkErfassung['fields']>;