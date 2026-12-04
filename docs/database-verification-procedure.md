# Non-Destructive Database Verification Procedure

**Document Status:** Operational Runbook  
**Target Environment:** Isolated Test / Staging / Authorized Read-Only PostgreSQL  
**Primary Objective:** Verify stored source IDs, document metadata, chunk distributions, and page counts in PostgreSQL without modifying or mutating any database records.

---

## 1. Safety Directives & Execution Constraints

1. **Explicit Authorization Required:** Never connect to or execute queries against the configured production database (`DATABASE_URL`) without explicit authorization and an established maintenance or inspection window.
2. **Strictly Read-Only Session:** All queries MUST run inside a read-only transaction:
   ```sql
   BEGIN TRANSACTION READ ONLY;
   -- verification queries here
   COMMIT;
   ```
3. **No Mutations:** Under no circumstances should `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `DROP`, or `ALTER` statements be executed.
4. **Connection Timeout:** Always set a statement timeout (e.g., `SET statement_timeout = '15s';`) to prevent connection pool exhaustion or query lockups.

---

## 2. Verification Checklist & SQL Procedures

### 2.1 Verify Canonical Source Records in `mahabharata_sources`

Verify that the canonical Ramesh Menon source record is present and uniquely registered with the expected `source_type` (`pdf_volume`):

```sql
SELECT 
  id,
  title,
  volume_parva,
  source_type,
  created_at
FROM mahabharata_sources
ORDER BY created_at ASC;
```

**Acceptance Criteria:**
- The canonical record has `title = 'The Complete Mahabharata Volume 1-12 (Translation by Ramesh Menon)'` and `source_type = 'pdf_volume'`.
- If an alternate edition record (such as Debroy) exists, it must have `source_type = 'debroy_10_vol'` and a distinct `id`.

---

### 2.2 Verify Ingestion Checkpoints in `ingestion_checkpoints`

Inspect the recorded progress and status of corpus ingestion runs:

```sql
SELECT 
  source_id,
  source_type,
  current_page,
  total_pages,
  parent_chunks_count,
  child_chunks_count,
  status,
  error_message,
  updated_at
FROM ingestion_checkpoints
ORDER BY updated_at DESC;
```

**Acceptance Criteria:**
- For Menon full corpus, `total_pages` should reflect `6808`.
- If completed, `status = 'completed'` and `error_message IS NULL`.

---

### 2.3 Verify Parent Chunk Counts & Page Boundaries in `mahabharata_chunks`

Check total chunk counts, distinct page coverage, and parva distribution:

```sql
-- Count total chunks and distinct pages per source and source_type
SELECT 
  s.title AS source_title,
  c.source_type,
  COUNT(c.id) AS total_parent_chunks,
  COUNT(DISTINCT (regexp_match(c.section, 'Page\s+(\d+)'))[1]::int) AS distinct_pages_indexed,
  MIN((regexp_match(c.section, 'Page\s+(\d+)'))[1]::int) AS min_page,
  MAX((regexp_match(c.section, 'Page\s+(\d+)'))[1]::int) AS max_page
FROM mahabharata_chunks c
JOIN mahabharata_sources s ON s.id = c.source_id
GROUP BY s.title, c.source_type;
```

```sql
-- Verify Parva distribution for canonical Menon corpus
SELECT 
  c.parva,
  COUNT(c.id) AS chunks_in_parva,
  MIN((regexp_match(c.section, 'Page\s+(\d+)'))[1]::int) AS start_page,
  MAX((regexp_match(c.section, 'Page\s+(\d+)'))[1]::int) AS end_page
FROM mahabharata_chunks c
JOIN mahabharata_sources s ON s.id = c.source_id
WHERE s.source_type = 'pdf_volume'
GROUP BY c.parva
ORDER BY MIN((regexp_match(c.section, 'Page\s+(\d+)'))[1]::int) ASC;
```

**Acceptance Criteria:**
- Canonical `pdf_volume` records span from page 1 up to page 6,808.
- Parvas follow canonical sequence (Adi Parva through Svargarohanika Parva).
- Bhagavad Gita section in Bhishma Parva is located within pages 2,625–2,710.

---

### 2.4 Verify Semantic Child Chunks & Vector Dimensions in `mahabharata_child_chunks`

Verify that retrieval child chunks exist, link properly to parent chunks, and contain 768-dimensional BGE embeddings:

```sql
-- Child chunk summary and parent foreign key integrity
SELECT 
  s.title AS source_title,
  cc.source_type,
  COUNT(cc.id) AS total_child_chunks,
  COUNT(DISTINCT cc.parent_chunk_id) AS distinct_parents_referenced,
  COUNT(DISTINCT cc.page_number) AS distinct_child_pages
FROM mahabharata_child_chunks cc
JOIN mahabharata_sources s ON s.id = cc.source_id
GROUP BY s.title, cc.source_type;
```

```sql
-- Check for orphan child chunks (broken parent chunk link)
SELECT COUNT(cc.id) AS orphan_child_chunks
FROM mahabharata_child_chunks cc
LEFT JOIN mahabharata_chunks c ON c.id = cc.parent_chunk_id
WHERE c.id IS NULL;
```

```sql
-- Verify embedding vector dimensions (768 for BGE-base-en-v1.5)
SELECT 
  cc.source_type,
  vector_dims(cc.embedding) AS embedding_dimension,
  COUNT(cc.id) AS chunk_count
FROM mahabharata_child_chunks cc
WHERE cc.embedding IS NOT NULL
GROUP BY cc.source_type, vector_dims(cc.embedding);
```

**Acceptance Criteria:**
- `orphan_child_chunks = 0`.
- All embeddings have `embedding_dimension = 768`.

---

### 2.5 Cross-Edition Partitioning & Anti-Contamination Verification

Verify that no records belonging to an alternate edition (e.g. Debroy) are tagged with the Menon canonical source ID, and vice-versa:

```sql
-- Check for source_type / source_id mismatches
SELECT 
  s.id AS source_id,
  s.title,
  s.source_type AS expected_source_type,
  c.source_type AS actual_chunk_source_type,
  COUNT(c.id) AS mismatch_count
FROM mahabharata_chunks c
JOIN mahabharata_sources s ON s.id = c.source_id
WHERE s.source_type != c.source_type
GROUP BY s.id, s.title, s.source_type, c.source_type;
```

**Acceptance Criteria:**
- `mismatch_count = 0` for all sources.

---

## 3. Exit & Reporting

Record the output of all checks in an audit log and terminate the session cleanly:

```sql
COMMIT;
```

Document the date, database host (without credentials), corpus counts, and whether the stored corpus aligns with the canonical Ramesh Menon 12-volume specification.
