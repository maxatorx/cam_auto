import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function silhouette(body: string, wheels: readonly number[]) {
  return function VehicleIcon({ size = 24, ...props }: IconProps) {
    return <svg viewBox="0 0 32 24" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d={body} />
      {wheels.map((cx) => <circle key={cx} cx={cx} cy="18.5" r="2.4" />)}
    </svg>
  }
}

export const categoryIcons = {
  cars: silhouette('M5.5 18.5H3v-4l4-1.6 4.5-5h10l4.6 5 3.9 1.7v3.9h-3.1m-15.6 0h10.8M7 13h19', [9, 24.5]),
  vans: silhouette('M5.5 18.5H3V5.5h15v13m-6.7 0H22m4.8 0H30v-5l-4.8-6H18m5.5 2.5 2.8 3.5h-4.8V10', [9, 24.5]),
  trucks: silhouette('M5.6 18.5H2V4.5h19v12H2m10.4 2h10.7m5.3 0H31v-6l-3.5-5H21m3.3 2.6h2l2 3h-4', [8, 24.5]),
  equipment: silhouette('M7 16h13a2.5 2.5 0 0 1 0 5H7a2.5 2.5 0 0 1 0-5Zm2 0V9h6.5l2 7m-2-7 5-6 7 6 1 5m-8-11 5.2 7 1.2 4m.3 0H31l-1 4h-3.5l.7-4M8 18.5h11', []),
}
