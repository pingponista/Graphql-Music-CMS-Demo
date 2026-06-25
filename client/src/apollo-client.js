import { ApolloClient, InMemoryCache } from '@apollo/client';

const client = new ApolloClient({
  uri: 'http://localhost:4000',
  cache: new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          // Add custom read or merge functions if needed in the future
        },
      },
      Artist: {
        fields: {
          albums: {
            merge(existing, incoming) {
              return incoming;
            },
          },
        },
      },
      Album: {
        fields: {
          reviews: {
            merge(existing, incoming) {
              return incoming;
            },
          },
        },
      },
    },
  }),
});

export default client;
