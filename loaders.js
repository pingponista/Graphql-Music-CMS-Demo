/**
 * loaders.js
 * ──────────
 * Per-request DataLoader factory.
 *
 * SQL is written against the REAL Neon schema:
 *   tracks  → no track_number column  → ORDER BY id ASC
 *   reviews → text body column is "content", not "comment"
 *
 * Each batch function fires exactly ONE query regardless of how many
 * keys were collected during the current request tick, eliminating N+1.
 */

import DataLoader from 'dataloader';
import { query } from './db.js';

// ─── Batch functions ──────────────────────────────────────────────────────────

/**
 * Batch-load all albums for a list of artist IDs.
 * Returns an array parallel to `artistIds`; each element is the sub-array
 * of album rows that belong to that artist.
 *
 * @param {readonly number[]} artistIds
 * @returns {Promise<Array<Array<object>>>}
 */
async function batchAlbumsByArtist(artistIds) {
  const { rows } = await query(
    `SELECT *
       FROM albums
      WHERE artist_id = ANY($1::int[])
      ORDER BY release_year ASC, id ASC`,
    [artistIds]
  );

  return artistIds.map((id) =>
    rows.filter((album) => album.artist_id === id)
  );
}

/**
 * Batch-load all tracks for a list of album IDs.
 * Ordered by `id` ASC because the real schema has no track_number column.
 *
 * @param {readonly number[]} albumIds
 * @returns {Promise<Array<Array<object>>>}
 */
async function batchTracksByAlbum(albumIds) {
  const { rows } = await query(
    `SELECT *
       FROM tracks
      WHERE album_id = ANY($1::int[])
      ORDER BY id ASC`,
    [albumIds]
  );

  return albumIds.map((id) =>
    rows.filter((track) => track.album_id === id)
  );
}

/**
 * Batch-load all reviews for a list of album IDs.
 * The text body column in the real schema is "content".
 *
 * @param {readonly number[]} albumIds
 * @returns {Promise<Array<Array<object>>>}
 */
async function batchReviewsByAlbum(albumIds) {
  const { rows } = await query(
    `SELECT *
       FROM reviews
      WHERE album_id = ANY($1::int[])
      ORDER BY created_at DESC`,
    [albumIds]
  );

  return albumIds.map((id) =>
    rows.filter((review) => review.album_id === id)
  );
}

/**
 * Batch-load user rows by primary key.
 * Results are returned in the exact key order DataLoader requires.
 *
 * @param {readonly number[]} userIds
 * @returns {Promise<Array<object|null>>}
 */
async function batchUsersById(userIds) {
  const { rows } = await query(
    `SELECT *
       FROM users
      WHERE id = ANY($1::int[])`,
    [userIds]
  );

  const userMap = new Map(rows.map((u) => [u.id, u]));
  return userIds.map((id) => userMap.get(id) ?? null);
}

/**
 * Batch-load artist rows by primary key.
 * Used by Album.artist and Track.album → album.artist to avoid N+1
 * when browsing a list of albums.
 *
 * @param {readonly number[]} artistIds
 * @returns {Promise<Array<object|null>>}
 */
async function batchArtistsById(artistIds) {
  const { rows } = await query(
    `SELECT *
       FROM artists
      WHERE id = ANY($1::int[])`,
    [artistIds]
  );

  const artistMap = new Map(rows.map((a) => [a.id, a]));
  return artistIds.map((id) => artistMap.get(id) ?? null);
}

/**
 * Batch-load album rows by primary key.
 * Used by Track.album and Review.album.
 *
 * @param {readonly number[]} albumIds
 * @returns {Promise<Array<object|null>>}
 */
async function batchAlbumsById(albumIds) {
  const { rows } = await query(
    `SELECT *
       FROM albums
      WHERE id = ANY($1::int[])`,
    [albumIds]
  );

  const albumMap = new Map(rows.map((a) => [a.id, a]));
  return albumIds.map((id) => albumMap.get(id) ?? null);
}

// ─── Factory ──────────────────────────────────────────────────────────────────

/**
 * Create a fresh set of DataLoaders scoped to a single HTTP request.
 * Apollo Server calls this context factory on every request, so each request
 * gets isolated caches with no cross-request leakage.
 *
 * @returns {{
 *   albumsByArtistLoader: DataLoader,
 *   tracksByAlbumLoader:  DataLoader,
 *   reviewsByAlbumLoader: DataLoader,
 *   userByIdLoader:       DataLoader,
 *   artistByIdLoader:     DataLoader,
 *   albumByIdLoader:      DataLoader,
 * }}
 */
export function createLoaders() {
  return {
    albumsByArtistLoader: new DataLoader(batchAlbumsByArtist),
    tracksByAlbumLoader:  new DataLoader(batchTracksByAlbum),
    reviewsByAlbumLoader: new DataLoader(batchReviewsByAlbum),
    userByIdLoader:       new DataLoader(batchUsersById),
    artistByIdLoader:     new DataLoader(batchArtistsById),
    albumByIdLoader:      new DataLoader(batchAlbumsById),
  };
}
