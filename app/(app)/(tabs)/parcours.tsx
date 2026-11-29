import { View, Text, Pressable, StyleSheet, useWindowDimensions, ActivityIndicator, FlatList, Platform } from 'react-native';
import { useRouter, useFocusEffect, useNavigation } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import Animated, {
  useSharedValue, useAnimatedStyle, useAnimatedProps, withRepeat, withSequence, withTiming,
  withDelay, withSpring, Easing, FadeIn, FadeOut, ZoomIn,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useEffect, useCallback, useState, useRef, memo } from 'react';
import type { ViewToken } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Rect, Path, Circle, Ellipse, Line, Defs, RadialGradient, Stop, G, LinearGradient as SvgGradient,
} from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlameIcon, GemIcon } from '../../../components/IslamicIcons';
import { useUserStore } from '../../../store/userStore';
import { useGiftModalStore } from '../../../store/giftModalStore';
import { useTheme } from '../../../utils/useTheme';
import { Colors, type ThemeColors } from '../../../constants/colors';
import {
  type LessonState,
  type ParcoursNode,
  type ParcoursSection,
} from '../../../constants/parcours';
import { fetchSections, fetchActivity } from '../../../lib/api';
import { swrFetch } from '../../../lib/api/swr';
import { fetchDailyChestAvailable, claimDailyChestApi } from '../../../lib/api/rewards';
import { useT, t } from '../../../lib/i18n';
import OfflineState from '../../../components/OfflineState';
import { onLessonSynced } from '../../../lib/api/lessonSync';
import { playSound } from '../../../constants/sounds';

type Theme = ReturnType<typeof useTheme>;

/** Assombrit (percent < 0) ou éclaircit (percent > 0) un hex de la couleur de section,
 *  pour dériver les bordures 3D (bord + ombre) des badges à partir d'une seule teinte. */
function shadeColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const r = Math.min(255, Math.max(0, (num >> 16) + amt));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amt));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + amt));
  return `#${(0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1)}`;
}

/** Carte grise animée (pulsation) affichée pendant le chargement du parcours. */
function SectionSkeleton({ theme }: { theme: ThemeColors }) {
  const opacity = useSharedValue(0.5);
  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 700, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.5, { duration: 700, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
    );
  }, []);
  const pulseStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={[styles.skeletonCard, { backgroundColor: theme.lockedBg }, pulseStyle]}>
      <View style={[styles.skeletonIcon, { backgroundColor: theme.lockedBorder }]} />
      <View style={{ flex: 1, gap: 8 }}>
        <View style={[styles.skeletonLine, { width: '40%', backgroundColor: theme.lockedBorder }]} />
        <View style={[styles.skeletonLine, { width: '70%', backgroundColor: theme.lockedBorder }]} />
        <View style={[styles.skeletonLine, { width: '90%', height: 7, backgroundColor: theme.lockedBorder }]} />
      </View>
    </Animated.View>
  );
}

/*
 * Nœud du parcours : une fleur à 8 lobes, en relief.
 *
 * Quatre couches de la même forme : le flanc (décalé de 6 px vers le bas,
 * plus sombre) donne l'épaisseur, puis la face en dégradé, un reflet blanc
 * sur la moitié haute et un liseré clair.
 */
function flowerPath(cx: number, cy: number, rc: number, r: number, n: number): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n + Math.PI / n;
    pts.push([cx + rc * Math.cos(a), cy + rc * Math.sin(a)]);
  }
  let d = `M${pts[0]![0].toFixed(2)} ${pts[0]![1].toFixed(2)}`;
  for (let i = 1; i <= n; i++) {
    const q = pts[i % n]!;
    d += ` A${r} ${r} 0 0 1 ${q[0].toFixed(2)} ${q[1].toFixed(2)}`;
  }
  return `${d}Z`;
}
const FLOWER = flowerPath(37, 37, 27, 12.5, 8);
const FLOWER_RING = flowerPath(37, 40, 35, 16, 8);

/** `rgba()` d'un hex, pour l'ombre portée teintée du nœud. */
function hexAlpha(hex: string, a: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  return `rgba(${num >> 16},${(num >> 8) & 0xff},${num & 0xff},${a})`;
}

/** [haut, milieu, bas du dégradé, flanc, liseré, opacité du reflet].
 *  Une leçon terminée prend la couleur de sa section. */
function flowerPalette(state: LessonState, isDark: boolean, accent: string): [string, string, string, string, string, number] {
  if (state === 'completed') {
    // Mêmes écarts que la maquette (vert : #A8EE8C → #45C935 → #1F9A14, flanc #1A7E10),
    // appliqués à la couleur de la section.
    return [shadeColor(accent, 50), shadeColor(accent, 12), shadeColor(accent, -8), shadeColor(accent, -22), 'rgba(255,255,255,0.55)', 0.45];
  }
  if (state === 'active') return ['#C9B8FF', '#7A5CFF', '#3F22E8', '#3218B8', 'rgba(255,255,255,0.6)', 0.45];
  return isDark
    ? ['#3A3852', '#2C2A42', '#232137', '#16152A', 'rgba(255,255,255,0.08)', 0.08]
    : ['#FFFFFF', '#ECE9F3', '#DCD7E7', '#C4BED3', 'rgba(255,255,255,0.9)', 0.5];
}

/**
 * Icônes des badges, tracés repris tels quels de la maquette (grille 24,
 * trait 2.1, bouts arrondis). L'étoile est pleine, les autres au trait.
 */
type BadgeGlyph = 'star' | 'book-open' | 'type' | 'mic' | 'lock' | 'trophy';
const BADGE_ICONS: Record<BadgeGlyph, { fill?: boolean; paths: string[]; rect?: { x: number; y: number; w: number; h: number; rx: number } }> = {
  star: { fill: true, paths: ['M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.123 2.123 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z'] },
  'book-open': { paths: ['M12 7v14', 'M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z'] },
  type: { paths: ['M4 7V4h16v3', 'M9 20h6', 'M12 4v16'] },
  mic: { paths: ['M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z', 'M19 10v2a7 7 0 0 1-14 0v-2', 'M12 19v3'] },
  lock: { paths: ['M7 11V7a5 5 0 0 1 10 0v4'], rect: { x: 3, y: 11, w: 18, h: 11, rx: 2 } },
  trophy: { paths: ['M6 9H4.5a2.5 2.5 0 0 1 0-5H6', 'M18 9h1.5a2.5 2.5 0 0 0 0-5H18', 'M4 22h16', 'M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22', 'M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22', 'M18 2H6v7a6 6 0 0 0 12 0V2Z'] },
};

function BadgeIcon({ glyph, color, size = 26 }: { glyph: BadgeGlyph; color: string; size?: number }) {
  const g = BADGE_ICONS[glyph];
  const paint = g.fill
    ? { fill: color, stroke: 'none' }
    : { fill: 'none', stroke: color, strokeWidth: 2.1, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {g.rect && <Rect x={g.rect.x} y={g.rect.y} width={g.rect.w} height={g.rect.h} rx={g.rect.rx} {...paint} />}
      {g.paths.map((d) => <Path key={d} d={d} {...paint} />)}
    </Svg>
  );
}

/** Icônes des leçons terminées, dans l'ordre de la maquette. */
const DONE_GLYPHS: BadgeGlyph[] = ['star', 'book-open', 'type'];

const FlowerNode = memo(function FlowerNode({ node, index, isLast, isDark, accent, onPress }: {
  node: ParcoursNode; index: number; isLast: boolean; isDark: boolean; accent: string; onPress: (n: ParcoursNode) => void;
}) {
  const { state } = node;
  const [c1, c2, c3, side, rim, hi] = flowerPalette(state, isDark, accent);
  const locked = state === 'locked';
  // Maquette : micro sur la leçon en cours, cadenas sur les verrouillées,
  // trophée en fin de section.
  const glyph: BadgeGlyph = isLast
    ? 'trophy'
    : locked ? 'lock' : state === 'active' ? 'mic' : DONE_GLYPHS[index % DONE_GLYPHS.length]!;
  // Identifiants de dégradé propres au nœud : plusieurs Svg cohabitent à l'écran.
  const gid = `fg${node.id.replace(/\W/g, '')}`;
  const hid = `fh${node.id.replace(/\W/g, '')}`;
  const floor = state === 'completed'
    ? hexAlpha(accent, isDark ? 0.35 : 0.22)
    : state === 'active'
      ? `rgba(98,68,245,${isDark ? 0.45 : 0.25})`
      : (isDark ? 'rgba(0,0,0,0.35)' : 'rgba(30,20,70,0.08)');

  // Anneau du nœud courant qui respire, pour attirer l'œil sans clignoter.
  const scale = useSharedValue(1);
  useEffect(() => {
    if (state !== 'active') return;
    scale.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 1000, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
    );
  }, [state]);
  const ringStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  // Toucher : le badge s'enfonce, puis rebondit au relâcher.
  const press = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: press.value }] }));
  const onPressIn = () => { press.value = withTiming(0.88, { duration: 90 }); };
  const onPressOut = () => { press.value = withSpring(1, { damping: 7, stiffness: 260 }); };
  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress(node);
  };

  return (
    <AnimatedPressable
      onPress={handlePress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      disabled={locked}
      hitSlop={6}
      style={[styles.flower, pressStyle]}
    >
      {/* Ombre au sol floue (blur 4px de la maquette) : ellipse en dégradé radial. */}
      <Svg width={82} height={22} style={styles.flowerFloor} pointerEvents="none">
        <Defs>
          <RadialGradient id={`ff${gid}`} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0.45" stopColor={floor} />
            <Stop offset="1" stopColor={floor} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={41} cy={11} rx={41} ry={11} fill={`url(#ff${gid})`} />
      </Svg>
      {state === 'active' && (
        <Animated.View style={[styles.flowerSvg, ringStyle]} pointerEvents="none">
          <Svg width={104} height={112} viewBox="-15 -15 104 112">
            <Path d={FLOWER_RING} fill="none" stroke={isDark ? 'rgba(138,107,255,0.55)' : 'rgba(107,77,255,0.3)'} strokeWidth={3} />
          </Svg>
        </Animated.View>
      )}
      <Svg width={104} height={112} viewBox="-15 -15 104 112" style={styles.flowerSvg} pointerEvents="none">
        <Defs>
          <SvgGradient id={gid} x1="0.2" y1="0" x2="0.7" y2="1">
            <Stop offset="0" stopColor={c1} />
            <Stop offset="0.45" stopColor={c2} />
            <Stop offset="1" stopColor={c3} />
          </SvgGradient>
          <SvgGradient id={hid} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#fff" stopOpacity={hi} />
            <Stop offset="0.5" stopColor="#fff" stopOpacity={0} />
          </SvgGradient>
        </Defs>
        <Path d={FLOWER} transform="translate(0 6)" fill={side} />
        <Path d={FLOWER} fill={`url(#${gid})`} />
        <Path d={FLOWER} fill={`url(#${hid})`} />
        <Path d={FLOWER} fill="none" stroke={rim} strokeWidth={1.5} />
      </Svg>
      {/* Ombre portée de l'icône (drop-shadow 0 1.5px de la maquette) : copie
          sombre décalée sous l'icône blanche. */}
      {!locked && (
        <View style={styles.flowerGlyphShadow} pointerEvents="none">
          <BadgeIcon glyph={glyph} color="rgba(0,0,0,0.15)" />
        </View>
      )}
      <BadgeIcon glyph={glyph} color={locked ? (isDark ? '#57536B' : '#A9A4B8') : '#fff'} />
    </AnimatedPressable>
  );
});

// Teintes d'étoiles dorées éclatantes — cyclées sur les croissants/étoiles/
// points du ciel en premium plutôt qu'une seule couleur plate.
const STAR_COLORS = ['#FFD700', '#FFC700', '#FFE066', '#FFB800', '#FFDF7A'];
// Halo/cratères de la lune (le disque principal utilise un dégradé, cf. defs "moonGlow").
const MOON_GLOW = '#FFE9B0';

// Mode clair : rayons du soleil (12, longs/courts en alternance pour un
// rendu plus classique — autour du même centre que la lune en mode sombre,
// calculés une fois au chargement du module, pas à chaque rendu).
const SUN_CENTER = { x: 318, y: 96 };
const SUN_RAYS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i * 30 * Math.PI) / 180;
  const inner = 54;
  const outer = i % 2 === 0 ? 76 : 64; // alterne rayon long/court
  return {
    x1: Math.round((SUN_CENTER.x + Math.cos(angle) * inner) * 10) / 10,
    y1: Math.round((SUN_CENTER.y + Math.sin(angle) * inner) * 10) / 10,
    x2: Math.round((SUN_CENTER.x + Math.cos(angle) * outer) * 10) / 10,
    y2: Math.round((SUN_CENTER.y + Math.sin(angle) * outer) * 10) / 10,
  };
});

// Oiseaux au loin (silhouette en "M", deux courbes) — position + échelle.
const BIRD_POSITIONS: Array<[number, number, number]> = [
  [64, 150, 1],
  [128, 100, 0.8],
  [206, 176, 1.1],
  [268, 66, 0.75],
  [344, 210, 0.9],
  [40, 230, 0.7],
  [292, 140, 0.85],
];
function birdPath(cx: number, cy: number, s: number): string {
  const w = 9 * s;
  const h = 6 * s;
  return `M${cx - w} ${cy} Q${cx - w / 2} ${cy - h} ${cx} ${cy} Q${cx + w / 2} ${cy - h} ${cx + w} ${cy}`;
}

// Nuages au loin (mode clair) — position + échelle + opacité propre (plus
// proche/plus dense devant, plus loin/plus doux derrière).
const CLOUD_POSITIONS: Array<[number, number, number, number]> = [
  [86, 44, 1, 0.55],
  [232, 26, 0.75, 0.45],
  [372, 58, 0.9, 0.5],
  [26, 196, 0.7, 0.4],
  [150, 250, 0.85, 0.45],
  [286, 220, 0.65, 0.4],
];

/**
 * Fait s'éteindre puis se rallumer doucement un élément du ciel (courbe
 * sinusoïdale lente, jamais un clignotement brusque) — chaque étoile a son
 * propre délai/durée pour que le ciel scintille de façon désynchronisée,
 * pas comme un seul bloc qui pulse. Hors premium, reste fixe (opacité 1,
 * aucune animation lancée) pour ne rien changer au rendu d'origine.
 */
const AnimatedG = Animated.createAnimatedComponent(G);
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * ⚠️ Le scintillement est désactivé sur ANDROID UNIQUEMENT.
 *
 * Le ciel nocturne compte 79 étoiles, chacune animée ici en boucle INFINIE
 * (withRepeat(-1)) sur son opacité ; le ciel diurne n'en a aucune. D'où une
 * page Apprendre fluide en mode clair et lente en mode sombre — le symptôme
 * signalé, constaté sur Android et pas sur iOS.
 *
 * La différence vient du moteur de rendu : react-native-svg répercute sur
 * Android chaque changement de prop en traversée de l'arbre de vues, là où
 * iOS s'appuie sur Core Animation, qui encaisse ces 79 animations sans
 * ralentissement visible.
 *
 * On coupe donc le mouvement là où il coûte, et on le garde là où il ne pose
 * pas de problème : iOS conserve exactement le rendu d'origine. Sur Android
 * les étoiles restent ALLUMÉES en permanence — teintes premium, dégradés
 * radiaux et halo `starGlow` intacts, seul le mouvement disparaît.
 */
function Twinkle({ lit, delay, duration, floor = 0.15, transform, children }: {
  lit: boolean; delay: number; duration: number; floor?: number;
  transform?: string; children: React.ReactNode;
}) {
  const v = useSharedValue(1);
  const animate = lit && Platform.OS !== 'android';
  useEffect(() => {
    if (!animate) { v.value = 1; return; }
    v.value = withDelay(delay, withRepeat(
      withSequence(
        withTiming(floor, { duration, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }),
      ),
      -1, true,
    ));
  }, [animate, delay, duration, floor]);
  const animatedProps = useAnimatedProps(() => ({ opacity: v.value }));
  // Android : un <G> statique, sans pont d'animation monté du tout.
  if (!animate) return <G transform={transform}>{children}</G>;
  return <AnimatedG transform={transform} animatedProps={animatedProps}>{children}</AnimatedG>;
}

/** Nuage moelleux (mode clair) : plusieurs ellipses qui se chevauchent. */
function Cloud({ cx, cy, s, opacity, fill }: { cx: number; cy: number; s: number; opacity: number; fill: string }) {
  return (
    <G>
      <Ellipse cx={cx - 15 * s} cy={cy + 5 * s} rx={14 * s} ry={9 * s} fill={fill} opacity={opacity} />
      <Ellipse cx={cx + 15 * s} cy={cy + 5 * s} rx={16 * s} ry={10 * s} fill={fill} opacity={opacity} />
      <Ellipse cx={cx} cy={cy - 6 * s} rx={18 * s} ry={13 * s} fill={fill} opacity={opacity} />
      <Ellipse cx={cx} cy={cy + 7 * s} rx={27 * s} ry={9 * s} fill={fill} opacity={opacity} />
    </G>
  );
}

// ─── Panorama de La Mecque en arrière-plan ────────────────────────────────────
// memo : ~250 éléments SVG — on ne le re-rend JAMAIS tant que la taille/le
// thème ne changent pas (sinon chaque setState de l'écran redessine tout).
const MeccaSkyline = memo(function MeccaSkyline({ width, height, color, shadowColor, opacity, lit, isDark }: { width: number; height: number; color: string; shadowColor: string; opacity: number; lit?: boolean; isDark?: boolean }) {
  const c = color;       // couleur des traits
  const op = opacity;    // opacité globale
  // Premium : la lune/le soleil et les étoiles du ciel s'allument avec de
  // vraies teintes (blanc chaud, or, blanc bleuté…) et une opacité renforcée
  // — le reste du panorama (sol, minarets, tour) ne change pas.
  const moonCel = lit ? MOON_GLOW : c;
  const moonDiscFill = lit ? 'url(#moonGlow)' : c;
  const moonHaloFill = lit ? 'url(#moonHalo)' : c;
  // Mode clair : soleil (même position que la lune) + oiseaux au loin, à la
  // place du ciel étoilé — le soleil s'illumine en premium, les oiseaux
  // restent de simples silhouettes (rien à « allumer » sur un oiseau).
  const sunCel = lit ? '#FFA500' : c;
  const sunDiscFill = lit ? 'url(#sunGlow)' : c;
  const sunHaloFill = lit ? 'url(#sunHalo)' : c;
  const sunHighlight = lit ? '#FFFFFF' : c;
  // Masjid al-Haram + Kaaba : pierre claire/dômes verts-dorés le jour, tons
  // bleu-violet + lueur dorée la nuit — silhouette plate (fill=c) hors premium.
  const mosqueWall = lit ? (isDark ? '#4A4468' : '#EFE4CC') : c;
  const mosqueDomeWhite = lit ? (isDark ? '#6B658C' : '#F5F1E4') : c;
  const mosqueDomeGreen = lit ? (isDark ? '#2E6B52' : '#1B6B4A') : c;
  const mosqueGold = lit ? (isDark ? '#FFD700' : '#F0A41E') : c;
  const mosqueGoldDark = lit ? (isDark ? '#D4AF37' : '#C9860F') : c;
  const kaabaFill = lit ? (isDark ? '#0B0B10' : '#1A1A1A') : c;
  const kaabaBand = lit ? '#FFD700' : c;
  // Comme le ciel : boostee au-dessus de l'opacite discrete du reste des
  // batiments quand premium, pour que les couleurs se voient vraiment.
  const mosqueOpacity = lit ? 0.95 : op;
  let starTint = 0;
  const starCel = () => (lit ? STAR_COLORS[starTint++ % STAR_COLORS.length] : c);
  let starGradTint = 0;
  // Étoiles à 5 branches : cœur blanc éclatant qui se teinte vers les bords
  // (au lieu d'un simple aplat) + halo lumineux derrière, pour un vrai effet
  // de brillance plutôt qu'une silhouette plate.
  const starGradFill = () => (lit ? `url(#starGrad${starGradTint++ % 5})` : c);
  const bo = (base: number) => (lit ? Math.min(1, base + 0.4) : base);
  // Le ciel (lune+etoiles) est rendu dans un <Svg> SEPARE du reste du
  // panorama pour pouvoir, en premium, monter son opacite tres au-dessus
  // de celle (discrete) des batiments — sinon l'opacite globale du groupe
  // parent plafonnerait tout le monde, batiments compris.
  const skyOpacity = lit ? 0.95 : op;

  // viewBox 400×700 — on étire sur toute la surface
  return (
    <>
      {/* Ciel : lune + etoiles. Svg SEPARE des batiments pour pouvoir monter
          son opacite bien au-dessus de celle du panorama en premium. */}
      <Svg
        width={width}
        height={height}
        viewBox="0 0 400 700"
        preserveAspectRatio="xMidYMax meet"
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
        opacity={skyOpacity}
      >
      <Defs>
        <RadialGradient id="moonGlow" cx="38%" cy="35%" r="65%">
          <Stop offset="0%" stopColor="#FFFBEA" stopOpacity={1} />
          <Stop offset="55%" stopColor="#FFE9A8" stopOpacity={1} />
          <Stop offset="100%" stopColor="#FFC857" stopOpacity={1} />
        </RadialGradient>
        <RadialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#FFF6D8" stopOpacity={0.9} />
          <Stop offset="100%" stopColor="#FFF6D8" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="sunGlow" cx="42%" cy="38%" r="65%">
          <Stop offset="0%" stopColor="#FFFDE7" stopOpacity={1} />
          <Stop offset="55%" stopColor="#FFD54F" stopOpacity={1} />
          <Stop offset="100%" stopColor="#FF8F3C" stopOpacity={1} />
        </RadialGradient>
        <RadialGradient id="sunHalo" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#FFE29A" stopOpacity={0.9} />
          <Stop offset="100%" stopColor="#FFE29A" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="starGlow" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.85} />
          <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="starGrad0" cx="38%" cy="32%" r="70%">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={1} />
          <Stop offset="100%" stopColor="#FFD700" stopOpacity={1} />
        </RadialGradient>
        <RadialGradient id="starGrad1" cx="38%" cy="32%" r="70%">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={1} />
          <Stop offset="100%" stopColor="#FFC700" stopOpacity={1} />
        </RadialGradient>
        <RadialGradient id="starGrad2" cx="38%" cy="32%" r="70%">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={1} />
          <Stop offset="100%" stopColor="#FFE066" stopOpacity={1} />
        </RadialGradient>
        <RadialGradient id="starGrad3" cx="38%" cy="32%" r="70%">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={1} />
          <Stop offset="100%" stopColor="#FFB800" stopOpacity={1} />
        </RadialGradient>
        <RadialGradient id="starGrad4" cx="38%" cy="32%" r="70%">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={1} />
          <Stop offset="100%" stopColor="#FFDF7A" stopOpacity={1} />
        </RadialGradient>
      </Defs>
      {isDark ? (
        <>
      {/* ══ CIEL — croissants lunaires et étoiles ══ */}

      {/* ── GROSSE LUNE — haut droite ── */}
      {/* halo diffus — vrai dégradé lumineux plutôt qu'un aplat à faible opacité */}
      <Circle cx={318} cy={96} r={78} fill={moonHaloFill} opacity={bo(0.55)} />
      <Circle cx={318} cy={96} r={62} fill={moonHaloFill} opacity={bo(0.7)} />
      {/* disque principal */}
      <Circle cx={318} cy={96} r={50} fill={moonDiscFill} opacity={bo(0.72)} />
      {/* ombre (cratère lunaire simulé — disque décalé pour effet croissant partiel) */}
      <Circle cx={334} cy={87} r={43} fill={shadowColor} opacity={bo(0.85)} />
      {/* cratères légers */}
      <Circle cx={300} cy={78}  r={5.5}   fill={moonCel} opacity={bo(0.25)} />
      <Circle cx={308} cy={106} r={4} fill={moonCel} opacity={bo(0.20)} />
      <Circle cx={288} cy={94}  r={4.5}   fill={moonCel} opacity={bo(0.22)} />
      <Circle cx={302} cy={64}  r={3} fill={moonCel} opacity={bo(0.18)} />
      {/* petit éclat scintillant à côté de la lune */}
      {lit && (
        <Path
          d="M370,58 L372.4,64.6 L379,67 L372.4,69.4 L370,76 L367.6,69.4 L361,67 L367.6,64.6 Z"
          fill="#FFFFFF"
          opacity={0.85}
        />
      )}

      {/* ── Croissants (14 total) ── */}
      <Twinkle lit={!!lit} delay={0} duration={1900} floor={0.12} transform="translate(1.5,90.1)">

        <Path d="M42 48  A28 28 0 1 0 42 104  A20 20 0 1 1 42 48  Z" fill={starCel()} opacity={bo(0.92)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={191} duration={2037} floor={0.12} transform="translate(-100.7,248.4)">

        <Path d="M148 32 A16 16 0 1 0 148 64  A11 11 0 1 1 148 32 Z" fill={starCel()} opacity={bo(0.82)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={382} duration={2174} floor={0.12} transform="translate(-229.0,301.1)">

        <Path d="M310 28 A22 22 0 1 0 310 72  A15 15 0 1 1 310 28 Z" fill={starCel()} opacity={bo(0.88)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={573} duration={2311} floor={0.12} transform="translate(-253.9,-37.8)">

        <Path d="M368 90 A14 14 0 1 0 368 118 A10 10 0 1 1 368 90 Z" fill={starCel()} opacity={bo(0.78)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={764} duration={2448} floor={0.12} transform="translate(-188.1,13.3)">

        <Path d="M210 10 A18 18 0 1 0 210 46  A12 12 0 1 1 210 10 Z" fill={starCel()} opacity={bo(0.80)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={955} duration={2585} floor={0.12} transform="translate(-135.1,106.9)">

        <Path d="M264 55 A12 12 0 1 0 264 79  A8  8  0 1 1 264 55 Z" fill={starCel()} opacity={bo(0.75)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1146} duration={2722} floor={0.12} transform="translate(68.1,-68.3)">

        <Path d="M18  130 A10 10 0 1 0 18  150 A7  7  0 1 1 18  130 Z" fill={starCel()} opacity={bo(0.72)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1337} duration={2859} floor={0.12} transform="translate(32.1,74.7)">

        <Path d="M356 140 A13 13 0 1 0 356 166 A9  9  0 1 1 356 140 Z" fill={starCel()} opacity={bo(0.74)} />

      </Twinkle>
      {/* nouveaux croissants */}
      <Twinkle lit={!!lit} delay={1528} duration={2996} floor={0.12} transform="translate(266.0,178.6)">

        <Path d="M88  160 A11 11 0 1 0 88  182 A7.5 7.5 0 1 1 88  160 Z" fill={starCel()} opacity={bo(0.70)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={119} duration={3133} floor={0.12} transform="translate(-190.7,-82.8)">

        <Path d="M320 160 A10 10 0 1 0 320 180 A7  7  0 1 1 320 160 Z" fill={starCel()} opacity={bo(0.68)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={310} duration={1970} floor={0.12} transform="translate(246.2,216.5)">

        <Path d="M6   30  A9  9  0 1 0 6   48  A6  6  0 1 1 6   30  Z" fill={starCel()} opacity={bo(0.70)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={501} duration={2107} floor={0.12} transform="translate(-321.4,200.2)">

        <Path d="M390 170 A9  9  0 1 0 390 188 A6  6  0 1 1 390 170 Z" fill={starCel()} opacity={bo(0.65)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={692} duration={2244} floor={0.12} transform="translate(-165.3,32.0)">

        <Path d="M176 175 A10 10 0 1 0 176 195 A7  7  0 1 1 176 175 Z" fill={starCel()} opacity={bo(0.65)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={883} duration={2381} floor={0.12} transform="translate(-13.1,-122.7)">

        <Path d="M240 195 A8  8  0 1 0 240 211 A5.5 5.5 0 1 1 240 195 Z" fill={starCel()} opacity={bo(0.60)} />

      </Twinkle>

      {/* ── Étoiles à 5 branches (20 total) ── */}
      <Twinkle lit={!!lit} delay={0} duration={2000} floor={0.15} transform="translate(51.2,57.5)">
        <Circle cx={80.0} cy={54.0} r={19.2} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M78  52  L80 46  L82 52  L88 52  L83 56  L85 62  L80 58  L75 62  L77 56  L72 52  Z" fill={starGradFill()} opacity={bo(0.90)} />
        {lit && <Path d="M80.0,49.6 Q81.232,52.768 84.4,54.0 Q81.232,55.232 80.0,58.4 Q78.768,55.232 75.6,54.0 Q78.768,52.768 80.0,49.6 Z" fill="#FFFFFF" opacity={0.9} />}
      </Twinkle>
      <Twinkle lit={!!lit} delay={223} duration={2151} floor={0.15} transform="translate(100.8,35.0)">
        <Circle cx={95.5} cy={79.5} r={15.6} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M94  78  L95.5 73 L97 78  L102 78 L98 81  L99.5 86 L95.5 83 L91.5 86 L93 81  L89 78  Z" fill={starGradFill()} opacity={bo(0.78)} />
      </Twinkle>
      <Twinkle lit={!!lit} delay={446} duration={2302} floor={0.15} transform="translate(146.5,229.5)">
        <Circle cx={186.0} cy={53.5} r={16.8} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M184 52  L186 47 L188 52 L193 52 L189 55 L190.5 60 L186 57 L181.5 60 L183 55 L179 52 Z" fill={starGradFill()} opacity={bo(0.76)} />
      </Twinkle>
      <Twinkle lit={!!lit} delay={669} duration={2453} floor={0.15} transform="translate(9.8,166.3)">
        <Circle cx={129.5} cy={73.5} r={15.6} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M128 72  L129.5 67 L131 72 L136 72 L132 75 L133.5 80 L129.5 77 L125.5 80 L127 75 L123 72 Z" fill={starGradFill()} opacity={bo(0.72)} />
      </Twinkle>
      <Twinkle lit={!!lit} delay={892} duration={2604} floor={0.15} transform="translate(-274.2,243.7)">
        <Circle cx={344.0} cy={36.0} r={19.2} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M342 34  L344 28 L346 34 L352 34 L347 38 L349 44 L344 40 L339 44 L341 38 L336 34 Z" fill={starGradFill()} opacity={bo(0.82)} />
        {lit && <Path d="M344.0,31.6 Q345.232,34.768 348.4,36.0 Q345.232,37.232 344.0,40.4 Q342.768,37.232 339.6,36.0 Q342.768,34.768 344.0,31.6 Z" fill="#FFFFFF" opacity={0.9} />}
      </Twinkle>
      <Twinkle lit={!!lit} delay={1115} duration={2755} floor={0.15} transform="translate(-15.3,182.4)">
        <Circle cx={357.5} cy={69.5} r={15.6} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M356 68  L357.5 63 L359 68 L364 68 L360 71 L361.5 76 L357.5 73 L353.5 76 L355 71 L351 68 Z" fill={starGradFill()} opacity={bo(0.72)} />
      </Twinkle>
      <Twinkle lit={!!lit} delay={1338} duration={2906} floor={0.15} transform="translate(-189.8,70.2)">
        <Circle cx={197.5} cy={15.5} r={15.6} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M196 14  L197.5 9  L199 14 L204 14 L200 17 L201.5 22 L197.5 19 L193.5 22 L195 17 L191 14 Z" fill={starGradFill()} opacity={bo(0.72)} />
      </Twinkle>
      <Twinkle lit={!!lit} delay={1561} duration={3057} floor={0.15} transform="translate(-88.3,29.9)">
        <Circle cx={239.5} cy={31.5} r={15.6} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M238 30  L239.5 25 L241 30 L246 30 L242 33 L243.5 38 L239.5 35 L235.5 38 L237 33 L233 30 Z" fill={starGradFill()} opacity={bo(0.68)} />
      </Twinkle>
      <Twinkle lit={!!lit} delay={84} duration={2008} floor={0.15} transform="translate(-299.4,52.2)">
        <Circle cx={383.5} cy={59.5} r={15.6} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M382 58  L383.5 53 L385 58 L390 58 L386 61 L387.5 66 L383.5 63 L379.5 66 L381 61 L377 58 Z" fill={starGradFill()} opacity={bo(0.70)} />
        {lit && <Path d="M383.5,55.9 Q384.508,58.492 387.1,59.5 Q384.508,60.508 383.5,63.1 Q382.492,60.508 379.9,59.5 Q382.492,58.492 383.5,55.9 Z" fill="#FFFFFF" opacity={0.9} />}
      </Twinkle>
      <Twinkle lit={!!lit} delay={307} duration={2159} floor={0.15} transform="translate(129.1,-7.1)">
        <Circle cx={37.5} cy={149.5} r={15.6} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M36  148 L37.5 143 L39 148 L44 148 L40 151 L41.5 156 L37.5 153 L33.5 156 L35 151 L31 148 Z" fill={starGradFill()} opacity={bo(0.68)} />
      </Twinkle>
      <Twinkle lit={!!lit} delay={530} duration={2310} floor={0.15} transform="translate(104.5,248.1)">
        <Circle cx={167.5} cy={111.5} r={15.6} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M166 110 L167.5 105 L169 110 L174 110 L170 113 L171.5 118 L167.5 115 L163.5 118 L165 113 L161 110 Z" fill={starGradFill()} opacity={bo(0.65)} />
      </Twinkle>
      <Twinkle lit={!!lit} delay={753} duration={2461} floor={0.15} transform="translate(6.3,195.9)">
        <Circle cx={291.5} cy={96.5} r={15.6} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M290 95  L291.5 90 L293 95 L298 95 L294 98 L295.5 103 L291.5 100 L287.5 103 L289 98 L285 95 Z" fill={starGradFill()} opacity={bo(0.65)} />
      </Twinkle>
      {/* nouvelles étoiles */}
      <Twinkle lit={!!lit} delay={976} duration={2612} floor={0.15} transform="translate(197.4,133.1)">
        <Circle cx={51.5} cy={171.5} r={15.6} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M50  170 L51.5 165 L53 170 L58 170 L54 173 L55.5 178 L51.5 175 L47.5 178 L49 173 L45 170 Z" fill={starGradFill()} opacity={bo(0.65)} />
        {lit && <Path d="M51.5,167.9 Q52.508,170.492 55.1,171.5 Q52.508,172.508 51.5,175.1 Q50.492,172.508 47.9,171.5 Q50.492,170.492 51.5,167.9 Z" fill="#FFFFFF" opacity={0.9} />}
      </Twinkle>
      <Twinkle lit={!!lit} delay={1199} duration={2763} floor={0.15} transform="translate(-106.7,-36.6)">
        <Circle cx={331.5} cy={181.5} r={15.6} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M330 180 L331.5 175 L333 180 L338 180 L334 183 L335.5 188 L331.5 185 L327.5 188 L329 183 L325 180 Z" fill={starGradFill()} opacity={bo(0.62)} />
      </Twinkle>
      <Twinkle lit={!!lit} delay={1422} duration={2914} floor={0.15} transform="translate(30.8,-160.8)">
        <Circle cx={113.5} cy={191.5} r={15.6} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M112 190 L113.5 185 L115 190 L120 190 L116 193 L117.5 198 L113.5 195 L109.5 198 L111 193 L107 190 Z" fill={starGradFill()} opacity={bo(0.60)} />
      </Twinkle>
      <Twinkle lit={!!lit} delay={1645} duration={3065} floor={0.15} transform="translate(-193.4,29.5)">
        <Circle cx={271.5} cy={166.5} r={15.6} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M270 165 L271.5 160 L273 165 L278 165 L274 168 L275.5 173 L271.5 170 L267.5 173 L269 168 L265 165 Z" fill={starGradFill()} opacity={bo(0.62)} />
      </Twinkle>
      <Twinkle lit={!!lit} delay={168} duration={2016} floor={0.15} transform="translate(15.3,2.3)">
        <Circle cx={15.5} cy={61.5} r={15.6} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M14  60  L15.5 55  L17 60  L22 60  L18 63  L19.5 68  L15.5 65  L11.5 68  L13 63  L9  60  Z" fill={starGradFill()} opacity={bo(0.68)} />
        {lit && <Path d="M15.5,57.9 Q16.508,60.492 19.1,61.5 Q16.508,62.508 15.5,65.1 Q14.491999999999999,62.508 11.9,61.5 Q14.491999999999999,60.492 15.5,57.9 Z" fill="#FFFFFF" opacity={0.9} />}
      </Twinkle>
      <Twinkle lit={!!lit} delay={391} duration={2167} floor={0.15} transform="translate(-47.5,324.5)">
        <Circle cx={395.0} cy={51.5} r={12.0} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M394 50  L395.5 45 L397 50 L400 50 L397 53 L398.5 58 L395.5 55 L392 58 L393.5 53 L390 50 Z" fill={starGradFill()} opacity={bo(0.65)} />
      </Twinkle>
      <Twinkle lit={!!lit} delay={614} duration={2318} floor={0.15} transform="translate(158.5,200.7)">
        <Circle cx={155.5} cy={141.5} r={15.6} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M154 140 L155.5 135 L157 140 L162 140 L158 143 L159.5 148 L155.5 145 L151.5 148 L153 143 L149 140 Z" fill={starGradFill()} opacity={bo(0.60)} />
      </Twinkle>
      <Twinkle lit={!!lit} delay={837} duration={2469} floor={0.15} transform="translate(-128.3,194.6)">
        <Circle cx={247.5} cy={131.5} r={15.6} fill="url(#starGlow)" opacity={lit ? 0.8 : 0} />
        <Path d="M246 130 L247.5 125 L249 130 L254 130 L250 133 L251.5 138 L247.5 135 L243.5 138 L245 133 L241 130 Z" fill={starGradFill()} opacity={bo(0.62)} />
      </Twinkle>

      {/* ── Points lumineux (45 total) ── */}
      <Twinkle lit={!!lit} delay={0} duration={1600} floor={0.1}>

        <Circle cx={320.1} cy={188.5} r={2.8} fill={starCel()} opacity={bo(0.82)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={137} duration={1689} floor={0.1}>

        <Circle cx={86.6} cy={140.2} r={2.2} fill={starCel()} opacity={bo(0.75)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={274} duration={1778} floor={0.1}>

        <Circle cx={234.0} cy={62.6} r={1.8} fill={starCel()} opacity={bo(0.70)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={411} duration={1867} floor={0.1}>

        <Circle cx={297.3} cy={191.1} r={2.0} fill={starCel()} opacity={bo(0.70)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={548} duration={1956} floor={0.1}>

        <Circle cx={109.0} cy={175.9} r={2.4} fill={starCel()} opacity={bo(0.78)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={685} duration={2045} floor={0.1}>

        <Circle cx={357.7} cy={14.1} r={1.8} fill={starCel()} opacity={bo(0.72)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={822} duration={2134} floor={0.1}>

        <Circle cx={388.2} cy={395.9} r={2.6} fill={starCel()} opacity={bo(0.78)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={959} duration={2223} floor={0.1}>

        <Circle cx={29.9} cy={124.0} r={2.0} fill={starCel()} opacity={bo(0.72)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1096} duration={2312} floor={0.1}>

        <Circle cx={11.1} cy={141.4} r={2.2} fill={starCel()} opacity={bo(0.70)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1233} duration={2401} floor={0.1}>

        <Circle cx={101.1} cy={228.3} r={1.8} fill={starCel()} opacity={bo(0.68)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1370} duration={2490} floor={0.1}>

        <Circle cx={87.3} cy={230.3} r={1.9} fill={starCel()} opacity={bo(0.68)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1507} duration={2579} floor={0.1}>

        <Circle cx={354.6} cy={279.9} r={2.4} fill={starCel()} opacity={bo(0.72)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1644} duration={2668} floor={0.1}>

        <Circle cx={171.0} cy={8.8} r={2.2} fill={starCel()} opacity={bo(0.70)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1781} duration={2757} floor={0.1}>

        <Circle cx={361.2} cy={315.3} r={1.8} fill={starCel()} opacity={bo(0.65)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={118} duration={2846} floor={0.1}>

        <Circle cx={223.2} cy={12.0} r={1.9} fill={starCel()} opacity={bo(0.65)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={255} duration={2935} floor={0.1}>

        <Circle cx={104.5} cy={277.0} r={1.7} fill={starCel()} opacity={bo(0.62)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={392} duration={1624} floor={0.1}>

        <Circle cx={262.4} cy={12.2} r={2.0} fill={starCel()} opacity={bo(0.65)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={529} duration={1713} floor={0.1}>

        <Circle cx={300.4} cy={379.5} r={1.6} fill={starCel()} opacity={bo(0.60)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={666} duration={1802} floor={0.1}>

        <Circle cx={18.1} cy={186.6} r={1.8} fill={starCel()} opacity={bo(0.65)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={803} duration={1891} floor={0.1}>

        <Circle cx={209.8} cy={149.1} r={1.5} fill={starCel()} opacity={bo(0.60)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={940} duration={1980} floor={0.1}>

        <Circle cx={179.9} cy={85.0} r={2.4} fill={starCel()} opacity={bo(0.70)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1077} duration={2069} floor={0.1}>

        <Circle cx={50.0} cy={251.4} r={1.7} fill={starCel()} opacity={bo(0.62)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1214} duration={2158} floor={0.1}>

        <Circle cx={41.6} cy={303.9} r={1.9} fill={starCel()} opacity={bo(0.62)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1351} duration={2247} floor={0.1}>

        <Circle cx={327.8} cy={208.9} r={1.6} fill={starCel()} opacity={bo(0.58)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1488} duration={2336} floor={0.1}>

        <Circle cx={381.4} cy={20.1} r={2.1} fill={starCel()} opacity={bo(0.65)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1625} duration={2425} floor={0.1}>

        <Circle cx={206.9} cy={174.0} r={1.7} fill={starCel()} opacity={bo(0.60)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1762} duration={2514} floor={0.1}>

        <Circle cx={111.0} cy={11.9} r={1.8} fill={starCel()} opacity={bo(0.60)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={99} duration={2603} floor={0.1}>

        <Circle cx={109.7} cy={252.4} r={1.6} fill={starCel()} opacity={bo(0.58)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={236} duration={2692} floor={0.1}>

        <Circle cx={266.6} cy={228.5} r={1.9} fill={starCel()} opacity={bo(0.60)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={373} duration={2781} floor={0.1}>

        <Circle cx={381.1} cy={151.6} r={1.7} fill={starCel()} opacity={bo(0.58)} />

      </Twinkle>
      {/* supplémentaires */}
      <Twinkle lit={!!lit} delay={510} duration={2870} floor={0.1}>

        <Circle cx={295.1} cy={216.3} r={1.5} fill={starCel()} opacity={bo(0.58)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={647} duration={2959} floor={0.1}>

        <Circle cx={19.9} cy={349.7} r={1.4} fill={starCel()} opacity={bo(0.55)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={784} duration={1648} floor={0.1}>

        <Circle cx={284.7} cy={318.7} r={1.6} fill={starCel()} opacity={bo(0.55)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={921} duration={1737} floor={0.1}>

        <Circle cx={372.2} cy={340.2} r={1.5} fill={starCel()} opacity={bo(0.55)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1058} duration={1826} floor={0.1}>

        <Circle cx={108.1} cy={338.9} r={1.4} fill={starCel()} opacity={bo(0.52)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1195} duration={1915} floor={0.1}>

        <Circle cx={133.4} cy={338.9} r={1.7} fill={starCel()} opacity={bo(0.58)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1332} duration={2004} floor={0.1}>

        <Circle cx={294.5} cy={258.3} r={1.3} fill={starCel()} opacity={bo(0.52)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1469} duration={2093} floor={0.1}>

        <Circle cx={149.3} cy={374.2} r={1.6} fill={starCel()} opacity={bo(0.56)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1606} duration={2182} floor={0.1}>

        <Circle cx={114.8} cy={155.5} r={1.5} fill={starCel()} opacity={bo(0.54)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={1743} duration={2271} floor={0.1}>

        <Circle cx={301.4} cy={347.6} r={1.8} fill={starCel()} opacity={bo(0.58)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={80} duration={2360} floor={0.1}>

        <Circle cx={169.5} cy={131.1} r={1.6} fill={starCel()} opacity={bo(0.65)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={217} duration={2449} floor={0.1}>

        <Circle cx={87.4} cy={75.9} r={2.0} fill={starCel()} opacity={bo(0.68)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={354} duration={2538} floor={0.1}>

        <Circle cx={15.2} cy={242.7} r={1.8} fill={starCel()} opacity={bo(0.65)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={491} duration={2627} floor={0.1}>

        <Circle cx={195.6} cy={24.5} r={1.5} fill={starCel()} opacity={bo(0.62)} />

      </Twinkle>
      <Twinkle lit={!!lit} delay={628} duration={2716} floor={0.1}>

        <Circle cx={7.5} cy={285.4} r={1.4} fill={starCel()} opacity={bo(0.60)} />

      </Twinkle>

        </>
      ) : (
        <>
      {/* ══ JOUR — soleil, nuages et oiseaux au loin (mode clair) ══ */}

      {/* ── SOLEIL — même position que la lune en mode sombre ── */}
      <Circle cx={318} cy={96} r={78} fill={sunHaloFill} opacity={bo(0.5)} />
      <Circle cx={318} cy={96} r={60} fill={sunHaloFill} opacity={bo(0.65)} />
      {/* rayons (sous le disque, pour que leur base soit masquée proprement) */}
      {SUN_RAYS.map((r, i) => (
        <Line key={i} x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} stroke={sunCel} strokeWidth={3} strokeLinecap="round" opacity={bo(0.6)} />
      ))}
      <Circle cx={318} cy={96} r={44} fill={sunDiscFill} opacity={bo(0.9)} />
      {/* éclat (reflet clair, décalé vers le haut-gauche du disque) */}
      <Circle cx={306} cy={84} r={12} fill={sunHighlight} opacity={bo(0.35)} />

      {/* ── NUAGES au loin ── */}
      {CLOUD_POSITIONS.map(([cx, cy, s, op], i) => (
        <Cloud key={i} cx={cx} cy={cy} s={s} opacity={op} fill={c} />
      ))}

      {/* ── OISEAUX au loin (silhouettes en "M") ── */}
      {BIRD_POSITIONS.map(([bx, by, s], i) => (
        <Path key={i} d={birdPath(bx, by, s)} stroke={c} strokeWidth={1.6 * s} fill="none" strokeLinecap="round" opacity={0.55} />
      ))}
        </>
      )}
      </Svg>
      {/* Batiments : opacite fixe, jamais boostee par le premium. */}
      <Svg
        width={width}
        height={height}
        viewBox="0 0 400 700"
        preserveAspectRatio="xMidYMax meet"
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
        opacity={op}
      >
      {/* ══ SOL ══ */}
      <Rect x={0} y={640} width={400} height={60} fill={c} />
      {/* esplanade Mataaf */}
      <Ellipse cx={200} cy={645} rx={110} ry={14} fill={c} opacity={0.5} />

      {/* ══ ABRAJ AL-BAIT — Tour de l'Horloge (centre) ══ */}
      {/* socle */}
      <Rect x={170} y={560} width={60} height={80} fill={c} />
      {/* tours latérales du complexe */}
      <Rect x={145} y={580} width={28} height={60} fill={c} opacity={0.7} />
      <Rect x={227} y={580} width={28} height={60} fill={c} opacity={0.7} />
      {/* fût principal */}
      <Rect x={182} y={300} width={36} height={260} fill={c} />
      {/* renforcements horizontaux */}
      <Rect x={178} y={380} width={44} height={6}  fill={c} opacity={0.6} />
      <Rect x={178} y={440} width={44} height={6}  fill={c} opacity={0.6} />
      <Rect x={178} y={500} width={44} height={6}  fill={c} opacity={0.6} />
      {/* bloc horloge */}
      <Rect x={174} y={240} width={52} height={62} fill={c} />
      {/* cadran horloge — cercle */}
      <Circle cx={200} cy={270} r={22} fill="none" stroke={c} strokeWidth={3} />
      {/* aiguilles */}
      <Line x1={200} y1={270} x2={200} y2={252} stroke={c} strokeWidth={2.5} strokeLinecap="round" />
      <Line x1={200} y1={270} x2={214} y2={274} stroke={c} strokeWidth={2} strokeLinecap="round" />
      {/* flèche de la tour */}
      <Path d="M192 240 L200 200 L208 240 Z" fill={c} />
      {/* croissant + étoile au sommet */}
      <Path d="M196 196 A6 6 0 1 0 196 207 A4 4 0 1 1 196 196 Z" fill={c} />
      <Circle cx={205} cy={199} r={2} fill={c} />
      {/* fenêtres tour principale */}
      {[320, 350, 390, 420, 460, 490, 520].map((y, i) => (
        <Rect key={i} x={188} y={y} width={8}  height={12} rx={1} fill={c} opacity={0.5} />
      ))}
      {[320, 350, 390, 420, 460, 490, 520].map((y, i) => (
        <Rect key={i} x={204} y={y} width={8}  height={12} rx={1} fill={c} opacity={0.5} />
      ))}

      {/* ══ IMMEUBLES ENVIRONNANTS ══ */}
      {/* gauche lointain */}
      <Rect x={0}   y={550} width={18} height={90}  fill={c} opacity={0.3} />
      <Rect x={22}  y={570} width={14} height={70}  fill={c} opacity={0.3} />
      {/* droite lointain */}
      <Rect x={382} y={550} width={18} height={90}  fill={c} opacity={0.3} />
      <Rect x={364} y={570} width={14} height={70}  fill={c} opacity={0.3} />
      {/* immeubles hôtels gauche */}
      <Rect x={44}  y={500} width={30} height={140} fill={c} opacity={0.35} />
      <Rect x={78}  y={520} width={22} height={120} fill={c} opacity={0.3} />
      {/* immeubles hôtels droite */}
      <Rect x={326} y={500} width={30} height={140} fill={c} opacity={0.35} />
      <Rect x={300} y={520} width={22} height={120} fill={c} opacity={0.3} />
      </Svg>

      {/* Masjid al-Haram + Kaaba : colore et detaille en premium (opacite
          boostee comme le ciel, independante des batiments discrets
          ci-dessus) — simple silhouette plate sinon. */}
      <Svg
        width={width}
        height={height}
        viewBox="0 0 400 700"
        preserveAspectRatio="xMidYMax meet"
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
        opacity={mosqueOpacity}
      >
      {/* ══ MINARETS DU MASJID AL-HARAM ══ */}
      {/* minaret 1 — loin gauche */}
      <Rect x={20}  y={490} width={14} height={150} fill={mosqueWall} opacity={bo(0.6)} />
      <Rect x={16}  y={530} width={22} height={5}   fill={mosqueGoldDark} opacity={bo(0.5)} />
      <Rect x={16}  y={570} width={22} height={5}   fill={mosqueGoldDark} opacity={bo(0.5)} />
      <Path d="M20 490 Q27 472 34 490 Z" fill={mosqueDomeWhite} opacity={bo(0.6)} />
      <Path d="M23 468 A4 4 0 1 0 23 476 A2.5 2.5 0 1 1 23 468 Z" fill={mosqueGold} opacity={bo(0.6)} />
      <Circle cx={31} cy={470} r={1.5} fill={mosqueGold} opacity={bo(0.6)} />

      {/* minaret 2 — gauche proche */}
      <Rect x={78}  y={460} width={16} height={180} fill={mosqueWall} opacity={bo(0.75)} />
      <Rect x={73}  y={502} width={26} height={5}   fill={mosqueGoldDark} opacity={bo(0.6)} />
      <Rect x={73}  y={548} width={26} height={5}   fill={mosqueGoldDark} opacity={bo(0.6)} />
      <Path d="M78 460 Q86 440 94 460 Z" fill={mosqueDomeGreen} opacity={bo(0.75)} />
      <Path d="M81 436 A4.5 4.5 0 1 0 81 445 A3 3 0 1 1 81 436 Z" fill={mosqueGold} opacity={bo(0.75)} />
      <Circle cx={91} cy={438} r={1.8} fill={mosqueGold} opacity={bo(0.75)} />

      {/* minaret 3 — gauche milieu */}
      <Rect x={132} y={430} width={14} height={210} fill={mosqueWall} opacity={bo(0.65)} />
      <Rect x={127} y={470} width={24} height={5}   fill={mosqueGoldDark} opacity={bo(0.55)} />
      <Rect x={127} y={520} width={24} height={5}   fill={mosqueGoldDark} opacity={bo(0.55)} />
      <Path d="M132 430 Q139 412 146 430 Z" fill={mosqueDomeWhite} opacity={bo(0.65)} />
      <Path d="M135 408 A4 4 0 1 0 135 416 A2.5 2.5 0 1 1 135 408 Z" fill={mosqueGold} opacity={bo(0.65)} />
      <Circle cx={143} cy={410} r={1.6} fill={mosqueGold} opacity={bo(0.65)} />

      {/* minaret 4 — droite milieu */}
      <Rect x={254} y={430} width={14} height={210} fill={mosqueWall} opacity={bo(0.65)} />
      <Rect x={249} y={470} width={24} height={5}   fill={mosqueGoldDark} opacity={bo(0.55)} />
      <Rect x={249} y={520} width={24} height={5}   fill={mosqueGoldDark} opacity={bo(0.55)} />
      <Path d="M254 430 Q261 412 268 430 Z" fill={mosqueDomeWhite} opacity={bo(0.65)} />
      <Path d="M257 408 A4 4 0 1 0 257 416 A2.5 2.5 0 1 1 257 408 Z" fill={mosqueGold} opacity={bo(0.65)} />
      <Circle cx={265} cy={410} r={1.6} fill={mosqueGold} opacity={bo(0.65)} />

      {/* minaret 5 — droite proche */}
      <Rect x={306} y={460} width={16} height={180} fill={mosqueWall} opacity={bo(0.75)} />
      <Rect x={301} y={502} width={26} height={5}   fill={mosqueGoldDark} opacity={bo(0.6)} />
      <Rect x={301} y={548} width={26} height={5}   fill={mosqueGoldDark} opacity={bo(0.6)} />
      <Path d="M306 460 Q314 440 322 460 Z" fill={mosqueDomeGreen} opacity={bo(0.75)} />
      <Path d="M309 436 A4.5 4.5 0 1 0 309 445 A3 3 0 1 1 309 436 Z" fill={mosqueGold} opacity={bo(0.75)} />
      <Circle cx={319} cy={438} r={1.8} fill={mosqueGold} opacity={bo(0.75)} />

      {/* minaret 6 — loin droite */}
      <Rect x={366} y={490} width={14} height={150} fill={mosqueWall} opacity={bo(0.6)} />
      <Rect x={362} y={530} width={22} height={5}   fill={mosqueGoldDark} opacity={bo(0.5)} />
      <Rect x={362} y={570} width={22} height={5}   fill={mosqueGoldDark} opacity={bo(0.5)} />
      <Path d="M366 490 Q373 472 380 490 Z" fill={mosqueDomeWhite} opacity={bo(0.6)} />
      <Path d="M369 468 A4 4 0 1 0 369 476 A2.5 2.5 0 1 1 369 468 Z" fill={mosqueGold} opacity={bo(0.6)} />
      <Circle cx={377} cy={470} r={1.5} fill={mosqueGold} opacity={bo(0.6)} />

      {/* ══ MASJID AL-HARAM — grande coupole + corps ══ */}
      {/* aile gauche */}
      <Rect x={40}  y={600} width={120} height={40} fill={mosqueWall} opacity={bo(0.5)} />
      {/* aile droite */}
      <Rect x={240} y={600} width={120} height={40} fill={mosqueWall} opacity={bo(0.5)} />
      {/* corps central */}
      <Rect x={120} y={580} width={160} height={60} fill={mosqueWall} opacity={bo(0.6)} />
      {/* grande coupole centrale */}
      <Path d="M150 580 Q200 530 250 580 Z" fill={mosqueDomeGreen} opacity={bo(0.9)} />
      <Circle cx={200} cy={528} r={2.4} fill={mosqueGold} opacity={bo(0.9)} />
      {/* petites coupoles */}
      <Path d="M120 600 Q137 582 154 600 Z" fill={mosqueDomeWhite} opacity={bo(0.75)} />
      <Path d="M246 600 Q263 582 280 600 Z" fill={mosqueDomeWhite} opacity={bo(0.75)} />
      {/* arches façade */}
      {[50, 76, 102, 302, 328, 354].map((x, i) => (
        <Path key={i} d={`M${x} 640 Q${x+13} 622 ${x+26} 640`} fill={mosqueWall} opacity={bo(0.4)} />
      ))}
      {[130, 155, 180, 205, 230].map((x, i) => (
        <Path key={i} d={`M${x} 640 Q${x+13} 618 ${x+26} 640`} fill={mosqueWall} opacity={bo(0.5)} />
      ))}

      {/* ── LA KAABA — au centre de l'esplanade (premium uniquement) ── */}
      {lit && (
        <>
          <Path d="M182 610 L191 601 L223 601 L214 610 Z" fill={kaabaFill} opacity={0.85} />
          <Rect x={182} y={610} width={32} height={30} fill={kaabaFill} />
          <Rect x={182} y={620} width={32} height={7} fill={kaabaBand} opacity={0.95} />
          <Rect x={194} y={628} width={8} height={12} fill={mosqueGoldDark} opacity={0.9} />
        </>
      )}
      </Svg>
    </>
  );
});

/** Décalage horizontal d'un nœud : le chemin serpente de part et d'autre de l'axe. */
const NODE_SHIFT = 70;
function nodeOffset(align: ParcoursNode['align']): number {
  if (align === 'left') return -NODE_SHIFT;
  if (align === 'right') return NODE_SHIFT;
  return 0;
}

/** Ce qu'enseigne une leçon : sourate + plage de versets, ou lettres de l'alphabet. */
function lessonContent(node: ParcoursNode, section: ParcoursSection): { sub: string; detail?: string } {
  const sourate = node.sourateNumero != null
    ? section.sourates.find((x) => x.numero === node.sourateNumero)
    : undefined;
  if (sourate || node.sourateNumero != null) {
    const a = node.versetDebut;
    const b = node.versetFin;
    const detail = a == null ? undefined
      : b == null || b === a ? t('parcours.verse', { a })
      : t('parcours.verses', { a, b });
    // Le titre backend est « Nom 3-4 » : on préfère le nom seul de la sourate.
    return { sub: sourate?.nom ?? node.titre ?? section.titre, detail };
  }
  return { sub: node.titre || section.titre };
}

/**
 * Bulle « COMMENCER » posée à côté du nœud touché, du côté où il reste de la
 * place. Elle est une sœur du nœud (et pas un enfant) : sur Android, un
 * enfant qui déborde de son parent ne reçoit pas les touchers.
 */
function LessonPopover({
  dx, title, sub, detail, onPress, T,
}: {
  dx: number; title: string; sub: string; detail?: string; onPress: () => void; T: Theme;
}) {
  const onRight = dx <= 0;
  const gap = 37 + 16;
  return (
    // Apparition en zoom à ressort quand on touche le badge.
    <Animated.View
      entering={ZoomIn.springify().damping(14).stiffness(220)}
      exiting={FadeOut.duration(120)}
      style={[
        styles.popover,
        { backgroundColor: T.cardBg, borderColor: T.border },
        onRight ? { left: '50%', marginLeft: dx + gap } : { right: '50%', marginRight: -dx + gap },
      ]}
    >
      <View
        style={[
          styles.popoverArrow,
          { backgroundColor: T.cardBg, borderColor: T.border },
          onRight ? { left: -7.5, borderLeftWidth: 1.5, borderBottomWidth: 1.5 } : { right: -7.5, borderRightWidth: 1.5, borderTopWidth: 1.5 },
        ]}
      />
      <Text style={[styles.popoverTitle, { color: T.text }]} numberOfLines={1}>{title}</Text>
      <Text style={[styles.popoverSub, { color: T.text }]} numberOfLines={2}>{sub}</Text>
      {!!detail && <Text style={[styles.popoverDetail, { color: T.textSecondary }]} numberOfLines={1}>{detail}</Text>}
      <Pressable onPress={onPress} style={({ pressed }) => [styles.popoverBtnWrap, pressed && { paddingBottom: 1, marginTop: 10 }]}>
        <View style={styles.popoverBtn}>
          <Text style={styles.popoverBtnText}>{t('parcours.start')}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

/**
 * Carte de la section en cours, FIXÉE en haut du parcours (sous la barre des
 * compteurs) : elle ne défile pas, et change de contenu quand les badges de la
 * section suivante arrivent en haut de la liste.
 */
function SectionCard({ section }: { section: ParcoursSection }) {
  const done = section.nodes.filter((n) => n.state === 'completed').length;
  const total = section.nodes.length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const [from, to] = section.degrade;
  return (
    <Animated.View key={section.id} style={styles.unitWrap} entering={FadeIn.duration(250)}>
      {/* Ombre « marche » : la carte repose sur un bord plus sombre. */}
      <View style={[styles.unitStep, { backgroundColor: shadeColor(to, -22) }]}>
        <LinearGradient
          colors={[shadeColor(from, 8), from, to]}
          locations={[0, 0.6, 1]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={styles.unitCard}
        >
          <View style={styles.unitGlow} pointerEvents="none" />
          <View style={styles.unitTop}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.unitKicker} numberOfLines={1}>{section.kicker}</Text>
              <Text style={styles.unitTitle} numberOfLines={2}>{section.titre}</Text>
              {!!section.sousTitre && (
                <Text style={styles.unitSub} numberOfLines={1}>{section.sousTitre}</Text>
              )}
            </View>
            <View style={styles.unitBadge}>
              <Feather name={section.headerIcon as any} size={22} color="#fff" />
            </View>
          </View>
          <View style={styles.unitProgRow}>
            <View style={styles.unitTrack}>
              <View style={[styles.unitFill, { width: `${pct}%` }]} />
            </View>
            <Text style={styles.unitCount}>{done}/{total}</Text>
          </View>
        </LinearGradient>
      </View>
    </Animated.View>
  );
}

/** Nœuds d'une section en zigzag, précédés d'un séparateur (sauf la 1re).
 *  memo : chaque section contient ~10 nœuds animés — on ne re-rend que si
 *  la section elle-même change (les données rafraîchies gardent le même id). */
const SectionBlock = memo(function SectionBlock({
  section,
  index,
  onLessonPress,
  theme,
  onActiveNodeLayout,
  openNodeId,
  onNodeTap,
}: {
  section: ParcoursSection;
  index: number;
  onLessonPress: (n: ParcoursNode) => void;
  /** Nœud dont la bulle est ouverte (null = aucune dans cette section). */
  openNodeId: string | null;
  onNodeTap: (n: ParcoursNode) => void;
  theme: Theme;
  /** Position Y du nœud actif DANS cette section (pour scroller pile dessus). */
  onActiveNodeLayout?: (yInSection: number) => void;
}) {
  // Offset vertical du bloc de nœuds dans la section.
  const pathYRef = useRef(0);

  return (
    <View style={styles.sectionWrap}>
      {/* Séparateur entre deux sections : la carte complète est fixée en haut
          de l'écran (SectionCard), ici on marque juste le passage. */}
      {index > 0 && (
        <View style={styles.sectionDivider}>
          <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
          <Text style={[styles.dividerText, { color: theme.textSecondary }]} numberOfLines={1}>
            {section.titre}
          </Text>
          <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
        </View>
      )}

      <View
        style={styles.path}
        // Y du bloc de nœuds dans la section (sous la carte d'en-tête). Additionné
        // à l'offset du nœud actif, ça donne sa position dans la section entière.
        onLayout={(e) => { pathYRef.current = e.nativeEvent.layout.y; }}
      >
        {section.nodes.map((node, i) => {
          const dx = nodeOffset(node.align);
          const active = node.state === 'active';
          const open = node.id === openNodeId;
          const content = open ? lessonContent(node, section) : null;
          return (
            <View
              key={node.id}
              style={[styles.nodeSlot, open && { zIndex: 2 }]}
              // Le nœud actif remonte sa position Y (relative à la section) pour
              // que le retap sur l'onglet scrolle exactement dessus.
              onLayout={
                active && onActiveNodeLayout
                  ? (e) => onActiveNodeLayout(pathYRef.current + e.nativeEvent.layout.y)
                  : undefined
              }
            >
              <View style={{ transform: [{ translateX: dx }] }}>
                <FlowerNode
                  node={node}
                  index={i}
                  isLast={i === section.nodes.length - 1}
                  isDark={theme.isDark}
                  accent={section.couleur}
                  onPress={onNodeTap}
                />
              </View>
              {content && (
                <LessonPopover
                  dx={dx}
                  title={t('parcours.lessonN', { n: node.lessonNumber ?? i + 1 })}
                  sub={content.sub}
                  detail={content.detail}
                  onPress={() => onLessonPress(node)}
                  T={theme}
                />
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
});

/** Carte « coffre quotidien » — affichée une fois par jour, en haut du parcours.
 *  Tirage et plafond 1×/jour jugés CÔTÉ SERVEUR ; si les cœurs sont déjà
 *  pleins, le serveur convertit la récompense en gemmes. */
/**
 * Bouton "coffre quotidien" FLOTTANT — reste fixe en bas à droite de l'écran
 * (par-dessus le parcours qui scrolle), se secoue en boucle pour attirer l'œil.
 * Au tap : réclame la récompense côté serveur puis délègue l'animation
 * d'ouverture (cadeau qui grossit → explose → contenu qui sort) à GiftModal,
 * la même que pour un cadeau admin. Disparaît ensuite jusqu'au lendemain.
 */
function DailyChestButton() {
  const [available, setAvailable] = useState(false);
  const [opening, setOpening] = useState(false);
  const showGift = useGiftModalStore((s) => s.show);
  const T = useTheme();

  useEffect(() => {
    fetchDailyChestAvailable().then(setAvailable).catch(() => setAvailable(false));
  }, []);

  // Secousse en boucle : légère rotation alternée + petit rebond vertical.
  const shake = useSharedValue(0);
  useEffect(() => {
    if (!available) return;
    shake.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 90, easing: Easing.inOut(Easing.quad) }),
        withTiming(-1, { duration: 90, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 90, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 90, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 900 }), // pause avant la prochaine secousse
      ),
      -1,
      false,
    );
  }, [available]);
  const shakeStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${shake.value * 12}deg` },
      { translateY: -Math.abs(shake.value) * 4 },
    ],
  }));

  if (!available) return null;

  const open = async () => {
    if (opening) return;
    setOpening(true);
    const reward = await claimDailyChestApi();
    setOpening(false);
    setAvailable(false); // le coffre disparaît, revient demain
    if (!reward) return;
    // Même animation que le cadeau admin : grossir → exploser → contenu.
    showGift(reward.type, reward.amount);
  };

  return (
    <Animated.View style={[chestStyles.floating, shakeStyle]}>
      <Pressable onPress={open} hitSlop={12} style={({ pressed }) => [chestStyles.step, pressed && { opacity: 0.9 }]}>
        <LinearGradient
          colors={['#FFD35C', '#F59F0B']}
          start={{ x: 0.3, y: 0 }}
          end={{ x: 0.7, y: 1 }}
          style={chestStyles.bubble}
        >
          <GiftGlyph />
        </LinearGradient>
        <View style={[chestStyles.dot, { borderColor: T.pageBg }]} />
      </Pressable>
    </Animated.View>
  );
}

/** Icône cadeau de la maquette : couvercle plein, boîte et nœud au trait. */
function GiftGlyph({ size = 26, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={3.5} y={8} width={17} height={5} rx={1.5} fill={color} stroke={color} strokeWidth={2} />
      <Path
        d="M5 13v6.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V13M12 8v13M12 8S9.5 3.5 7.5 5c-1.6 1.2.5 3 4.5 3zm0 0s2.5-4.5 4.5-3c1.6 1.2-.5 3-4.5 3z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const chestStyles = StyleSheet.create({
  // Flotte au-dessus du parcours, ancré en bas à droite (au-dessus de la tab bar).
  floating: {
    position: 'absolute', right: 16, bottom: 24, zIndex: 20,
  },
  // Socle foncé visible sous le rond (relief « bouton » de la maquette) + halo doré.
  step: {
    width: 56, height: 61, borderRadius: 28, backgroundColor: '#C27A06',
    shadowColor: '#FFC93D', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8,
  },
  bubble: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  // Pastille rouge « nouveau » en haut à droite, détourée de la couleur du fond.
  dot: {
    position: 'absolute', top: -2, right: -2, width: 16, height: 16, borderRadius: 8,
    backgroundColor: '#FF5D73', borderWidth: 2.5,
  },
});

/**
 * Abrege un compteur pour qu'il tienne dans sa pastille.
 *
 * Au-dela de 9 999, un XP ou un solde de gemmes occupe trop de place : a
 * quatre pastilles sur une rangee, « 124500 » faisait deborder la barre sur
 * un ecran de 360 px. « 124k » dit la meme chose en trois signes.
 *
 * Le seuil est a 10 000 et pas plus bas : en-dessous, le chiffre exact est
 * une information que l'utilisateur suit de pres (il voit ses XP monter).
 * Au-dela, l'ordre de grandeur suffit.
 */
function abrege(n: number): string {
  if (!Number.isFinite(n) || n < 10000) return String(n);
  // Seuil a 999 500 et non 1 000 000 : au-dessus, l'arrondi au millier
  // afficherait « 1000k » la ou « 1M » est attendu.
  if (n < 999500) {
    const milliers = n / 1000;
    // Une decimale jusqu'a 99,9k ; au-dela elle n'apporte plus rien.
    return milliers < 100
      ? `${milliers.toFixed(1).replace(/\.0$/, '')}k`
      : `${Math.round(milliers)}k`;
  }
  return `${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
}

/**
 * Un compteur de la barre du haut : pastille teintée + chiffre.
 *
 * Sans `onPress` (le cas des XP, qui n'ouvrent aucun écran), on rend une
 * View : pas de retour tactile sur un élément qui ne fait rien.
 */
function Counter({
  tint, icon, value, onPress, T,
}: {
  tint: string; icon: React.ReactNode; value: string; onPress?: () => void; T: Theme;
}) {
  const corps = (
    <>
      <View style={[styles.counterIcon, { backgroundColor: tint }]}>{icon}</View>
      <Text
        style={[styles.counterVal, { color: T.text }]}
        numberOfLines={1}
        // Sur un écran étroit, on laisse la police descendre plutôt que de
        // tronquer le chiffre : un compteur à moitié lu ne veut rien dire.
        adjustsFontSizeToFit
        minimumFontScale={0.75}
      >
        {value}
      </Text>
    </>
  );
  if (!onPress) return <View style={styles.counter}>{corps}</View>;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.counter, pressed && { opacity: 0.7, transform: [{ scale: 0.95 }] }]}
    >
      {corps}
    </Pressable>
  );
}

const WEEKDAY_KEYS = [
  'profil.weekday.mon', 'profil.weekday.tue', 'profil.weekday.wed',
  'profil.weekday.thu', 'profil.weekday.fri', 'profil.weekday.sat', 'profil.weekday.sun',
] as const;

const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * Carte « Cette semaine » : les jours actifs du lundi au dimanche.
 *
 * Les jours viennent de GET /me/activity (même cache que le calendrier du
 * profil). La semaine peut chevaucher deux mois : on charge alors les deux.
 * Le jour même compte aussi dès que la série a progressé localement, sans
 * attendre que le serveur l'ait enregistré.
 */
function WeekCard({ T, onPress }: { T: Theme; onPress: () => void }) {
  const streakDay = useUserStore((s) => s.streakDay);
  const now = new Date();
  const todayKey = dayKey(now);
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
  const months = Array.from(new Set(week.filter((d) => d <= now).map((d) => dayKey(d).slice(0, 7))));
  const monthsKey = months.join(',');

  const [activeDays, setActiveDays] = useState<Set<string>>(new Set());
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      Promise.all(
        monthsKey.split(',').map((m) =>
          swrFetch(`activity:${m}`, () => fetchActivity(m)).catch(() => [] as string[])),
      ).then((lists) => {
        if (!cancelled) setActiveDays(new Set(lists.flat()));
      });
      return () => { cancelled = true; };
    }, [monthsKey]),
  );

  const isActive = (d: Date) => activeDays.has(dayKey(d)) || (dayKey(d) === todayKey && streakDay === todayKey);
  const count = week.filter(isActive).length;

  const r = 18;
  const circ = 2 * Math.PI * r;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.weekCard, { backgroundColor: T.cardBg, borderColor: T.border }, pressed && { opacity: 0.9 }]}
    >
      <View style={styles.weekRing}>
        <Svg width={44} height={44} style={StyleSheet.absoluteFill}>
          <Circle cx={22} cy={22} r={r} stroke={T.selectorBg} strokeWidth={5} fill="none" />
          {count > 0 && (
            <Circle
              cx={22} cy={22} r={r} stroke="#F5B820" strokeWidth={5} fill="none"
              strokeDasharray={`${(count / 7) * circ} ${circ}`} transform="rotate(-90 22 22)"
            />
          )}
        </Svg>
        <Feather name="zap" size={17} color="#F5B820" />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[styles.weekTitle, { color: T.text }]} numberOfLines={1}>{t('parcours.weekTitle')}</Text>
        <Text style={[styles.weekSub, { color: T.textSecondary }]} numberOfLines={1}>{t('parcours.weekSub', { n: count })}</Text>
      </View>
      <View style={styles.weekDots}>
        {week.map((d, i) => {
          const on = isActive(d);
          const today = dayKey(d) === todayKey;
          return (
            <View
              key={i}
              style={[
                styles.weekDot,
                { backgroundColor: on ? '#FF9A3D' : T.selectorBg },
                today && !on && { borderWidth: 2, borderColor: '#FF9A3D' },
              ]}
            >
              <Text style={[styles.weekDotText, { color: on ? '#fff' : T.textSecondary }]}>{t(WEEKDAY_KEYS[i]!)}</Text>
            </View>
          );
        })}
      </View>
    </Pressable>
  );
}

export default function ParcoursScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const T = useTheme();
  const streak = useUserStore((s) => s.streak);
  const xp = useUserStore((s) => s.xp);
  const hearts = useUserStore((s) => s.hearts);
  const gems = useUserStore((s) => s.gems);
  const isPremium = useUserStore((s) => s.isPremium);
  const syncHearts = useUserStore((s) => s.syncHearts);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const listRef = useRef<FlatList<ParcoursSection>>(null);

  const [sections, setSections] = useState<ParcoursSection[]>([]);

  // Erreur du dernier chargement (null = OK) : sert à distinguer hors-ligne et panne serveur.
  const [loadError, setLoadError] = useState<unknown>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [canLoadMore, setCanLoadMore] = useState(true);
  const ITEMS_PER_PAGE = 5;

  // Liste complète dans l'ordre naturel (section 1, 2, 3…) + nb de sections affichées.
  const orderedRef = useRef<ParcoursSection[]>([]);
  const shownRef = useRef(0);
  // Index (dans la liste affichée) de la section active — pour l'auto-scroll.
  const [activeSectionIndex, setActiveSectionIndex] = useState<number | null>(null);
  // Section montrée par la carte fixe : la plus haute dont des badges sont
  // visibles. Suit le scroll ; avant toute mesure, c'est la section active.
  const [visibleSectionIndex, setVisibleSectionIndex] = useState<number | null>(null);
  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    const idx = viewableItems
      .filter((v) => v.isViewable && v.index != null)
      .map((v) => v.index as number);
    if (idx.length > 0) {
      const minIdx = Math.min(...idx);
      setVisibleSectionIndex((prev) => (prev === minIdx ? prev : minIdx));
    }
  }).current;
  // Dès qu'un pixel d'une section est visible elle compte : seuil à 10% avec délai
  // 100ms pour éviter de mitrailler des setState inutiles pendant le défilement Android.
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 10, minimumViewTime: 100 }).current;
  // Bulle « Commencer » : ouverte seulement au toucher d'un nœud (re-toucher la ferme).
  const [openNodeId, setOpenNodeId] = useState<string | null>(null);
  const toggleNode = useCallback((n: ParcoursNode) => {
    setOpenNodeId((cur) => (cur === n.id ? null : n.id));
  }, []);
  const hasAutoScrolledRef = useRef(false);

  /** Applique la liste complète en gardant le nb de sections déjà affichées. */
  const applyAll = useCallback((all: ParcoursSection[]) => {
    // On garde l'ordre naturel des sections (comme un vrai parcours) : pas de
    // réordonnancement, sinon les sections déjà terminées "disparaissent"
    // visuellement (elles se retrouvent après la section active au lieu d'avant).
    orderedRef.current = all;
    const activeIndex = all.findIndex((s) => s.nodes.some((n) => n.state === 'active'));
    // On affiche au moins jusqu'à la section active (+1 page), pour qu'elle
    // soit déjà montée quand on scrolle vers elle au premier chargement.
    const minCount = activeIndex >= 0 ? activeIndex + 1 : ITEMS_PER_PAGE;
    const count = Math.min(Math.max(shownRef.current, ITEMS_PER_PAGE, minCount), all.length);
    shownRef.current = count;
    setSections(all.slice(0, count));
    setCanLoadMore(count < all.length);
    setActiveSectionIndex(activeIndex >= 0 ? activeIndex : null);
  }, []);

  const loadSections = useCallback(async () => {
    setLoadError(null);
    try {
      // SWR : le cache est affiché immédiatement, le refresh arrive en fond.
      // Clé de cache incluant la langue : sinon un changement de langue en
      // session resservirait le cache figé dans l'ancienne langue.
      const lang = useUserStore.getState().language;
      const all = await swrFetch(`sections:${lang}`, () => fetchSections(lang), applyAll);
      applyAll(all);
    } catch (e) {
      // On ne montre l'erreur que si on n'a rien à afficher.
      if (orderedRef.current.length === 0) setLoadError(e ?? new Error('load failed'));
    } finally {
      setIsLoading(false);
    }
  }, [applyAll]);

  useFocusEffect(
    useCallback(() => {
      syncHearts();
      loadSections();
    }, [syncHearts, loadSections]),
  );

  // Une leçon terminée sans réseau vient d'être validée : la suivante s'ouvre.
  useEffect(() => onLessonSynced(() => { void loadSections(); }), [loadSections]);

  // Position Y du nœud actif à l'intérieur de sa section (remontée par
  // SectionBlock via onLayout) — permet de viser la LEÇON à faire, pas juste
  // le début de la section.
  const activeNodeYRef = useRef<number | null>(null);
  const handleActiveNodeLayout = useCallback((yInSection: number) => {
    activeNodeYRef.current = yInSection;
  }, []);

  /**
   * Scrolle jusqu'à la prochaine leçon à faire (le nœud actif). On vise la
   * section active puis, une fois qu'elle est à l'écran, on affine avec
   * l'offset exact du nœud pour le centrer.
   */
  const scrollToActiveSection = useCallback(() => {
    if (activeSectionIndex == null) return;
    listRef.current?.scrollToIndex({
      index: activeSectionIndex,
      animated: true,
      viewPosition: 0, // section calée en haut : base stable pour l'affinage
    });
    // Affinage : recentrer sur le nœud actif lui-même une fois le 1er scroll fait.
    const y = activeNodeYRef.current;
    if (y == null) return;
    setTimeout(() => {
      listRef.current?.scrollToIndex({
        index: activeSectionIndex,
        animated: true,
        viewPosition: 0,
        // Décale du haut de la section jusqu'au nœud, en le remontant un peu
        // au-dessus du centre pour qu'il soit bien visible.
        viewOffset: -Math.max(0, y - 160),
      });
    }, 320);
  }, [activeSectionIndex]);

  // Premier chargement : on rejoint directement là où on en est, sans avoir
  // à scroller manuellement depuis le tout début du parcours.
  useEffect(() => {
    if (hasAutoScrolledRef.current) return;
    if (activeSectionIndex == null) return;
    if (sections.length <= activeSectionIndex) return; // pas encore montée
    hasAutoScrolledRef.current = true;
    // Léger délai pour laisser le FlatList terminer son layout initial.
    const id = setTimeout(scrollToActiveSection, 50);
    return () => clearTimeout(id);
  }, [activeSectionIndex, sections.length, scrollToActiveSection]);

  // Retap sur l'onglet "Apprendre" alors qu'il est déjà actif → on ramène
  // l'utilisateur là où il en est dans son parcours.
  useEffect(() => {
    // @ts-expect-error événement custom émis par TabBar (pas dans le core event map)
    const unsubscribe = navigation.addListener('scrollToActive', scrollToActiveSection);
    return unsubscribe;
  }, [navigation, scrollToActiveSection]);

  // Pagination purement locale → instantanée (les données sont déjà en mémoire).
  const handleLoadMore = useCallback(() => {
    const ordered = orderedRef.current;
    if (shownRef.current >= ordered.length) return;
    shownRef.current = Math.min(shownRef.current + ITEMS_PER_PAGE, ordered.length);
    setSections(ordered.slice(0, shownRef.current));
    setCanLoadMore(shownRef.current < ordered.length);
  }, []);

  // useCallback : référence stable → les SectionBlock mémoïsés ne re-rendent pas.
  const openLesson = useCallback((node: ParcoursNode) => {
    if (node.state === 'locked') return;            // leçon verrouillée
    if (!isPremium && hearts <= 0) {                // plus de cœurs → blocage
      router.push('/(app)/lesson/out-of-hearts');
      return;
    }
    setOpenNodeId(null);
    router.push({
      pathname: '/(app)/lesson/play',
      params: node.lessonId ? { lessonId: node.lessonId } : undefined,
    });
  }, [isPremium, hearts, router]);

  const openNodeIdRef = useRef(openNodeId);
  openNodeIdRef.current = openNodeId;

  const renderItem = useCallback(
    ({ item, index }: { item: ParcoursSection; index: number }) => (
      <SectionBlock
        section={item}
        index={index}
        onLessonPress={openLesson}
        theme={T}
        onActiveNodeLayout={index === activeSectionIndex ? handleActiveNodeLayout : undefined}
        openNodeId={openNodeIdRef.current && item.nodes.some((x) => x.id === openNodeIdRef.current) ? openNodeIdRef.current : null}
        onNodeTap={toggleNode}
      />
    ),
    [openLesson, T, activeSectionIndex, handleActiveNodeLayout, toggleNode],
  );

  // Mémoïsé comme renderItem juste au-dessus : sans useCallback, le FlatList
  // reçoit une nouvelle référence à chaque render du composant et redémonte
  // ListFooterComponent (au lieu de le mettre à jour en place).

  const renderFooter = useCallback(() => {
    if (!canLoadMore) return <View style={{ height: 40 }} />;
    return (
      <View style={{ paddingVertical: 20, alignItems: 'center' }}>
        <ActivityIndicator size="small" color="#6B4DFF" />
      </View>
    );
  }, [canLoadMore]);

  return (
    <View style={[styles.screen, { backgroundColor: T.pageBg }]}>
      {/* Panorama décoratif : sur Android, on active la texture GPU matérielle
          (renderToHardwareTextureAndroid) maintenant que les étoiles ne s'animent
          plus sur Android (Twinkle est statique sur Android). Cela permet à Android
          de mettre en cache l'ensemble des ~250 tracés SVG dans une texture FBO au
          lieu de redessiner tous les vecteurs SVG à chaque frame de scroll. */}
      <View
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
        renderToHardwareTextureAndroid={Platform.OS === 'android'}
      >
        <MeccaSkyline
          width={width}
          height={height}
          color={T.skyline}
          shadowColor={T.skylineShadow}
          opacity={T.isDark ? 0.3 : 0.22}
          lit={isPremium}
          isDark={T.isDark}
        />
      </View>

      {/* Barre du haut : série, XP, gemmes et cœurs. Fixe, ne défile pas. */}
      <View
        style={[
          styles.topBar,
          {
            paddingTop: insets.top + 8,
            backgroundColor: T.isDark ? 'rgba(15,14,23,0.94)' : 'rgba(246,244,251,0.94)',
            borderBottomColor: T.border,
          },
        ]}
      >
        <View style={[styles.pill, { backgroundColor: T.cardBg, borderColor: T.border }]}>
          <Pressable
            onPress={() => router.push('/(app)/streak')}
            hitSlop={6}
            style={({ pressed }) => [styles.streakStep, pressed && { opacity: 0.85 }]}
          >
            <LinearGradient
              colors={['#FFA54A', '#F27A12', '#E2610A']}
              locations={[0, 0.6, 1]}
              start={{ x: 0.2, y: 0 }}
              end={{ x: 0.8, y: 1 }}
              style={styles.streakChip}
            >
              <View style={styles.streakIcon}>
                <FlameIcon size={16} color="#fff" />
              </View>
              <View>
                <Text style={styles.streakVal}>{abrege(streak)}</Text>
                <Text style={styles.streakLbl}>{t('parcours.days')}</Text>
              </View>
            </LinearGradient>
          </Pressable>
          <Counter
            T={T}
            tint={T.isDark ? 'rgba(245,184,32,0.16)' : '#FFF6D9'}
            icon={<Feather name="zap" size={15} color="#F5B820" />}
            value={abrege(xp)}
          />
          <View style={[styles.pillSep, { backgroundColor: T.border }]} />
          <Counter
            T={T}
            tint={T.isDark ? 'rgba(47,167,232,0.16)' : '#E4F4FD'}
            icon={<GemIcon size={14} color="#2FA7E8" />}
            value={abrege(gems)}
            onPress={() => router.push('/(app)/gems')}
          />
          <View style={[styles.pillSep, { backgroundColor: T.border }]} />
          <Counter
            T={T}
            tint={T.isDark ? 'rgba(240,80,60,0.16)' : '#FFE8E5'}
            icon={<Feather name="heart" size={15} color="#F0503C" />}
            value={isPremium ? '∞' : String(hearts)}
            onPress={() => router.push('/(app)/hearts')}
          />
        </View>
      </View>

      {!loadError && sections.length > 0 && (
        <View style={styles.stickySection}>
          <SectionCard section={sections[Math.min(visibleSectionIndex ?? activeSectionIndex ?? 0, sections.length - 1)]} />
          {/* « Cette semaine » reste fixe elle aussi, juste sous la section. */}
          <View style={styles.stickyWeek}>
            <WeekCard T={T} onPress={() => router.push('/(app)/streak')} />
          </View>
        </View>
      )}

      {loadError ? (
        // Rien en cache et chargement raté : écran hors-ligne (ou panne serveur).
        <OfflineState error={loadError} onRetry={loadSections} showOfflineExits context="learn" />
      ) : isLoading && sections.length === 0 ? (
        <View style={styles.scroll}>
          {Array.from({ length: 4 }).map((_, i) => (
            <SectionSkeleton key={i} theme={T} />
          ))}
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={sections}
          extraData={openNodeId}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.scroll}
          ListFooterComponent={renderFooter}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          scrollIndicatorInsets={{ bottom: 0 }}
          showsVerticalScrollIndicator={false}
          // Chaque section est très haute (~10 nœuds) : on rend peu d'items
          // à la fois et on décharge ceux hors écran.
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          windowSize={5}
          removeClippedSubviews
          // Les sections pas encore mesurées (hors fenêtre de rendu initiale)
          // font échouer scrollToIndex : on réessaie après le rendu approximatif.
          onScrollToIndexFailed={({ index }) => {
            setTimeout(() => {
              listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.2 });
            }, 100);
          }}
        />
      )}

      {/* Coffre quotidien flottant : toujours visible, ne scrolle pas. */}
      <DailyChestButton />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // ── Barre du haut ────────────────────────────────────────────────────────
  // Fond presque opaque : le panorama passe dessous sans gêner la lecture.
  topBar: { paddingHorizontal: 18, paddingBottom: 12, borderBottomWidth: 1, zIndex: 5 },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 2, height: 54,
    paddingLeft: 7, paddingRight: 6, borderRadius: 20, borderWidth: 1,
    shadowColor: '#1E1446', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.06, shadowRadius: 18, elevation: 2,
  },
  streakStep: { borderRadius: 14, paddingBottom: 3, backgroundColor: '#C2520A' },
  streakChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, height: 40,
    paddingLeft: 6, paddingRight: 12, borderRadius: 14,
  },
  streakIcon: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center', justifyContent: 'center',
  },
  streakVal: {
    fontFamily: 'Baloo2_800ExtraBold', fontSize: 17, lineHeight: 19, color: '#fff',
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  streakLbl: { fontFamily: 'Nunito_800ExtraBold', fontSize: 9, color: 'rgba(255,255,255,0.9)' },
  // `minWidth: 0` laisse le chiffre rétrécir au lieu de pousser ses voisins.
  counter: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  counterIcon: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  counterVal: {
    fontFamily: 'Baloo2_800ExtraBold', fontSize: 17, flexShrink: 1,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  pillSep: { width: 1, height: 22 },

  // ── Carte « Cette semaine » ──────────────────────────────────────────────
  weekCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    marginHorizontal: 16, marginTop: 14, paddingVertical: 10, paddingHorizontal: 14,
    borderRadius: 20, borderWidth: 1,
    shadowColor: '#1E1446', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.06, shadowRadius: 18, elevation: 2,
  },
  weekRing: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  weekTitle: { fontFamily: 'Baloo2_800ExtraBold', fontSize: 14, lineHeight: 17 },
  weekSub: { fontFamily: 'Nunito_700Bold', fontSize: 12 },
  weekDots: { flexDirection: 'row', gap: 4 },
  weekDot: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  weekDotText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 9 },

  scroll: { flexGrow: 1 },

  // ── Carte d'unité ────────────────────────────────────────────────────────
  sectionWrap: { width: '100%', alignItems: 'center' },
  unitWrap: { width: '100%', maxWidth: 520, paddingHorizontal: 16 },
  // Bloc fixe sous la barre du haut : carte de section puis « Cette semaine ».
  stickySection: { alignItems: 'center', paddingTop: 12, paddingBottom: 4, zIndex: 4 },
  stickyWeek: { width: '100%', maxWidth: 520 },
  sectionDivider: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    width: '100%', maxWidth: 520, paddingHorizontal: 24, marginTop: 18,
  },
  dividerLine: { flex: 1, height: 2, borderRadius: 1 },
  dividerText: { flexShrink: 1, fontFamily: 'Nunito_900Black', fontSize: 13 },
  unitStep: { borderRadius: 24, paddingBottom: 6 },
  unitCard: { borderRadius: 24, paddingVertical: 16, paddingLeft: 18, paddingRight: 16, overflow: 'hidden' },
  unitGlow: {
    position: 'absolute', right: -30, top: -40, width: 150, height: 150, borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  unitTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  unitKicker: { fontFamily: 'Nunito_900Black', fontSize: 11, letterSpacing: 1.3, color: 'rgba(255,255,255,0.85)' },
  unitTitle: { fontFamily: 'Baloo2_800ExtraBold', fontSize: 24, lineHeight: 28, color: '#fff', marginTop: 4 },
  unitSub: { fontFamily: 'Nunito_700Bold', fontSize: 13, color: 'rgba(255,255,255,0.9)', marginTop: 2 },
  unitBadge: {
    width: 46, height: 46, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  unitProgRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  unitTrack: { flex: 1, height: 10, borderRadius: 5, backgroundColor: 'rgba(0,0,0,0.18)', overflow: 'hidden' },
  unitFill: { height: '100%', borderRadius: 5, backgroundColor: '#fff' },
  unitCount: { fontFamily: 'Nunito_900Black', fontSize: 12, color: '#fff' },

  skeletonCard: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    marginHorizontal: 18, marginTop: 22,
    paddingHorizontal: 18, paddingVertical: 18, borderRadius: 24,
    width: '100%', maxWidth: 520, alignSelf: 'center',
  },
  skeletonIcon: { width: 56, height: 56, borderRadius: 18 },
  skeletonLine: { height: 12, borderRadius: 6 },

  // ── Chemin et nœuds ──────────────────────────────────────────────────────
  path: { alignItems: 'center', paddingTop: 30, paddingBottom: 20, width: '100%' },
  nodeSlot: { width: '100%', height: 108, alignItems: 'center', justifyContent: 'flex-start' },
  flower: { width: 74, height: 74, alignItems: 'center', justifyContent: 'center' },
  flowerSvg: { position: 'absolute', left: -15, top: -15 },
  // Ombre au sol : 66×14 de la maquette élargie de 8 px par côté pour le flou.
  flowerFloor: { position: 'absolute', left: -4, bottom: -24 },
  flowerGlyphShadow: { position: 'absolute', transform: [{ translateY: 1.5 }] },

  popover: {
    position: 'absolute', top: -4, width: 148,
    paddingTop: 10, paddingBottom: 10, paddingHorizontal: 11, borderRadius: 18, borderWidth: 1.5,
    shadowColor: '#1E1446', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.14, shadowRadius: 28, elevation: 8,
  },
  popoverArrow: { position: 'absolute', top: 36, width: 13, height: 13, transform: [{ rotate: '45deg' }] },
  popoverTitle: { fontFamily: 'Baloo2_800ExtraBold', fontSize: 15, lineHeight: 18 },
  popoverSub: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12, lineHeight: 15, marginTop: 2 },
  popoverDetail: { fontFamily: 'Nunito_700Bold', fontSize: 11, marginTop: 1 },
  popoverBtnWrap: { marginTop: 8, borderRadius: 11, paddingBottom: 3, backgroundColor: '#4A2FC4' },
  popoverBtn: { height: 32, borderRadius: 11, backgroundColor: '#6B4DFF', alignItems: 'center', justifyContent: 'center' },
  popoverBtnText: { fontFamily: 'Baloo2_800ExtraBold', fontSize: 13.5, color: '#fff', letterSpacing: 0.4 },
});
