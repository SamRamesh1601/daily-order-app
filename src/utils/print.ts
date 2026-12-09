import { Asset } from "expo-asset";
import { File } from "expo-file-system";
import { ORGANIZATION_LOGO } from "../config";

export async function localFileIntoDataURI() {
  const asset = Asset.fromModule(ORGANIZATION_LOGO);
  await asset.downloadAsync();
  const base64 = await new File(asset.localUri ?? asset.uri).base64();
  return `data:image/jpeg;base64,${base64}`;
}