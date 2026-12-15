/**
 * Delen via het iOS-deelmenu. Lukt dat niet (bijv. desktop zonder Web Share), dan kopiëren.
 * Geeft terug wat er gebeurde, zodat het scherm een passende melding kan tonen.
 */
export async function deel(tekst: string): Promise<'gedeeld' | 'gekopieerd' | 'geannuleerd' | 'mislukt'> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text: tekst });
      return 'gedeeld';
    } catch (f) {
      if ((f as { name?: string })?.name === 'AbortError') return 'geannuleerd';
      // Andere fout (bijv. NotAllowedError): val terug op kopiëren.
    }
  }
  try {
    await navigator.clipboard.writeText(tekst);
    return 'gekopieerd';
  } catch {
    return 'mislukt';
  }
}

export function meldingVoorDelen(r: Awaited<ReturnType<typeof deel>>): string | null {
  if (r === 'gekopieerd') return 'Gekopieerd. Plak het in een bericht.';
  if (r === 'mislukt') return 'Delen lukte niet op dit toestel.';
  return null;
}
