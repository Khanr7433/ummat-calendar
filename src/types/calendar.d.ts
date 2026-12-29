export type CalendarMedia = {
  uri: string;
};

export type CalendarJsonValue =
  | string
  | number
  | boolean
  | null
  | CalendarJsonValue[]
  | { [key: string]: CalendarJsonValue };

export type CalendarMonthEntry = {
  id: number;
  monthName: string;
  frontImage?: CalendarJsonValue;
  backImage?: CalendarJsonValue;
  frontPdf?: CalendarJsonValue;
  backPdf?: CalendarJsonValue;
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
