import { useId } from 'react'
import Svg, { Circle, Mask, Path, Rect } from 'react-native-svg'

/**
 * The tab bar's icons, drawn for it (after Connect's): 24 px outlines when idle and the same shape truly filled when
 * current, its inner lines cut out of the fill, so the shape alone says which tab is open.
 */
export type NavIconProps = { size?: number; color?: string; filled?: boolean }

const line = (color: string) => ({ fill: 'none', stroke: color, strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' }) as const

/** Today: a sun; filled, its disc is solid. */
export function NavTodayIcon({ size = 24, color = '#000', filled }: NavIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="4.4" {...(filled ? { fill: color, stroke: color, strokeWidth: 1.9 } : line(color))} />
      <Path d="M12 2.75v2M12 19.25v2M2.75 12h2M19.25 12h2M5.45 5.45l1.4 1.4M17.15 17.15l1.4 1.4M5.45 18.55l1.4-1.4M17.15 6.85l1.4-1.4" {...line(color)} />
    </Svg>
  )
}

/** Calendar: a page with two rings and a header band; filled, the band is cut out. */
export function NavCalendarIcon({ size = 24, color = '#000', filled }: NavIconProps) {
  const mask = useId()
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {filled ? (
        <>
          <Mask id={mask}>
            <Rect width="24" height="24" fill="white" />
            <Path d="M2 10h20" stroke="black" strokeWidth={1.7} strokeLinecap="round" />
          </Mask>
          <Rect x="2.4" y="4.4" width="19.2" height="17.2" rx="4.6" fill={color} mask={`url(#${mask})`} />
        </>
      ) : (
        <>
          <Rect x="3.25" y="4.75" width="17.5" height="16" rx="4.4" {...line(color)} />
          <Path d="M3.5 10h17" {...line(color)} />
        </>
      )}
      <Path d="M8 2.75v3.5M16 2.75v3.5" {...line(color)} />
    </Svg>
  )
}

/** Tasks: a rounded square with a tick; filled, the tick is cut out. */
export function NavTasksIcon({ size = 24, color = '#000', filled }: NavIconProps) {
  const mask = useId()
  const tick = 'M8 12.4l2.8 2.8 5.2-5.6'
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {filled ? (
        <>
          <Mask id={mask}>
            <Rect width="24" height="24" fill="white" />
            <Path d={tick} fill="none" stroke="black" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </Mask>
          <Rect x="2.4" y="2.4" width="19.2" height="19.2" rx="5.4" fill={color} mask={`url(#${mask})`} />
        </>
      ) : (
        <>
          <Rect x="3.25" y="3.25" width="17.5" height="17.5" rx="5" {...line(color)} />
          <Path d={tick} {...line(color)} />
        </>
      )}
    </Svg>
  )
}

/** Add: a plus in a rounded square. */
export function NavPlusIcon({ size = 24, color = '#000' }: NavIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="3.25" y="3.25" width="17.5" height="17.5" rx="5.2" {...line(color)} />
      <Path d="M12 7.9v8.2M7.9 12h8.2" {...line(color)} />
    </Svg>
  )
}
