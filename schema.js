/**
 * schema.js
 * ─────────
 * Schema-First GraphQL type definitions.
 * Column names mirror the REAL PostgreSQL tables on Neon:
 *
 *   artists  (id, name, genre, biography, created_at)
 *   albums   (id, title, release_year, artist_id, created_at)
 *   tracks   (id, title, duration_seconds, album_id, created_at)
 *   reviews  (id, title, content, rating, user_id, album_id, created_at)
 *   users    (id, username, email, created_at)
 *   user_favorite_artists (user_id, artist_id)
 */

export const typeDefs = `#graphql

  # ── Scalars ─────────────────────────────────────────────────────────────────

  """ISO-8601 date-time string returned by PostgreSQL."""
  scalar DateTime

  # ── Core types ───────────────────────────────────────────────────────────────

  """A musical artist or band in the catalog."""
  type Artist {
    id: ID!
    name: String!
    """Genre tag (e.g. "indie pop", "post-rock")."""
    genre: String
    """Long-form artist biography."""
    biography: String
    """All studio albums for this artist — batched via DataLoader."""
    albums: [Album!]!
    createdAt: DateTime
  }

  """A released album."""
  type Album {
    id: ID!
    title: String!
    releaseYear: Int
    """The artist who created this album."""
    artist: Artist
    """All tracks on this album — batched via DataLoader."""
    tracks: [Track!]!
    """Community reviews for this album — batched via DataLoader."""
    reviews: [Review!]!
    """Average rating across all reviews (null when no reviews exist)."""
    averageRating: Float
    createdAt: DateTime
  }

  """A single track / song within an album."""
  type Track {
    id: ID!
    title: String!
    """Total length in seconds."""
    durationSeconds: Int
    """Convenience field: mm:ss formatted string derived from durationSeconds."""
    durationFormatted: String
    """The album this track belongs to."""
    album: Album
    createdAt: DateTime
  }

  """A user-submitted review for an album."""
  type Review {
    id: ID!
    """Short headline for the review."""
    title: String
    """Full review body text."""
    content: String
    """Numeric rating from 1 to 5."""
    rating: Int!
    """The album being reviewed."""
    album: Album
    """The user who wrote this review."""
    author: User
    createdAt: DateTime
  }

  """A registered user of the CMS."""
  type User {
    id: ID!
    username: String!
    email: String!
    """Artists this user has marked as favorites."""
    favoriteArtists: [Artist!]!
    createdAt: DateTime
  }

  # ── Inputs ───────────────────────────────────────────────────────────────────

  """Payload for the addReview mutation."""
  input AddReviewInput {
    albumId: ID!
    userId: ID!
    """Short headline for the review."""
    title: String
    """Full body text of the review."""
    content: String
    """Integer rating between 1 and 5."""
    rating: Int!
  }

  # ── Query root ───────────────────────────────────────────────────────────────

  type Query {
    """Return all artists, optionally filtered by genre (case-insensitive)."""
    artists(genre: String): [Artist!]!

    """Return a single artist by primary key."""
    artist(id: ID!): Artist

    """Return all albums, optionally filtered by artistId."""
    albums(artistId: ID): [Album!]!

    """Return a single album by primary key."""
    album(id: ID!): Album

    """Return all tracks for a given album, ordered by id."""
    tracks(albumId: ID!): [Track!]!

    """Return a user profile by primary key."""
    me(userId: ID!): User
  }

  # ── Mutation root ────────────────────────────────────────────────────────────

  type Mutation {
    """Post a review on an album. Returns the newly created review."""
    addReview(input: AddReviewInput!): Review!
  }
`;
