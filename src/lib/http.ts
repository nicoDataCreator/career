export class NonJsonResponseError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'NonJsonResponseError';
    this.status = status;
  }
}

export async function readApiJson<T>(
  res: Response,
  fallbackError: string
): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new NonJsonResponseError(
      `El servidor devolvió HTML en lugar de JSON (HTTP ${res.status}). Verifica que las rutas /api estén desplegadas en Vercel y que vercel.json excluya /api/ del rewrite.`,
      res.status
    );
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!data) {
    throw new Error(fallbackError);
  }
  return data;
}
