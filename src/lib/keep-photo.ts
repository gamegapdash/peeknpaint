import { File, Paths } from 'expo-file-system';

export async function keepPhoto(uri: string) {
  try {
    const dest = new File(Paths.document, `spot-${Date.now()}.jpg`);
    await new File(uri).copy(dest);
    return dest.uri;
  } catch {
    return uri;
  }
}
