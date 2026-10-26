// Sets the name shown under the app icon. expo.name stays ASCII ("Ingilizce A2-B2")
// because `expo prebuild` derives a temporary Kotlin package from it and fails to rename
// it when the name starts with the Turkish "İ" ("İ".toLowerCase() is two characters),
// which breaks the Android build (Unresolved reference 'BuildConfig').
const { withInfoPlist, withStringsXml, AndroidConfig } = require('expo/config-plugins');

module.exports = function withDisplayName(config, { name }) {
  config = withStringsXml(config, (c) => {
    c.modResults = AndroidConfig.Strings.setStringItem([{ $: { name: 'app_name', translatable: 'false' }, _: name }], c.modResults);
    return c;
  });
  return withInfoPlist(config, (c) => {
    c.modResults.CFBundleDisplayName = name;
    return c;
  });
};
