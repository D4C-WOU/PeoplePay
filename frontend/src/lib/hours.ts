export const weekdays = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];
export function duration(start: string, end: string, pause: number) {
  const minutes = (s: string) =>
    Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  return Math.round(((minutes(end) - minutes(start) - pause) * 100) / 60) / 100;
}
export const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
export const time = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleTimeString("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
