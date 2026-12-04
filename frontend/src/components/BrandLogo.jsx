// İdman logosu (openGym çatalı): kendi işaretimiz, yuvarlak hatlı bir dambıl (iki ağırlık plakası,
// iki dış plaka, bir bar; 200×100 ızgara), sıcak sarı. Yazı "İd" temanın renginde, "man" sarı.
// Marka renkleri vurgu rengi değildir: vurgu kullanıcınındır, logo değil. RTL'de aynalanmaz.

const RECTS = [[40, 44, 120, 12, 6], [26, 20, 24, 60, 9], [150, 20, 24, 60, 9], [10, 32, 18, 36, 7], [172, 32, 18, 36, 7]]
export const BRAND_YELLOW = '#f2c14e'

/** The mark alone, `height` px high (width follows, 2:1). `color` only for a one-colour use. */
export function BrandMark({ height = 24, color = BRAND_YELLOW, className, style }) {
  return (
    <svg className={className} viewBox="0 0 200 100" width={height * 2} height={height}
      fill={color} aria-hidden="true" focusable="false" style={{ flex: 'none', ...style }}>
      {RECTS.map(([x, y, w, h, r]) => <rect key={x + '-' + y} x={x} y={y} width={w} height={h} rx={r} />)}
    </svg>
  )
}

/** The lockup at `size` px type: mark, then "İd" in the theme's text colour and "man" in yellow. */
export default function BrandLogo({ size = 34, as: Tag = 'span', className = '', style }) {
  return (
    <Tag className={('brand-lockup ' + className).trim()} dir="ltr" style={{ fontSize: size, ...style }}>
      <svg className="brand-lockup-mark" viewBox="0 0 200 100" aria-hidden="true" focusable="false">
        {RECTS.map(([x, y, w, h, r]) => <rect key={x + '-' + y} x={x} y={y} width={w} height={h} rx={r} />)}
      </svg>
      <span className="brand-lockup-open">İd</span><span className="brand-lockup-gym">man</span>
    </Tag>
  )
}
