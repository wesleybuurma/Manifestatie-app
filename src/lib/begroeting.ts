export function begroeting(d: Date = new Date()): string {
  const u = d.getHours();
  if (u >= 6 && u < 12) return 'Goedemorgen';
  if (u >= 12 && u < 18) return 'Goedemiddag';
  return 'Goedenavond';
}
