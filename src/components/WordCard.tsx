// Full vocabulary card + a flip card for SRS reviews.
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import type { Word } from '@/content/types';
import { POS_TR } from '@/services/content';
import { speak } from '@/services/speech';
import { useTheme } from '@/theme/ThemeProvider';
import { bandColor, radius, space } from '@/theme/tokens';

import { SpeakButton } from './SpeakButton';
import { Pill, Row, Text } from './ui';

export function LevelPill({ level }: { level: string }) {
  const { c } = useTheme();
  const band = level === 'A1' || level === 'A2' ? 'A2' : level === 'B1' ? 'B1' : 'B2';
  const col = bandColor(c, band);
  return <Pill label={level} fg={col.fg} bg={col.soft} />;
}

export function WordDetails({ word, compact }: { word: Word; compact?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: space.md }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text v="h1">{word.en}</Text>
          <Row style={{ flexWrap: 'wrap' }}>
            <Text v="small" color={c.primary}>
              {word.ipa}
            </Text>
            <Text v="small" muted>
              {POS_TR[word.pos]}
            </Text>
            <LevelPill level={word.level} />
          </Row>
        </View>
        <View style={{ gap: 6 }}>
          <SpeakButton text={word.en} size={22} />
          <SpeakButton text={word.en} speed="slow" size={18} />
        </View>
      </Row>
      <Text v="h3" color={c.primary}>
        {word.tr}
      </Text>
      <View style={{ backgroundColor: c.surface, borderRadius: radius.md, padding: space.md, gap: 4 }}>
        <Row center={false}>
          <Text v="en" style={{ flex: 1 }}>
            {word.ex}
          </Text>
          <SpeakButton text={word.ex} size={16} />
        </Row>
        <Text v="small" muted>
          {word.exTr}
        </Text>
      </View>
      {!compact && (
        <View style={{ gap: 4 }}>
          <Text v="label" muted>
            Kullanım
          </Text>
          <Text v="body">{word.note}</Text>
        </View>
      )}
      {!compact && word.family.length > 0 && (
        <View style={{ gap: 4 }}>
          <Text v="label" muted>
            Kelime ailesi
          </Text>
          <Text v="body">{word.family.join(' · ')}</Text>
        </View>
      )}
      {!compact && word.coll.length > 0 && (
        <View style={{ gap: 4 }}>
          <Text v="label" muted>
            Sık kullanılan kalıplar
          </Text>
          {word.coll.map((x) => (
            <Pressable key={x} onPress={() => void speak(x)}>
              <Text v="body">• {x}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {!compact && word.confuse ? (
        <View style={{ backgroundColor: c.warningSoft, borderRadius: radius.md, padding: space.md, gap: 4 }}>
          <Text v="smallStrong" color={c.warning}>
            ⚠ Karıştırma
          </Text>
          <Text v="small">{word.confuse}</Text>
        </View>
      ) : null}
      {!compact && (
        <View style={{ backgroundColor: c.primarySoft, borderRadius: radius.md, padding: space.md, gap: 4 }}>
          <Text v="smallStrong" color={c.primary}>
            🗣 Telaffuz ipucu · {word.ipa}
          </Text>
          <Text v="small">{word.say}</Text>
        </View>
      )}
    </View>
  );
}

/** Flip card: front = English word, back = full details. */
export function FlipCard({ word, onFlip, flipped: controlled }: { word: Word; onFlip?: () => void; flipped?: boolean }) {
  const { c } = useTheme();
  const [flippedState, setFlipped] = useState(false);
  const flipped = controlled ?? flippedState;
  const rot = useSharedValue(0);
  useEffect(() => {
    rot.value = withTiming(flipped ? 180 : 0, { duration: 350 });
  }, [flipped, rot]);
  useEffect(() => {
    void speak(word.en);
  }, [word.id]);
  const front = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${rot.value}deg` }],
    opacity: interpolate(rot.value, [0, 89, 90, 180], [1, 1, 0, 0]),
  }));
  const back = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${rot.value - 180}deg` }],
    opacity: interpolate(rot.value, [0, 89, 90, 180], [0, 0, 1, 1]),
  }));
  const card = { backgroundColor: c.surface, borderRadius: radius.xl, padding: space.xl, borderWidth: 1, borderColor: c.border };
  return (
    <Pressable
      onPress={() => {
        if (controlled === undefined) setFlipped(!flipped);
        onFlip?.();
      }}>
      <View style={{ minHeight: 360 }}>
        <Animated.View style={[card, { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: space.lg }, front]}>
          <LevelPill level={word.level} />
          <Text v="display" center>
            {word.en}
          </Text>
          <Text v="small" muted>
            {POS_TR[word.pos]}
          </Text>
          <SpeakButton text={word.en} label="Dinle" />
          <Text v="caption" muted style={{ marginTop: space.lg }}>
            Anlamını hatırla, sonra kartı çevirmek için dokun
          </Text>
        </Animated.View>
        <Animated.View style={[card, { minHeight: 360 }, back]}>
          <WordDetails word={word} compact />
        </Animated.View>
      </View>
    </Pressable>
  );
}
