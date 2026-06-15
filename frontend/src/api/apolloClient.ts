import { ApolloClient, InMemoryCache, createHttpLink } from '@apollo/client';

const httpLink = createHttpLink({
  // be-ruby runs on port 3000 and exposes POST /graphql
  uri: (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000') + '/graphql',
});

const apolloClient = new ApolloClient({
  link: httpLink,
  cache: new InMemoryCache(),
  defaultOptions: {
    // Always fetch fresh data; remove if you want to leverage cache
    watchQuery: { fetchPolicy: 'network-only' },
    query:      { fetchPolicy: 'network-only' },
  },
});

export default apolloClient;
