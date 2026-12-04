import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { FullCorpusIngester } from './full-corpus-ingester.js';
import { CANONICAL_MAHABHARATA_SOURCE, verifyCanonicalMahabharataFile } from './canonical-mahabharata-source.js';
import { pool } from '../../db/index.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  // Canonical full-corpus path, aligned with docs/architecture/source-of-truth.md.
  const pdfPath = path.resolve(__dirname, '../../../../../', CANONICAL_MAHABHARATA_SOURCE.fileName);
  console.log('====================================================');
  console.log(`STARTING CANONICAL RAMESH MENON CORPUS INGESTION (${CANONICAL_MAHABHARATA_SOURCE.pageCount.toLocaleString()} PAGES)`);
  console.log('====================================================');

  try {
    const verifiedSha256 = await verifyCanonicalMahabharataFile(pdfPath);
    console.log(`Verified canonical source SHA-256: ${verifiedSha256}`);
    const result = await FullCorpusIngester.ingestCorpus(pdfPath);
    console.log('====================================================');
    console.log('STAGE 1 COMPLETE: PARENT PAGES INGESTED!');
    console.log(`Duration: ${(result.durationMs / 1000).toFixed(1)}s`);
    console.log(`Total Pages: ${result.totalPages}`);
    console.log(`Non-empty Chunks: ${result.ingestedChunks}`);
    console.log('====================================================');

    console.log('STARTING STAGE 2: SEMANTIC CHILD CHUNK INGESTION & RETRIEVAL INDEXING...');
    const { ChildChunkIngester } = await import('./child-chunk-ingester.js');
    const childResult = await ChildChunkIngester.ingestAllChildChunks();
    console.log('====================================================');
    console.log('STAGE 2 COMPLETE: ALL CHILD RETRIEVAL CHUNKS INDEXED!');
    console.log(`Duration: ${(childResult.durationMs / 1000).toFixed(1)}s`);
    console.log(`Total Child Chunks: ${childResult.totalChildChunks}`);
    console.log('====================================================');
    console.log('FULL 6,808-PAGE MAHABHARATA CORPUS INGESTION 100% COMPLETE!');
  } catch (err: any) {
    console.error('CRITICAL INGESTION ERROR:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
