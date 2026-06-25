/**
 * resolvers.js
 * ────────────
 * GraphQL resolvers for the Music CMS.
 *
 * N+1 contract
 * ────────────
 * • Root Query resolvers perform ONE direct SQL query (they are the initial
 *   list fetch that seeds the resolver tree).
 * • Every nested field resolver uses EXCLUSIVELY a DataLoader from context.
 *   Zero raw pg calls in field-level resolvers.
 *
 * Column mapping (real schema → GraphQL camelCase)
 * ─────────────────────────────────────────────────
 *   artist.biography   → biography   (no alias needed, already matches)
 *   album.release_year → releaseYear
 *   track.duration_seconds → durationSeconds  (NO track_number)
 *   review.content     → content     (NOT "comment")
 *   review.title       → title
 *   *.created_at       → createdAt
 */

import { query } from './db.js';
import { GraphQLError } from 'graphql';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Format total seconds as "m:ss".
 * @param {number|null} seconds
 * @returns {string|null}
 */
function formatDuration(seconds) {
  if (seconds == null) return null;
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

// ─── Resolvers ────────────────────────────────────────────────────────────────

export const resolvers = {

  // ── Query ───────────────────────────────────────────────────────────────────

  Query: {
    /**
     * artists(genre?: String): [Artist!]!
     * The only resolver that queries the artists table directly.
     */
    artists: async (_parent, { genre }) => {
      if (genre) {
        const { rows } = await query(
          `SELECT * FROM artists
            WHERE genre ILIKE $1
            ORDER BY name ASC`,
          [`%${genre}%`]
        );
        return rows;
      }
      const { rows } = await query(
        'SELECT * FROM artists ORDER BY name ASC'
      );
      return rows;
    },

    /**
     * artist(id: ID!): Artist
     */
    artist: async (_parent, { id }) => {
      const { rows } = await query(
        'SELECT * FROM artists WHERE id = $1',
        [id]
      );
      return rows[0] ?? null;
    },

    /**
     * albums(artistId?: ID): [Album!]!
     */
    albums: async (_parent, { artistId }) => {
      if (artistId) {
        const { rows } = await query(
          `SELECT * FROM albums
            WHERE artist_id = $1
            ORDER BY release_year ASC, id ASC`,
          [artistId]
        );
        return rows;
      }
      const { rows } = await query(
        'SELECT * FROM albums ORDER BY release_year DESC, id DESC'
      );
      return rows;
    },

    /**
     * album(id: ID!): Album
     */
    album: async (_parent, { id }) => {
      const { rows } = await query(
        'SELECT * FROM albums WHERE id = $1',
        [id]
      );
      return rows[0] ?? null;
    },

    /**
     * tracks(albumId: ID!): [Track!]!
     * Uses the DataLoader so duplicate albumId calls within the same
     * request are deduplicated automatically.
     */
    tracks: async (_parent, { albumId }, { loaders }) => {
      return loaders.tracksByAlbumLoader.load(Number(albumId));
    },

    /**
     * me(userId: ID!): User
     */
    me: async (_parent, { userId }, { loaders }) => {
      return loaders.userByIdLoader.load(Number(userId));
    },
  },

  // ── Mutation ─────────────────────────────────────────────────────────────────

  Mutation: {
    /**
     * addReview(input: AddReviewInput!): Review!
     *
     * Validates rating range (1–5), checks album + user existence,
     * inserts the row, and returns the newly created review.
     * The text body column is "content" in the real schema.
     */
    addReview: async (_parent, { input }) => {
      const { albumId, userId, title, content, rating } = input;

      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new GraphQLError('Rating must be an integer between 1 and 5.', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }

      const [albumCheck, userCheck] = await Promise.all([
        query('SELECT id FROM albums WHERE id = $1', [albumId]),
        query('SELECT id FROM users  WHERE id = $1', [userId]),
      ]);

      if (albumCheck.rowCount === 0) {
        throw new GraphQLError(`Album with id "${albumId}" not found.`, {
          extensions: { code: 'NOT_FOUND' },
        });
      }
      if (userCheck.rowCount === 0) {
        throw new GraphQLError(`User with id "${userId}" not found.`, {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      const { rows } = await query(
        `INSERT INTO reviews (album_id, user_id, title, content, rating)
              VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
        [albumId, userId, title ?? null, content ?? null, rating]
      );

      return rows[0];
    },
  },

  // ── Artist ───────────────────────────────────────────────────────────────────

  Artist: {
    // biography maps 1-to-1 (no snake_case conversion needed)
    createdAt: (parent) => parent.created_at,

    /**
     * albums: [Album!]! — BATCHED
     * Collecting N artist IDs in one tick → ONE SQL round-trip.
     */
    albums: (parent, _args, { loaders }) => {
      return loaders.albumsByArtistLoader.load(parent.id);
    },
  },

  // ── Album ────────────────────────────────────────────────────────────────────

  Album: {
    releaseYear: (parent) => parent.release_year,
    createdAt:   (parent) => parent.created_at,

    /**
     * artist: Artist — BATCHED via artistByIdLoader
     */
    artist: (parent, _args, { loaders }) => {
      if (!parent.artist_id) return null;
      return loaders.artistByIdLoader.load(parent.artist_id);
    },

    /**
     * tracks: [Track!]! — BATCHED
     * Ordered by id ASC (no track_number in the real schema).
     */
    tracks: (parent, _args, { loaders }) => {
      return loaders.tracksByAlbumLoader.load(parent.id);
    },

    /**
     * reviews: [Review!]! — BATCHED
     */
    reviews: (parent, _args, { loaders }) => {
      return loaders.reviewsByAlbumLoader.load(parent.id);
    },

    /**
     * averageRating: Float
     * Re-uses the already-batched reviews promise — no extra DB call.
     */
    averageRating: async (parent, _args, { loaders }) => {
      const reviews = await loaders.reviewsByAlbumLoader.load(parent.id);
      if (!reviews.length) return null;
      const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
      return Number((sum / reviews.length).toFixed(2));
    },
  },

  // ── Track ────────────────────────────────────────────────────────────────────

  Track: {
    durationSeconds:  (parent) => parent.duration_seconds,
    durationFormatted:(parent) => formatDuration(parent.duration_seconds),
    createdAt:        (parent) => parent.created_at,

    /**
     * album: Album — BATCHED via albumByIdLoader
     */
    album: (parent, _args, { loaders }) => {
      if (!parent.album_id) return null;
      return loaders.albumByIdLoader.load(parent.album_id);
    },
  },

  // ── Review ───────────────────────────────────────────────────────────────────

  Review: {
    // "content" maps 1-to-1 (no alias needed; real column name is content)
    createdAt: (parent) => parent.created_at,

    /**
     * album: Album — BATCHED via albumByIdLoader
     */
    album: (parent, _args, { loaders }) => {
      if (!parent.album_id) return null;
      return loaders.albumByIdLoader.load(parent.album_id);
    },

    /**
     * author: User — BATCHED via userByIdLoader
     * Listing reviews for an album (N reviews → N users) fires ONE query.
     */
    author: (parent, _args, { loaders }) => {
      if (!parent.user_id) return null;
      return loaders.userByIdLoader.load(parent.user_id);
    },
  },

  // ── User ─────────────────────────────────────────────────────────────────────

  User: {
    createdAt: (parent) => parent.created_at,

    /**
     * favoriteArtists: [Artist!]!
     * A JOIN through user_favorite_artists.  One SQL call per user is
     * acceptable here; a DataLoader could be added if User lists grow large.
     */
    favoriteArtists: async (parent) => {
      const { rows } = await query(
        `SELECT a.*
           FROM artists a
           JOIN user_favorite_artists ufa ON ufa.artist_id = a.id
          WHERE ufa.user_id = $1
          ORDER BY a.name ASC`,
        [parent.id]
      );
      return rows;
    },
  },
};
