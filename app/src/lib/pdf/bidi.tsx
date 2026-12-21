import { Text, View } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";

const HEBREW = /[֐-׿]/;

// Renders Hebrew text that may contain Latin letters, digits or symbols
// ("סחבת 50*80", "שניב X80") in the right visual order.
//
// react-pdf's own bidi handling misorders such mixed runs — "50*80" comes out
// as "80*50" and a Latin word can jump to the other end of the line — and
// invisible direction marks do not help (verified by measuring the rendered
// word positions). So the engine is never asked to reorder a mixed run: every
// word is its own <Text>, laid out right-to-left in a wrapping flex row, and a
// word with no Hebrew in it is set left-to-right on its own.
export function BidiText({
  text,
  style,
  align = "right",
}: {
  text: string | null | undefined;
  style?: Style | Style[];
  align?: "right" | "center";
}) {
  const lines = (text ?? "").split("\n");
  return (
    <View
      style={{
        flexDirection: "row-reverse",
        flexWrap: "wrap",
        columnGap: 2.6,
        justifyContent: align === "center" ? "center" : "flex-start",
      }}
    >
      {lines.map((line, li) => [
        li > 0 ? <View key={`br${li}`} style={{ width: "100%", height: 0 }} /> : null,
        ...line
          .split(/\s+/)
          .filter(Boolean)
          .map((word, i) => (
            <Text key={`${li}-${i}`} style={[...(Array.isArray(style) ? style : [style ?? {}]), { direction: HEBREW.test(word) ? "rtl" : "ltr" }]}>
              {word}
            </Text>
          )),
      ])}
    </View>
  );
}
