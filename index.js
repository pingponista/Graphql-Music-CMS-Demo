/**
 * index.js
 * ────────
 * Application entry point.
 *
 * Bootstraps Apollo Server 4 in standalone mode, attaches DataLoaders to
 * every request context, and starts listening on PORT (default 4000).
 *
 * Start command (defined in package.json):
 *   npm start          →  node --env-file=.env index.js
 *   npm run dev        →  node --env-file=.env --watch index.js  (hot-reload)
 */

import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';

import { typeDefs } from './schema.js';
import { resolvers } from './resolvers.js';
import { createLoaders } from './loaders.js';

// ─── Server setup ─────────────────────────────────────────────────────────────

const server = new ApolloServer({
  typeDefs,
  resolvers,

  // Inline plugins – feel free to extract to src/plugins/ as the project grows
  plugins: [
    {
      async requestDidStart() {
        return {
          async didEncounterErrors({ errors }) {
            errors.forEach((err) => console.error('[apollo] Error:', err));
          },
        };
      },
    },
  ],

  // Disable introspection and playground in production
  introspection: process.env.NODE_ENV !== 'production',
});

// ─── Start ────────────────────────────────────────────────────────────────────

const PORT = Number(process.env.PORT ?? 4000);

const { url } = await startStandaloneServer(server, {
  listen: { port: PORT },

  /**
   * context factory – called once per incoming HTTP request.
   *
   * Returns a fresh DataLoader set so that:
   *  1. Batching is scoped to a single request (no cross-request cache leaks).
   *  2. All resolvers in the same request share the same loader instances,
   *     enabling deduplication (duplicate keys return the same Promise).
   *
   * @param {{ req: import('http').IncomingMessage }} ctx
   */
  context: async ({ req }) => {
    // Optional: extract & verify a bearer token here for auth
    // const token = req.headers.authorization?.split('Bearer ')[1];
    // const user  = token ? verifyToken(token) : null;

    return {
      loaders: createLoaders(),
      // user,  // uncomment when auth is wired up
    };
  },
});

console.log(`
╔══════════════════════════════════════════════════════════╗
║        🎸  GraphQL Music CMS – Indie Pop Rock 🎸         ║
╠══════════════════════════════════════════════════════════╣
║  Server:       ${url.padEnd(41)}║
║  Environment:  ${(process.env.NODE_ENV ?? 'development').padEnd(41)}║
║  Introspection:${(process.env.NODE_ENV !== 'production' ? 'enabled' : 'disabled').padEnd(41)}║
╚══════════════════════════════════════════════════════════╝
`);
