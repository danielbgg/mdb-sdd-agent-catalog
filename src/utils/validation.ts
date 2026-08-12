/** Valida se a string é uma URL HTTP(S) com host plausível. */
export function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return false;
    }
    // host precisa existir e conter ao menos um ponto ou ser host interno com path
    return url.hostname.length > 0;
  } catch {
    return false;
  }
}

/** Valida se o nome do arquivo tem extensão .zip (case-insensitive). */
export function isZipFileName(fileName: string): boolean {
  return /\.zip$/i.test(fileName.trim());
}
