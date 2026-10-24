// Renders lesson markdown (see content/README.md, "Ders metni"):
// "## başlık", "## 1. numaralı başlık", "### alt başlık", "- madde", "1. madde",
// "> English — Türkçe" (sesli örnek), "✗ hatalı — neden" / "✓ doğru — neden",
// "!! uyarı", "?? öğretmen notu", "~ çip ; çip", "| tablo | satırı |",
// satır içinde **kalın**, *eğik* ve ==vurgu==.
import { View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { SpeakButton } from './SpeakButton';
import { Row, Text } from './ui';

type V = 'body' | 'small' | 'bodyStrong' | 'smallStrong' | 'en';

export function Inline({ text, v = 'body', color }: { text: string; v?: V; color?: string }) {
  const { c } = useTheme();
  const parts = text.split(/(\*\*[^*]+\*\*|==[^=]+==|\*[^*\s][^*]*\*)/g).filter(Boolean);
  const strong: V = v === 'small' || v === 'smallStrong' ? 'smallStrong' : v === 'en' ? 'en' : 'bodyStrong';
  return (
    <Text v={v} color={color}>
      {parts.map((p, i) =>
        p.startsWith('**') ? (
          <Text key={i} v={strong} color={color}>
            {p.slice(2, -2)}
          </Text>
        ) : p.startsWith('*') && p.length > 2 ? (
          <Text key={i} v={v} color={color} style={{ fontStyle: 'italic' }}>
            {p.slice(1, -1)}
          </Text>
        ) : p.startsWith('==') ? (
          <Text key={i} v={strong} color={c.text} style={{ backgroundColor: c.goldSoft }}>
            {p.slice(2, -2)}
          </Text>
        ) : (
          p
        ),
      )}
    </Text>
  );
}

const plain = (s: string) => s.replace(/\*\*|==|\*/g, '');

export function Example({ en, tr }: { en: string; tr?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ backgroundColor: c.primarySoft, borderRadius: radius.md, padding: space.md, marginVertical: 4 }}>
      <Row gap={space.sm} center={false}>
        <View style={{ flex: 1, gap: 2 }}>
          <Inline text={en} v="bodyStrong" />
          {tr ? (
            <Text v="small" muted>
              {tr}
            </Text>
          ) : null}
        </View>
        <SpeakButton text={plain(en)} size={18} />
        <SpeakButton text={plain(en)} size={18} speed="slow" />
      </Row>
    </View>
  );
}

function Verdict({ ok, text }: { ok: boolean; text: string }) {
  const { c } = useTheme();
  const [s, why] = text.split(' — ');
  const fg = ok ? c.success : c.danger;
  return (
    <View style={{ backgroundColor: ok ? c.successSoft : c.dangerSoft, borderRadius: radius.md, padding: space.md, marginVertical: 3 }}>
      <Row gap={space.sm} center={false}>
        <Text v="bodyStrong" color={fg}>
          {ok ? '✓' : '✗'}
        </Text>
        <View style={{ flex: 1, gap: 2 }}>
          <Inline text={s} v="bodyStrong" color={fg} />
          {why ? <Inline text={why} v="small" /> : null}
        </View>
        {ok ? <SpeakButton text={plain(s)} size={16} /> : null}
      </Row>
    </View>
  );
}

function Callout({ kind, text }: { kind: 'warn' | 'tip'; text: string }) {
  const { c } = useTheme();
  return (
    <View
      style={{
        backgroundColor: kind === 'warn' ? c.warningSoft : c.surfaceAlt,
        borderLeftWidth: 4,
        borderLeftColor: kind === 'warn' ? c.warning : c.primary,
        borderRadius: radius.md,
        padding: space.md,
        marginVertical: space.xs,
        gap: 2,
      }}>
      <Text v="smallStrong" color={kind === 'warn' ? c.warning : c.primary}>
        {kind === 'warn' ? '⚠ Dikkat' : '💡 Öğretmen notu'}
      </Text>
      <Inline text={text} v="small" />
    </View>
  );
}

function Table({ rows }: { rows: string[][] }) {
  const { c } = useTheme();
  return (
    <View style={{ borderWidth: 1, borderColor: c.border, borderRadius: radius.md, overflow: 'hidden', marginVertical: space.sm }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', backgroundColor: i === 0 ? c.surfaceAlt : c.bg, borderTopWidth: i ? 1 : 0, borderColor: c.border }}>
          {r.map((cell, j) => (
            <View key={j} style={{ flex: 1, padding: 8, borderLeftWidth: j ? 1 : 0, borderColor: c.border }}>
              <Inline text={cell} v={i === 0 ? 'smallStrong' : 'small'} color={i === 0 ? c.textMuted : undefined} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

function Chips({ items }: { items: string[] }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: space.xs }}>
      {items.map((x, i) => (
        <View key={i} style={{ backgroundColor: c.surfaceAlt, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 }}>
          <Inline text={x} v="smallStrong" />
        </View>
      ))}
    </View>
  );
}

function NumberedHeading({ n, title }: { n: string; title: string }) {
  const { c } = useTheme();
  return (
    <Row gap={space.sm} style={{ marginTop: space.lg, marginBottom: 2 }}>
      <View style={{ width: 26, height: 26, borderRadius: 8, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
        <Text v="smallStrong" color={c.onPrimary}>
          {n}
        </Text>
      </View>
      <Text v="h3" style={{ flex: 1 }}>
        {title}
      </Text>
    </Row>
  );
}

export function RichText({ source }: { source: string }) {
  const { c } = useTheme();
  const lines = source.split('\n');
  const out: React.ReactNode[] = [];
  let table: string[][] = [];
  const flushTable = (key: string) => {
    if (!table.length) return;
    out.push(<Table key={key} rows={table} />);
    table = [];
  };
  lines.forEach((raw, i) => {
    const line = raw.trimEnd();
    if (/^\|.*\|$/.test(line)) {
      if (/^[|\s:-]+$/.test(line)) return; // separator row
      table.push(line.slice(1, -1).split('|').map((x) => x.trim()));
      return;
    }
    flushTable(`t${i}`);
    let m: RegExpExecArray | null;
    if (!line.trim()) {
      out.push(<View key={i} style={{ height: space.sm }} />);
    } else if ((m = /^## (\d+)\. (.+)$/.exec(line))) {
      out.push(<NumberedHeading key={i} n={m[1]} title={m[2]} />);
    } else if (line.startsWith('## ')) {
      out.push(
        <Text key={i} v="h3" style={{ marginTop: space.lg, marginBottom: 2 }}>
          {line.slice(3)}
        </Text>,
      );
    } else if (line.startsWith('### ')) {
      out.push(
        <Text key={i} v="bodyStrong" style={{ marginTop: space.md }}>
          {line.slice(4)}
        </Text>,
      );
    } else if (line.startsWith('> ')) {
      const [en, tr] = line.slice(2).split(' — ');
      out.push(<Example key={i} en={en} tr={tr} />);
    } else if (line.startsWith('✗ ') || line.startsWith('✓ ')) {
      out.push(<Verdict key={i} ok={line.startsWith('✓')} text={line.slice(2)} />);
    } else if (line.startsWith('!! ')) {
      out.push(<Callout key={i} kind="warn" text={line.slice(3)} />);
    } else if (line.startsWith('?? ')) {
      out.push(<Callout key={i} kind="tip" text={line.slice(3)} />);
    } else if (line.startsWith('~ ')) {
      out.push(<Chips key={i} items={line.slice(2).split(';').map((x) => x.trim()).filter(Boolean)} />);
    } else if ((m = /^(- |\d+\. )(.*)$/.exec(line))) {
      out.push(
        <Row key={i} gap={space.sm} center={false} style={{ marginVertical: 2 }}>
          <Text v="body" color={c.primary}>
            {m[1] === '- ' ? '•' : m[1].trim()}
          </Text>
          <View style={{ flex: 1 }}>
            <Inline text={m[2]} />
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
