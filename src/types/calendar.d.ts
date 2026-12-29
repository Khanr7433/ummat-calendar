export type CalendarMedia = {
  uri: string;
};

export type CalendarMonthEntry = {
  id: number;
  monthName: string;
  frontImage?: CalendarMedia;
  backImage?: CalendarMedia;
  frontPdf?: CalendarMedia;
  backPdf?: CalendarMedia;
};

export type CalendarManifest = {
  schemaVersion: 1;
  updatedAt?: unknown;
  years: Record<string, CalendarMonthEntry[]>;
};

export type CalendarResolutionStatus =
  | "current"
  | "previous-year"
  | "unavailable";

export type CalendarResolution = {
  manifest: CalendarManifest;
  availableYears: string[];
  selectedYear: string | null;
  status: CalendarResolutionStatus;
  months: CalendarMonthEntry[];
};
