import { theme } from 'antd';
import { BRAND_COLOR } from './constants';

// The brand green is hard to read as text, so links and the menu use a darker
// shade on light backgrounds and a lighter one on dark backgrounds.
const TEXT_GREEN = { light: '#15803d', dark: '#4ade80' };

// Ant Design derives greyish tints from the brand green, so use fresher ones.
const LIGHT_GREEN_TINTS = {
  colorPrimaryBg: '#dcfce7',
  colorPrimaryBgHover: '#bbf7d0',
  colorInfoBg: '#f0fdf4',
  colorInfoBorder: '#bbf7d0',
};

/** Build the Ant Design theme config for ConfigProvider. */
export const buildTheme = (isDark, primaryColor) => {
  const isBrand = primaryColor === BRAND_COLOR;
  const accentText = isBrand ? TEXT_GREEN[isDark ? 'dark' : 'light'] : primaryColor;
  return {
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: primaryColor,
      colorInfo: primaryColor, // progress bars and info messages
      colorLink: accentText,
      ...(isBrand && !isDark ? LIGHT_GREEN_TINTS : {}),
      borderRadius: 10,
      fontFamily:
        "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif",
      colorBgLayout: isDark ? '#0a100c' : '#f2f8f3',
    },
    components: {
      Layout: {
        siderBg: isDark ? '#101a13' : '#ffffff',
        headerBg: isDark ? '#101a13' : '#ffffff',
        headerHeight: 64,
        headerPadding: '0 20px',
      },
      Menu: {
        itemBg: 'transparent',
        itemBorderRadius: 8,
        itemSelectedColor: accentText,
      },
      Card: {
        headerFontSize: 15,
      },
    },
  };
};

export const CHART_COLORS = {
  primary: BRAND_COLOR,
  success: '#16a34a',
  warning: '#f59e0b',
  danger: '#ef4444',
  muted: '#94a3b8',
};
