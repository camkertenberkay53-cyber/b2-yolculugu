// Renders the light markdown used in grammar explanations:
// "## heading", "- bullet", "> English example — Türkçe", "**bold**", blank-line paragraphs,
// and "| a | b |" table rows.
import { View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { SpeakButton } from './SpeakButton';
import { Row, Text } from './ui';

function Inline({ text, v = 'body' as const, color }: { text: string; v?: 'body' | 'small' | 'bodyStrong'; color?: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <Text v={v} color={color}>
      {parts.map((p, i) =>
        p.startsWith('**') ? (
          <Text key={i} v={v === 'small' ? 'smallStrong' : 'bodyStrong'} color={color}>
            {p.slice(2, -2)}
          </Text>
        ) : (
          p
        ),
      )}
    </Text>
  );
}

export function RichText({ source }: { source: string }) {
  const { c } = useTheme();
  const lines = source.split('\n');
  const out: React.ReactNode[] = [];
  let table: string[][] = [];
  const flushTable = (key: string) => {
    if (!table.length) return;
    const rows = table;
    table = [];
    out.push(
      <View key={key} style={{ borderWidth: 1, borderColor: c.border, borderRadius: radius.md, overflow: 'hidden', marginVertical: space.sm }}>
        {rows.map((r, i) => (
          <View key={i} style={{ flexDirection: 'row', backgroundColor: i === 0 ? c.surfaceAlt : c.bg, borderTopWidth: i ? 1 : 0, borderColor: c.border }}>
            {r.map((cell, j) => (
              <View key={j} style={{ flex: 1, padding: 8, borderLeftWidth: j ? 1 : 0, borderColor: c.border }}>
                <Inline text={cell} v={i === 0 ? 'bodyStrong' : 'small'} />
              </View>
            ))}
          </View>
        ))}
      </View>,
    );
  };
  lines.forEach((raw, i) => {
    const line = raw.trimEnd();
    if (/^\|.*\|$/.test(line)) {
      if (/^\|[\s:-]+\|/.test(line) && /^[|\s:-]+$/.test(line)) return; // separator row
      table.push(line.slice(1, -1).split('|').map((x) => x.trim()));
      return;
    }
    flushTable(`t${i}`);
    if (!line.trim()) {
      out.push(<View key={i} style={{ height: space.sm }} />);
    } else if (line.startsWith('## ')) {
      out.push(
        <Text key={i} v="h3" style={{ marginTop: space.md, marginBottom: 4 }}>
          {line.slice(3)}
        </Text>,
      );
    } else if (line.startsWith('> ')) {
      const body = line.slice(2);
      const [en, tr] = body.split(' — ');
      out.push(
        <View key={i} style={{ backgroundColor: c.primarySoft, borderRadius: radius.md, padding: space.md, marginVertical: 4 }}>
          <Row gap={space.sm} center={false}>
            <View style={{ flex: 1 }}>
              <Inline text={en} v="bodyStrong" />
              {tr ? <Text v="small" muted>{tr}</Text> : null}
            </View>
            <SpeakButton text={en.replace(/\*\*/g, '')} size={18} />
          </Row>
        </View>,
      );
    } else if (line.startsWith('- ')) {
      out.push(
        <Row key={i} gap={space.sm} center={false} style={{ marginVertical: 2 }}>
          <Text v="body" color={c.primary}>
            •
          </Text>
          <View style={{ flex: 1 }}>
            <Inline text={line.slice(2)} />
          </View>
        </Row>,
      );
    } else {
      out.push(<Inline key={i} text={line} />);
    }
  });
  flushTable('tend');
  return <View>{out}</View>;
}
