import { Image } from 'react-native'
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg'
import { useStore } from '../lib/store'
import { useTheme } from './theme'

/** Covers shipped with the app, stored on the profile as "c:<name>". */
export const COVERS: Record<string, number> = {
  meadow: require('../../assets/covers/meadow.jpg'), window: require('../../assets/covers/window.jpg'),
  night: require('../../assets/covers/night.jpg'), pond: require('../../assets/covers/pond.jpg'),
}

/** Whatever the profile's cover is: a built-in picture, the user's photo, or the default wash. */
export function CoverImage({ value }: { value?: string }) {
  if (!value) return <DefaultCover />
  return <Image source={value.startsWith('c:') ? COVERS[value.slice(2)] : { uri: value }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
}

/**
 * The default profile cover: a quiet wash of soft light in the main colour, like an iOS wallpaper,
 * melting into the page so there is no hard edge.
 */
export function DefaultCover() {
  const { c, dark } = useTheme()
  const mono = useStore().data.settings.accent === 'mono'
  const glow = (id: string, color: string, cx: string, cy: string, r: string, opacity: number) => (
    <RadialGradient id={id} cx={cx} cy={cy} r={r}>
      <Stop offset="0" stopColor={color} stopOpacity={opacity} />
      <Stop offset="1" stopColor={color} stopOpacity={0} />
    </RadialGradient>
  )
  const k = dark ? 0.55 : 1
  return (
    <Svg width="100%" height="100%">
      <Defs>
        {glow('a', c.accent, '15%', '10%', '75%', 0.55 * k)}
        {glow('b', mono ? c.faint : '#f5b7a0', '90%', '0%', '65%', 0.6 * k)}
        {glow('d', mono ? c.muted : '#a9c4f0', '65%', '85%', '60%', 0.45 * k)}
        <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.78" stopColor={c.bg} stopOpacity={0} />
          <Stop offset="1" stopColor={c.bg} stopOpacity={1} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={c.accentSoft} />
      {['a', 'b', 'd', 'fade'].map((id) => <Rect key={id} width="100%" height="100%" fill={`url(#${id})`} />)}
    </Svg>
  )
}
