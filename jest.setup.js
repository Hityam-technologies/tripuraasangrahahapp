/* eslint-env jest */
jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock.js'),
);

jest.mock('react-native-keychain', () => {
  const store = {};
  return {
    setGenericPassword: jest.fn(async (username, password, options = {}) => {
      const service = options.service || 'default';
      store[service] = { username, password };
      return true;
    }),
    getGenericPassword: jest.fn(async (options = {}) => {
      const service = options.service || 'default';
      return store[service] || false;
    }),
    resetGenericPassword: jest.fn(async (options = {}) => {
      const service = options.service || 'default';
      delete store[service];
      return true;
    }),
  };
});
