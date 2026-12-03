import Svg, { Path } from 'react-native-svg'
import { colors } from '../../theme/mobile-theme'
import { useMobileColorScheme } from '../../theme/use-mobile-color-scheme'
import productMark from '../../../../src/shared/product/product-mark.json'

type Props = { size?: number; color?: string }

export function TavroLogo({ size = 24, color = colors.textPrimary }: Props) {
  useMobileColorScheme()
  return (
    <Svg width={size} height={size} viewBox={productMark.viewBox}>
      <Path fill={color} d={productMark.path} />
    </Svg>
  )
}
