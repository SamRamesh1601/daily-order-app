import { LOGO_DATA_URI } from "../config/logoBase64";

/** The logo is embedded at build time (see scripts/generate-logo.js), so this cannot fail in a release build. */
export async function localFileIntoDataURI() {
  return LOGO_DATA_URI;
}
