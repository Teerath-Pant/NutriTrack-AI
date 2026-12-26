// Native tabs load expo-symbols at runtime for `md` icons; without it the app crashes on launch,
// and neither the type check nor the bundler notices.
test('expo-symbols is installed for the tab icons', () => {
  expect(require('../../package.json').dependencies).toHaveProperty('expo-symbols');
});
