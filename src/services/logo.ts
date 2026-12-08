import { File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";

// Only the file name is stored; the app's document folder path can change between installs.
export const logoUri = (fileName: string) =>
  new File(Paths.document, fileName).uri;

export async function pickLogo(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });
  return result.canceled ? null : result.assets[0].uri;
}

// The picker returns a temporary file, so copy it somewhere permanent.
export async function storeLogo(sourceUri: string): Promise<string> {
  const extension =
    sourceUri.split(".").pop()?.toLowerCase() === "png" ? "png" : "jpg";
  const fileName = `logo-${Date.now()}.${extension}`;
  await new File(sourceUri).copy(new File(Paths.document, fileName));
  return fileName;
}

export function deleteLogo(fileName: string) {
  const file = new File(Paths.document, fileName);
  if (file.exists) file.delete();
}
