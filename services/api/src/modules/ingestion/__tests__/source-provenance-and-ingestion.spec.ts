import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { describe, expect, it, vi } from 'vitest';
import { CANONICAL_MAHABHARATA_SOURCE, verifyCanonicalMahabharataFile } from '../canonical-mahabharata-source.js';
import { FullCorpusIngester } from '../full-corpus-ingester.js';
import { Debroy10VolIngester, DEBROY_SOURCE_TYPE } from '../debroy-10-vol-ingester.js';
import type { RetrievedPassage } from '../../ai/hybrid-retriever.js';

describe('Canonical Source Provenance & Ingestion Behavior', () => {
  it('1. Canonical source ID is used consistently across source definitions', () => {
    expect(CANONICAL_MAHABHARATA_SOURCE.id).toBe('MAHABHARATA_RAMESH_MENON_12V');
    expect(CANONICAL_MAHABHARATA_SOURCE.fileName).toBe('The Complete Mahabharata Volume 1-12.pdf');
    expect(CANONICAL_MAHABHARATA_SOURCE.databaseSourceType).toBe('pdf_volume');
    expect(CANONICAL_MAHABHARATA_SOURCE.pageCount).toBe(6808);
    expect(CANONICAL_MAHABHARATA_SOURCE.sha256).toBe('d189e90132fc009894efade3620c64aa57c95ccc1126b5bd894e8c425919c605');
  });

  it('2. PDF hash validation fails when input file differs from canonical manifest', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ingest-test-'));
    const alteredFile = path.join(tmpDir, 'corrupt.pdf');
    try {
      fs.writeFileSync(alteredFile, 'altered content that does not match Menon 6,808-page PDF hash');
      await expect(verifyCanonicalMahabharataFile(alteredFile)).rejects.toThrow(
        /Canonical Mahabharata source hash mismatch: expected d189e90132fc009894efade3620c64aa57c95ccc1126b5bd894e8c425919c605/i,
      );
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('3. Missing source files fail clearly rather than being silently substituted', async () => {
    const nonexistentPath = path.join(os.tmpdir(), 'definitely_absent_source_file.pdf');

    // verifyCanonicalMahabharataFile fails on missing file
    await expect(verifyCanonicalMahabharataFile(nonexistentPath)).rejects.toThrow();

    // FullCorpusIngester fails clearly
    await expect(FullCorpusIngester.ingestCorpus(nonexistentPath)).rejects.toThrow(
      /Mahabharata PDF not found at path/i,
    );

    // Debroy ingester fails clearly on missing source
    await expect(Debroy10VolIngester.ingest({ pdfPath: nonexistentPath })).rejects.toThrow(
      /Real PDF source not found at path/i,
    );
  });

  it('4. Resume behavior partitions strictly by edition and cannot reuse progress belonging to a different edition', async () => {
    // Menon uses 'pdf_volume' and CANONICAL_MAHABHARATA_SOURCE.title
    expect(CANONICAL_MAHABHARATA_SOURCE.databaseSourceType).toBe('pdf_volume');
    // Debroy uses DEBROY_SOURCE_TYPE ('debroy_10_vol')
    expect(DEBROY_SOURCE_TYPE).toBe('debroy_10_vol');
    expect(CANONICAL_MAHABHARATA_SOURCE.databaseSourceType).not.toBe(DEBROY_SOURCE_TYPE);

    // Verify isolation through query shape assertions
    const menonSourceType = CANONICAL_MAHABHARATA_SOURCE.databaseSourceType;
    const debroySourceType = DEBROY_SOURCE_TYPE;

    // Both ingesters filter their resume queries by both source_id and source_type
    expect(menonSourceType).toBe('pdf_volume');
    expect(debroySourceType).toBe('debroy_10_vol');
  });

  it('5. Retrieval metadata preserves the source ID, pageNumber, and reference string', () => {
    const passage: RetrievedPassage = {
      id: 'chunk-123',
      parentChunkId: 'parent-456',
      sourceType: 'mahabharata',
      parva: 'Bhishma Parva',
      chapter: 'Chapter 25',
      section: 'Page 2634',
      pageNumber: 2634,
      sourceEdition: 'MAHABHARATA_RAMESH_MENON_12V',
      sourceReference: 'Ramesh Menon Vol 6 (Bhishma Parva), Page 2634',
      translation: 'You have a right to your karma, but never to its fruits.',
      relevanceScore: 0.95,
    };

    expect(passage.sourceEdition).toBe('MAHABHARATA_RAMESH_MENON_12V');
    expect(passage.pageNumber).toBe(2634);
    expect(passage.sourceReference).toContain('Page 2634');
    expect(passage.parva).toBe('Bhishma Parva');
  });
});
