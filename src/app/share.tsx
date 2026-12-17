import * as MediaLibrary from "expo-media-library";
import { router } from "expo-router";
import * as Sharing from "expo-sharing";
import { useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { captureRef } from "react-native-view-shot";

import { ArtworkStage } from "@/components/artwork-stage";
import { Brush } from "@/components/brush-frame";
import {
    PrimaryButton,
    Screen,
    SecondaryButton,
    TopBar,
} from "@/components/ui";
import { colors, fonts } from "@/constants/theme";
import { wordById } from "@/data/words";
import { usePeekNPaint } from "@/store/use-peeknpaint";

export default function Share() {
  const card = useRef<any>(null);
  const session = usePeekNPaint((s) => s.session);
  const save = usePeekNPaint((s) => s.saveToAlbum);
  const word = wordById(session.wordId);
  const [note, setNote] = useState("");

  async function file() {
    return captureRef(card, { format: "png", quality: 1 });
  }

  async function savePhoto() {
    try {
      const permission = await MediaLibrary.requestPermissionsAsync();
      if (!permission.granted) {
        setNote("Photos permission is needed to save the picture.");
        return;
      }
      await MediaLibrary.saveToLibraryAsync(await file());
      save();
      setNote("Saved to Photos and to your album.");
    } catch {
      setNote("The album copy is kept on this device.");
      save();
    }
  }

  async function share() {
    try {
      const uri = await file();
      save();
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri);
      else setNote("Sharing opens from the phone app.");
    } catch {
      setNote("The picture is in your album.");
      save();
    }
  }

  return (
    <Screen
      tone="cream"
      footer={
        <View style={styles.actions}>
          <View style={{ flex: 1 }}>
            <SecondaryButton label="Save" onPress={savePhoto} />
          </View>
          <View style={{ flex: 1 }}>
            <PrimaryButton label="Share" onPress={share} />
          </View>
        </View>
      }
    >
      <TopBar title="Finished!" onBack={() => router.back()} />
      <View ref={card} collapsable={false}>
        <Brush style={styles.card} seed={7}>
        <ArtworkStage
          wordId={session.wordId}
          fills={session.fills}
          strokes={session.strokes}
          stickers={session.stickers}
          face={session.face}
          width={230}
          detailed={session.detail > 0.45}
          paper={!session.removeBg}
        />
        <Text style={styles.word}>{word.en}</Text>
        <Text style={styles.ipa}>{word.ipa}</Text>
        <Text style={styles.vi}>{word.vi}</Text>
        <Text style={styles.brand}>PeekNPaint</Text>
        </Brush>
      </View>
      <Brush style={styles.noteBox} seed={15}>
        <Text style={styles.noteTitle}>Ask a grown-up before sharing</Text>
      </Brush>
      {note ? <Text style={styles.note}>{note}</Text> : null}
      <Text
        style={styles.home}
        onPress={() => {
          save();
          router.replace("/album");
        }}
      >
        Back to album
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", gap: 10 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 30,
    paddingTop: 12,
    paddingBottom: 16,
    alignItems: "center",
  },
  word: {
    fontFamily: fonts.black,
    fontSize: 36,
    color: colors.ink,
    marginTop: 2,
  },
  ipa: { fontFamily: fonts.semi, color: colors.muted, fontSize: 16 },
  vi: {
    fontFamily: fonts.extra,
    color: colors.orangeDeep,
    fontSize: 18,
    marginTop: 2,
  },
  brand: {
    fontFamily: fonts.extra,
    color: colors.coral,
    fontSize: 13,
    marginTop: 4,
    marginBottom: 6,
  },
  noteBox: {
    marginTop: 14,
    backgroundColor: colors.mintSoft,
    borderRadius: 18,
    paddingTop: 10,
    paddingBottom: 13,
    paddingHorizontal: 12,
  },
  noteTitle: {
    textAlign: "center",
    fontFamily: fonts.extra,
    color: colors.ink,
  },
  note: {
    marginTop: 10,
    textAlign: "center",
    fontFamily: fonts.semi,
    color: colors.ink,
  },
  home: {
    marginTop: 14,
    textAlign: "center",
    fontFamily: fonts.extra,
    color: colors.ink,
    fontSize: 16,
  },
});
