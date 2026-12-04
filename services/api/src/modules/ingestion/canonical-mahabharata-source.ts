import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';

export const CANONICAL_MAHABHARATA_SOURCE = {
  id: 'MAHABHARATA_RAMESH_MENON_12V',
  title: 'The Complete Mahabharata Volume 1-12 (Translation by Ramesh Menon)',
  fileName: 'The Complete Mahabharata Volume 1-12.pdf',
  sha256: 'd189e90132fc009894efade3620c64aa57c95ccc1126b5bd894e8c425919c605',
  pageCount: 6808,
  databaseSourceType: 'pdf_volume',
} as const;

/** Verifies the configured canonical file before an ingestion command writes source data. */
export async function verifyCanonicalMahabharataFile(filePath: string): Promise<string> {
  const hash = createHash('sha256');
  await new Promise<void>((resolve, reject) => {
    const stream = createReadStream(filePath);
    stream.on('data', chunk => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', resolve);
  });
  const actualSha256 = hash.digest('hex');
  if (actualSha256 !== CANONICAL_MAHABHARATA_SOURCE.sha256) {
    throw new Error(`Canonical Mahabharata source hash mismatch: expected ${CANONICAL_MAHABHARATA_SOURCE.sha256}, found ${actualSha256}.`);
  }
  return actualSha256;
}
